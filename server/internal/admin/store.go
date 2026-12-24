package admin

import (
	"context"

	"github.com/jackc/pgx/v5/pgxpool"
)

type Store struct {
	pool *pgxpool.Pool
}

func NewStore(pool *pgxpool.Pool) *Store {
	return &Store{pool: pool}
}

func (s *Store) DashboardOverview(ctx context.Context, lowStockThreshold int32) (Overview, error) {
	var overview Overview
	err := s.pool.QueryRow(ctx, `
		SELECT
			(SELECT COUNT(*) FROM products WHERE status <> 'archived'),
			(SELECT COUNT(*) FROM orders),
			(SELECT COUNT(*) FROM users WHERE role = 'customer'),
			(SELECT COUNT(*) FROM orders WHERE status IN ('pending_payment', 'placed', 'processing', 'shipped')),
			COALESCE((SELECT SUM(total_minor)::bigint FROM orders WHERE payment_status = 'paid' AND currency = 'BDT'), 0),
			(SELECT COUNT(*) FROM products WHERE status = 'active' AND stock_quantity <= $1),
			'BDT'`, lowStockThreshold).Scan(
		&overview.ProductCount,
		&overview.OrderCount,
		&overview.CustomerCount,
		&overview.PendingOrderCount,
		&overview.RevenueMinor,
		&overview.LowStockCount,
		&overview.Currency,
	)
	return overview, err
}
