package auth

import (
	"context"
	"net/http"

	"github.com/iamsakibur/deal4u/internal/jsonx"
)

func UserFromContext(ctx context.Context) (User, bool) {
	user, ok := ctx.Value(userContextKey).(User)
	return user, ok
}

func (h *Handler) RequireAdmin(next http.Handler) http.Handler {
	return h.RequireAuth(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		user, ok := UserFromContext(r.Context())
		if !ok {
			jsonx.WriteError(w, http.StatusUnauthorized, "unauthenticated")
			return
		}

		if user.Role != "admin" {
			jsonx.WriteError(w, http.StatusForbidden, "admin access required")
			return
		}

		next.ServeHTTP(w, r)
	}))
}
