

-- +goose Up

ALTER TABLE payments
    DROP CONSTRAINT IF EXISTS payments_status_check;

ALTER TABLE payments
    ADD CONSTRAINT payments_status_check
    CHECK (
        status IN (
            'initiating',
            'pending',
            'paid',
            'failed',
            'cancelled',
            'expired',
            'review',
            'late_paid'
        )
    );
-- +goose Down
    
UPDATE payments
SET status = 'expired'
    WHERE status = 'late_paid';
    
    ALTER TABLE payments
        DROP CONSTRAINT IF EXISTS payments_status_check;
    
    ALTER TABLE payments
        ADD CONSTRAINT payments_status_check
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
        );
