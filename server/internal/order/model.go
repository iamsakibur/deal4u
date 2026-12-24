package order

import (
	"errors"
	"time"
)

var (
	ErrInvalidInput       = errors.New("invalid order input")
	ErrProductUnavailable = errors.New("product unavailable")
	ErrInsufficientStock  = errors.New("insufficient stock")
	ErrMixedCurrency      = errors.New("mixed product currencies")
	ErrNotFound           = errors.New("order not found")
	ErrInvalidTransition  = errors.New("invalid order status transition")
	ErrStateChanged       = errors.New("order state changed")
	ErrCannotCancelPaid   = errors.New("paid or under-review order cannot be cancelled")
)

type PaymentMethod string

const (
	PaymentMethodCOD    PaymentMethod = "cod"
	PaymentMethodOnline PaymentMethod = "online"
)

type CreateOrderItemInput struct {
	ProductID int64 `json:"product_id"`
	Quantity  int32 `json:"quantity"`
}

type ShippingAddress struct {
	FullName string `json:"full_name"`
	Phone    string `json:"phone"`
	Address  string `json:"address"`
	City     string `json:"city"`
}

type CreateOrderInput struct {
	Items           []CreateOrderItemInput `json:"items"`
	ShippingAddress ShippingAddress        `json:"shipping_address"`
	PaymentMethod   PaymentMethod          `json:"payment_method"`
}

type OrderItem struct {
	ProductID      int64  `json:"product_id"`
	ProductName    string `json:"product_name"`
	UnitPriceMinor int64  `json:"unit_price_minor"`
	Currency       string `json:"currency"`
	Quantity       int32  `json:"quantity"`
	LineTotalMinor int64  `json:"line_total_minor"`
}

type Order struct {
	ID              int64           `json:"id"`
	Status          string          `json:"status"`
	PaymentMethod   PaymentMethod   `json:"payment_method"`
	PaymentStatus   string          `json:"payment_status"`
	Currency        string          `json:"currency"`
	TotalMinor      int64           `json:"total_minor"`
	ShippingAddress ShippingAddress `json:"shipping_address"`
	Items           []OrderItem     `json:"items"`
	CreatedAt       time.Time       `json:"created_at"`
}

type AdminOrderFilter struct {
	Search        string
	Status        string
	PaymentStatus string
	CustomerID    int64
	CursorID      int64
	Limit         int32
}

type AdminOrderPage struct {
	Items      []AdminOrder `json:"items"`
	NextCursor int64        `json:"next_cursor,omitempty"`
}

type AdminOrder struct {
	ID              int64           `json:"id"`
	CustomerID      int64           `json:"customer_id"`
	CustomerName    string          `json:"customer_name"`
	CustomerEmail   string          `json:"customer_email"`
	Status          string          `json:"status"`
	PaymentMethod   string          `json:"payment_method"`
	PaymentStatus   string          `json:"payment_status"`
	Currency        string          `json:"currency"`
	TotalMinor      int64           `json:"total_minor"`
	ShippingAddress ShippingAddress `json:"shipping_address"`
	Items           []OrderItem     `json:"items,omitempty"`
	CreatedAt       time.Time       `json:"created_at"`
	UpdatedAt       time.Time       `json:"updated_at"`
}
