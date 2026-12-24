package auth

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"errors"
	"net/mail"
	"strings"
	"time"

	"github.com/jackc/pgx/v5/pgtype"
	"golang.org/x/crypto/bcrypt"
)

const sessionDuration = 7 * 24 * time.Hour

type authRepository interface {
	CreateUser(ctx context.Context, name string, email string, passwordHash string) (User, error)
	GetUserByEmail(ctx context.Context, email string) (User, error)

	CreateSession(
		ctx context.Context,
		userID int64,
		tokenHash []byte,
		expiresAt pgtype.Timestamptz,
	) error

	GetSessionUser(ctx context.Context, tokenHash []byte) (User, error)

	DeleteSession(ctx context.Context, tokenHash []byte) error
	AdminListCustomers(ctx context.Context, filter AdminCustomerFilter) ([]AdminCustomer, error)
	AdminGetCustomer(ctx context.Context, customerID int64) (AdminCustomer, error)
	SetCustomerActive(ctx context.Context, customerID int64, isActive bool) error
}

type Service struct {
	repo authRepository
}

func NewService(repo authRepository) *Service {
	return &Service{repo: repo}
}

func (s *Service) Register(ctx context.Context, name string, email string, password string) (User, error) {
	name = strings.TrimSpace(name)
	email = strings.ToLower(strings.TrimSpace(email))

	if name == "" || len(name) > 100 {
		return User{}, ErrInvalidInput
	}
	if len(password) < 8 || len(password) > 72 {
		return User{}, ErrInvalidInput
	}

	passwordHash, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if err != nil {
		return User{}, err
	}

	user, err := s.repo.CreateUser(ctx, name, email, string(passwordHash))
	if err != nil {
		return User{}, err
	}

	user.PasswordHash = ""
	return user, nil
}

func (s *Service) Login(ctx context.Context, email string, password string) (User, string, time.Time, error) {
	email = strings.ToLower(strings.TrimSpace(email))

	if !validEmail(email) || password == "" || len(password) > 72 {
		return User{}, "", time.Time{}, ErrInvalidCredentials
	}

	user, err := s.repo.GetUserByEmail(ctx, email)
	if err != nil {
		if errors.Is(err, ErrUserNotFound) {
			return User{}, "", time.Time{}, ErrInvalidCredentials
		}
		return User{}, "", time.Time{}, err
	}
	if !user.IsActive {
		return User{}, "", time.Time{}, ErrInvalidCredentials
	}

	if err := bcrypt.CompareHashAndPassword([]byte(user.PasswordHash), []byte(password)); err != nil {
		return User{}, "", time.Time{}, ErrInvalidCredentials
	}

	token, err := generateSessionToken()
	if err != nil {
		return User{}, "", time.Time{}, err
	}

	expiresAt := time.Now().UTC().Add(sessionDuration)

	if err := s.repo.CreateSession(ctx, user.ID, hashToken(token), pgtype.Timestamptz{
		Time:  expiresAt,
		Valid: true,
	}); err != nil {
		return User{}, "", time.Time{}, err
	}
	user.PasswordHash = ""
	return user, token, expiresAt, nil
}

func (s *Service) Authenticate(
	ctx context.Context,
	token string,
) (User, error) {
	if token == "" || len(token) > 100 {
		return User{}, ErrUnauthenticated
	}

	user, err := s.repo.GetSessionUser(
		ctx,
		hashToken(token),
	)
	if err != nil {
		return User{}, err
	}

	return user, nil
}

func (s *Service) Logout(
	ctx context.Context,
	token string,
) error {
	if token == "" || len(token) > 100 {
		return nil
	}

	return s.repo.DeleteSession(
		ctx,
		hashToken(token),
	)
}

func (s *Service) AdminListCustomers(ctx context.Context, filter AdminCustomerFilter) (AdminCustomerPage, error) {
	filter.Search = strings.TrimSpace(filter.Search)
	filter.Status = strings.TrimSpace(filter.Status)
	if filter.Limit < 1 || filter.Limit > 100 || filter.CursorID < 0 || len(filter.Search) > 100 {
		return AdminCustomerPage{}, ErrInvalidInput
	}
	if filter.Status != "" && filter.Status != "active" && filter.Status != "inactive" {
		return AdminCustomerPage{}, ErrInvalidInput
	}
	items, err := s.repo.AdminListCustomers(ctx, AdminCustomerFilter{
		Search: filter.Search, Status: filter.Status, CursorID: filter.CursorID, Limit: filter.Limit + 1,
	})
	if err != nil {
		return AdminCustomerPage{}, err
	}
	page := AdminCustomerPage{Items: items}
	if int32(len(items)) > filter.Limit {
		page.Items = items[:filter.Limit]
		page.NextCursor = page.Items[len(page.Items)-1].ID
	}
	if page.Items == nil {
		page.Items = []AdminCustomer{}
	}
	return page, nil
}

func (s *Service) AdminGetCustomer(ctx context.Context, customerID int64) (AdminCustomer, error) {
	if customerID <= 0 {
		return AdminCustomer{}, ErrInvalidInput
	}
	return s.repo.AdminGetCustomer(ctx, customerID)
}

func (s *Service) SetCustomerActive(ctx context.Context, customerID int64, isActive bool) error {
	if customerID <= 0 {
		return ErrInvalidInput
	}
	return s.repo.SetCustomerActive(ctx, customerID, isActive)
}

func validEmail(email string) bool {
	if len(email) == 0 || len(email) > 254 {
		return false
	}
	address, err := mail.ParseAddress(email)
	return err == nil && address.Address == email
}

func generateSessionToken() (string, error) {
	randomBytes := make([]byte, 32)

	if _, err := rand.Read(randomBytes); err != nil {
		return "", err
	}
	return base64.URLEncoding.EncodeToString(randomBytes), nil
}

func hashToken(token string) []byte {
	hash := sha256.Sum256([]byte(token))
	return hash[:]
}
