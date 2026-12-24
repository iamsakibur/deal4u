package admin

import (
	"context"
	"errors"
	"log/slog"
	"net/http"
	"strconv"
	"strings"

	"github.com/iamsakibur/deal4u/internal/auth"
	"github.com/iamsakibur/deal4u/internal/jsonx"
	"github.com/iamsakibur/deal4u/internal/order"
	"github.com/iamsakibur/deal4u/internal/payment"
	"github.com/iamsakibur/deal4u/internal/product"
)

const maxAdminBodySize = 1 << 20

type adminService interface {
	Dashboard(ctx context.Context) (Overview, error)
	ListProducts(ctx context.Context, filter product.AdminProductFilter) (product.AdminProductPage, error)
	CreateProduct(ctx context.Context, input product.CreateProductInput) (product.AdminProduct, error)
	UpdateProduct(ctx context.Context, id int64, input product.ProductInput) (product.AdminProduct, error)
	SetProductStatus(ctx context.Context, id int64, status string) error
	AdjustStock(ctx context.Context, productID, adminID int64, change int32, reason string) (product.AdminProduct, error)
	LowStockProducts(ctx context.Context, threshold int32, limit int32) ([]product.LowStockProduct, error)
	ListStockAdjustments(ctx context.Context, limit int32) ([]product.StockAdjustmentRecord, error)
	ListCategories(ctx context.Context) ([]product.AdminCategory, error)
	CreateCategory(ctx context.Context, input product.CategoryInput) (product.AdminCategory, error)
	UpdateCategory(ctx context.Context, id int64, input product.CategoryInput) (product.AdminCategory, error)
	DeactivateCategory(ctx context.Context, id int64) error
	SetCategoryActive(ctx context.Context, id int64, isActive bool) error
	ListOrders(ctx context.Context, filter order.AdminOrderFilter) (order.AdminOrderPage, error)
	GetOrder(ctx context.Context, id int64) (order.AdminOrder, error)
	UpdateOrderStatus(ctx context.Context, id int64, status string) error
	ListPayments(ctx context.Context, filter payment.AdminPaymentFilter) (payment.AdminPaymentPage, error)
	ListCustomers(ctx context.Context, filter auth.AdminCustomerFilter) (auth.AdminCustomerPage, error)
	GetCustomer(ctx context.Context, customerID int64) (CustomerDetails, error)
	SetCustomerActive(ctx context.Context, customerID int64, isActive bool) error
}

type Handler struct {
	service adminService
	logger  *slog.Logger
}

func NewHandler(service adminService, logger *slog.Logger) *Handler {
	return &Handler{service: service, logger: logger}
}

func (h *Handler) RegisterRoutes(mux *http.ServeMux, requireAdmin func(http.Handler) http.Handler) {
	mux.Handle("GET /api/v1/admin/dashboard", requireAdmin(http.HandlerFunc(h.dashboard)))

	mux.Handle("GET /api/v1/admin/products", requireAdmin(http.HandlerFunc(h.listProducts)))
	mux.Handle("POST /api/v1/admin/products", requireAdmin(http.HandlerFunc(h.createProduct)))
	mux.Handle("PUT /api/v1/admin/products/{productID}", requireAdmin(http.HandlerFunc(h.updateProduct)))
	mux.Handle("PATCH /api/v1/admin/products/{productID}/status", requireAdmin(http.HandlerFunc(h.setProductStatus)))
	mux.Handle("POST /api/v1/admin/products/{productID}/stock-adjustments", requireAdmin(http.HandlerFunc(h.adjustStock)))
	mux.Handle("GET /api/v1/admin/products/low-stock", requireAdmin(http.HandlerFunc(h.lowStockProducts)))
	mux.Handle("GET /api/v1/admin/inventory/adjustments", requireAdmin(http.HandlerFunc(h.listStockAdjustments)))

	mux.Handle("GET /api/v1/admin/categories", requireAdmin(http.HandlerFunc(h.listCategories)))
	mux.Handle("POST /api/v1/admin/categories", requireAdmin(http.HandlerFunc(h.createCategory)))
	mux.Handle("PUT /api/v1/admin/categories/{categoryID}", requireAdmin(http.HandlerFunc(h.updateCategory)))
	mux.Handle("PATCH /api/v1/admin/categories/{categoryID}/status", requireAdmin(http.HandlerFunc(h.setCategoryActive)))
	mux.Handle("POST /api/v1/admin/categories/{categoryID}/deactivate", requireAdmin(http.HandlerFunc(h.deactivateCategory)))

	mux.Handle("GET /api/v1/admin/orders", requireAdmin(http.HandlerFunc(h.listOrders)))
	mux.Handle("GET /api/v1/admin/orders/{orderID}", requireAdmin(http.HandlerFunc(h.getOrder)))
	mux.Handle("PATCH /api/v1/admin/orders/{orderID}/status", requireAdmin(http.HandlerFunc(h.updateOrderStatus)))

	mux.Handle("GET /api/v1/admin/payments", requireAdmin(http.HandlerFunc(h.listPayments)))

	mux.Handle("GET /api/v1/admin/customers", requireAdmin(http.HandlerFunc(h.listCustomers)))
	mux.Handle("GET /api/v1/admin/customers/{customerID}", requireAdmin(http.HandlerFunc(h.getCustomer)))
	mux.Handle("PATCH /api/v1/admin/customers/{customerID}/status", requireAdmin(http.HandlerFunc(h.setCustomerStatus)))
}

func (h *Handler) dashboard(w http.ResponseWriter, r *http.Request) {
	result, err := h.service.Dashboard(r.Context())
	if err != nil {
		h.writeError(w, r, err)
		return
	}
	_ = jsonx.Write(w, http.StatusOK, result)
}

func (h *Handler) listProducts(w http.ResponseWriter, r *http.Request) {
	limit, cursor, err := pagination(r)
	if err != nil {
		_ = jsonx.WriteError(w, http.StatusBadRequest, "invalid pagination")
		return
	}
	categoryID, err := queryInt(r, "category_id", 0)
	if err != nil || categoryID < 0 {
		_ = jsonx.WriteError(w, http.StatusBadRequest, "invalid category_id")
		return
	}
	page, err := h.service.ListProducts(r.Context(), product.AdminProductFilter{
		Search: r.URL.Query().Get("q"), Status: r.URL.Query().Get("status"),
		CategoryID: categoryID, CursorID: cursor, Limit: limit,
	})
	if err != nil {
		h.writeError(w, r, err)
		return
	}
	_ = jsonx.Write(w, http.StatusOK, page)
}

func (h *Handler) createProduct(w http.ResponseWriter, r *http.Request) {
	var input product.CreateProductInput
	if err := jsonx.Read(w, r, &input, maxAdminBodySize); err != nil {
		_ = jsonx.WriteError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	created, err := h.service.CreateProduct(r.Context(), input)
	if err != nil {
		h.writeError(w, r, err)
		return
	}
	_ = jsonx.Write(w, http.StatusCreated, created)
}

func (h *Handler) updateProduct(w http.ResponseWriter, r *http.Request) {
	id, ok := pathID(w, r, "productID")
	if !ok {
		return
	}
	var input product.ProductInput
	if err := jsonx.Read(w, r, &input, maxAdminBodySize); err != nil {
		_ = jsonx.WriteError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	updated, err := h.service.UpdateProduct(r.Context(), id, input)
	if err != nil {
		h.writeError(w, r, err)
		return
	}
	_ = jsonx.Write(w, http.StatusOK, updated)
}

func (h *Handler) setProductStatus(w http.ResponseWriter, r *http.Request) {
	id, ok := pathID(w, r, "productID")
	if !ok {
		return
	}
	var input struct {
		Status string `json:"status"`
	}
	if err := jsonx.Read(w, r, &input, maxAdminBodySize); err != nil {
		_ = jsonx.WriteError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	if err := h.service.SetProductStatus(r.Context(), id, input.Status); err != nil {
		h.writeError(w, r, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (h *Handler) adjustStock(w http.ResponseWriter, r *http.Request) {
	id, ok := pathID(w, r, "productID")
	if !ok {
		return
	}
	user, ok := auth.UserFromContext(r.Context())
	if !ok {
		_ = jsonx.WriteError(w, http.StatusUnauthorized, "unauthenticated")
		return
	}
	var input product.StockAdjustmentInput
	if err := jsonx.Read(w, r, &input, maxAdminBodySize); err != nil {
		_ = jsonx.WriteError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	updated, err := h.service.AdjustStock(r.Context(), id, user.ID, input.Change, input.Reason)
	if err != nil {
		h.writeError(w, r, err)
		return
	}
	_ = jsonx.Write(w, http.StatusOK, updated)
}

func (h *Handler) lowStockProducts(w http.ResponseWriter, r *http.Request) {
	threshold, err := queryInt(r, "threshold", 5)
	if err != nil || threshold < 0 || threshold > 10000 {
		_ = jsonx.WriteError(w, http.StatusBadRequest, "invalid threshold")
		return
	}
	limit, _, err := pagination(r)
	if err != nil {
		_ = jsonx.WriteError(w, http.StatusBadRequest, "invalid limit")
		return
	}
	items, err := h.service.LowStockProducts(r.Context(), int32(threshold), limit)
	if err != nil {
		h.writeError(w, r, err)
		return
	}
	_ = jsonx.Write(w, http.StatusOK, items)
}

func (h *Handler) listStockAdjustments(w http.ResponseWriter, r *http.Request) {
	limit, err := queryInt(r, "limit", 50)
	if err != nil || limit < 1 || limit > 100 {
		_ = jsonx.WriteError(w, http.StatusBadRequest, "invalid limit")
		return
	}
	items, err := h.service.ListStockAdjustments(r.Context(), int32(limit))
	if err != nil {
		h.writeError(w, r, err)
		return
	}
	_ = jsonx.Write(w, http.StatusOK, items)
}

func (h *Handler) listCategories(w http.ResponseWriter, r *http.Request) {
	items, err := h.service.ListCategories(r.Context())
	if err != nil {
		h.writeError(w, r, err)
		return
	}
	_ = jsonx.Write(w, http.StatusOK, items)
}

func (h *Handler) createCategory(w http.ResponseWriter, r *http.Request) {
	var input product.CategoryInput
	if err := jsonx.Read(w, r, &input, maxAdminBodySize); err != nil {
		_ = jsonx.WriteError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	created, err := h.service.CreateCategory(r.Context(), input)
	if err != nil {
		h.writeError(w, r, err)
		return
	}
	_ = jsonx.Write(w, http.StatusCreated, created)
}

func (h *Handler) updateCategory(w http.ResponseWriter, r *http.Request) {
	id, ok := pathID(w, r, "categoryID")
	if !ok {
		return
	}
	var input product.CategoryInput
	if err := jsonx.Read(w, r, &input, maxAdminBodySize); err != nil {
		_ = jsonx.WriteError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	updated, err := h.service.UpdateCategory(r.Context(), id, input)
	if err != nil {
		h.writeError(w, r, err)
		return
	}
	_ = jsonx.Write(w, http.StatusOK, updated)
}

func (h *Handler) deactivateCategory(w http.ResponseWriter, r *http.Request) {
	id, ok := pathID(w, r, "categoryID")
	if !ok {
		return
	}
	if err := h.service.DeactivateCategory(r.Context(), id); err != nil {
		h.writeError(w, r, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (h *Handler) setCategoryActive(w http.ResponseWriter, r *http.Request) {
	id, ok := pathID(w, r, "categoryID")
	if !ok {
		return
	}
	var input struct {
		IsActive *bool `json:"is_active"`
	}
	if err := jsonx.Read(w, r, &input, maxAdminBodySize); err != nil || input.IsActive == nil {
		_ = jsonx.WriteError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	if err := h.service.SetCategoryActive(r.Context(), id, *input.IsActive); err != nil {
		h.writeError(w, r, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (h *Handler) listOrders(w http.ResponseWriter, r *http.Request) {
	limit, cursor, err := pagination(r)
	if err != nil {
		_ = jsonx.WriteError(w, http.StatusBadRequest, "invalid pagination")
		return
	}
	customerID, err := queryInt(r, "customer_id", 0)
	if err != nil || customerID < 0 {
		_ = jsonx.WriteError(w, http.StatusBadRequest, "invalid customer_id")
		return
	}
	page, err := h.service.ListOrders(r.Context(), order.AdminOrderFilter{
		Search: r.URL.Query().Get("q"), Status: r.URL.Query().Get("status"),
		PaymentStatus: r.URL.Query().Get("payment_status"), CustomerID: customerID,
		CursorID: cursor, Limit: limit,
	})
	if err != nil {
		h.writeError(w, r, err)
		return
	}
	_ = jsonx.Write(w, http.StatusOK, page)
}

func (h *Handler) getOrder(w http.ResponseWriter, r *http.Request) {
	id, ok := pathID(w, r, "orderID")
	if !ok {
		return
	}
	item, err := h.service.GetOrder(r.Context(), id)
	if err != nil {
		h.writeError(w, r, err)
		return
	}
	_ = jsonx.Write(w, http.StatusOK, item)
}

func (h *Handler) updateOrderStatus(w http.ResponseWriter, r *http.Request) {
	id, ok := pathID(w, r, "orderID")
	if !ok {
		return
	}
	var input struct {
		Status string `json:"status"`
	}
	if err := jsonx.Read(w, r, &input, maxAdminBodySize); err != nil {
		_ = jsonx.WriteError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	if err := h.service.UpdateOrderStatus(r.Context(), id, input.Status); err != nil {
		h.writeError(w, r, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (h *Handler) listPayments(w http.ResponseWriter, r *http.Request) {
	limit, cursor, err := pagination(r)
	if err != nil {
		_ = jsonx.WriteError(w, http.StatusBadRequest, "invalid pagination")
		return
	}
	page, err := h.service.ListPayments(r.Context(), payment.AdminPaymentFilter{
		Search: r.URL.Query().Get("q"), Status: r.URL.Query().Get("status"),
		CursorID: cursor, Limit: limit,
	})
	if err != nil {
		h.writeError(w, r, err)
		return
	}
	_ = jsonx.Write(w, http.StatusOK, page)
}

func (h *Handler) listCustomers(w http.ResponseWriter, r *http.Request) {
	limit, cursor, err := pagination(r)
	if err != nil {
		_ = jsonx.WriteError(w, http.StatusBadRequest, "invalid pagination")
		return
	}
	page, err := h.service.ListCustomers(r.Context(), auth.AdminCustomerFilter{
		Search: r.URL.Query().Get("q"), Status: r.URL.Query().Get("status"),
		CursorID: cursor, Limit: limit,
	})
	if err != nil {
		h.writeError(w, r, err)
		return
	}
	_ = jsonx.Write(w, http.StatusOK, page)
}

func (h *Handler) getCustomer(w http.ResponseWriter, r *http.Request) {
	id, ok := pathID(w, r, "customerID")
	if !ok {
		return
	}
	customer, err := h.service.GetCustomer(r.Context(), id)
	if err != nil {
		h.writeError(w, r, err)
		return
	}
	_ = jsonx.Write(w, http.StatusOK, customer)
}

func (h *Handler) setCustomerStatus(w http.ResponseWriter, r *http.Request) {
	id, ok := pathID(w, r, "customerID")
	if !ok {
		return
	}
	var input struct {
		IsActive bool `json:"is_active"`
	}
	if err := jsonx.Read(w, r, &input, maxAdminBodySize); err != nil {
		_ = jsonx.WriteError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	if err := h.service.SetCustomerActive(r.Context(), id, input.IsActive); err != nil {
		h.writeError(w, r, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (h *Handler) writeError(w http.ResponseWriter, r *http.Request, err error) {
	switch {
	case errors.Is(err, product.ErrCategoryInvalidInput):
		_ = jsonx.WriteError(w, http.StatusBadRequest, "invalid category name or slug")
	case errors.Is(err, product.ErrInvalidInput),
		errors.Is(err, auth.ErrInvalidInput),
		errors.Is(err, order.ErrInvalidInput),
		errors.Is(err, payment.ErrInvalidInput):
		_ = jsonx.WriteError(w, http.StatusBadRequest, "invalid request")
	case errors.Is(err, product.ErrNotFound),
		errors.Is(err, product.ErrCategoryNotFound),
		errors.Is(err, order.ErrNotFound),
		errors.Is(err, auth.ErrCustomerNotFound):
		_ = jsonx.WriteError(w, http.StatusNotFound, "resource not found")
	case errors.Is(err, product.ErrCategoryConflict):
		_ = jsonx.WriteError(w, http.StatusConflict, "category slug already exists")
	case errors.Is(err, product.ErrConflict):
		_ = jsonx.WriteError(w, http.StatusConflict, "product slug or SKU already exists")
	case errors.Is(err, order.ErrInvalidTransition),
		errors.Is(err, order.ErrStateChanged),
		errors.Is(err, order.ErrCannotCancelPaid):
		_ = jsonx.WriteError(w, http.StatusConflict, "request conflicts with the current resource state")
	default:
		h.logger.ErrorContext(r.Context(), "admin request failed", "error", err)
		_ = jsonx.WriteError(w, http.StatusInternalServerError, "internal server error")
	}
}

func pagination(r *http.Request) (limit int32, cursor int64, err error) {
	limitValue, err := queryInt(r, "limit", 20)
	if err != nil || limitValue < 1 || limitValue > 100 {
		return 0, 0, errors.New("invalid limit")
	}
	cursor, err = queryInt(r, "cursor", 0)
	if err != nil || cursor < 0 {
		return 0, 0, errors.New("invalid cursor")
	}
	return int32(limitValue), cursor, nil
}

func queryInt(r *http.Request, key string, fallback int64) (int64, error) {
	value := strings.TrimSpace(r.URL.Query().Get(key))
	if value == "" {
		return fallback, nil
	}
	return strconv.ParseInt(value, 10, 64)
}

func pathID(w http.ResponseWriter, r *http.Request, name string) (int64, bool) {
	id, err := strconv.ParseInt(r.PathValue(name), 10, 64)
	if err != nil || id <= 0 {
		_ = jsonx.WriteError(w, http.StatusBadRequest, "invalid resource ID")
		return 0, false
	}
	return id, true
}

var _ adminService = (*Service)(nil)
