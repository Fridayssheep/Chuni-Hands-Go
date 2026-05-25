package main

import (
	"context"
	"encoding/json"
	"log"
	"os"
	"sync"
)

const configFile = "config.json"

type AppConfig struct {
	XOffset         int      `json:"xOffset"`
	YOffset         int      `json:"yOffset"`
	Spacing         int      `json:"spacing"`
	ZoneWidth       int      `json:"zoneWidth"`
	ZoneHeight      int      `json:"zoneHeight"`
	Sensitivity     int      `json:"sensitivity"`
	UpdateRate      int      `json:"updateRate"`
	KeyboardEnabled bool     `json:"keyboardEnabled"`
	ChuniioEnabled  bool     `json:"chuniioEnabled"`
	KeyLayout       []string `json:"keyLayout"`
	Language        string   `json:"language"`
}

type StateRequest struct {
	States          []bool   `json:"states"`
	KeyboardEnabled bool     `json:"keyboardEnabled"`
	ChuniioEnabled  bool     `json:"chuniioEnabled"`
	KeyLayout       []string `json:"keyLayout"`
}

type App struct {
	ctx        context.Context
	mu         sync.Mutex
	config     AppConfig
	lastStates [6]bool
	output     *OutputManager
}

func NewApp() *App {
	return &App{
		config: loadConfig(),
		output: NewOutputManager(),
	}
}

func (app *App) startup(ctx context.Context) {
	app.ctx = ctx
}

func defaultConfig() AppConfig {
	return AppConfig{
		XOffset:         300,
		YOffset:         100,
		Spacing:         100,
		ZoneWidth:       70,
		ZoneHeight:      54,
		Sensitivity:     20,
		UpdateRate:      12,
		KeyboardEnabled: false,
		ChuniioEnabled:  true,
		KeyLayout:       []string{".", ",", "P", "L", "O", "0"},
		Language:        "auto",
	}
}

func loadConfig() AppConfig {
	cfg := defaultConfig()
	data, err := os.ReadFile(configFile)
	if err != nil {
		return cfg
	}
	if err := json.Unmarshal(data, &cfg); err != nil {
		log.Printf("config parse failed, using defaults: %v", err)
		return defaultConfig()
	}
	normalizeConfig(&cfg)
	return cfg
}

func normalizeConfig(cfg *AppConfig) {
	if cfg.ZoneWidth <= 0 {
		cfg.ZoneWidth = 70
	}
	if cfg.ZoneHeight <= 0 {
		cfg.ZoneHeight = 54
	}
	if cfg.Spacing <= 0 {
		cfg.Spacing = 100
	}
	if cfg.Sensitivity <= 0 {
		cfg.Sensitivity = 20
	}
	if cfg.UpdateRate <= 0 {
		cfg.UpdateRate = 12
	}
	if len(cfg.KeyLayout) != 6 {
		cfg.KeyLayout = []string{".", ",", "P", "L", "O", "0"}
	}
	if cfg.Language != "zh" && cfg.Language != "en" {
		cfg.Language = "auto"
	}
}

func saveConfig(cfg AppConfig) error {
	normalizeConfig(&cfg)
	data, err := json.MarshalIndent(cfg, "", "  ")
	if err != nil {
		return err
	}
	return os.WriteFile(configFile, data, 0644)
}

func (app *App) GetConfig() AppConfig {
	app.mu.Lock()
	defer app.mu.Unlock()
	return app.config
}

func (app *App) SaveConfig(cfg AppConfig) map[string]any {
	normalizeConfig(&cfg)
	if err := saveConfig(cfg); err != nil {
		return map[string]any{"ok": false, "error": err.Error()}
	}

	app.mu.Lock()
	app.config = cfg
	app.mu.Unlock()
	return map[string]any{"ok": true}
}

func (app *App) ApplyState(req StateRequest) map[string]any {
	if len(req.States) != 6 {
		return map[string]any{"ok": false, "error": "states must contain exactly 6 values"}
	}
	if len(req.KeyLayout) != 6 {
		req.KeyLayout = defaultConfig().KeyLayout
	}

	var states [6]bool
	copy(states[:], req.States[:6])

	app.mu.Lock()
	previous := app.lastStates
	app.lastStates = states
	app.mu.Unlock()

	app.output.Apply(states, previous, req.KeyLayout, req.KeyboardEnabled, req.ChuniioEnabled)
	return map[string]any{"ok": true}
}

func (app *App) GetStatus() map[string]any {
	return app.output.Status()
}
