
-- name: ListCategories :many
SELECT
    id,
    name,
    slug
FROM categories
WHERE is_active = TRUE
ORDER BY name ASC;


-- name: AdminListCategories :many
SELECT
    id,
    name,
    slug,
    is_active,
    created_at
FROM categories
ORDER BY name ASC;


-- name: GetCategoryBySlug :one
SELECT
    id,
    name,
    slug,
    is_active,
    created_at
FROM categories
WHERE slug = sqlc.arg(slug)::text
LIMIT 1;


-- name: CreateCategory :one
INSERT INTO categories (
    name,
    slug
)
VALUES (
    sqlc.arg(name),
    sqlc.arg(slug)
)
RETURNING
    id,
    name,
    slug,
    is_active,
    created_at;


-- name: UpdateCategory :one
UPDATE categories
SET
    name = sqlc.arg(name),
    slug = sqlc.arg(slug)
WHERE id = sqlc.arg(id)
RETURNING
    id,
    name,
    slug,
    is_active,
    created_at;


-- name: DeactivateCategory :execrows
UPDATE categories
SET is_active = FALSE
WHERE
    id = sqlc.arg(id)
    AND is_active = TRUE;
