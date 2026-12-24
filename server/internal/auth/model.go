package auth

import (
	"errors"

	"github.com/jackc/pgx/v5/pgtype"
)

var (
	ErrInvalidInput       = errors.New("invalid input")
	ErrEmailAlreadyExists = errors.New("email already exists")
	ErrInvalidCredentials = errors.New("invalid credentials")
	ErrUserNotFound       = errors.New("user not found")
	ErrUnauthenticated    = errors.New("unauthenticated")
	ErrCustomerNotFound   = errors.New("customer not found")
)

type User struct {
	ID           int64              `json:"id"`
	Name         string             `json:"name"`
	Email        string             `json:"email"`
	PasswordHash string             `json:"-"`
	Role         string             `json:"role"`
	IsActive     bool               `json:"is_active"`
	CreatedAt    pgtype.Timestamptz `json:"created_at,omitempty"`
}

type AdminCustomerFilter struct {
	Search   string
	Status   string
	CursorID int64
	Limit    int32
}

type AdminCustomerPage struct {
	Items      []AdminCustomer `json:"items"`
	NextCursor int64           `json:"next_cursor,omitempty"`
}

type AdminCustomer struct {
	ID         int64              `json:"id"`
	Name       string             `json:"name"`
	Email      string             `json:"email"`
	IsActive   bool               `json:"is_active"`
	OrderCount int64              `json:"order_count"`
	CreatedAt  pgtype.Timestamptz `json:"created_at"`
}
