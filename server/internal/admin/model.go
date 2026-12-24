package admin

import (
	"github.com/iamsakibur/deal4u/internal/auth"
	"github.com/iamsakibur/deal4u/internal/order"
)

type Overview struct {
	ProductCount      int64  `json:"product_count"`
	OrderCount        int64  `json:"order_count"`
	CustomerCount     int64  `json:"customer_count"`
	PendingOrderCount int64  `json:"pending_order_count"`
	RevenueMinor      int64  `json:"revenue_minor"`
	LowStockCount     int64  `json:"low_stock_count"`
	Currency          string `json:"currency"`
}

type CustomerDetails struct {
	Customer auth.AdminCustomer   `json:"customer"`
	Orders   order.AdminOrderPage `json:"orders"`
}
