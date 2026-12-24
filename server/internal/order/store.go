package order

import (
	"context"
	"errors"
	"math"

	"github.com/iamsakibur/deal4u/internal/db"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Store struct {
	pool    *pgxpool.Pool
	queries *db.Queries
}

func NewStore(pool *pgxpool.Pool, queries *db.Queries) *Store {
	return &Store{
		pool:    pool,
		queries: queries,
	}
}

func (s *Store) CreateOrder(
	ctx context.Context,
	userID int64,
	input CreateOrderInput,
) (Order, error) {
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return Order{}, err
	}
	defer func() {
		_ = tx.Rollback(context.Background())
	}()

	q := s.queries.WithTx(tx)

	productIDs := make([]int64, 0, len(input.Items))
	for _, item := range input.Items {
		productIDs = append(productIDs, item.ProductID)
	}

	rows, err := q.GetOrderProductsForUpdate(ctx, productIDs)
	if err != nil {
		return Order{}, err
	}

	if len(rows) != len(input.Items) {
		return Order{}, ErrProductUnavailable
	}

	products := make(map[int64]db.GetOrderProductsForUpdateRow, len(rows))

	for _, row := range rows {
		products[row.ID] = row
	}

	var (
		currency string
		total    int64
		items    = make([]OrderItem, 0, len(input.Items))
	)

	for i, requested := range input.Items {
		product, exists := products[requested.ProductID]
		if !exists {
			return Order{}, ErrProductUnavailable
		}

		if product.StockQuantity < requested.Quantity {
			return Order{}, ErrInsufficientStock
		}

		if i == 0 {
			currency = product.Currency
		} else if currency != product.Currency {
			return Order{}, ErrMixedCurrency
		}

		quantity := int64(requested.Quantity)

		if product.PriceMinor > math.MaxInt64/quantity {
			return Order{}, ErrInvalidInput
		}

		lineTotal := product.PriceMinor * quantity

		if total > math.MaxInt64-lineTotal {
			return Order{}, ErrInvalidInput
		}

		total += lineTotal

		items = append(items, OrderItem{
			ProductID:      product.ID,
			ProductName:    product.Name,
			UnitPriceMinor: product.PriceMinor,
			Currency:       product.Currency,
			Quantity:       requested.Quantity,
			LineTotalMinor: lineTotal,
		})
	}

	for _, item := range input.Items {
		affected, err := q.ReserveProductStock(
			ctx,
			db.ReserveProductStockParams{
				ProductID: item.ProductID,
				Quantity:  item.Quantity,
			},
		)
		if err != nil {
			return Order{}, err
		}

		if affected != 1 {
			return Order{}, ErrInsufficientStock
		}
	}

	status := "placed"
	if input.PaymentMethod == PaymentMethodOnline {
		status = "pending_payment"
	}

	created, err := q.CreateOrder(ctx, db.CreateOrderParams{
		UserID:           userID,
		Status:           status,
		PaymentMethod:    string(input.PaymentMethod),
		PaymentStatus:    "pending",
		Currency:         currency,
		TotalMinor:       total,
		ShippingFullName: input.ShippingAddress.FullName,
		ShippingPhone:    input.ShippingAddress.Phone,
		ShippingAddress:  input.ShippingAddress.Address,
		ShippingCity:     input.ShippingAddress.City,
	})
	if err != nil {
		return Order{}, err
	}

	for _, item := range items {
		err := q.CreateOrderItem(ctx, db.CreateOrderItemParams{
			OrderID:        created.ID,
			ProductID:      item.ProductID,
			ProductName:    item.ProductName,
			UnitPriceMinor: item.UnitPriceMinor,
			Currency:       item.Currency,
			Quantity:       item.Quantity,
			LineTotalMinor: item.LineTotalMinor,
		})
		if err != nil {
			return Order{}, err
		}
	}

	if err := tx.Commit(ctx); err != nil {
		return Order{}, err
	}

	return Order{
		ID:            created.ID,
		Status:        created.Status,
		PaymentMethod: PaymentMethod(created.PaymentMethod),
		PaymentStatus: created.PaymentStatus,
		Currency:      created.Currency,
		TotalMinor:    created.TotalMinor,
		ShippingAddress: ShippingAddress{
			FullName: created.ShippingFullName,
			Phone:    created.ShippingPhone,
			Address:  created.ShippingAddress,
			City:     created.ShippingCity,
		},
		Items:     items,
		CreatedAt: created.CreatedAt.Time,
	}, nil
}
func (s *Store) AdminListOrders(ctx context.Context, filter AdminOrderFilter) ([]AdminOrder, error) {
	rows, err := s.pool.Query(ctx, `
		SELECT o.id, o.user_id, u.name, u.email, o.status, o.payment_method,
		       o.payment_status, o.currency, o.total_minor,
		       o.shipping_full_name, o.shipping_phone, o.shipping_address,
		       o.shipping_city, o.created_at, o.updated_at
		FROM orders o
		JOIN users u ON u.id = o.user_id
		WHERE ($1 = '' OR o.status = $1)
		  AND ($2 = '' OR o.payment_status = $2)
		  AND ($3 = 0 OR o.user_id = $3)
		  AND ($4 = '' OR o.id::text ILIKE '%' || $4 || '%' OR u.name ILIKE '%' || $4 || '%' OR u.email ILIKE '%' || $4 || '%')
		  AND ($5 = 0 OR o.id < $5)
		ORDER BY o.id DESC
		LIMIT $6`,
		filter.Status, filter.PaymentStatus, filter.CustomerID, filter.Search, filter.CursorID, filter.Limit,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	items := make([]AdminOrder, 0)
	for rows.Next() {
		item, err := scanAdminOrder(rows)
		if err != nil {
			return nil, err
		}
		items = append(items, item)
	}
	return items, rows.Err()
}

func (s *Store) AdminGetOrder(ctx context.Context, id int64) (AdminOrder, error) {
	row := s.pool.QueryRow(ctx, `
		SELECT o.id, o.user_id, u.name, u.email, o.status, o.payment_method,
		       o.payment_status, o.currency, o.total_minor,
		       o.shipping_full_name, o.shipping_phone, o.shipping_address,
		       o.shipping_city, o.created_at, o.updated_at
		FROM orders o
		JOIN users u ON u.id = o.user_id
		WHERE o.id = $1`, id)
	item, err := scanAdminOrder(row)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return AdminOrder{}, ErrNotFound
		}
		return AdminOrder{}, err
	}

	rows, err := s.pool.Query(ctx, `
		SELECT product_id, product_name, unit_price_minor, currency,
		       quantity, line_total_minor
		FROM order_items
		WHERE order_id = $1
		ORDER BY id`, id)
	if err != nil {
		return AdminOrder{}, err
	}
	defer rows.Close()
	item.Items = make([]OrderItem, 0)
	for rows.Next() {
		var orderItem OrderItem
		if err := rows.Scan(
			&orderItem.ProductID, &orderItem.ProductName, &orderItem.UnitPriceMinor,
			&orderItem.Currency, &orderItem.Quantity, &orderItem.LineTotalMinor,
		); err != nil {
			return AdminOrder{}, err
		}
		item.Items = append(item.Items, orderItem)
	}
	if err := rows.Err(); err != nil {
		return AdminOrder{}, err
	}
	return item, nil
}

func (s *Store) AdminUpdateOrderStatus(ctx context.Context, id int64, expectedStatus, expectedPaymentStatus, status string) error {
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer func() { _ = tx.Rollback(context.Background()) }()

	var currentStatus, paymentMethod, paymentStatus string
	if err := tx.QueryRow(ctx, `
		SELECT status, payment_method, payment_status
		FROM orders WHERE id = $1 FOR UPDATE`, id,
	).Scan(&currentStatus, &paymentMethod, &paymentStatus); err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return ErrNotFound
		}
		return err
	}
	if currentStatus != expectedStatus || paymentStatus != expectedPaymentStatus {
		return ErrStateChanged
	}

	if status == "cancelled" {
		if paymentStatus == "paid" || paymentStatus == "refunded" {
			return ErrCannotCancelPaid
		}
		if paymentMethod == "online" {
			var blockingPayment bool
			if err := tx.QueryRow(ctx, `
				SELECT EXISTS(
					SELECT 1 FROM payments
					WHERE order_id = $1 AND status IN ('paid', 'review', 'late_paid')
				)`, id).Scan(&blockingPayment); err != nil {
				return err
			}
			if blockingPayment {
				return ErrCannotCancelPaid
			}
			if _, err := tx.Exec(ctx, `
				UPDATE payments SET status = 'cancelled', updated_at = NOW()
				WHERE order_id = $1 AND status IN ('initiating', 'pending')`, id); err != nil {
				return err
			}
		}

		rows, err := tx.Query(ctx, `SELECT product_id, quantity FROM order_items WHERE order_id = $1`, id)
		if err != nil {
			return err
		}
		type stockItem struct {
			productID int64
			quantity  int32
		}
		stockItems := make([]stockItem, 0)
		for rows.Next() {
			var item stockItem
			if err := rows.Scan(&item.productID, &item.quantity); err != nil {
				rows.Close()
				return err
			}
			stockItems = append(stockItems, item)
		}
		if err := rows.Err(); err != nil {
			rows.Close()
			return err
		}
		rows.Close()
		for _, item := range stockItems {
			if _, err := tx.Exec(ctx, `
				UPDATE products SET stock_quantity = stock_quantity + $2, updated_at = NOW()
				WHERE id = $1`, item.productID, item.quantity); err != nil {
				return err
			}
		}
	}

	newPaymentStatus := paymentStatus
	if status == "delivered" && paymentMethod == "cod" {
		newPaymentStatus = "paid"
	}
	if status == "cancelled" && paymentMethod == "online" {
		newPaymentStatus = "failed"
	}
	result, err := tx.Exec(ctx, `
		UPDATE orders
		SET status = $2, payment_status = $3, updated_at = NOW()
		WHERE id = $1 AND status = $4 AND payment_status = $5`,
		id, status, newPaymentStatus, expectedStatus, expectedPaymentStatus,
	)
	if err != nil {
		return err
	}
	if result.RowsAffected() != 1 {
		return ErrStateChanged
	}
	return tx.Commit(ctx)
}

type adminOrderScanner interface{ Scan(dest ...any) error }

func scanAdminOrder(row adminOrderScanner) (AdminOrder, error) {
	var item AdminOrder
	err := row.Scan(
		&item.ID, &item.CustomerID, &item.CustomerName, &item.CustomerEmail,
		&item.Status, &item.PaymentMethod, &item.PaymentStatus, &item.Currency,
		&item.TotalMinor, &item.ShippingAddress.FullName, &item.ShippingAddress.Phone,
		&item.ShippingAddress.Address, &item.ShippingAddress.City,
		&item.CreatedAt, &item.UpdatedAt,
	)
	return item, err
}

var _ orderRepository = (*Store)(nil)
