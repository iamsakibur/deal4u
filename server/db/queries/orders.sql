

-- name: GetOrderProductsForUpdate :many
SELECT
    id,
    name,
    price_minor,
    currency,
    stock_quantity
FROM products
WHERE
    id = ANY(sqlc.arg(product_ids)::bigint[])
    AND status = 'active'
ORDER BY id
FOR UPDATE;


-- name: ReserveProductStock :execrows
UPDATE products
SET
    stock_quantity = stock_quantity - sqlc.arg(quantity),
    updated_at = NOW()
WHERE
    id = sqlc.arg(product_id)
    AND status = 'active'
    AND stock_quantity >= sqlc.arg(quantity);


-- name: CreateOrder :one
INSERT INTO orders (
    user_id,
    status,
    payment_method,
    payment_status,
    currency,
    total_minor,
    shipping_full_name,
    shipping_phone,
    shipping_address,
    shipping_city
)
VALUES (
    sqlc.arg(user_id),
    sqlc.arg(status),
    sqlc.arg(payment_method),
    sqlc.arg(payment_status),
    sqlc.arg(currency),
    sqlc.arg(total_minor),
    sqlc.arg(shipping_full_name),
    sqlc.arg(shipping_phone),
    sqlc.arg(shipping_address),
    sqlc.arg(shipping_city)
)
RETURNING
    id,
    status,
    payment_method,
    payment_status,
    currency,
    total_minor,
    shipping_full_name,
    shipping_phone,
    shipping_address,
    shipping_city,
    created_at;


-- name: CreateOrderItem :exec
INSERT INTO order_items (
    order_id,
    product_id,
    product_name,
    unit_price_minor,
    currency,
    quantity,
    line_total_minor
)
VALUES (
    sqlc.arg(order_id),
    sqlc.arg(product_id),
    sqlc.arg(product_name),
    sqlc.arg(unit_price_minor),
    sqlc.arg(currency),
    sqlc.arg(quantity),
    sqlc.arg(line_total_minor)
);
