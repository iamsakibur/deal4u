package payment

import (
	"context"
	"errors"
	"fmt"
	"strings"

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

func (s *Store) CreateAttempt(
	ctx context.Context,
	userID int64,
	orderID int64,
	transactionID string,
) (OrderForPayment, Payment, bool, error) {
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return OrderForPayment{}, Payment{}, false, err
	}
	defer func() {
		_ = tx.Rollback(ctx)
	}()

	q := db.New(tx)

	order, err := q.GetOrderForPayment(
		ctx,
		db.GetOrderForPaymentParams{
			OrderID: orderID,
			UserID:  userID,
		},
	)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return OrderForPayment{}, Payment{}, false, ErrOrderNotFound
		}

		return OrderForPayment{}, Payment{}, false, err
	}

	if order.PaymentMethod != "online" ||
		order.Status != "pending_payment" ||
		order.PaymentStatus != "pending" {
		return OrderForPayment{}, Payment{}, false, ErrOrderNotPayable
	}

	if order.Currency != "BDT" {
		return OrderForPayment{}, Payment{}, false, ErrUnsupportedCurrency
	}

	if order.TotalMinor < 1000 || order.TotalMinor > 50000000 {
		return OrderForPayment{}, Payment{}, false, ErrInvalidPaymentAmount
	}

	items, err := q.GetOrderItemsForPayment(ctx, orderID)
	if err != nil {
		return OrderForPayment{}, Payment{}, false, err
	}

	openPayment, err := q.GetOpenPaymentForOrder(ctx, orderID)
	if err == nil {
		payment := Payment{
			ID:            openPayment.ID,
			OrderID:       openPayment.OrderID,
			TransactionID: openPayment.TransactionID,
			SessionKey:    openPayment.SessionKey,
			GatewayURL:    openPayment.GatewayUrl,
			AmountMinor:   openPayment.AmountMinor,
			Currency:      openPayment.Currency,
			Status:        openPayment.Status,
			ExpiresAt:     openPayment.ExpiresAt.Time,
		}

		if err := tx.Commit(ctx); err != nil {
			return OrderForPayment{}, Payment{}, false, err
		}

		return buildOrderForPayment(order, items), payment, true, nil
	}

	if !errors.Is(err, pgx.ErrNoRows) {
		return OrderForPayment{}, Payment{}, false, err
	}

	created, err := q.CreatePaymentAttempt(
		ctx,
		db.CreatePaymentAttemptParams{
			OrderID:       orderID,
			TransactionID: transactionID,
			AmountMinor:   order.TotalMinor,
			Currency:      order.Currency,
		},
	)
	if err != nil {
		return OrderForPayment{}, Payment{}, false, err
	}

	if err := tx.Commit(ctx); err != nil {
		return OrderForPayment{}, Payment{}, false, err
	}

	payment := Payment{
		ID:            created.ID,
		OrderID:       created.OrderID,
		TransactionID: created.TransactionID,
		SessionKey:    created.SessionKey,
		GatewayURL:    created.GatewayUrl,
		AmountMinor:   created.AmountMinor,
		Currency:      created.Currency,
		Status:        created.Status,
		ExpiresAt:     created.ExpiresAt.Time,
	}

	return buildOrderForPayment(order, items), payment, false, nil
}

func (s *Store) SaveSession(
	ctx context.Context,
	paymentID int64,
	session GatewaySession,
) error {
	rowsAffected, err := s.queries.UpdatePaymentSession(
		ctx,
		db.UpdatePaymentSessionParams{
			PaymentID:  paymentID,
			SessionKey: session.SessionKey,
			GatewayUrl: session.GatewayURL,
		},
	)
	if err != nil {
		return err
	}

	if rowsAffected != 1 {
		return ErrPaymentStateChanged
	}

	return nil
}

func (s *Store) FailInitiation(
	ctx context.Context,
	paymentID int64,
) error {
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer func() {
		_ = tx.Rollback(ctx)
	}()

	q := db.New(tx)

	rowsAffected, err := q.MarkPaymentInitiationFailed(ctx, paymentID)
	if err != nil {
		return err
	}

	if rowsAffected == 0 {
		return ErrPaymentStateChanged
	}

	orderID, err := q.GetPaymentOrderForFailure(ctx, paymentID)
	if err != nil {
		return err
	}

	if err := releaseOrderStock(ctx, q, orderID); err != nil {
		return err
	}

	return tx.Commit(ctx)
}

func (s *Store) CompletePayment(
	ctx context.Context,
	transactionID string,
	validation ValidationResult,
	amountMinor int64,
) error {
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer func() {
		_ = tx.Rollback(ctx)
	}()

	q := db.New(tx)

	payment, err := q.GetPaymentForValidation(ctx, transactionID)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return ErrPaymentStateChanged
		}

		return err
	}

	// Idempotency: repeated gateway notifications must not process
	// an already finalized payment again.
	if payment.Status == "paid" || payment.Status == "late_paid" {
		return tx.Commit(ctx)
	}

	if payment.AmountMinor != amountMinor ||
		payment.Currency != stringsUpper(validation.Currency) {
		return ErrPaymentStateChanged
	}

	params := db.MarkPaymentPaidParams{
		PaymentID:         payment.ID,
		ValidationID:      validation.ValidationID,
		BankTransactionID: validation.BankTransactionID,
		CardType:          validation.CardType,
	}

	// Expired payment must never automatically fulfil an order.
	// Its stock may already have been released.
	if payment.Status == "expired" {
		rowsAffected, err := q.MarkLatePaymentForReview(
			ctx,
			db.MarkLatePaymentForReviewParams{
				PaymentID:         payment.ID,
				ValidationID:      validation.ValidationID,
				BankTransactionID: validation.BankTransactionID,
				CardType:          validation.CardType,
			},
		)
		if err != nil {
			return err
		}

		if rowsAffected != 1 {
			return ErrPaymentStateChanged
		}

		return tx.Commit(ctx)
	}

	if payment.Status != "pending" && payment.Status != "review" {
		return ErrPaymentStateChanged
	}

	if validation.RiskLevel > 0 {
		rowsAffected, err := q.MarkPaymentForReview(
			ctx,
			db.MarkPaymentForReviewParams{
				PaymentID:         payment.ID,
				ValidationID:      validation.ValidationID,
				BankTransactionID: validation.BankTransactionID,
				CardType:          validation.CardType,
			},
		)
		if err != nil {
			return err
		}

		if rowsAffected != 1 {
			return ErrPaymentStateChanged
		}

		return tx.Commit(ctx)
	}

	rowsAffected, err := q.MarkPaymentPaid(ctx, params)
	if err != nil {
		return err
	}

	if rowsAffected != 1 {
		return ErrPaymentStateChanged
	}

	rowsAffected, err = q.MarkOrderPaid(ctx, payment.OrderID)
	if err != nil {
		return err
	}

	if rowsAffected != 1 {
		return ErrPaymentStateChanged
	}

	return tx.Commit(ctx)
}

func (s *Store) ExpirePayments(
	ctx context.Context,
	batchSize int32,
) (int, error) {
	if batchSize <= 0 {
		return 0, fmt.Errorf("payment expiry batch size must be positive")
	}

	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return 0, err
	}
	defer func() {
		_ = tx.Rollback(ctx)
	}()

	q := db.New(tx)

	expiredPayments, err := q.GetExpiredPayments(ctx, batchSize)
	if err != nil {
		return 0, err
	}

	expiredCount := 0

	for _, payment := range expiredPayments {
		rowsAffected, err := q.MarkPaymentExpired(ctx, payment.ID)
		if err != nil {
			return 0, err
		}

		if rowsAffected == 0 {
			continue
		}

		if err := releaseOrderStock(ctx, q, payment.OrderID); err != nil {
			return 0, err
		}

		expiredCount++
	}

	if err := tx.Commit(ctx); err != nil {
		return 0, err
	}

	return expiredCount, nil
}

func releaseOrderStock(
	ctx context.Context,
	q *db.Queries,
	orderID int64,
) error {
	// Restore stock only when this operation successfully cancels
	// the pending online order.
	rowsAffected, err := q.CancelOrderForPaymentFailure(ctx, orderID)
	if err != nil {
		return err
	}

	if rowsAffected == 0 {
		return nil
	}

	items, err := q.GetOrderItemsForStockRelease(ctx, orderID)
	if err != nil {
		return err
	}

	for _, item := range items {
		rowsAffected, err := q.RestoreProductStock(
			ctx,
			db.RestoreProductStockParams{
				ProductID: item.ProductID,
				Quantity:  item.Quantity,
			},
		)
		if err != nil {
			return err
		}

		if rowsAffected != 1 {
			return fmt.Errorf(
				"restore stock failed for product %d",
				item.ProductID,
			)
		}
	}

	return nil
}

func buildOrderForPayment(
	order db.GetOrderForPaymentRow,
	items []db.GetOrderItemsForPaymentRow,
) OrderForPayment {
	orderItems := make([]OrderItem, 0, len(items))

	for _, item := range items {
		orderItems = append(orderItems, OrderItem{
			ProductName: item.ProductName,
			Quantity:    item.Quantity,
		})
	}

	return OrderForPayment{
		ID:               order.ID,
		Currency:         order.Currency,
		TotalMinor:       order.TotalMinor,
		ShippingFullName: order.ShippingFullName,
		ShippingPhone:    order.ShippingPhone,
		ShippingAddress:  order.ShippingAddress,
		ShippingCity:     order.ShippingCity,
		CustomerName:     order.CustomerName,
		CustomerEmail:    order.CustomerEmail,
		Items:            orderItems,
	}
}

func stringsUpper(value string) string {
	return strings.ToUpper(strings.TrimSpace(value))
}

func (s *Store) AdminListPayments(ctx context.Context, filter AdminPaymentFilter) ([]AdminPayment, error) {
	rows, err := s.pool.Query(ctx, `
		SELECT p.id, p.order_id, o.user_id, u.name, u.email, p.provider,
		       p.transaction_id, p.amount_minor, p.currency, p.status,
		       p.validation_id, p.bank_transaction_id, p.card_type,
		       p.risk_level, p.created_at, p.paid_at
		FROM payments p
		JOIN orders o ON o.id = p.order_id
		JOIN users u ON u.id = o.user_id
		WHERE ($1 = '' OR p.status = $1)
		  AND ($2 = '' OR p.transaction_id ILIKE '%' || $2 || '%' OR p.order_id::text ILIKE '%' || $2 || '%' OR u.email ILIKE '%' || $2 || '%')
		  AND ($3 = 0 OR p.id < $3)
		ORDER BY p.id DESC
		LIMIT $4`, filter.Status, filter.Search, filter.CursorID, filter.Limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	items := make([]AdminPayment, 0)
	for rows.Next() {
		var item AdminPayment
		if err := rows.Scan(
			&item.ID, &item.OrderID, &item.CustomerID, &item.CustomerName,
			&item.CustomerEmail, &item.Provider, &item.TransactionID,
			&item.AmountMinor, &item.Currency, &item.Status, &item.ValidationID,
			&item.BankTransactionID, &item.CardType, &item.RiskLevel,
			&item.CreatedAt, &item.PaidAt,
		); err != nil {
			return nil, err
		}
		items = append(items, item)
	}
	return items, rows.Err()
}

var _ repository = (*Store)(nil)
