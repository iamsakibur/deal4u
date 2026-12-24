package payment

import (
	"encoding/json"
	"errors"
	"strconv"
	"strings"
	"time"

	"github.com/jackc/pgx/v5/pgtype"
)

var (
	ErrOrderNotFound         = errors.New("order not found")
	ErrOrderNotPayable       = errors.New("order is not payable")
	ErrUnsupportedCurrency   = errors.New("unsupported payment currency")
	ErrInvalidPaymentAmount  = errors.New("payment amount is outside gateway limits")
	ErrPaymentInProgress     = errors.New("payment initiation is already in progress")
	ErrPaymentSessionExpired = errors.New("payment session has expired")
	ErrPaymentStateChanged   = errors.New("payment state has changed")
	ErrGatewayRejected       = errors.New("sslcommerz rejected payment initiation")
	ErrInvalidInput          = errors.New("invalid payment query")
)

type OrderItem struct {
	ProductName string
	Quantity    int32
}

type OrderForPayment struct {
	ID               int64
	Currency         string
	TotalMinor       int64
	ShippingFullName string
	ShippingPhone    string
	ShippingAddress  string
	ShippingCity     string
	CustomerName     string
	CustomerEmail    string
	Items            []OrderItem
}

type Payment struct {
	ID            int64
	OrderID       int64
	TransactionID string
	SessionKey    string
	GatewayURL    string
	AmountMinor   int64
	Currency      string
	Status        string
	ExpiresAt     time.Time
}

type SessionRequest struct {
	TransactionID    string
	AmountMinor      int64
	Currency         string
	CustomerName     string
	CustomerEmail    string
	CustomerPhone    string
	CustomerAddress  string
	CustomerCity     string
	CustomerPostcode string
	ProductName      string
	ItemCount        int32
}

type GatewaySession struct {
	SessionKey string
	GatewayURL string
}

type HostedCheckout struct {
	PaymentID  int64     `json:"payment_id"`
	OrderID    int64     `json:"order_id"`
	PaymentURL string    `json:"payment_url"`
	ExpiresAt  time.Time `json:"expires_at"`
}

// RiskLevel accepts both JSON numbers and numeric strings.
// SSLCommerz responses may represent this field in either form.
type RiskLevel int

func (r *RiskLevel) UnmarshalJSON(data []byte) error {
	value := strings.TrimSpace(string(data))

	if value == "" || value == "null" {
		*r = 0
		return nil
	}

	if len(value) > 0 && value[0] == '"' {
		var text string
		if err := json.Unmarshal(data, &text); err != nil {
			return err
		}

		n, err := strconv.Atoi(strings.TrimSpace(text))
		if err != nil {
			return err
		}

		*r = RiskLevel(n)
		return nil
	}

	n, err := strconv.Atoi(value)
	if err != nil {
		return err
	}

	*r = RiskLevel(n)
	return nil
}

type ValidationResult struct {
	Status            string    `json:"status"`
	TransactionID     string    `json:"tran_id"`
	ValidationID      string    `json:"val_id"`
	Amount            string    `json:"amount"`
	Currency          string    `json:"currency"`
	BankTransactionID string    `json:"bank_tran_id"`
	CardType          string    `json:"card_type"`
	RiskLevel         RiskLevel `json:"risk_level"`
}

type AdminPaymentFilter struct {
	Search   string
	Status   string
	CursorID int64
	Limit    int32
}

type AdminPaymentPage struct {
	Items      []AdminPayment `json:"items"`
	NextCursor int64          `json:"next_cursor,omitempty"`
}

type AdminPayment struct {
	ID                int64              `json:"id"`
	OrderID           int64              `json:"order_id"`
	CustomerID        int64              `json:"customer_id"`
	CustomerName      string             `json:"customer_name"`
	CustomerEmail     string             `json:"customer_email"`
	Provider          string             `json:"provider"`
	TransactionID     string             `json:"transaction_id"`
	AmountMinor       int64              `json:"amount_minor"`
	Currency          string             `json:"currency"`
	Status            string             `json:"status"`
	ValidationID      string             `json:"validation_id,omitempty"`
	BankTransactionID string             `json:"bank_transaction_id,omitempty"`
	CardType          string             `json:"card_type,omitempty"`
	RiskLevel         int16              `json:"risk_level"`
	CreatedAt         time.Time          `json:"created_at"`
	PaidAt            pgtype.Timestamptz `json:"paid_at,omitempty"`
}
