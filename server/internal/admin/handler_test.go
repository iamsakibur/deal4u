package admin

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/iamsakibur/deal4u/internal/product"
)

type handlerTestService struct {
	adminService
	categoryID      int64
	categoryActive  bool
	categoryCalls   int
	adjustmentLimit int32
	adjustments     []product.StockAdjustmentRecord
	adjustmentCalls int
	updateProductID int64
	updateInput     product.ProductInput
	updateCalls     int
	productStatusID int64
	productStatus   string
	statusCalls     int
}

func (s *handlerTestService) UpdateProduct(_ context.Context, id int64, input product.ProductInput) (product.AdminProduct, error) {
	s.updateProductID = id
	s.updateInput = input
	s.updateCalls++
	return product.AdminProduct{ID: id, CategoryID: input.CategoryID, Name: input.Name, Slug: input.Slug, SKU: input.SKU}, nil
}

func (s *handlerTestService) SetProductStatus(_ context.Context, id int64, status string) error {
	s.productStatusID = id
	s.productStatus = status
	s.statusCalls++
	return nil
}

func (s *handlerTestService) SetCategoryActive(_ context.Context, id int64, isActive bool) error {
	s.categoryID = id
	s.categoryActive = isActive
	s.categoryCalls++
	return nil
}

func (s *handlerTestService) ListStockAdjustments(_ context.Context, limit int32) ([]product.StockAdjustmentRecord, error) {
	s.adjustmentLimit = limit
	s.adjustmentCalls++
	return s.adjustments, nil
}

func newTestAdminMux(service *handlerTestService) *http.ServeMux {
	mux := http.NewServeMux()
	NewHandler(service, nil).RegisterRoutes(mux, func(next http.Handler) http.Handler {
		return next
	})
	return mux
}

func TestSetCategoryActive(t *testing.T) {
	for _, active := range []bool{false, true} {
		t.Run(map[bool]string{false: "deactivate", true: "activate"}[active], func(t *testing.T) {
			service := &handlerTestService{}
			mux := newTestAdminMux(service)
			body := `{"is_active":` + map[bool]string{false: "false", true: "true"}[active] + `}`
			req := httptest.NewRequest(http.MethodPatch, "/api/v1/admin/categories/42/status", strings.NewReader(body))
			req.Header.Set("Content-Type", "application/json")
			res := httptest.NewRecorder()

			mux.ServeHTTP(res, req)

			if res.Code != http.StatusNoContent {
				t.Fatalf("status = %d, want %d; body: %s", res.Code, http.StatusNoContent, res.Body.String())
			}
			if service.categoryCalls != 1 || service.categoryID != 42 || service.categoryActive != active {
				t.Fatalf("SetCategoryActive called with id=%d active=%t calls=%d", service.categoryID, service.categoryActive, service.categoryCalls)
			}
		})
	}
}

func TestUpdateProductReadsProductInput(t *testing.T) {
	service := &handlerTestService{}
	mux := newTestAdminMux(service)
	req := httptest.NewRequest(http.MethodPut, "/api/v1/admin/products/17", strings.NewReader(
		`{"category_id":4,"name":"Desk Lamp","slug":"desk-lamp","sku":"DL-17","description":"Metal desk lamp","price_minor":12500,"currency":"BDT","image_url":"https://example.test/lamp.png"}`,
	))
	req.Header.Set("Content-Type", "application/json")
	res := httptest.NewRecorder()

	mux.ServeHTTP(res, req)

	if res.Code != http.StatusOK {
		t.Fatalf("status = %d, want %d; body: %s", res.Code, http.StatusOK, res.Body.String())
	}
	if service.updateCalls != 1 || service.updateProductID != 17 {
		t.Fatalf("UpdateProduct called with id=%d calls=%d", service.updateProductID, service.updateCalls)
	}
	if service.updateInput != (product.ProductInput{
		CategoryID: 4, Name: "Desk Lamp", Slug: "desk-lamp", SKU: "DL-17",
		Description: "Metal desk lamp", PriceMinor: 12500, Currency: "BDT",
		ImageURL: "https://example.test/lamp.png",
	}) {
		t.Fatalf("UpdateProduct input = %+v", service.updateInput)
	}
}

func TestUpdateProductRejectsInvalidID(t *testing.T) {
	service := &handlerTestService{}
	mux := newTestAdminMux(service)
	req := httptest.NewRequest(http.MethodPut, "/api/v1/admin/products/not-a-number", strings.NewReader(`{}`))
	res := httptest.NewRecorder()

	mux.ServeHTTP(res, req)

	if res.Code != http.StatusBadRequest {
		t.Fatalf("status = %d, want %d", res.Code, http.StatusBadRequest)
	}
	if service.updateCalls != 0 {
		t.Fatalf("UpdateProduct called %d times for invalid ID", service.updateCalls)
	}
}

func TestSetProductStatus(t *testing.T) {
	for _, status := range []string{"draft", "active", "archived"} {
		t.Run(status, func(t *testing.T) {
			service := &handlerTestService{}
			mux := newTestAdminMux(service)
			req := httptest.NewRequest(
				http.MethodPatch,
				"/api/v1/admin/products/17/status",
				strings.NewReader(`{"status":"`+status+`"}`),
			)
			req.Header.Set("Content-Type", "application/json")
			res := httptest.NewRecorder()

			mux.ServeHTTP(res, req)

			if res.Code != http.StatusNoContent {
				t.Fatalf("status = %d, want %d; body: %s", res.Code, http.StatusNoContent, res.Body.String())
			}
			if service.statusCalls != 1 || service.productStatusID != 17 || service.productStatus != status {
				t.Fatalf(
					"SetProductStatus called with id=%d status=%q calls=%d",
					service.productStatusID,
					service.productStatus,
					service.statusCalls,
				)
			}
		})
	}
}

func TestSetCategoryActiveRejectsInvalidBody(t *testing.T) {
	for _, body := range []string{`{"is_active":`, `{}`} {
		t.Run(body, func(t *testing.T) {
			service := &handlerTestService{}
			mux := newTestAdminMux(service)
			req := httptest.NewRequest(http.MethodPatch, "/api/v1/admin/categories/42/status", strings.NewReader(body))
			req.Header.Set("Content-Type", "application/json")
			res := httptest.NewRecorder()

			mux.ServeHTTP(res, req)

			if res.Code != http.StatusBadRequest {
				t.Fatalf("status = %d, want %d", res.Code, http.StatusBadRequest)
			}
			if service.categoryCalls != 0 {
				t.Fatalf("SetCategoryActive called %d times for invalid body", service.categoryCalls)
			}
		})
	}
}

func TestListStockAdjustments(t *testing.T) {
	service := &handlerTestService{
		adjustments: []product.StockAdjustmentRecord{{
			ID: 3, ProductID: 8, ProductName: "Widget",
			PreviousQuantity: 4, ChangeQuantity: -1, NewQuantity: 3, Reason: "correction",
		}},
	}
	mux := newTestAdminMux(service)
	req := httptest.NewRequest(http.MethodGet, "/api/v1/admin/inventory/adjustments?limit=7", nil)
	res := httptest.NewRecorder()

	mux.ServeHTTP(res, req)

	if res.Code != http.StatusOK {
		t.Fatalf("status = %d, want %d; body: %s", res.Code, http.StatusOK, res.Body.String())
	}
	if service.adjustmentCalls != 1 || service.adjustmentLimit != 7 {
		t.Fatalf("ListStockAdjustments called with limit=%d calls=%d", service.adjustmentLimit, service.adjustmentCalls)
	}
	var body []map[string]any
	if err := json.Unmarshal(res.Body.Bytes(), &body); err != nil {
		t.Fatalf("decode response: %v", err)
	}
	if len(body) != 1 || body[0]["product_name"] != "Widget" || body[0]["change_quantity"] != float64(-1) {
		t.Fatalf("unexpected adjustment response: %#v", body)
	}
}

func TestListStockAdjustmentsRejectsInvalidLimit(t *testing.T) {
	service := &handlerTestService{}
	mux := newTestAdminMux(service)
	req := httptest.NewRequest(http.MethodGet, "/api/v1/admin/inventory/adjustments?limit=101", nil)
	res := httptest.NewRecorder()

	mux.ServeHTTP(res, req)

	if res.Code != http.StatusBadRequest {
		t.Fatalf("status = %d, want %d", res.Code, http.StatusBadRequest)
	}
	if service.adjustmentCalls != 0 {
		t.Fatalf("ListStockAdjustments called %d times for invalid limit", service.adjustmentCalls)
	}
}
