-- Demo catalog data for local and preview environments.
-- Re-running this script updates these sample records without duplicating them.

BEGIN;

INSERT INTO categories (name, slug, is_active)
VALUES
    ('Electronics', 'electronics', TRUE),
    ('Home & Living', 'home-living', TRUE),
    ('Fashion', 'fashion', TRUE),
    ('Beauty & Personal Care', 'beauty-personal-care', TRUE),
    ('Sports & Fitness', 'sports-fitness', TRUE)
ON CONFLICT (slug) DO UPDATE
SET name = EXCLUDED.name,
    is_active = TRUE;

INSERT INTO products (
    category_id,
    name,
    slug,
    sku,
    description,
    price_minor,
    currency,
    image_url,
    stock_quantity,
    status
)
SELECT
    categories.id,
    sample.name,
    sample.slug,
    sample.sku,
    sample.description,
    sample.price_minor,
    'BDT',
    sample.image_url,
    sample.stock_quantity,
    'active'
FROM (
    VALUES
        ('electronics', 'Everyday Wireless Earbuds', 'everyday-wireless-earbuds', 'D4U-ELEC-001', 'Comfortable wireless earbuds with a compact charging case for music and calls on the go.', 229900, 'https://images.unsplash.com/photo-1606220945770-b5b6c2c55bf1?auto=format&fit=crop&w=800&q=85', 24),
        ('electronics', 'Classic Smart Watch', 'classic-smart-watch', 'D4U-ELEC-002', 'A clean everyday smartwatch with activity tracking and an easy-to-read display.', 349900, 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=85', 18),
        ('electronics', 'Portable Bluetooth Speaker', 'portable-bluetooth-speaker', 'D4U-ELEC-003', 'A compact speaker for bringing your playlists from your desk to your weekend plans.', 399900, 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=800&q=85', 15),
        ('home-living', 'Minimal Desk Lamp', 'minimal-desk-lamp', 'D4U-HOME-001', 'A simple, warm desk lamp that makes reading and working at home more comfortable.', 189900, 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=800&q=85', 20),
        ('home-living', 'Stoneware Coffee Mug', 'stoneware-coffee-mug', 'D4U-HOME-002', 'A timeless ceramic mug for slow mornings, afternoon tea, and everything in between.', 79900, 'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&w=800&q=85', 40),
        ('home-living', 'Soft Woven Throw', 'soft-woven-throw', 'D4U-HOME-003', 'A cozy textured throw for adding an extra layer of comfort to your sofa or reading corner.', 249900, 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=800&q=85', 12),
        ('fashion', 'Everyday Canvas Backpack', 'everyday-canvas-backpack', 'D4U-FASH-001', 'A versatile carry-all backpack with a clean look for commutes, classes, and short trips.', 189900, 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=800&q=85', 16),
        ('fashion', 'Classic Low-Top Sneakers', 'classic-low-top-sneakers', 'D4U-FASH-002', 'Easy-to-style low-top sneakers designed to pair with your everyday outfits.', 289900, 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=85', 14),
        ('fashion', 'Essential Cotton T-Shirt', 'essential-cotton-t-shirt', 'D4U-FASH-003', 'A soft, versatile cotton tee made for comfortable everyday layering.', 119900, 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=800&q=85', 30),
        ('beauty-personal-care', 'Daily Skincare Set', 'daily-skincare-set', 'D4U-BEAU-001', 'A practical daily-care set with a gentle cleanser, hydrating serum, and moisturizer.', 179900, 'https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=800&q=85', 17),
        ('beauty-personal-care', 'Hydrating Face Moisturizer', 'hydrating-face-moisturizer', 'D4U-BEAU-002', 'A lightweight moisturizer for a comfortable, hydrated feel in your daily routine.', 99900, 'https://images.unsplash.com/photo-1600185365483-26d7a4cc7519?auto=format&fit=crop&w=800&q=85', 22),
        ('beauty-personal-care', 'Everyday Self-Care Kit', 'everyday-self-care-kit', 'D4U-BEAU-003', 'A considered collection of everyday self-care essentials, ready for your bathroom shelf or travel bag.', 149900, 'https://images.unsplash.com/photo-1556229010-6c3f2c9ca5f8?auto=format&fit=crop&w=800&q=85', 11),
        ('sports-fitness', 'Comfort Yoga Mat', 'comfort-yoga-mat', 'D4U-FIT-001', 'A cushioned exercise mat for stretching, yoga, and at-home movement.', 129900, 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=800&q=85', 19),
        ('sports-fitness', 'Reusable Sports Bottle', 'reusable-sports-bottle', 'D4U-FIT-002', 'A reusable bottle to keep close during workouts, commutes, and everyday errands.', 59900, 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=800&q=85', 35),
        ('sports-fitness', 'Lightweight Training Bag', 'lightweight-training-bag', 'D4U-FIT-003', 'A roomy, lightweight bag for carrying your workout essentials and a change of clothes.', 159900, 'https://images.unsplash.com/photo-1622560480654-d96214fdc887?auto=format&fit=crop&w=800&q=85', 13)
) AS sample (
    category_slug,
    name,
    slug,
    sku,
    description,
    price_minor,
    image_url,
    stock_quantity
)
JOIN categories ON categories.slug = sample.category_slug
ON CONFLICT (slug) DO UPDATE
SET category_id = EXCLUDED.category_id,
    name = EXCLUDED.name,
    sku = EXCLUDED.sku,
    description = EXCLUDED.description,
    price_minor = EXCLUDED.price_minor,
    currency = EXCLUDED.currency,
    image_url = EXCLUDED.image_url,
    stock_quantity = EXCLUDED.stock_quantity,
    status = EXCLUDED.status,
    updated_at = NOW();

COMMIT;
