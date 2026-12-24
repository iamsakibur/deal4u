package product

import (
	"encoding/json"
	"testing"

	"github.com/iamsakibur/deal4u/internal/db"
)

func TestListProductMapsStockQuantityToAvailabilityJSON(t *testing.T) {
	tests := []struct {
		name          string
		stockQuantity int32
		wantInStock   bool
	}{
		{name: "available", stockQuantity: 4, wantInStock: true},
		{name: "empty", stockQuantity: 0, wantInStock: false},
	}

	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			got := productFromListRow(db.ListProductsRow{
				ID:            42,
				Name:          "Desk Lamp",
				Slug:          "desk-lamp",
				StockQuantity: test.stockQuantity,
			})
			if got.InStock != test.wantInStock {
				t.Fatalf("InStock = %t, want %t", got.InStock, test.wantInStock)
			}

			encoded, err := json.Marshal(got)
			if err != nil {
				t.Fatalf("json.Marshal() error = %v", err)
			}
			var response map[string]any
			if err := json.Unmarshal(encoded, &response); err != nil {
				t.Fatalf("json.Unmarshal() error = %v", err)
			}
			if response["in_stock"] != test.wantInStock {
				t.Fatalf("JSON in_stock = %v, want %t", response["in_stock"], test.wantInStock)
			}
			if _, exposed := response["stock_quantity"]; exposed {
				t.Fatal("JSON response must not expose internal stock_quantity")
			}
		})
	}
}
