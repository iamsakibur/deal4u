

-- name: GetOrderForPayment :one
SELECT
    o.id,
    o.status,
    o.payment_method,
    o.payment_status,
    o.currency,
    o.total_minor,
    o.shipping_full_name,
    o.shipping_phone,
    o.shipping_address,
    o.shipping_city,
    u.name AS customer_name,
    u.email AS customer_email
FROM orders o
JOIN users u ON u.id = o.user_id
WHERE o.id = sqlc.arg(order_id)
  AND o.user_id = sqlc.arg(user_id)
FOR UPDATE OF o;


-- name: GetOrderItemsForPayment :many
SELECT
    product_name,
    quantity
FROM order_items
WHERE order_id = sqlc.arg(order_id)
ORDER BY id;


-- name: GetOpenPaymentForOrder :one
SELECT
    id,
    order_id,
    transaction_id,
    session_key,
    gateway_url,
    amount_minor,
    currency,
    status,
    expires_at
FROM payments
WHERE order_id = sqlc.arg(order_id)
  AND status IN ('initiating', 'pending', 'review')
ORDER BY id DESC
LIMIT 1
FOR UPDATE;


-- name: CreatePaymentAttempt :one
INSERT INTO payments (
    order_id,
    transaction_id,
    amount_minor,
    currency,
    expires_at
)
VALUES (
    sqlc.arg(order_id),
    sqlc.arg(transaction_id),
    sqlc.arg(amount_minor),
    sqlc.arg(currency),
    NOW() + INTERVAL '30 minutes'
)
RETURNING
    id,
    order_id,
    transaction_id,
    session_key,
    gateway_url,
    amount_minor,
    currency,
    status,
    expires_at;


-- name: UpdatePaymentSession :execrows
UPDATE payments
SET
    session_key = sqlc.arg(session_key),
    gateway_url = sqlc.arg(gateway_url),
    status = 'pending',
    updated_at = NOW()
WHERE id = sqlc.arg(payment_id)
  AND status = 'initiating';


-- name: MarkPaymentInitiationFailed :execrows
UPDATE payments
SET
    status = 'failed',
    updated_at = NOW()
WHERE id = sqlc.arg(payment_id)
  AND status = 'initiating';


-- name: GetPaymentOrderForFailure :one
SELECT order_id
FROM payments
WHERE id = sqlc.arg(payment_id)
FOR UPDATE;


-- name: GetPaymentForValidation :one
SELECT
    id,
    order_id,
    transaction_id,
    amount_minor,
    currency,
    status,
    expires_at
FROM payments
WHERE transaction_id = sqlc.arg(transaction_id)
FOR UPDATE;


-- name: MarkPaymentPaid :execrows
UPDATE payments
SET
    status = 'paid',
    validation_id = sqlc.arg(validation_id),
    bank_transaction_id = sqlc.arg(bank_transaction_id),
    card_type = sqlc.arg(card_type),
    risk_level = 0,
    paid_at = NOW(),
    updated_at = NOW()
WHERE id = sqlc.arg(payment_id)
  AND status IN ('pending', 'review');


-- name: MarkPaymentForReview :execrows
UPDATE payments
SET
    status = 'review',
    validation_id = sqlc.arg(validation_id),
    bank_transaction_id = sqlc.arg(bank_transaction_id),
    card_type = sqlc.arg(card_type),
    risk_level = 1,
    updated_at = NOW()
WHERE id = sqlc.arg(payment_id)
  AND status IN ('pending', 'review');


-- name: MarkLatePaymentForReview :execrows
UPDATE payments
SET
    status = 'late_paid',
    validation_id = sqlc.arg(validation_id),
    bank_transaction_id = sqlc.arg(bank_transaction_id),
    card_type = sqlc.arg(card_type),
    risk_level = 1,
    paid_at = NOW(),
    updated_at = NOW()
WHERE id = sqlc.arg(payment_id)
  AND status = 'expired';


-- name: MarkPaymentExpired :execrows
UPDATE payments
SET
    status = 'expired',
    updated_at = NOW()
WHERE id = sqlc.arg(payment_id)
  AND status IN ('initiating', 'pending')
  AND expires_at <= NOW();


-- name: GetExpiredPayments :many
SELECT
    id,
    order_id
FROM payments
WHERE status IN ('initiating', 'pending')
  AND expires_at <= NOW()
ORDER BY expires_at, id
LIMIT sqlc.arg(batch_size)
FOR UPDATE SKIP LOCKED;


-- name: CancelOrderForPaymentFailure :execrows
UPDATE orders
SET
    status = 'cancelled',
    payment_status = 'failed',
    updated_at = NOW()
WHERE id = sqlc.arg(order_id)
  AND payment_method = 'online'
  AND status = 'pending_payment'
  AND payment_status = 'pending';


-- name: GetOrderItemsForStockRelease :many
SELECT
    product_id,
    quantity
FROM order_items
WHERE order_id = sqlc.arg(order_id);


-- name: RestoreProductStock :execrows
UPDATE products
SET
    stock_quantity = stock_quantity + sqlc.arg(quantity),
    updated_at = NOW()
WHERE id = sqlc.arg(product_id);


-- name: MarkOrderPaid :execrows
UPDATE orders
SET
    payment_status = 'paid',
    status = 'placed',
    updated_at = NOW()
WHERE id = sqlc.arg(order_id)
  AND payment_method = 'online'
  AND payment_status = 'pending'
  AND status = 'pending_payment';
