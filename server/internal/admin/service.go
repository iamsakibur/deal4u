package admin

import (
	"context"

	"github.com/iamsakibur/deal4u/internal/auth"
	"github.com/iamsakibur/deal4u/internal/order"
	"github.com/iamsakibur/deal4u/internal/payment"
	"github.com/iamsakibur/deal4u/internal/product"
)

const lowStockThreshold = 5

type productService interface {
	AdminListProducts(ctx context.Context, filter product.AdminProductFilter) (product.AdminProductPage, error)
	CreateProduct(ctx context.Context, input product.CreateProductInput) (product.AdminProduct, error)
	UpdateProduct(ctx context.Context, id int64, input product.ProductInput) (product.AdminProduct, error)
	SetProductStatus(ctx context.Context, id int64, status string) error
	AdjustStock(ctx context.Context, productID, adminID int64, change int32, reason string) (product.AdminProduct, error)
	ListLowStockProducts(ctx context.Context, threshold int32, limit int32) ([]product.LowStockProduct, error)
	ListStockAdjustments(ctx context.Context, limit int32) ([]product.StockAdjustmentRecord, error)
	AdminListCategories(ctx context.Context) ([]product.AdminCategory, error)
	CreateCategory(ctx context.Context, input product.CategoryInput) (product.AdminCategory, error)
	UpdateCategory(ctx context.Context, id int64, input product.CategoryInput) (product.AdminCategory, error)
	DeactivateCategory(ctx context.Context, id int64) error
	SetCategoryActive(ctx context.Context, id int64, isActive bool) error
}

type orderService interface {
	AdminListOrders(ctx context.Context, filter order.AdminOrderFilter) (order.AdminOrderPage, error)
	AdminGetOrder(ctx context.Context, id int64) (order.AdminOrder, error)
	AdminUpdateOrderStatus(ctx context.Context, id int64, status string) error
}

type paymentService interface {
	AdminListPayments(ctx context.Context, filter payment.AdminPaymentFilter) (payment.AdminPaymentPage, error)
}

type customerService interface {
	AdminListCustomers(ctx context.Context, filter auth.AdminCustomerFilter) (auth.AdminCustomerPage, error)
	AdminGetCustomer(ctx context.Context, customerID int64) (auth.AdminCustomer, error)
	SetCustomerActive(ctx context.Context, customerID int64, isActive bool) error
}

type dashboardRepository interface {
	DashboardOverview(ctx context.Context, lowStockThreshold int32) (Overview, error)
}

type Service struct {
	products  productService
	orders    orderService
	payments  paymentService
	customers customerService
	dashboard dashboardRepository
}

func NewService(
	products productService,
	orders orderService,
	payments paymentService,
	customers customerService,
	dashboard dashboardRepository,
) *Service {
	return &Service{
		products:  products,
		orders:    orders,
		payments:  payments,
		customers: customers,
		dashboard: dashboard,
	}
}

func (s *Service) Dashboard(ctx context.Context) (Overview, error) {
	return s.dashboard.DashboardOverview(ctx, lowStockThreshold)
}

func (s *Service) ListProducts(ctx context.Context, filter product.AdminProductFilter) (product.AdminProductPage, error) {
	return s.products.AdminListProducts(ctx, filter)
}

func (s *Service) CreateProduct(ctx context.Context, input product.CreateProductInput) (product.AdminProduct, error) {
	return s.products.CreateProduct(ctx, input)
}

func (s *Service) UpdateProduct(ctx context.Context, id int64, input product.ProductInput) (product.AdminProduct, error) {
	return s.products.UpdateProduct(ctx, id, input)
}

func (s *Service) SetProductStatus(ctx context.Context, id int64, status string) error {
	return s.products.SetProductStatus(ctx, id, status)
}

func (s *Service) AdjustStock(ctx context.Context, productID, adminID int64, change int32, reason string) (product.AdminProduct, error) {
	return s.products.AdjustStock(ctx, productID, adminID, change, reason)
}

func (s *Service) LowStockProducts(ctx context.Context, threshold int32, limit int32) ([]product.LowStockProduct, error) {
	return s.products.ListLowStockProducts(ctx, threshold, limit)
}

func (s *Service) ListStockAdjustments(ctx context.Context, limit int32) ([]product.StockAdjustmentRecord, error) {
	return s.products.ListStockAdjustments(ctx, limit)
}

func (s *Service) ListCategories(ctx context.Context) ([]product.AdminCategory, error) {
	return s.products.AdminListCategories(ctx)
}

func (s *Service) CreateCategory(ctx context.Context, input product.CategoryInput) (product.AdminCategory, error) {
	return s.products.CreateCategory(ctx, input)
}

func (s *Service) UpdateCategory(ctx context.Context, id int64, input product.CategoryInput) (product.AdminCategory, error) {
	return s.products.UpdateCategory(ctx, id, input)
}

func (s *Service) DeactivateCategory(ctx context.Context, id int64) error {
	return s.products.DeactivateCategory(ctx, id)
}

func (s *Service) SetCategoryActive(ctx context.Context, id int64, isActive bool) error {
	return s.products.SetCategoryActive(ctx, id, isActive)
}

func (s *Service) ListOrders(ctx context.Context, filter order.AdminOrderFilter) (order.AdminOrderPage, error) {
	return s.orders.AdminListOrders(ctx, filter)
}

func (s *Service) GetOrder(ctx context.Context, id int64) (order.AdminOrder, error) {
	return s.orders.AdminGetOrder(ctx, id)
}

func (s *Service) UpdateOrderStatus(ctx context.Context, id int64, status string) error {
	return s.orders.AdminUpdateOrderStatus(ctx, id, status)
}

func (s *Service) ListPayments(ctx context.Context, filter payment.AdminPaymentFilter) (payment.AdminPaymentPage, error) {
	return s.payments.AdminListPayments(ctx, filter)
}

func (s *Service) ListCustomers(ctx context.Context, filter auth.AdminCustomerFilter) (auth.AdminCustomerPage, error) {
	return s.customers.AdminListCustomers(ctx, filter)
}

func (s *Service) GetCustomer(ctx context.Context, customerID int64) (CustomerDetails, error) {
	customer, err := s.customers.AdminGetCustomer(ctx, customerID)
	if err != nil {
		return CustomerDetails{}, err
	}
	orders, err := s.orders.AdminListOrders(ctx, order.AdminOrderFilter{
		CustomerID: customerID,
		Limit:      20,
	})
	if err != nil {
		return CustomerDetails{}, err
	}
	return CustomerDetails{Customer: customer, Orders: orders}, nil
}

func (s *Service) SetCustomerActive(ctx context.Context, customerID int64, isActive bool) error {
	return s.customers.SetCustomerActive(ctx, customerID, isActive)
}

var (
	_ productService      = (*product.Service)(nil)
	_ orderService        = (*order.Service)(nil)
	_ paymentService      = (*payment.Service)(nil)
	_ customerService     = (*auth.Service)(nil)
	_ dashboardRepository = (*Store)(nil)
)
