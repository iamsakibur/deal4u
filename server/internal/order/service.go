package order

import (
	"context"
	"strings"
)

type orderRepository interface {
	CreateOrder(ctx context.Context, userID int64, input CreateOrderInput) (Order, error)
	AdminListOrders(ctx context.Context, filter AdminOrderFilter) ([]AdminOrder, error)
	AdminGetOrder(ctx context.Context, id int64) (AdminOrder, error)
	AdminUpdateOrderStatus(ctx context.Context, id int64, expectedStatus, expectedPaymentStatus, status string) error
}

type Service struct {
	repo orderRepository
}

func NewService(repo orderRepository) *Service {
	return &Service{repo: repo}
}

func (s *Service) CreateOrder(ctx context.Context, userID int64, input CreateOrderInput) (Order, error) {
	if userID <= 0 || len(input.Items) == 0 || len(input.Items) > 50 {
		return Order{}, ErrInvalidInput
	}

	seen := make(map[int64]struct{}, len(input.Items))
	for _, item := range input.Items {
		if item.ProductID <= 0 || item.Quantity <= 0 || item.Quantity > 99 {
			return Order{}, ErrInvalidInput
		}
		if _, exists := seen[item.ProductID]; exists {
			return Order{}, ErrInvalidInput
		}
		seen[item.ProductID] = struct{}{}
	}

	input.ShippingAddress.FullName = strings.TrimSpace(input.ShippingAddress.FullName)
	input.ShippingAddress.Phone = strings.TrimSpace(input.ShippingAddress.Phone)
	input.ShippingAddress.Address = strings.TrimSpace(input.ShippingAddress.Address)
	input.ShippingAddress.City = strings.TrimSpace(input.ShippingAddress.City)

	address := input.ShippingAddress
	if len(address.FullName) == 0 || len(address.FullName) > 100 ||
		len(address.Phone) < 7 || len(address.Phone) > 20 ||
		len(address.Address) == 0 || len(address.Address) > 255 ||
		len(address.City) == 0 || len(address.City) > 100 {
		return Order{}, ErrInvalidInput
	}

	switch input.PaymentMethod {
	case PaymentMethodCOD, PaymentMethodOnline:
	default:
		return Order{}, ErrInvalidInput
	}
	return s.repo.CreateOrder(ctx, userID, input)
}

func (s *Service) AdminListOrders(ctx context.Context, filter AdminOrderFilter) (AdminOrderPage, error) {
	filter.Search = strings.TrimSpace(filter.Search)
	filter.Status = strings.TrimSpace(filter.Status)
	filter.PaymentStatus = strings.TrimSpace(filter.PaymentStatus)
	if filter.Limit < 1 || filter.Limit > 100 || filter.CursorID < 0 || filter.CustomerID < 0 || len(filter.Search) > 100 {
		return AdminOrderPage{}, ErrInvalidInput
	}
	if filter.Status != "" && !validOrderStatus(filter.Status) {
		return AdminOrderPage{}, ErrInvalidInput
	}
	if filter.PaymentStatus != "" && filter.PaymentStatus != "pending" && filter.PaymentStatus != "paid" && filter.PaymentStatus != "failed" && filter.PaymentStatus != "refunded" {
		return AdminOrderPage{}, ErrInvalidInput
	}

	items, err := s.repo.AdminListOrders(ctx, AdminOrderFilter{
		Search: filter.Search, Status: filter.Status, PaymentStatus: filter.PaymentStatus,
		CustomerID: filter.CustomerID, CursorID: filter.CursorID, Limit: filter.Limit + 1,
	})
	if err != nil {
		return AdminOrderPage{}, err
	}
	page := AdminOrderPage{Items: items}
	if int32(len(items)) > filter.Limit {
		page.Items = items[:filter.Limit]
		page.NextCursor = page.Items[len(page.Items)-1].ID
	}
	if page.Items == nil {
		page.Items = []AdminOrder{}
	}
	return page, nil
}

func (s *Service) AdminGetOrder(ctx context.Context, id int64) (AdminOrder, error) {
	if id <= 0 {
		return AdminOrder{}, ErrInvalidInput
	}
	return s.repo.AdminGetOrder(ctx, id)
}

func (s *Service) AdminUpdateOrderStatus(ctx context.Context, id int64, status string) error {
	status = strings.TrimSpace(status)
	if id <= 0 || !validOrderStatus(status) {
		return ErrInvalidInput
	}

	current, err := s.repo.AdminGetOrder(ctx, id)
	if err != nil {
		return err
	}
	if !allowedStatusTransition(current, status) {
		return ErrInvalidTransition
	}
	if status == "cancelled" && current.PaymentStatus == "paid" {
		return ErrCannotCancelPaid
	}

	return s.repo.AdminUpdateOrderStatus(ctx, id, current.Status, current.PaymentStatus, status)
}

func validOrderStatus(status string) bool {
	switch status {
	case "pending_payment", "placed", "processing", "shipped", "delivered", "cancelled":
		return true
	default:
		return false
	}
}

func allowedStatusTransition(current AdminOrder, next string) bool {
	if current.Status == next {
		return false
	}
	switch current.Status {
	case "pending_payment":
		return next == "cancelled"
	case "placed":
		return next == "processing" || next == "cancelled"
	case "processing":
		return next == "shipped" || next == "cancelled"
	case "shipped":
		return next == "delivered"
	default:
		return false
	}
}
