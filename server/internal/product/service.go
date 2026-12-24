package product

import (
	"context"
	"strings"
	"unicode"
)

type productRepository interface {
	List(ctx context.Context, categorySlug string, cursorID int64, pageSize int32) ([]Product, error)
	GetBySlug(ctx context.Context, slug string) (Product, error)
	ListCategories(ctx context.Context) ([]Category, error)
	AdminListProducts(ctx context.Context, filter AdminProductFilter) ([]AdminProduct, error)
	CreateProduct(ctx context.Context, input CreateProductInput) (AdminProduct, error)
	UpdateProduct(ctx context.Context, id int64, input ProductInput) (AdminProduct, error)
	SetProductStatus(ctx context.Context, id int64, status string) error
	AdjustStock(ctx context.Context, productID, adminID int64, change int32, reason string) (AdminProduct, error)
	ListLowStockProducts(ctx context.Context, threshold int32, limit int32) ([]LowStockProduct, error)
	ListStockAdjustments(ctx context.Context, limit int32) ([]StockAdjustmentRecord, error)
	AdminListCategories(ctx context.Context) ([]AdminCategory, error)
	CreateCategory(ctx context.Context, input CategoryInput) (AdminCategory, error)
	UpdateCategory(ctx context.Context, id int64, input CategoryInput) (AdminCategory, error)
	DeactivateCategory(ctx context.Context, id int64) error
	SetCategoryActive(ctx context.Context, id int64, isActive bool) error
}

type Service struct {
	repo productRepository
}

func NewService(repo productRepository) *Service {
	return &Service{repo: repo}
}

func (s *Service) ListProducts(
	ctx context.Context,
	categorySlug string,
	cursorID int64,
	limit int32,
) (ProductPage, error) {
	categorySlug = strings.TrimSpace(categorySlug)
	if limit < 1 || limit > 100 || cursorID < 0 || len(categorySlug) > 100 {
		return ProductPage{}, ErrInvalidInput
	}

	products, err := s.repo.List(ctx, categorySlug, cursorID, limit+1)
	if err != nil {
		return ProductPage{}, err
	}

	page := ProductPage{Items: products}
	if int32(len(products)) > limit {
		page.Items = products[:limit]
		page.NextCursor = page.Items[len(page.Items)-1].ID
	}
	if page.Items == nil {
		page.Items = []Product{}
	}
	return page, nil
}

func (s *Service) GetProductBySlug(ctx context.Context, slug string) (Product, error) {
	slug = strings.TrimSpace(slug)
	if slug == "" || len(slug) > 120 {
		return Product{}, ErrInvalidInput
	}
	return s.repo.GetBySlug(ctx, slug)
}

func (s *Service) ListCategories(ctx context.Context) ([]Category, error) {
	categories, err := s.repo.ListCategories(ctx)
	if err != nil {
		return nil, err
	}
	if categories == nil {
		categories = []Category{}
	}
	return categories, nil
}

func (s *Service) AdminListProducts(ctx context.Context, filter AdminProductFilter) (AdminProductPage, error) {
	filter.Search = strings.TrimSpace(filter.Search)
	filter.Status = strings.TrimSpace(filter.Status)
	if filter.Limit < 1 || filter.Limit > 100 || filter.CursorID < 0 || filter.CategoryID < 0 || len(filter.Search) > 100 {
		return AdminProductPage{}, ErrInvalidInput
	}
	if filter.Status != "" && filter.Status != "draft" && filter.Status != "active" && filter.Status != "archived" {
		return AdminProductPage{}, ErrInvalidInput
	}

	items, err := s.repo.AdminListProducts(ctx, AdminProductFilter{
		Search: filter.Search, CategoryID: filter.CategoryID, Status: filter.Status,
		CursorID: filter.CursorID, Limit: filter.Limit + 1,
	})
	if err != nil {
		return AdminProductPage{}, err
	}
	page := AdminProductPage{Items: items}
	if int32(len(items)) > filter.Limit {
		page.Items = items[:filter.Limit]
		page.NextCursor = page.Items[len(page.Items)-1].ID
	}
	if page.Items == nil {
		page.Items = []AdminProduct{}
	}
	return page, nil
}

func (s *Service) CreateProduct(ctx context.Context, input CreateProductInput) (AdminProduct, error) {
	if input.Stock < 0 {
		return AdminProduct{}, ErrInvalidInput
	}
	input.Status = strings.TrimSpace(input.Status)
	if input.Status == "" {
		input.Status = "draft"
	}
	if input.Status != "draft" && input.Status != "active" && input.Status != "archived" {
		return AdminProduct{}, ErrInvalidInput
	}
	input.CategoryName = strings.TrimSpace(input.CategoryName)
	input.CategorySlug = strings.TrimSpace(input.CategorySlug)

	hasInlineCategory := input.CategoryName != "" || input.CategorySlug != ""
	if hasInlineCategory {
		if input.CategoryID != 0 {
			return AdminProduct{}, ErrInvalidInput
		}
		category, err := normalizeCategoryInput(CategoryInput{
			Name: input.CategoryName,
			Slug: input.CategorySlug,
		})
		if err != nil {
			return AdminProduct{}, err
		}
		input.CategoryName = category.Name
		input.CategorySlug = category.Slug
	} else if input.CategoryID <= 0 {
		return AdminProduct{}, ErrInvalidInput
	} else {
		input.CategoryName = ""
		input.CategorySlug = ""
	}

	productInput, err := normalizeProductFields(input.ProductInput)
	if err != nil {
		return AdminProduct{}, err
	}
	input.ProductInput = productInput
	return s.repo.CreateProduct(ctx, input)
}

func (s *Service) UpdateProduct(ctx context.Context, id int64, input ProductInput) (AdminProduct, error) {
	if id <= 0 {
		return AdminProduct{}, ErrInvalidInput
	}
	input, err := normalizeProductInput(input)
	if err != nil {
		return AdminProduct{}, err
	}
	return s.repo.UpdateProduct(ctx, id, input)
}

func (s *Service) SetProductStatus(ctx context.Context, id int64, status string) error {
	status = strings.TrimSpace(status)
	if id <= 0 || (status != "draft" && status != "active" && status != "archived") {
		return ErrInvalidInput
	}
	return s.repo.SetProductStatus(ctx, id, status)
}

func (s *Service) AdjustStock(ctx context.Context, productID, adminID int64, change int32, reason string) (AdminProduct, error) {
	reason = strings.TrimSpace(reason)
	if productID <= 0 || adminID <= 0 || change == 0 || len(reason) == 0 || len(reason) > 250 {
		return AdminProduct{}, ErrInvalidInput
	}
	return s.repo.AdjustStock(ctx, productID, adminID, change, reason)
}

func (s *Service) ListLowStockProducts(ctx context.Context, threshold int32, limit int32) ([]LowStockProduct, error) {
	if threshold < 0 || threshold > 10000 || limit < 1 || limit > 100 {
		return nil, ErrInvalidInput
	}
	items, err := s.repo.ListLowStockProducts(ctx, threshold, limit)
	if err != nil {
		return nil, err
	}
	if items == nil {
		items = []LowStockProduct{}
	}
	return items, nil
}

func (s *Service) ListStockAdjustments(ctx context.Context, limit int32) ([]StockAdjustmentRecord, error) {
	if limit < 1 || limit > 100 {
		return nil, ErrInvalidInput
	}
	return s.repo.ListStockAdjustments(ctx, limit)
}

func (s *Service) AdminListCategories(ctx context.Context) ([]AdminCategory, error) {
	items, err := s.repo.AdminListCategories(ctx)
	if err != nil {
		return nil, err
	}
	if items == nil {
		items = []AdminCategory{}
	}
	return items, nil
}

func (s *Service) CreateCategory(ctx context.Context, input CategoryInput) (AdminCategory, error) {
	input, err := normalizeCategoryInput(input)
	if err != nil {
		return AdminCategory{}, err
	}
	return s.repo.CreateCategory(ctx, input)
}

func (s *Service) UpdateCategory(ctx context.Context, id int64, input CategoryInput) (AdminCategory, error) {
	if id <= 0 {
		return AdminCategory{}, ErrCategoryInvalidInput
	}
	input, err := normalizeCategoryInput(input)
	if err != nil {
		return AdminCategory{}, err
	}
	return s.repo.UpdateCategory(ctx, id, input)
}

func (s *Service) DeactivateCategory(ctx context.Context, id int64) error {
	if id <= 0 {
		return ErrCategoryInvalidInput
	}
	return s.repo.DeactivateCategory(ctx, id)
}

func (s *Service) SetCategoryActive(ctx context.Context, id int64, isActive bool) error {
	if id <= 0 {
		return ErrCategoryInvalidInput
	}
	return s.repo.SetCategoryActive(ctx, id, isActive)
}

func normalizeProductInput(input ProductInput) (ProductInput, error) {
	input, err := normalizeProductFields(input)
	if err != nil {
		return ProductInput{}, err
	}
	if input.CategoryID <= 0 {
		return ProductInput{}, ErrInvalidInput
	}
	return input, nil
}

func normalizeProductFields(input ProductInput) (ProductInput, error) {
	input.Name = strings.TrimSpace(input.Name)
	input.Slug = strings.TrimSpace(strings.ToLower(input.Slug))
	input.SKU = strings.TrimSpace(strings.ToUpper(input.SKU))
	input.Description = strings.TrimSpace(input.Description)
	input.Currency = strings.ToUpper(strings.TrimSpace(input.Currency))
	input.ImageURL = strings.TrimSpace(input.ImageURL)

	if input.Name == "" || len(input.Name) > 200 || !validSlug(input.Slug) ||
		input.SKU == "" || len(input.SKU) > 80 || input.PriceMinor < 0 || len(input.Currency) != 3 ||
		len(input.Description) > 10000 || len(input.ImageURL) > 2000 {
		return ProductInput{}, ErrInvalidInput
	}
	for _, r := range input.Currency {
		if !unicode.IsLetter(r) {
			return ProductInput{}, ErrInvalidInput
		}
	}
	return input, nil
}

func normalizeCategoryInput(input CategoryInput) (CategoryInput, error) {
	input.Name = strings.TrimSpace(input.Name)
	input.Slug = strings.TrimSpace(strings.ToLower(input.Slug))
	if input.Name == "" || len(input.Name) > 100 || !validSlug(input.Slug) {
		return CategoryInput{}, ErrCategoryInvalidInput
	}
	return input, nil
}

func validSlug(slug string) bool {
	if slug == "" || len(slug) > 120 {
		return false
	}
	for _, r := range slug {
		if !(r >= 'a' && r <= 'z') && !(r >= '0' && r <= '9') && r != '-' {
			return false
		}
	}
	return slug[0] != '-' && slug[len(slug)-1] != '-'
}
