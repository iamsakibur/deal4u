package product

import (
	"context"
	"errors"

	"github.com/iamsakibur/deal4u/internal/db"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Store struct {
	pool    *pgxpool.Pool
	queries *db.Queries
}

func NewStore(pool *pgxpool.Pool, queries *db.Queries) *Store {
	return &Store{pool: pool, queries: queries}
}

func (s *Store) List(ctx context.Context, categorySlug string, cursorID int64, pageSize int32) ([]Product, error) {
	rows, err := s.queries.ListProducts(ctx, db.ListProductsParams{
		CategorySlug: categorySlug,
		CursorID:     cursorID,
		PageSize:     pageSize,
	})
	if err != nil {
		return nil, err
	}

	products := make([]Product, 0, len(rows))
	for _, row := range rows {
		products = append(products, productFromListRow(row))
	}
	return products, nil
}

func (s *Store) GetBySlug(ctx context.Context, slug string) (Product, error) {
	row, err := s.queries.GetProductBySlug(ctx, slug)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return Product{}, ErrNotFound
		}
		return Product{}, err
	}
	return withStockAvailability(Product{
		ID: row.ID, CategoryID: row.CategoryID, Name: row.Name, Slug: row.Slug,
		Description: row.Description, PriceMinor: row.PriceMinor, Currency: row.Currency,
		ImageURL: row.ImageUrl, StockQuantity: row.StockQuantity, CreatedAt: row.CreatedAt,
	}), nil
}

func withStockAvailability(item Product) Product {
	item.InStock = item.StockQuantity > 0
	return item
}

func productFromListRow(row db.ListProductsRow) Product {
	return withStockAvailability(Product{
		ID:            row.ID,
		CategoryID:    row.CategoryID,
		Name:          row.Name,
		Slug:          row.Slug,
		Description:   row.Description,
		PriceMinor:    row.PriceMinor,
		Currency:      row.Currency,
		ImageURL:      row.ImageUrl,
		StockQuantity: row.StockQuantity,
		CreatedAt:     row.CreatedAt,
	})
}

func (s *Store) ListCategories(ctx context.Context) ([]Category, error) {
	rows, err := s.queries.ListCategories(ctx)
	if err != nil {
		return nil, err
	}
	categories := make([]Category, 0, len(rows))
	for _, row := range rows {
		categories = append(categories, Category{ID: row.ID, Name: row.Name, Slug: row.Slug})
	}
	return categories, nil
}

func (s *Store) AdminListProducts(ctx context.Context, filter AdminProductFilter) ([]AdminProduct, error) {
	rows, err := s.pool.Query(ctx, `
		SELECT id, category_id, name, slug, sku, description, price_minor,
		       currency, image_url, stock_quantity, status, created_at, updated_at
		FROM products
		WHERE ($1 = '' OR name ILIKE '%' || $1 || '%' OR sku ILIKE '%' || $1 || '%' OR slug ILIKE '%' || $1 || '%')
		  AND ($2 = 0 OR category_id = $2)
		  AND ($3 = '' OR status = $3)
		  AND ($4 = 0 OR id < $4)
		ORDER BY id DESC
		LIMIT $5`,
		filter.Search, filter.CategoryID, filter.Status, filter.CursorID, filter.Limit,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	items := make([]AdminProduct, 0)
	for rows.Next() {
		item, err := scanAdminProduct(rows)
		if err != nil {
			return nil, err
		}
		items = append(items, item)
	}
	return items, rows.Err()
}

func (s *Store) CreateProduct(ctx context.Context, input CreateProductInput) (AdminProduct, error) {
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return AdminProduct{}, err
	}
	defer func() { _ = tx.Rollback(context.Background()) }()

	queries := s.queries.WithTx(tx)
	if input.CategoryName != "" || input.CategorySlug != "" {
		category, err := queries.CreateCategory(ctx, db.CreateCategoryParams{
			Name: input.CategoryName,
			Slug: input.CategorySlug,
		})
		if err != nil {
			if isUniqueViolation(err) {
				return AdminProduct{}, ErrCategoryConflict
			}
			return AdminProduct{}, err
		}
		input.CategoryID = category.ID
	}

	row := tx.QueryRow(ctx, `
		INSERT INTO products (
			category_id, name, slug, sku, description, price_minor,
			currency, image_url, stock_quantity, status
		)
		SELECT $1, $2, $3, $4, $5, $6, $7, $8, $9, $10
		FROM categories
		WHERE id = $1 AND is_active = TRUE
		RETURNING id, category_id, name, slug, sku, description, price_minor,
		          currency, image_url, stock_quantity, status, created_at, updated_at`,
		input.CategoryID, input.Name, input.Slug, input.SKU, input.Description,
		input.PriceMinor, input.Currency, input.ImageURL, input.Stock, input.Status,
	)
	item, err := scanAdminProduct(row)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return AdminProduct{}, ErrCategoryNotFound
		}
		if isUniqueViolation(err) {
			return AdminProduct{}, ErrConflict
		}
		return AdminProduct{}, err
	}
	if err := tx.Commit(ctx); err != nil {
		return AdminProduct{}, err
	}
	return item, nil
}

func (s *Store) UpdateProduct(ctx context.Context, id int64, input ProductInput) (AdminProduct, error) {
	row := s.pool.QueryRow(ctx, `
		UPDATE products AS p
		SET category_id = $2, name = $3, slug = $4, sku = $5,
		    description = $6, price_minor = $7, currency = $8,
		    image_url = $9, updated_at = NOW()
		WHERE p.id = $1
		  AND EXISTS (SELECT 1 FROM categories c WHERE c.id = $2 AND c.is_active = TRUE)
		RETURNING p.id, p.category_id, p.name, p.slug, p.sku, p.description,
		          p.price_minor, p.currency, p.image_url, p.stock_quantity,
		          p.status, p.created_at, p.updated_at`,
		id, input.CategoryID, input.Name, input.Slug, input.SKU, input.Description,
		input.PriceMinor, input.Currency, input.ImageURL,
	)
	item, err := scanAdminProduct(row)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			var exists bool
			if checkErr := s.pool.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM products WHERE id = $1)`, id).Scan(&exists); checkErr != nil {
				return AdminProduct{}, checkErr
			}
			if !exists {
				return AdminProduct{}, ErrNotFound
			}
			return AdminProduct{}, ErrCategoryNotFound
		}
		if isUniqueViolation(err) {
			return AdminProduct{}, ErrConflict
		}
		return AdminProduct{}, err
	}
	return item, nil
}

func (s *Store) SetProductStatus(ctx context.Context, id int64, status string) error {
	tag, err := s.pool.Exec(ctx, `
		UPDATE products
		SET status = $2, updated_at = NOW()
		WHERE id = $1
		  AND ($2 <> 'active' OR EXISTS (
		      SELECT 1 FROM categories c WHERE c.id = products.category_id AND c.is_active = TRUE
		  ))`, id, status)
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 1 {
		return nil
	}
	var exists bool
	if err := s.pool.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM products WHERE id = $1)`, id).Scan(&exists); err != nil {
		return err
	}
	if !exists {
		return ErrNotFound
	}
	return ErrCategoryNotFound
}

func (s *Store) AdjustStock(ctx context.Context, productID, adminID int64, change int32, reason string) (AdminProduct, error) {
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return AdminProduct{}, err
	}
	defer func() { _ = tx.Rollback(context.Background()) }()

	var previous int32
	if err := tx.QueryRow(ctx, `SELECT stock_quantity FROM products WHERE id = $1 FOR UPDATE`, productID).Scan(&previous); err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return AdminProduct{}, ErrNotFound
		}
		return AdminProduct{}, err
	}
	updated := int64(previous) + int64(change)
	if updated < 0 || updated > int64(^uint32(0)>>1) {
		return AdminProduct{}, ErrInvalidInput
	}

	row := tx.QueryRow(ctx, `
		UPDATE products SET stock_quantity = $2, updated_at = NOW()
		WHERE id = $1
		RETURNING id, category_id, name, slug, sku, description, price_minor,
		          currency, image_url, stock_quantity, status, created_at, updated_at`,
		productID, int32(updated),
	)
	item, err := scanAdminProduct(row)
	if err != nil {
		return AdminProduct{}, err
	}
	_, err = tx.Exec(ctx, `
		INSERT INTO inventory_adjustments (
			product_id, admin_id, quantity_change, previous_quantity, new_quantity, reason
		) VALUES ($1, $2, $3, $4, $5, $6)`,
		productID, adminID, change, previous, int32(updated), reason,
	)
	if err != nil {
		return AdminProduct{}, err
	}
	if err := tx.Commit(ctx); err != nil {
		return AdminProduct{}, err
	}
	return item, nil
}

func (s *Store) ListLowStockProducts(ctx context.Context, threshold int32, limit int32) ([]LowStockProduct, error) {
	rows, err := s.pool.Query(ctx, `
		SELECT id, name, sku, stock_quantity, status
		FROM products
		WHERE status = 'active' AND stock_quantity <= $1
		ORDER BY stock_quantity ASC, id DESC
		LIMIT $2`, threshold, limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	items := make([]LowStockProduct, 0)
	for rows.Next() {
		var item LowStockProduct
		if err := rows.Scan(&item.ID, &item.Name, &item.SKU, &item.StockQuantity, &item.Status); err != nil {
			return nil, err
		}
		items = append(items, item)
	}
	return items, rows.Err()
}

func (s *Store) ListStockAdjustments(ctx context.Context, limit int32) ([]StockAdjustmentRecord, error) {
	rows, err := s.pool.Query(ctx, `
		SELECT ia.id, ia.product_id, p.name, ia.previous_quantity,
		       ia.quantity_change, ia.new_quantity, ia.reason, ia.created_at
		FROM inventory_adjustments ia
		JOIN products p ON p.id = ia.product_id
		ORDER BY ia.created_at DESC, ia.id DESC
		LIMIT $1`, limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	items := make([]StockAdjustmentRecord, 0)
	for rows.Next() {
		var item StockAdjustmentRecord
		if err := rows.Scan(
			&item.ID, &item.ProductID, &item.ProductName, &item.PreviousQuantity,
			&item.ChangeQuantity, &item.NewQuantity, &item.Reason, &item.CreatedAt,
		); err != nil {
			return nil, err
		}
		items = append(items, item)
	}
	return items, rows.Err()
}

func (s *Store) AdminListCategories(ctx context.Context) ([]AdminCategory, error) {
	rows, err := s.queries.AdminListCategories(ctx)
	if err != nil {
		return nil, err
	}
	items := make([]AdminCategory, 0, len(rows))
	for _, row := range rows {
		items = append(items, AdminCategory{
			ID: row.ID, Name: row.Name, Slug: row.Slug,
			IsActive: row.IsActive, CreatedAt: row.CreatedAt,
		})
	}
	return items, nil
}

func (s *Store) CreateCategory(ctx context.Context, input CategoryInput) (AdminCategory, error) {
	row, err := s.queries.CreateCategory(ctx, db.CreateCategoryParams{Name: input.Name, Slug: input.Slug})
	if err != nil {
		if isUniqueViolation(err) {
			return AdminCategory{}, ErrCategoryConflict
		}
		return AdminCategory{}, err
	}
	return AdminCategory{ID: row.ID, Name: row.Name, Slug: row.Slug, IsActive: row.IsActive, CreatedAt: row.CreatedAt}, nil
}

func (s *Store) UpdateCategory(ctx context.Context, id int64, input CategoryInput) (AdminCategory, error) {
	row, err := s.queries.UpdateCategory(ctx, db.UpdateCategoryParams{ID: id, Name: input.Name, Slug: input.Slug})
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return AdminCategory{}, ErrCategoryNotFound
		}
		if isUniqueViolation(err) {
			return AdminCategory{}, ErrCategoryConflict
		}
		return AdminCategory{}, err
	}
	return AdminCategory{ID: row.ID, Name: row.Name, Slug: row.Slug, IsActive: row.IsActive, CreatedAt: row.CreatedAt}, nil
}

func (s *Store) DeactivateCategory(ctx context.Context, id int64) error {
	affected, err := s.queries.DeactivateCategory(ctx, id)
	if err != nil {
		return err
	}
	if affected == 0 {
		return ErrCategoryNotFound
	}
	return nil
}

func (s *Store) SetCategoryActive(ctx context.Context, id int64, isActive bool) error {
	tag, err := s.pool.Exec(ctx, `
		UPDATE categories
		SET is_active = $2
		WHERE id = $1`, id, isActive)
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 0 {
		return ErrCategoryNotFound
	}
	return nil
}

type rowScanner interface {
	Scan(dest ...any) error
}

func scanAdminProduct(row rowScanner) (AdminProduct, error) {
	var item AdminProduct
	err := row.Scan(
		&item.ID, &item.CategoryID, &item.Name, &item.Slug, &item.SKU,
		&item.Description, &item.PriceMinor, &item.Currency, &item.ImageURL,
		&item.StockQuantity, &item.Status, &item.CreatedAt, &item.UpdatedAt,
	)
	return item, err
}

func isUniqueViolation(err error) bool {
	var pgErr *pgconn.PgError
	return errors.As(err, &pgErr) && pgErr.Code == "23505"
}

var _ productRepository = (*Store)(nil)
