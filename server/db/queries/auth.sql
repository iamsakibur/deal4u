-- name: CreateUser :one
INSERT INTO users (
    name,
    email,
    password_hash
)
VALUES (
    sqlc.arg(name),
    sqlc.arg(email),
    sqlc.arg(password_hash)
)
RETURNING
    id,
    name,
    email,
    password_hash,
    role,
    is_active,
    created_at;


-- name: GetUserByEmail :one
SELECT
    id,
    name,
    email,
    password_hash,
    role,
    is_active,
    created_at
FROM users
WHERE email = sqlc.arg(email)
LIMIT 1;


-- name: CreateSession :exec
INSERT INTO sessions (
    user_id,
    token_hash,
    expires_at
)
VALUES (
    sqlc.arg(user_id),
    sqlc.arg(token_hash),
    sqlc.arg(expires_at)
);


-- name: GetSessionUser :one
SELECT
    u.id,
    u.name,
    u.email,
    u.role,
    u.is_active
FROM sessions AS s
INNER JOIN users AS u
    ON u.id = s.user_id
WHERE
    s.token_hash = sqlc.arg(token_hash)
    AND s.expires_at > NOW()
    AND u.is_active = TRUE
LIMIT 1;


-- name: DeleteSession :exec
DELETE FROM sessions
WHERE token_hash = sqlc.arg(token_hash);
