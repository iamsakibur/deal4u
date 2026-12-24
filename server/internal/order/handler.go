package order

import (
	"context"
	"errors"
	"log/slog"
	"net/http"

	"github.com/iamsakibur/deal4u/internal/auth"
	"github.com/iamsakibur/deal4u/internal/jsonx"
)

type orderService interface {
	CreateOrder(
		ctx context.Context,
		userID int64,
		input CreateOrderInput,
	) (Order, error)
}

type Handler struct {
	service orderService
	logger  *slog.Logger
}

func NewHandler(service orderService, logger *slog.Logger) *Handler {
	return &Handler{
		service: service,
		logger:  logger,
	}
}

func (h *Handler) RegisterRoutes(
	mux *http.ServeMux,
	requireAuth func(http.Handler) http.Handler,
) {
	mux.Handle(
		"POST /api/v1/orders",
		requireAuth(http.HandlerFunc(h.create)),
	)
}

func (h *Handler) create(w http.ResponseWriter, r *http.Request) {
	user, ok := auth.UserFromContext(r.Context())
	if !ok {
		jsonx.WriteError(w, http.StatusUnauthorized, "unauthenticated")
		return
	}

	var input CreateOrderInput

	const maxBodySize = 1 << 20 // 1 MB

	if err := jsonx.Read(w, r, &input, maxBodySize); err != nil {
		jsonx.WriteError(w, http.StatusBadRequest, "invalid request body")
		return
	}

	created, err := h.service.CreateOrder(
		r.Context(),
		user.ID,
		input,
	)
	if err != nil {
		switch {
		case errors.Is(err, ErrInvalidInput):
			jsonx.WriteError(w, http.StatusBadRequest, "invalid order details")

		case errors.Is(err, ErrProductUnavailable):
			jsonx.WriteError(w, http.StatusConflict, "one or more products are unavailable")

		case errors.Is(err, ErrInsufficientStock):
			jsonx.WriteError(w, http.StatusConflict, "insufficient product stock")

		case errors.Is(err, ErrMixedCurrency):
			jsonx.WriteError(w, http.StatusBadRequest, "products must use the same currency")

		default:
			h.logger.ErrorContext(
				r.Context(),
				"create order failed",
				"error",
				err,
			)
			jsonx.WriteError(w, http.StatusInternalServerError, "internal server error")
		}

		return
	}

	_ = jsonx.Write(w, http.StatusCreated, created)
}
