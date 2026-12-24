package auth

import (
	"context"
	"errors"

	"github.com/iamsakibur/deal4u/internal/db"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgtype"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Store struct {
	pool    *pgxpool.Pool
	queries *db.Queries
}

func NewStore(pool *pgxpool.Pool, queries *db.Queries) *Store {
	return &Store{pool: pool, queries: queries}
}

func (s *Store) CreateUser(ctx context.Context, name string, email string, paswordHash string) (User, error) {
	row, err := s.queries.CreateUser(ctx, db.CreateUserParams{
		Name:         name,
		Email:        email,
		PasswordHash: paswordHash,
	})
	if err != nil {
		var pgErr *pgconn.PgError
		if errors.As(err, &pgErr) && pgErr.Code == "23505" {
			return User{}, ErrEmailAlreadyExists
		}
		return User{}, err
	}
	return User{
		ID:           row.ID,
		Name:         row.Name,
		Email:        row.Email,
		PasswordHash: row.PasswordHash,
		Role:         row.Role,
		IsActive:     row.IsActive,
		CreatedAt:    row.CreatedAt,
	}, nil
}

func (s *Store) GetUserByEmail(ctx context.Context, email string) (User, error) {
	row, err := s.queries.GetUserByEmail(ctx, email)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return User{}, ErrUserNotFound
		}
		return User{}, err
	}
	return User{
		ID:           row.ID,
		Name:         row.Name,
		Email:        row.Email,
		PasswordHash: row.PasswordHash,
		Role:         row.Role,
		IsActive:     row.IsActive,
		CreatedAt:    row.CreatedAt,
	}, nil
}

func (s *Store) CreateSession(ctx context.Context, userID int64, tokenHash []byte, expiresAt pgtype.Timestamptz) error {
	return s.queries.CreateSession(ctx, db.CreateSessionParams{
		UserID:    userID,
		TokenHash: tokenHash,
		ExpiresAt: expiresAt,
	})
}

func (s *Store) GetSessionUser(ctx context.Context, tokenHash []byte) (User, error) {
	row, err := s.queries.GetSessionUser(ctx, tokenHash)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return User{}, ErrUnauthenticated
		}
		return User{}, err
	}
	return User{
		ID:       row.ID,
		Name:     row.Name,
		Email:    row.Email,
		Role:     row.Role,
		IsActive: row.IsActive,
	}, nil
}

func (s *Store) DeleteSession(ctx context.Context, tokenHash []byte) error {
	return s.queries.DeleteSession(ctx, tokenHash)
}

func (s *Store) AdminListCustomers(ctx context.Context, filter AdminCustomerFilter) ([]AdminCustomer, error) {
	rows, err := s.pool.Query(ctx, `
		SELECT u.id, u.name, u.email, u.is_active, u.created_at,
		       COUNT(o.id)::bigint AS order_count
		FROM users u
		LEFT JOIN orders o ON o.user_id = u.id
		WHERE u.role = 'customer'
		  AND ($1 = '' OR u.name ILIKE '%' || $1 || '%' OR u.email ILIKE '%' || $1 || '%')
		  AND ($2 = '' OR ($2 = 'active' AND u.is_active = TRUE) OR ($2 = 'inactive' AND u.is_active = FALSE))
		  AND ($3 = 0 OR u.id < $3)
		GROUP BY u.id
		ORDER BY u.id DESC
		LIMIT $4`, filter.Search, filter.Status, filter.CursorID, filter.Limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	items := make([]AdminCustomer, 0)
	for rows.Next() {
		var item AdminCustomer
		if err := rows.Scan(&item.ID, &item.Name, &item.Email, &item.IsActive, &item.CreatedAt, &item.OrderCount); err != nil {
			return nil, err
		}
		items = append(items, item)
	}
	return items, rows.Err()
}

func (s *Store) AdminGetCustomer(ctx context.Context, customerID int64) (AdminCustomer, error) {
	var item AdminCustomer
	err := s.pool.QueryRow(ctx, `
		SELECT u.id, u.name, u.email, u.is_active, u.created_at,
		       COUNT(o.id)::bigint AS order_count
		FROM users u
		LEFT JOIN orders o ON o.user_id = u.id
		WHERE u.id = $1 AND u.role = 'customer'
		GROUP BY u.id`, customerID).Scan(
		&item.ID, &item.Name, &item.Email, &item.IsActive, &item.CreatedAt, &item.OrderCount,
	)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return AdminCustomer{}, ErrCustomerNotFound
		}
		return AdminCustomer{}, err
	}
	return item, nil
}

func (s *Store) SetCustomerActive(ctx context.Context, customerID int64, isActive bool) error {
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer func() { _ = tx.Rollback(context.Background()) }()

	result, err := tx.Exec(ctx, `
		UPDATE users SET is_active = $2, updated_at = NOW()
		WHERE id = $1 AND role = 'customer'`, customerID, isActive)
	if err != nil {
		return err
	}
	if result.RowsAffected() == 0 {
		return ErrCustomerNotFound
	}

	// Revoke existing sessions when an account is deactivated. This prevents
	// old sessions from becoming valid again if the account is reactivated.
	if !isActive {
		if _, err := tx.Exec(ctx, `DELETE FROM sessions WHERE user_id = $1`, customerID); err != nil {
			return err
		}
	}

	return tx.Commit(ctx)
}

var _ authRepository = (*Store)(nil)
