package product

import (
	"context"
	"errors"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/iamsakibur/deal4u/internal/jsonx"
)

type createProductRepositoryStub struct {
	productRepository
	input           CreateProductInput
	calls           int
	statusID        int64
	status          string
	statusCallCount int
}

func (s *createProductRepositoryStub) CreateProduct(
	_ context.Context,
	input CreateProductInput,
) (AdminProduct, error) {
	s.input = input
	s.calls++
	return AdminProduct{CategoryID: input.CategoryID}, nil
}

func (s *createProductRepositoryStub) SetProductStatus(
	_ context.Context,
	id int64,
	status string,
) error {
	s.statusID = id
	s.status = status
	s.statusCallCount++
	return nil
}

func TestCreateProductInputReadsInlineCategoryPayload(t *testing.T) {
	request := httptest.NewRequest(
		"POST",
		"/api/v1/admin/products",
		strings.NewReader(`{"category_id":0,"name":"Ceramic Coffee Mug","slug":"ceramic-coffee-mug","sku":"MUG-CER-WHT-001","description":"White ceramic coffee mug.","price_minor":45000,"currency":"BDT","image_url":"https://example.com/images/ceramic-coffee-mug.jpg","stock_quantity":25,"status":"active","category_name":"Kitchen & Dining","category_slug":"kitchen-dining"}`),
	)
	var input CreateProductInput
	if err := jsonx.Read(httptest.NewRecorder(), request, &input, 1<<20); err != nil {
		t.Fatalf("jsonx.Read() error = %v", err)
	}
	if input.CategoryID != 0 ||
		input.CategoryName != "Kitchen & Dining" ||
		input.CategorySlug != "kitchen-dining" ||
		input.Name != "Ceramic Coffee Mug" ||
		input.Slug != "ceramic-coffee-mug" ||
		input.SKU != "MUG-CER-WHT-001" ||
		input.Description != "White ceramic coffee mug." ||
		input.PriceMinor != 45000 ||
		input.Currency != "BDT" ||
		input.ImageURL != "https://example.com/images/ceramic-coffee-mug.jpg" ||
		input.Stock != 25 ||
		input.Status != "active" {
		t.Fatalf("decoded inline category product = %+v", input)
	}

	repo := &createProductRepositoryStub{}
	if _, err := NewService(repo).CreateProduct(context.Background(), input); err != nil {
		t.Fatalf("CreateProduct() error = %v", err)
	}
	if repo.calls != 1 || repo.input.CategorySlug != "kitchen-dining" || repo.input.Status != "active" {
		t.Fatalf("CreateProduct() repository input = %+v", repo.input)
	}
}

func TestCreateProductWithInlineCategory(t *testing.T) {
	repo := &createProductRepositoryStub{}
	service := NewService(repo)

	_, err := service.CreateProduct(context.Background(), CreateProductInput{
		ProductInput: ProductInput{
			Name:       "  Desk Lamp ",
			Slug:       " Desk-Lamp ",
			SKU:        " dl-1 ",
			PriceMinor: 1250,
			Currency:   " bdt ",
		},
		Stock:        3,
		Status:       "active",
		CategoryName: " Home Goods ",
		CategorySlug: " HOME-GOODS ",
	})
	if err != nil {
		t.Fatalf("CreateProduct() error = %v", err)
	}
	if repo.calls != 1 {
		t.Fatalf("CreateProduct() repository calls = %d, want 1", repo.calls)
	}
	if repo.input.CategoryID != 0 {
		t.Errorf("CategoryID = %d, want 0 for inline creation", repo.input.CategoryID)
	}
	if repo.input.CategoryName != "Home Goods" || repo.input.CategorySlug != "home-goods" {
		t.Errorf(
			"inline category = (%q, %q), want (%q, %q)",
			repo.input.CategoryName,
			repo.input.CategorySlug,
			"Home Goods",
			"home-goods",
		)
	}
	if repo.input.Name != "Desk Lamp" || repo.input.Slug != "desk-lamp" || repo.input.SKU != "DL-1" {
		t.Errorf(
			"normalized product = (%q, %q, %q), want (%q, %q, %q)",
			repo.input.Name,
			repo.input.Slug,
			repo.input.SKU,
			"Desk Lamp",
			"desk-lamp",
			"DL-1",
		)
	}
	if repo.input.Status != "active" {
		t.Errorf("Status = %q, want active", repo.input.Status)
	}
}

func TestCreateProductRejectsInvalidInlineCategory(t *testing.T) {
	repo := &createProductRepositoryStub{}
	service := NewService(repo)

	_, err := service.CreateProduct(context.Background(), CreateProductInput{
		ProductInput: ProductInput{
			Name:       "Desk Lamp",
			Slug:       "desk-lamp",
			SKU:        "DL-1",
			PriceMinor: 1250,
			Currency:   "BDT",
		},
		CategoryName: "Home Goods",
	})
	if !errors.Is(err, ErrCategoryInvalidInput) {
		t.Fatalf("CreateProduct() error = %v, want %v", err, ErrCategoryInvalidInput)
	}
	if repo.calls != 0 {
		t.Fatalf("CreateProduct() repository calls = %d, want 0", repo.calls)
	}
}

func TestCreateProductRejectsUnknownStatus(t *testing.T) {
	repo := &createProductRepositoryStub{}
	service := NewService(repo)

	_, err := service.CreateProduct(context.Background(), CreateProductInput{
		ProductInput: ProductInput{
			CategoryID: 17,
			Name:       "Desk Lamp",
			Slug:       "desk-lamp",
			SKU:        "DL-1",
			PriceMinor: 1250,
			Currency:   "BDT",
		},
		Status: "pending",
	})
	if !errors.Is(err, ErrInvalidInput) {
		t.Fatalf("CreateProduct() error = %v, want %v", err, ErrInvalidInput)
	}
	if repo.calls != 0 {
		t.Fatalf("CreateProduct() repository calls = %d, want 0", repo.calls)
	}
}

func TestCreateProductWithExistingCategory(t *testing.T) {
	repo := &createProductRepositoryStub{}
	service := NewService(repo)

	_, err := service.CreateProduct(context.Background(), CreateProductInput{
		ProductInput: ProductInput{
			CategoryID: 17,
			Name:       "Desk Lamp",
			Slug:       "desk-lamp",
			SKU:        "DL-1",
			PriceMinor: 1250,
			Currency:   "BDT",
		},
	})
	if err != nil {
		t.Fatalf("CreateProduct() error = %v", err)
	}

	if repo.calls != 1 || repo.input.CategoryID != 17 {
		t.Fatalf(
			"existing category call = (%d calls, category ID %d), want (1, 17)",
			repo.calls,
			repo.input.CategoryID,
		)
	}
	if repo.input.Status != "draft" {
		t.Errorf("default Status = %q, want draft", repo.input.Status)
	}
	if repo.input.CategoryName != "" || repo.input.CategorySlug != "" {
		t.Errorf(
			"inline category fields = (%q, %q), want empty",
			repo.input.CategoryName,
			repo.input.CategorySlug,
		)
	}
}

func TestSetProductStatus(t *testing.T) {
	for _, status := range []string{"draft", "active", "archived"} {
		t.Run(status, func(t *testing.T) {
			repo := &createProductRepositoryStub{}
			if err := NewService(repo).SetProductStatus(context.Background(), 17, status); err != nil {
				t.Fatalf("SetProductStatus() error = %v", err)
			}
			if repo.statusCallCount != 1 || repo.statusID != 17 || repo.status != status {
				t.Fatalf(
					"repository status update = (%d calls, id %d, status %q)",
					repo.statusCallCount,
					repo.statusID,
					repo.status,
				)
			}
		})
	}
}

func TestSetProductStatusRejectsInvalidStatus(t *testing.T) {
	repo := &createProductRepositoryStub{}
	err := NewService(repo).SetProductStatus(context.Background(), 17, "deleted")
	if !errors.Is(err, ErrInvalidInput) {
		t.Fatalf("SetProductStatus() error = %v, want %v", err, ErrInvalidInput)
	}
	if repo.statusCallCount != 0 {
		t.Fatalf("SetProductStatus() repository calls = %d, want 0", repo.statusCallCount)
	}
}
