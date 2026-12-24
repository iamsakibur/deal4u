package product

import (
	"context"
	"errors"
	"log/slog"
	"net/http"
	"strconv"
	"strings"

	"github.com/iamsakibur/deal4u/internal/jsonx"
)

type productService interface {
	ListProducts(ctx context.Context, categorySlug string, cursorID int64, limit int32) (ProductPage, error)
	GetProductBySlug(ctx context.Context, slug string) (Product, error)
	ListCategories(ctx context.Context) ([]Category, error)
}

type Handler struct {
	service productService
	logger  *slog.Logger
}

func NewHandler(service productService, logger *slog.Logger) *Handler {
	return &Handler{service: service, logger: logger}
}

func (h *Handler) RegisterRoutes(mux *http.ServeMux) {
	mux.HandleFunc("GET /api/v1/products", h.listProducts)
	mux.HandleFunc("GET /api/v1/products/{slug}", h.getProduct)
	mux.HandleFunc("GET /api/v1/categories", h.listCategories)
}

func (h *Handler) listProducts(w http.ResponseWriter, r *http.Request) {
	query := r.URL.Query()

	limit := int64(20)

	if value := query.Get("limit"); value != "" {
		parsed, err := strconv.ParseInt(value, 10, 64)
		if err != nil {
			jsonx.WriteError(w, http.StatusBadRequest, "invalid limit parameter")
			return
		}
		limit = parsed
	}
	cursorID := int64(0)
	if value := query.Get("cursor"); value != "" {
		parsed, err := strconv.ParseInt(value, 10, 64)
		if err != nil {
			jsonx.WriteError(w, http.StatusBadRequest, "invalid cursor")
			return
		}
		cursorID = parsed
	}

	if limit < 1 || limit > 100 || cursorID < 0 {
		jsonx.WriteError(w, http.StatusBadRequest, "invalid pagination")
		return
	}

	page, err := h.service.ListProducts(r.Context(), strings.TrimSpace(query.Get("category")), cursorID, int32(limit))
	if err != nil {
		if errors.Is(err, ErrInvalidInput) {
			jsonx.WriteError(w, http.StatusBadRequest, "invalid product query")
			return
		}
		h.logger.Error("list products failed", "error", err)
		jsonx.WriteError(w, http.StatusInternalServerError, "internal server error")
		return
	}
	jsonx.Write(w, http.StatusOK, page)
}

func (h *Handler) getProduct(w http.ResponseWriter, r *http.Request) {
	product, err := h.service.GetProductBySlug(r.Context(), r.PathValue("slug"))
	if err != nil {
		if errors.Is(err, ErrNotFound) {
			jsonx.WriteError(w, http.StatusNotFound, "product not found")
			return
		}
		h.logger.Error("get product failed", "error", err)
		jsonx.WriteError(w, http.StatusInternalServerError, "internal server error")
		return
	}
	jsonx.Write(w, http.StatusOK, product)
}

func (h *Handler) listCategories(w http.ResponseWriter, r *http.Request) {
	categories, err := h.service.ListCategories(r.Context())
	if err != nil {
		h.logger.Error("list categories failed", "error", err)
		jsonx.WriteError(w, http.StatusInternalServerError, "internal server error")
		return
	}
	jsonx.Write(w, http.StatusOK, categories)
}
