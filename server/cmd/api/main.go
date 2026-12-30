package main

import (
	"context"
	"errors"
	"fmt"
	"log/slog"
	"os"
	"os/signal"
	"syscall"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/joho/godotenv"

	"github.com/iamsakibur/deal4u/internal/payment"
)

func main() {
	slog.SetDefault(slog.New(slog.NewJSONHandler(os.Stdout, nil)))

	if err := start(); err != nil {
		slog.Error("fatal", "error", err)
		os.Exit(1)
	}
}

func start() error {
	err := godotenv.Load()
	if err != nil && !errors.Is(err, os.ErrNotExist) {
		return fmt.Errorf("load .env: %w", err)
	}

	for _, key := range []string{
		"DATABASE_URL", "SSLCOMMERZ_STORE_ID",
		"SSLCOMMERZ_STORE_PASSWORD", "SSLCOMMERZ_CALLBACK_BASE_URL",
	} {
		if os.Getenv(key) == "" {
			return errors.New(key + " is required")
		}
	}

	cfg := config{
		addr:         os.Getenv("HTTP_ADDR"),
		dsn:          os.Getenv("DATABASE_URL"),
		cookieSecure: os.Getenv("AUTH_COOKIE_SECURE") == "true",
	}
	if port := os.Getenv("PORT"); port != "" {
		cfg.addr = ":" + port // Vercel
	}
	if cfg.addr == "" {
		cfg.addr = ":8080" // local
	}

	baseURL := os.Getenv("SSLCOMMERZ_BASE_URL")
	if baseURL == "" {
		baseURL = "https://sandbox.sslcommerz.com"
	}

	ctx, stop := signal.NotifyContext(
		context.Background(), os.Interrupt, syscall.SIGTERM,
	)
	defer stop()

	pool, err := pgxpool.New(ctx, cfg.dsn)
	if err != nil {
		return err
	}
	defer pool.Close()
	if err := pool.Ping(ctx); err != nil {
		return err
	}

	sslcz := payment.NewSSLCommerzClient(payment.SSLCommerzConfig{
		StoreID:         os.Getenv("SSLCOMMERZ_STORE_ID"),
		StorePassword:   os.Getenv("SSLCOMMERZ_STORE_PASSWORD"),
		BaseURL:         baseURL,
		CallbackBaseURL: os.Getenv("SSLCOMMERZ_CALLBACK_BASE_URL"),
	})

	app := &application{
		cfg:    cfg,
		db:     pool,
		logger: slog.Default(),
		sslcz:  sslcz,
	}

	// Defers run in reverse: cancel workers, wait for them,
	// then close the pool.
	workerCtx, cancelWorkers := context.WithCancel(ctx)
	defer app.wg.Wait()
	defer cancelWorkers()

	return app.run(ctx, app.mount(workerCtx))
}