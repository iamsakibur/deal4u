
-- +goose Up

CREATE TABLE orders (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,

    status TEXT NOT NULL
        CHECK (status IN (
            'pending_payment',
            'placed',
            'processing',
            'shipped',
            'delivered',
            'cancelled'
        )),

    payment_method TEXT NOT NULL
        CHECK (payment_method IN ('cod', 'online')),

    payment_status TEXT NOT NULL
        CHECK (payment_status IN ('pending', 'paid', 'failed', 'refunded')),

    currency TEXT NOT NULL
        CHECK (char_length(currency) = 3),

    total_minor BIGINT NOT NULL
        CHECK (total_minor >= 0),

    shipping_full_name TEXT NOT NULL,
    shipping_phone TEXT NOT NULL,
    shipping_address TEXT NOT NULL,
    shipping_city TEXT NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX orders_user_created_idx
    ON orders (user_id, created_at DESC, id DESC);

CREATE TABLE order_items (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    order_id BIGINT NOT NULL
        REFERENCES orders(id) ON DELETE CASCADE,

    product_id BIGINT NOT NULL
        REFERENCES products(id) ON DELETE RESTRICT,

    product_name TEXT NOT NULL,

    unit_price_minor BIGINT NOT NULL
        CHECK (unit_price_minor >= 0),

    currency TEXT NOT NULL
        CHECK (char_length(currency) = 3),

    quantity INTEGER NOT NULL
        CHECK (quantity > 0),

    line_total_minor BIGINT NOT NULL
        CHECK (line_total_minor >= 0)
);

CREATE INDEX order_items_order_idx
    ON order_items (order_id);


-- +goose Down

DROP TABLE IF EXISTS order_items;
DROP TABLE IF EXISTS orders;
