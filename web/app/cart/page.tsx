"use client";

import Link from "next/link";
import Image from "next/image";
import { useCart } from "@/components/cart-provider";
import { money } from "@/lib/format";

export default function CartPage() {
  const { items, subtotal, setQty, remove } = useCart();

  return (
    <div className="container page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Your selection</p>
          <h1 className="page-title">Your cart</h1>
        </div>
      </div>
      {!items.length ? (
        <div className="empty">
          <h2>Your cart is empty</h2>
          <p>Find something you love.</p>
          <Link className="button button-primary" href="/products">
            Browse products
          </Link>
        </div>
      ) : (
        <div className="cart-layout">
          <section className="cart-list" aria-label="Items in your cart">
            {items.map((item) => (
              <div className="cart-line" key={item.product_id}>
                {item.image_url ? (
                  <Image
                    className="cart-thumb"
                    src={item.image_url}
                    alt=""
                    width={90}
                    height={90}
                    unoptimized
                  />
                ) : (
                  <div className="cart-thumb" aria-hidden="true" />
                )}
                <div>
                  <b>{item.name}</b>
                  <p>{money(item.price_minor, item.currency)}</p>
                  <label className="quantity-control">
                    <span className="sr-only">Quantity for {item.name}</span>
                    <input
                      aria-label={`Quantity for ${item.name}`}
                      className="qty"
                      type="number"
                      min="1"
                      max="99"
                      value={item.quantity}
                      onChange={(event) =>
                        setQty(
                          item.product_id,
                          Math.min(
                            99,
                            Math.max(1, Number(event.target.value) || 1),
                          ),
                        )
                      }
                    />
                  </label>
                </div>
                <button
                  className="nav-link remove-item"
                  type="button"
                  onClick={() => remove(item.product_id)}
                  aria-label={`Remove ${item.name} from cart`}
                >
                  Remove
                </button>
              </div>
            ))}
          </section>
          <aside className="summary-card" aria-labelledby="summary-heading">
            <h2 id="summary-heading">Order summary</h2>
            <div className="summary-row">
              <span>Subtotal</span>
              <b>{money(subtotal, items[0].currency)}</b>
            </div>
            <p className="muted">
              Shipping and final total are confirmed when your order is created.
            </p>
            <Link className="button button-primary" href="/checkout">
              Continue to checkout
            </Link>
          </aside>
        </div>
      )}
    </div>
  );
}
