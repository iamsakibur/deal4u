-- +goose Up
CREATE TABLE payments (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    order_id BIGINT NOT NULL REFERENCES orders(id) ON DELETE RESTRICT,

    provider TEXT NOT NULL DEFAULT 'sslcommerz'
        CHECK (provider = 'sslcommerz'),

    transaction_id VARCHAR(30) NOT NULL UNIQUE,

    session_key VARCHAR(50) NOT NULL DEFAULT '',
    gateway_url TEXT NOT NULL DEFAULT '',

    amount_minor BIGINT NOT NULL CHECK (amount_minor > 0),
    currency VARCHAR(3) NOT NULL CHECK (char_length(currency) = 3),

    status TEXT NOT NULL DEFAULT 'initiating'
        CHECK (
            status IN (
                'initiating',
                'pending',
                'paid',
                'failed',
                'cancelled',
                'expired',
                'review'
            )
        ),

    validation_id VARCHAR(50) NOT NULL DEFAULT '',
    bank_transaction_id VARCHAR(80) NOT NULL DEFAULT '',
    card_type VARCHAR(50) NOT NULL DEFAULT '',

    risk_level SMALLINT NOT NULL DEFAULT 0
        CHECK (risk_level IN (0, 1)),

    expires_at TIMESTAMPTZ NOT NULL,

    paid_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- একটি order-এর একাধিক active payment attempt একসঙ্গে হতে পারবে না।
CREATE UNIQUE INDEX payments_one_open_attempt_per_order_idx
    ON payments(order_id)
    WHERE status IN ('initiating', 'pending', 'review');

CREATE INDEX payments_order_id_idx
    ON payments(order_id);

-- +goose Down
DROP TABLE IF EXISTS payments;