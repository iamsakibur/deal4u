package product

import (
	"errors"

	"github.com/jackc/pgx/v5/pgtype"
)

var (
	ErrNotFound             = errors.New("product not found")
	ErrInvalidInput         = errors.New("invalid input")
	ErrConflict             = errors.New("product already exists")
	ErrCategoryNotFound     = errors.New("category not found")
	ErrCategoryConflict     = errors.New("category slug already exists")
	ErrCategoryInvalidInput = errors.New("invalid category input")
)

type Product struct {
	ID            int64              `json:"id"`
	CategoryID    int64              `json:"category_id"`
	Name          string             `json:"name"`
	Slug          string             `json:"slug"`
	Description   string             `json:"description"`
	PriceMinor    int64              `json:"price_minor"`
	Currency      string             `json:"currency"`
	ImageURL      string             `json:"image_url"`
	StockQuantity int32              `json:"-"`
	InStock       bool               `json:"in_stock"`
	CreatedAt     pgtype.Timestamptz `json:"created_at"`
}

type Category struct {
	ID   int64  `json:"id"`
	Name string `json:"name"`
	Slug string `json:"slug"`
}

type ProductPage struct {
	Items      []Product `json:"items"`
	NextCursor int64     `json:"next_cursor,omitempty"`
}

type AdminProduct struct {
	ID            int64              `json:"id"`
	CategoryID    int64              `json:"category_id"`
	Name          string             `json:"name"`
	Slug          string             `json:"slug"`
	SKU           string             `json:"sku"`
	Description   string             `json:"description"`
	PriceMinor    int64              `json:"price_minor"`
	Currency      string             `json:"currency"`
	ImageURL      string             `json:"image_url"`
	StockQuantity int32              `json:"stock_quantity"`
	Status        string             `json:"status"`
	CreatedAt     pgtype.Timestamptz `json:"created_at"`
	UpdatedAt     pgtype.Timestamptz `json:"updated_at"`
}

type AdminProductFilter struct {
	Search     string
	CategoryID int64
	Status     string
	CursorID   int64
	Limit      int32
}

type AdminProductPage struct {
	Items      []AdminProduct `json:"items"`
	NextCursor int64          `json:"next_cursor,omitempty"`
}

type ProductInput struct {
	CategoryID  int64  `json:"category_id"`
	Name        string `json:"name"`
	Slug        string `json:"slug"`
	SKU         string `json:"sku"`
	Description string `json:"description"`
	PriceMinor  int64  `json:"price_minor"`
	Currency    string `json:"currency"`
	ImageURL    string `json:"image_url"`
}

type CreateProductInput struct {
	ProductInput
	Stock        int32  `json:"stock_quantity"`
	Status       string `json:"status,omitempty"`
	CategoryName string `json:"category_name,omitempty"`
	CategorySlug string `json:"category_slug,omitempty"`
}

type StockAdjustmentInput struct {
	Change int32  `json:"change"`
	Reason string `json:"reason"`
}

type StockAdjustmentRecord struct {
	ID               int64              `json:"id"`
	ProductID        int64              `json:"product_id"`
	ProductName      string             `json:"product_name"`
	PreviousQuantity int32              `json:"previous_quantity"`
	ChangeQuantity   int32              `json:"change_quantity"`
	NewQuantity      int32              `json:"new_quantity"`
	Reason           string             `json:"reason"`
	CreatedAt        pgtype.Timestamptz `json:"created_at"`
}

type LowStockProduct struct {
	ID            int64  `json:"id"`
	Name          string `json:"name"`
	SKU           string `json:"sku"`
	StockQuantity int32  `json:"stock_quantity"`
	Status        string `json:"status"`
}

type AdminCategory struct {
	ID        int64              `json:"id"`
	Name      string             `json:"name"`
	Slug      string             `json:"slug"`
	IsActive  bool               `json:"is_active"`
	CreatedAt pgtype.Timestamptz `json:"created_at"`
}

type CategoryInput struct {
	Name string `json:"name"`
	Slug string `json:"slug"`
}
