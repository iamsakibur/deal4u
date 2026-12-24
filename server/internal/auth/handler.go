package auth

import (
	"context"
	"errors"
	"log/slog"
	"net/http"
	"time"

	"github.com/iamsakibur/deal4u/internal/jsonx"
)

const sessionCookieName = "deal4u_session"

type authService interface {
	Register(ctx context.Context, name string, email string, password string) (User, error)
	Login(ctx context.Context, email string, password string) (User, string, time.Time, error)
	Authenticate(ctx context.Context, token string) (User, error)
	Logout(ctx context.Context, token string) error
}

type Handler struct {
	service      authService
	logger       *slog.Logger
	cookieSecure bool
}

type contextKey string

const userContextKey contextKey = "user"

func NewHandler(
	service authService,
	logger *slog.Logger,
	cookieSecure bool,
) *Handler {
	return &Handler{
		service:      service,
		logger:       logger,
		cookieSecure: cookieSecure,
	}
}

func RegisterRoutes(mux *http.ServeMux) {
	// This function is intentionally not used.
	// Routes are registered through Handler.RegisterRoutes.
}

func (h *Handler) RegisterRoutes(mux *http.ServeMux) {
	mux.HandleFunc("POST /api/v1/auth/register", h.register)
	mux.HandleFunc("POST /api/v1/auth/login", h.login)
	mux.HandleFunc("POST /api/v1/auth/logout", h.logout)

	mux.Handle(
		"GET /api/v1/me",
		h.RequireAuth(http.HandlerFunc(h.me)),
	)
}

func (h *Handler) register(w http.ResponseWriter, r *http.Request) {
	var input struct {
		Name     string `json:"name"`
		Email    string `json:"email"`
		Password string `json:"password"`
	}

	const maxBodySize = 1 << 20

	if err := jsonx.Read(w, r, &input, maxBodySize); err != nil {
		_ = jsonx.WriteError(
			w,
			http.StatusBadRequest,
			"invalid request body",
		)
		return
	}

	user, err := h.service.Register(
		r.Context(),
		input.Name,
		input.Email,
		input.Password,
	)
	if err != nil {
		switch {
		case errors.Is(err, ErrInvalidInput):
			_ = jsonx.WriteError(
				w,
				http.StatusBadRequest,
				"invalid registration details",
			)

		case errors.Is(err, ErrEmailAlreadyExists):
			_ = jsonx.WriteError(
				w,
				http.StatusConflict,
				"email already exists",
			)

		default:
			h.logger.ErrorContext(
				r.Context(),
				"failed to register user",
				"error", err,
			)
			_ = jsonx.WriteError(
				w,
				http.StatusInternalServerError,
				"failed to register user",
			)
		}
		return
	}

	_ = jsonx.Write(w, http.StatusCreated, user)
}

func (h *Handler) login(w http.ResponseWriter, r *http.Request) {
	var input struct {
		Email    string `json:"email"`
		Password string `json:"password"`
	}

	const maxBodySize = 1 << 20

	if err := jsonx.Read(w, r, &input, maxBodySize); err != nil {
		_ = jsonx.WriteError(
			w,
			http.StatusBadRequest,
			"invalid request body",
		)
		return
	}

	user, token, expiresAt, err := h.service.Login(
		r.Context(),
		input.Email,
		input.Password,
	)
	if err != nil {
		if errors.Is(err, ErrInvalidCredentials) {
			_ = jsonx.WriteError(
				w,
				http.StatusUnauthorized,
				"invalid email or password",
			)
			return
		}

		h.logger.ErrorContext(
			r.Context(),
			"login failed",
			"error", err,
		)
		_ = jsonx.WriteError(
			w,
			http.StatusInternalServerError,
			"internal server error",
		)
		return
	}

	h.setSessionCookie(w, token, expiresAt)
	_ = jsonx.Write(w, http.StatusOK, user)
}

func (h *Handler) logout(w http.ResponseWriter, r *http.Request) {
	cookie, err := r.Cookie(sessionCookieName)
	if err == nil {
		if err := h.service.Logout(r.Context(), cookie.Value); err != nil {
			h.logger.ErrorContext(
				r.Context(),
				"logout failed",
				"error", err,
			)
			_ = jsonx.WriteError(
				w,
				http.StatusInternalServerError,
				"internal server error",
			)
			return
		}
	}

	h.clearSessionCookie(w)
	w.WriteHeader(http.StatusNoContent)
}

func (h *Handler) me(w http.ResponseWriter, r *http.Request) {
	user, ok := UserFromContext(r.Context())
	if !ok {
		_ = jsonx.WriteError(
			w,
			http.StatusUnauthorized,
			"unauthenticated",
		)
		return
	}

	_ = jsonx.Write(w, http.StatusOK, user)
}

// RequireAuth authenticates the session cookie and adds the user
// to the request context.
func (h *Handler) RequireAuth(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		cookie, err := r.Cookie(sessionCookieName)
		if err != nil {
			h.clearSessionCookie(w)
			_ = jsonx.WriteError(
				w,
				http.StatusUnauthorized,
				"unauthenticated",
			)
			return
		}

		user, err := h.service.Authenticate(
			r.Context(),
			cookie.Value,
		)
		if err != nil {
			if errors.Is(err, ErrUnauthenticated) {
				h.clearSessionCookie(w)
				_ = jsonx.WriteError(
					w,
					http.StatusUnauthorized,
					"unauthenticated",
				)
				return
			}

			h.logger.ErrorContext(
				r.Context(),
				"authenticate request failed",
				"error", err,
			)
			_ = jsonx.WriteError(
				w,
				http.StatusInternalServerError,
				"internal server error",
			)
			return
		}

		ctx := context.WithValue(
			r.Context(),
			userContextKey,
			user,
		)

		next.ServeHTTP(w, r.WithContext(ctx))
	})
}

func (h *Handler) setSessionCookie(
	w http.ResponseWriter,
	token string,
	expiresAt time.Time,
) {
	http.SetCookie(w, &http.Cookie{
		Name:     sessionCookieName,
		Value:    token,
		Path:     "/",
		Expires:  expiresAt,
		MaxAge:   int(time.Until(expiresAt).Seconds()),
		HttpOnly: true,
		Secure:   h.cookieSecure,
		SameSite: http.SameSiteLaxMode,
	})
}

func (h *Handler) clearSessionCookie(w http.ResponseWriter) {
	http.SetCookie(w, &http.Cookie{
		Name:     sessionCookieName,
		Value:    "",
		Path:     "/",
		MaxAge:   -1,
		Expires:  time.Unix(0, 0),
		HttpOnly: true,
		Secure:   h.cookieSecure,
		SameSite: http.SameSiteLaxMode,
	})
}
