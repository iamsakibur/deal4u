package payment

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"errors"
	"fmt"
	"log/slog"
	"strings"
	"time"
)

type repository interface {
	CreateAttempt(
		ctx context.Context,
		userID int64,
		orderID int64,
		transactionID string,
	) (OrderForPayment, Payment, bool, error)

	SaveSession(
		ctx context.Context,
		paymentID int64,
		session GatewaySession,
	) error

	FailInitiation(
		ctx context.Context,
		paymentID int64,
	) error

	CompletePayment(
		ctx context.Context,
		transactionID string,
		result ValidationResult,
		amountMinor int64,
	) error

	ExpirePayments(
		ctx context.Context,
		batchSize int32,
	) (int, error)

	AdminListPayments(ctx context.Context, filter AdminPaymentFilter) ([]AdminPayment, error)
}

type gateway interface {
	CreateSession(
		ctx context.Context,
		input SessionRequest,
	) (GatewaySession, error)

	ValidateTransaction(
		ctx context.Context,
		validationID string,
	) (ValidationResult, error)
}

type Service struct {
	store   repository
	gateway gateway
}

func NewService(store repository, gateway gateway) *Service {
	return &Service{
		store:   store,
		gateway: gateway,
	}
}

func (s *Service) CreateHostedCheckout(
	ctx context.Context,
	userID int64,
	orderID int64,
) (HostedCheckout, error) {
	if userID <= 0 || orderID <= 0 {
		return HostedCheckout{}, ErrOrderNotFound
	}

	transactionID, err := newTransactionID()
	if err != nil {
		return HostedCheckout{}, err
	}

	order, payment, existing, err := s.store.CreateAttempt(
		ctx,
		userID,
		orderID,
		transactionID,
	)
	if err != nil {
		return HostedCheckout{}, err
	}

	if existing {
		if payment.Status == "pending" &&
			payment.GatewayURL != "" &&
			time.Now().Before(payment.ExpiresAt) {
			return toHostedCheckout(payment), nil
		}

		if payment.Status == "pending" &&
			!time.Now().Before(payment.ExpiresAt) {
			return HostedCheckout{}, ErrPaymentSessionExpired
		}

		return HostedCheckout{}, ErrPaymentInProgress
	}

	if len(order.Items) == 0 {
		return HostedCheckout{}, ErrOrderNotPayable
	}

	productNames := make([]string, 0, len(order.Items))
	var itemCount int32

	for _, item := range order.Items {
		if item.Quantity <= 0 {
			return HostedCheckout{}, ErrOrderNotPayable
		}

		if itemCount > 100000-item.Quantity {
			return HostedCheckout{}, ErrOrderNotPayable
		}

		itemCount += item.Quantity
		productNames = append(productNames, item.ProductName)
	}

	customerName := strings.TrimSpace(order.ShippingFullName)
	if customerName == "" {
		customerName = order.CustomerName
	}

	input := SessionRequest{
		TransactionID: transactionID,
		AmountMinor:   order.TotalMinor,
		Currency:      order.Currency,

		CustomerName:     customerName,
		CustomerEmail:    order.CustomerEmail,
		CustomerPhone:    order.ShippingPhone,
		CustomerAddress:  order.ShippingAddress,
		CustomerCity:     order.ShippingCity,
		CustomerPostcode: "0000",

		ProductName: strings.Join(productNames, ", "),
		ItemCount:   itemCount,
	}

	session, err := s.gateway.CreateSession(ctx, input)
	if err != nil {
		if errors.Is(err, ErrGatewayRejected) {
			if failErr := s.store.FailInitiation(ctx, payment.ID); failErr != nil {
				return HostedCheckout{}, fmt.Errorf(
					"gateway rejected session and payment update failed: %w",
					failErr,
				)
			}
		}

		// Network errors are not treated as definite gateway rejection.
		// The expiry worker will reconcile an abandoned initiating attempt.
		return HostedCheckout{}, err
	}

	if strings.TrimSpace(session.SessionKey) == "" ||
		strings.TrimSpace(session.GatewayURL) == "" {
		return HostedCheckout{}, errors.New(
			"sslcommerz returned an incomplete session",
		)
	}

	if err := s.store.SaveSession(ctx, payment.ID, session); err != nil {
		return HostedCheckout{}, fmt.Errorf(
			"save payment session: %w",
			err,
		)
	}

	payment.SessionKey = session.SessionKey
	payment.GatewayURL = session.GatewayURL
	payment.Status = "pending"

	return toHostedCheckout(payment), nil
}

func (s *Service) ProcessNotification(
	ctx context.Context,
	transactionID string,
	validationID string,
) error {
	transactionID = strings.TrimSpace(transactionID)
	validationID = strings.TrimSpace(validationID)

	if transactionID == "" || validationID == "" {
		return errors.New("missing payment notification fields")
	}

	result, err := s.gateway.ValidateTransaction(ctx, validationID)
	if err != nil {
		return fmt.Errorf("validate sslcommerz transaction: %w", err)
	}

	status := strings.ToUpper(strings.TrimSpace(result.Status))
	if status != "VALID" && status != "VALIDATED" {
		return errors.New("sslcommerz transaction is not valid")
	}

	if strings.TrimSpace(result.TransactionID) != transactionID {
		return errors.New("payment transaction ID mismatch")
	}

	if strings.TrimSpace(result.ValidationID) != validationID {
		return errors.New("payment validation ID mismatch")
	}

	if strings.ToUpper(strings.TrimSpace(result.Currency)) != "BDT" {
		return ErrUnsupportedCurrency
	}

	if result.RiskLevel < 0 {
		return errors.New("invalid sslcommerz risk level")
	}

	amountMinor, err := parseAmountMinor(result.Amount)
	if err != nil {
		return err
	}

	return s.store.CompletePayment(
		ctx,
		transactionID,
		result,
		amountMinor,
	)
}

func (s *Service) ExpirePayments(
	ctx context.Context,
	batchSize int32,
) (int, error) {
	if batchSize <= 0 {
		batchSize = 50
	}

	return s.store.ExpirePayments(ctx, batchSize)
}

func (s *Service) RunExpiryWorker(
	ctx context.Context,
	interval time.Duration,
	batchSize int32,
	logger *slog.Logger,
) {
	if interval <= 0 {
		interval = time.Minute
	}

	if batchSize <= 0 {
		batchSize = 50
	}

	ticker := time.NewTicker(interval)
	defer ticker.Stop()

	for {
		count, err := s.ExpirePayments(ctx, batchSize)
		if err != nil {
			if logger != nil {
				logger.Error(
					"expire payment attempts failed",
					"error", err,
				)
			}
		} else if count > 0 && logger != nil {
			logger.Info(
				"expired payment attempts",
				"count", count,
			)
		}

		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
		}
	}
}

func (s *Service) AdminListPayments(ctx context.Context, filter AdminPaymentFilter) (AdminPaymentPage, error) {
	filter.Search = strings.TrimSpace(filter.Search)
	filter.Status = strings.TrimSpace(filter.Status)
	if filter.Limit < 1 || filter.Limit > 100 || filter.CursorID < 0 || len(filter.Search) > 100 {
		return AdminPaymentPage{}, ErrInvalidInput
	}
	if filter.Status != "" && filter.Status != "initiating" && filter.Status != "pending" && filter.Status != "paid" &&
		filter.Status != "failed" && filter.Status != "cancelled" && filter.Status != "expired" &&
		filter.Status != "review" && filter.Status != "late_paid" {
		return AdminPaymentPage{}, ErrInvalidInput
	}
	items, err := s.store.AdminListPayments(ctx, AdminPaymentFilter{
		Search: filter.Search, Status: filter.Status, CursorID: filter.CursorID, Limit: filter.Limit + 1,
	})
	if err != nil {
		return AdminPaymentPage{}, err
	}
	page := AdminPaymentPage{Items: items}
	if int32(len(items)) > filter.Limit {
		page.Items = items[:filter.Limit]
		page.NextCursor = page.Items[len(page.Items)-1].ID
	}
	if page.Items == nil {
		page.Items = []AdminPayment{}
	}
	return page, nil
}

func toHostedCheckout(payment Payment) HostedCheckout {
	return HostedCheckout{
		PaymentID:  payment.ID,
		OrderID:    payment.OrderID,
		PaymentURL: payment.GatewayURL,
		ExpiresAt:  payment.ExpiresAt,
	}
}

func newTransactionID() (string, error) {
	randomBytes := make([]byte, 12)

	if _, err := rand.Read(randomBytes); err != nil {
		return "", fmt.Errorf("generate transaction ID: %w", err)
	}

	return "D4U" + strings.ToUpper(hex.EncodeToString(randomBytes)), nil
}
