package payment

import (
	"context"
	"errors"
	"log/slog"
	"net/http"
	"strconv"
	"strings"

	"github.com/iamsakibur/deal4u/internal/auth"
	"github.com/iamsakibur/deal4u/internal/jsonx"
)

type checkoutService interface {
	CreateHostedCheckout(
		ctx context.Context,
		userID int64,
		orderID int64,
	) (HostedCheckout, error)

	ProcessNotification(
		ctx context.Context,
		transactionID string,
		validationID string,
	) error
}

type Handler struct {
	service checkoutService
	logger  *slog.Logger
}

func NewHandler(service checkoutService, logger *slog.Logger) *Handler {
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
		"POST /api/v1/orders/{orderID}/payment",
		requireAuth(http.HandlerFunc(h.createHostedCheckout)),
	)

	mux.HandleFunc(
		"POST /api/v1/payments/sslcommerz/success",
		h.successCallback,
	)

	mux.HandleFunc(
		"POST /api/v1/payments/sslcommerz/fail",
		h.failureCallback,
	)

	mux.HandleFunc(
		"POST /api/v1/payments/sslcommerz/cancel",
		h.cancelCallback,
	)

	mux.HandleFunc(
		"POST /api/v1/payments/sslcommerz/ipn",
		h.ipnCallback,
	)
}

func (h *Handler) createHostedCheckout(
	w http.ResponseWriter,
	r *http.Request,
) {
	user, ok := auth.UserFromContext(r.Context())
	if !ok {
		_ = jsonx.WriteError(
			w,
			http.StatusUnauthorized,
			"authentication required",
		)
		return
	}

	orderID, err := strconv.ParseInt(
		r.PathValue("orderID"),
		10,
		64,
	)
	if err != nil || orderID <= 0 {
		_ = jsonx.WriteError(
			w,
			http.StatusBadRequest,
			"invalid order ID",
		)
		return
	}

	checkout, err := h.service.CreateHostedCheckout(
		r.Context(),
		user.ID,
		orderID,
	)
	if err != nil {
		switch {
		case errors.Is(err, ErrOrderNotFound):
			_ = jsonx.WriteError(
				w,
				http.StatusNotFound,
				"order not found",
			)

		case errors.Is(err, ErrOrderNotPayable),
			errors.Is(err, ErrPaymentInProgress),
			errors.Is(err, ErrPaymentSessionExpired),
			errors.Is(err, ErrPaymentStateChanged):
			_ = jsonx.WriteError(
				w,
				http.StatusConflict,
				err.Error(),
			)

		case errors.Is(err, ErrUnsupportedCurrency),
			errors.Is(err, ErrInvalidPaymentAmount):
			_ = jsonx.WriteError(
				w,
				http.StatusUnprocessableEntity,
				err.Error(),
			)

		case errors.Is(err, ErrGatewayRejected):
			h.logger.Error(
				"sslcommerz rejected payment initiation",
				"error", err,
			)
			_ = jsonx.WriteError(
				w,
				http.StatusBadGateway,
				"payment gateway rejected the request",
			)

		default:
			h.logger.Error(
				"create hosted checkout failed",
				"error", err,
			)
			_ = jsonx.WriteError(
				w,
				http.StatusInternalServerError,
				"could not start payment",
			)
		}

		return
	}

	_ = jsonx.Write(w, http.StatusOK, checkout)
}

func (h *Handler) successCallback(
	w http.ResponseWriter,
	r *http.Request,
) {
	h.processGatewayNotification(w, r)
}

func (h *Handler) ipnCallback(
	w http.ResponseWriter,
	r *http.Request,
) {
	h.processGatewayNotification(w, r)
}

func (h *Handler) failureCallback(
	w http.ResponseWriter,
	r *http.Request,
) {
	// Browser callback data is not trusted as payment proof.
	// The expiry worker reconciles unsuccessful attempts.
	w.WriteHeader(http.StatusOK)
}

func (h *Handler) cancelCallback(
	w http.ResponseWriter,
	r *http.Request,
) {
	// Browser callback data is not trusted as payment proof.
	// The expiry worker reconciles cancelled/abandoned attempts.
	w.WriteHeader(http.StatusOK)
}

func (h *Handler) processGatewayNotification(
	w http.ResponseWriter,
	r *http.Request,
) {
	r.Body = http.MaxBytesReader(w, r.Body, 64<<10)

	if err := r.ParseForm(); err != nil {
		http.Error(
			w,
			"invalid payment notification",
			http.StatusBadRequest,
		)
		return
	}

	transactionID := strings.TrimSpace(r.Form.Get("tran_id"))
	validationID := strings.TrimSpace(r.Form.Get("val_id"))

	if transactionID == "" || validationID == "" {
		http.Error(
			w,
			"missing transaction details",
			http.StatusBadRequest,
		)
		return
	}

	if err := h.service.ProcessNotification(
		r.Context(),
		transactionID,
		validationID,
	); err != nil {
		h.logger.Error(
			"payment notification processing failed",
			"transaction_id", transactionID,
			"error", err,
		)

		http.Error(
			w,
			"payment verification failed",
			http.StatusBadGateway,
		)
		return
	}

	w.WriteHeader(http.StatusOK)
}
