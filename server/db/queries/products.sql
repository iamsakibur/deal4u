-- name: ListProducts :many
SELECT
    p.id,
    p.category_id,
    p.name,
    p.slug,
    p.description,
    p.price_minor,
    p.currency,
    p.image_url,
    p.stock_quantity,
    p.created_at
FROM products AS p
JOIN categories AS c ON c.id = p.category_id
WHERE
    p.status = 'active'
    AND c.is_active = TRUE
    AND (
        sqlc.arg(category_slug)::text = ''
        OR c.slug = sqlc.arg(category_slug)::text
    )
    AND (
        sqlc.arg(cursor_id)::bigint = 0
        OR p.id < sqlc.arg(cursor_id)::bigint
    )
ORDER BY p.id DESC
LIMIT sqlc.arg(page_size)::int;


-- name: GetProductBySlug :one
SELECT
    p.id,
    p.category_id,
    p.name,
    p.slug,
    p.description,
    p.price_minor,
    p.currency,
    p.image_url,
    p.stock_quantity,
    p.created_at
FROM products AS p
JOIN categories AS c ON c.id = p.category_id
WHERE
    p.slug = sqlc.arg(slug)::text
    AND p.status = 'active'
    AND c.is_active = TRUE
LIMIT 1;
