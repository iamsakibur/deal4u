package main

import (
	"context"
	"errors"
	"fmt"
	"log"
	"log/slog"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/iamsakibur/deal4u/internal/config"
	"github.com/iamsakibur/deal4u/internal/database"
	"github.com/joho/godotenv"
)

func main() {
	if err := run(); err != nil {
		log.Fatal(err)
	}
}

func run() error {
	logger := slog.New(slog.NewJSONHandler(os.Stdout, nil))

	if err := loadEnvironment(); err != nil {
		return err
	}

	cfg, err := config.Load()
	if err != nil {
		return err
	}

	ctx, stop := signal.NotifyContext(
		context.Background(),
		os.Interrupt,
		syscall.SIGTERM,
	)
	defer stop()

	dbCtx, cancel := context.WithTimeout(ctx, 5*time.Second)
	defer cancel()

	pool, err := database.NewPool(
		dbCtx,
		cfg.DatabaseURL,
		cfg.DBMaxConns,
	)
	if err != nil {
		return err
	}
	defer pool.Close()

	app := &application{
		config: cfg,
		db:     pool,
		logger: logger,
	}

	return app.run(ctx)
}

func loadEnvironment() error {
	values, err := godotenv.Read()
	if err != nil {
		if errors.Is(err, os.ErrNotExist) {
			return nil
		}
		return fmt.Errorf("read .env: %w", err)
	}

	if err := godotenv.Load(); err != nil {
		return fmt.Errorf("load .env: %w", err)
	}

	appEnv := os.Getenv("APP_ENV")
	if appEnv == "" {
		appEnv = values["APP_ENV"]
	}
	if appEnv == "development" {
		if databaseURL := values["DATABASE_URL"]; databaseURL != "" {
			if err := os.Setenv("DATABASE_URL", databaseURL); err != nil {
				return fmt.Errorf("set development DATABASE_URL: %w", err)
			}
		}
	}

	return nil
}
