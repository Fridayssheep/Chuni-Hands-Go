//go:build !windows

package main

type OutputManager struct{}

func NewOutputManager() *OutputManager {
	return &OutputManager{}
}

func (o *OutputManager) Apply(states [6]bool, previous [6]bool, keys []string, keyboardEnabled bool, chuniioEnabled bool) {
}

func (o *OutputManager) Status() map[string]any {
	return map[string]any{
		"chuniioOpen": false,
		"lastError":   "native output is only implemented on Windows",
	}
}
