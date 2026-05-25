//go:build windows

package main

import (
	"sync"
	"syscall"
	"unsafe"
)

const (
	sharedMemoryName = "Local\\BROKENITHM_SHARED_BUFFER"
	sharedMemorySize = 138

	pageReadWrite = 0x04
	fileMapWrite  = 0x0002
	keyEventUp    = 0x0002
)

var (
	kernel32              = syscall.NewLazyDLL("kernel32.dll")
	user32                = syscall.NewLazyDLL("user32.dll")
	procCreateFileMapping = kernel32.NewProc("CreateFileMappingW")
	procMapViewOfFile     = kernel32.NewProc("MapViewOfFile")
	procCloseHandle       = kernel32.NewProc("CloseHandle")
	procVkKeyScanW        = user32.NewProc("VkKeyScanW")
	procKeybdEvent        = user32.NewProc("keybd_event")
)

type OutputManager struct {
	mu          sync.Mutex
	mapping     uintptr
	view        uintptr
	lastError   string
	chuniioOpen bool
}

func NewOutputManager() *OutputManager {
	return &OutputManager{}
}

func (o *OutputManager) Apply(states [6]bool, previous [6]bool, keys []string, keyboardEnabled bool, chuniioEnabled bool) {
	o.mu.Lock()
	defer o.mu.Unlock()

	if keyboardEnabled {
		for i, active := range states {
			if active == previous[i] {
				continue
			}
			if active {
				sendKey(keys[i], false)
			} else {
				sendKey(keys[i], true)
			}
		}
	}

	if chuniioEnabled {
		o.writeChuniio(states)
	}
}

func (o *OutputManager) Status() map[string]any {
	o.mu.Lock()
	defer o.mu.Unlock()
	return map[string]any{
		"chuniioOpen": o.chuniioOpen,
		"lastError":   o.lastError,
	}
}

func (o *OutputManager) ensureSharedMemory() bool {
	if o.view != 0 {
		return true
	}

	name, _ := syscall.UTF16PtrFromString(sharedMemoryName)
	handle, _, err := procCreateFileMapping.Call(
		uintptr(syscall.InvalidHandle),
		0,
		pageReadWrite,
		0,
		sharedMemorySize,
		uintptr(unsafe.Pointer(name)),
	)
	if handle == 0 {
		o.lastError = "CreateFileMapping failed: " + err.Error()
		o.chuniioOpen = false
		return false
	}

	view, _, err := procMapViewOfFile.Call(handle, fileMapWrite, 0, 0, sharedMemorySize)
	if view == 0 {
		o.lastError = "MapViewOfFile failed: " + err.Error()
		procCloseHandle.Call(handle)
		o.chuniioOpen = false
		return false
	}

	o.mapping = handle
	o.view = view
	o.lastError = ""
	o.chuniioOpen = true
	return true
}

func (o *OutputManager) writeChuniio(states [6]bool) {
	if !o.ensureSharedMemory() {
		return
	}

	order := []int{4, 5, 2, 3, 0, 1}
	buf := unsafe.Slice((*byte)(unsafe.Pointer(o.view)), sharedMemorySize)
	for i, source := range order {
		if states[source] {
			buf[i] = 128
		} else {
			buf[i] = 0
		}
	}
}

func sendKey(key string, release bool) {
	if key == "" {
		return
	}
	r := []rune(key)[0]
	vkAndShift, _, _ := procVkKeyScanW.Call(uintptr(r))
	vk := byte(vkAndShift & 0xff)
	if vk == 0xff {
		return
	}
	flags := uintptr(0)
	if release {
		flags = keyEventUp
	}
	procKeybdEvent.Call(uintptr(vk), 0, flags, 0)
}
