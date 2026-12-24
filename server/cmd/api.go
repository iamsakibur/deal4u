package main

import (
	"context"
	"errors"
	"fmt"
	"log/slog"
	"net/http"
	"time"

	"github.com/iamsakibur/deal4u/internal/admin"
	"github.com/iamsakibur/deal4u/internal/auth"
	"github.com/iamsakibur/deal4u/internal/config"
	"github.com/iamsakibur/deal4u/internal/db"
	"github.com/iamsakibur/deal4u/internal/order"
	"github.com/iamsakibur/deal4u/internal/payment"
	"github.com/iamsakibur/deal4u/internal/product"
	"github.com/jackc/pgx/v5/pgxpool"
)

type application struct {
	config config.Config
	db     *pgxpool.Pool
	logger *slog.Logger
}

func (app *application) run(ctx context.Context) error {
	mux := http.NewServeMux()

	queries := db.New(app.db)

	// Product
	productStore := product.NewStore(app.db, queries)
	productService := product.NewService(productStore)
	productHandler := product.NewHandler(productService, app.logger)
	productHandler.RegisterRoutes(mux)

	// Auth
	authStore := auth.NewStore(app.db, queries)
	authService := auth.NewService(authStore)
	authHandler := auth.NewHandler(
		authService,
		app.logger,
		app.config.AuthCookieSecure,
	)
	authHandler.RegisterRoutes(mux)

	// Order
	orderStore := order.NewStore(app.db, queries)
	orderService := order.NewService(orderStore)
	orderHandler := order.NewHandler(orderService, app.logger)
	orderHandler.RegisterRoutes(mux, authHandler.RequireAuth)

	// Payment
	paymentStore := payment.NewStore(app.db, queries)

	sslCommerzClient := payment.NewSSLCommerzClient(
		payment.SSLCommerzConfig{
			StoreID:         app.config.SSLCOMMERZStoreID,
			StorePassword:   app.config.SSLCOMMERZStorePassword,
			BaseURL:         app.config.SSLCOMMERZBaseURL,
			CallbackBaseURL: app.config.SSLCOMMERZCallbackBaseURL,
		},
	)

	paymentService := payment.NewService(
		paymentStore,
		sslCommerzClient,
	)

	paymentHandler := payment.NewHandler(
		paymentService,
		app.logger,
	)

	paymentHandler.RegisterRoutes(
		mux,
		authHandler.RequireAuth,
	)

	// Admin. It reuses the existing domain services instead of duplicating
	// product, order, payment, and customer business logic.
	adminStore := admin.NewStore(app.db)
	adminService := admin.NewService(
		productService,
		orderService,
		paymentService,
		authService,
		adminStore,
	)
	adminHandler := admin.NewHandler(adminService, app.logger)
	adminHandler.RegisterRoutes(mux, authHandler.RequireAdmin)

	// Payment expiry worker.
	// It stops automatically when run's context is cancelled.
	workerCtx, cancelWorker := context.WithCancel(ctx)
	defer cancelWorker()

	go paymentService.RunExpiryWorker(
		workerCtx,
		time.Minute,
		50,
		app.logger,
	)

	mux.HandleFunc("GET /healthz", app.healthcheck)

	server := &http.Server{
		Addr:              app.config.HTTPAddr,
		Handler:           mux,
		ReadHeaderTimeout: 5 * time.Second,
		IdleTimeout:       60 * time.Second,
	}

	serverErr := make(chan error, 1)

	go func() {
		app.logger.Info(
			"http server starting",
			"addr", server.Addr,
		)

		serverErr <- server.ListenAndServe()
	}()

	select {
	case err := <-serverErr:
		if errors.Is(err, http.ErrServerClosed) {
			return nil
		}

		return fmt.Errorf("http server: %w", err)

	case <-ctx.Done():
		shutdownCtx, cancel := context.WithTimeout(
			context.Background(),
			10*time.Second,
		)
		defer cancel()

		if err := server.Shutdown(shutdownCtx); err != nil {
			_ = server.Close()
			return fmt.Errorf("shutdown http server: %w", err)
		}

		err := <-serverErr
		if err != nil && !errors.Is(err, http.ErrServerClosed) {
			return fmt.Errorf("http server: %w", err)
		}

		app.logger.Info("http server stopped")
		return nil
	}
}

func (app *application) healthcheck(
	w http.ResponseWriter,
	r *http.Request,
) {
	w.Header().Set("Content-Type", "text/plain; charset=utf-8")
	w.WriteHeader(http.StatusOK)
	_, _ = w.Write([]byte("ok"))
}
