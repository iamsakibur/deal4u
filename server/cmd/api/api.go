package main

import (
	"context"
	"errors"
	"log/slog"
	"net/http"
	"sync"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/iamsakibur/deal4u/internal/admin"
	"github.com/iamsakibur/deal4u/internal/auth"
	"github.com/iamsakibur/deal4u/internal/db"
	"github.com/iamsakibur/deal4u/internal/order"
	"github.com/iamsakibur/deal4u/internal/payment"
	"github.com/iamsakibur/deal4u/internal/product"
)

type config struct {
	addr, dsn    string
	cookieSecure bool
}

type application struct {
	cfg    config
	db     *pgxpool.Pool
	logger *slog.Logger
	sslcz  *payment.SSLCommerzClient
	wg     sync.WaitGroup // background workers
}

// mount wires every module and starts the background workers,
// which stop when ctx is cancelled.
func (app *application) mount(ctx context.Context) http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /healthz", app.health)

	queries := db.New(app.db)

	// Auth
	authService := auth.NewService(auth.NewStore(app.db, queries))
	authHandler := auth.NewHandler(
		authService, app.logger, app.cfg.cookieSecure,
	)
	authHandler.RegisterRoutes(mux)

	// Product
	productService := product.NewService(
		product.NewStore(app.db, queries),
	)
	product.NewHandler(productService, app.logger).RegisterRoutes(mux)

	// Order
	orderService := order.NewService(order.NewStore(app.db, queries))
	order.NewHandler(orderService, app.logger).
		RegisterRoutes(mux, authHandler.RequireAuth)

	// Payment
	paymentService := payment.NewService(
		payment.NewStore(app.db, queries),
		app.sslcz,
	)
	payment.NewHandler(paymentService, app.logger).
		RegisterRoutes(mux, authHandler.RequireAuth)

	// Admin reuses the domain services above.
	admin.NewHandler(
		admin.NewService(
			productService,
			orderService,
			paymentService,
			authService,
			admin.NewStore(app.db),
		),
		app.logger,
	).RegisterRoutes(mux, authHandler.RequireAdmin)

	// Payment expiry worker
	app.wg.Go(func() {
		paymentService.RunExpiryWorker(ctx, time.Minute, 50, app.logger)
	})

	return app.recoverPanic(mux)
}

func (app *application) recoverPanic(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		defer func() {
			if v := recover(); v != nil {
				if v == http.ErrAbortHandler {
					panic(v)
				}
				app.logger.Error("panic", "error", v, "path", r.URL.Path)
				http.Error(w, "internal server error",
					http.StatusInternalServerError)
			}
		}()
		next.ServeHTTP(w, r)
	})
}

func (app *application) health(
	w http.ResponseWriter, r *http.Request,
) {
	if err := app.db.Ping(r.Context()); err != nil {
		app.logger.Error("health check", "error", err)
		w.WriteHeader(http.StatusServiceUnavailable)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (app *application) run(
	ctx context.Context, h http.Handler,
) error {
	srv := &http.Server{
		Addr:              app.cfg.addr,
		Handler:           h,
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       15 * time.Second,
		WriteTimeout:      30 * time.Second,
		IdleTimeout:       time.Minute,
	}

	errc := make(chan error, 1)
	go func() { errc <- srv.ListenAndServe() }()
	app.logger.Info("listening", "addr", srv.Addr)

	select {
	case err := <-errc:
		return err
	case <-ctx.Done():
	}

	shutdownCtx, cancel := context.WithTimeout(
		context.Background(), 15*time.Second,
	)
	defer cancel()
	if err := srv.Shutdown(shutdownCtx); err != nil {
		return err
	}
	if err := <-errc; !errors.Is(err, http.ErrServerClosed) {
		return err
	}
	return nil
}