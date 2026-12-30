"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Product } from "@/lib/catalog";

type User = { id: string; name: string; email: string };

export default function ProductDetails({
  product,
  related,
}: {
  product: Product;
  related: Product[];
}) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const dialogRef = useRef<HTMLDivElement>(null);
  const buyButtonRef = useRef<HTMLButtonElement>(null);
  const isOutOfStock = product.stockQuantity <= 0;
  let stockLabel = "In stock";
  if (isOutOfStock) stockLabel = "Out of stock";
  else if (product.stockQuantity <= 5) stockLabel = `Only ${product.stockQuantity} left`;

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((response) => response.json())
      .then((data) => setUser(data.user))
      .catch(() => setUser(null));
  }, []);

  useEffect(() => {
    if (!checkoutOpen) return;

    const dialog = dialogRef.current;
    const buyButton = buyButtonRef.current;
    const getFocusableElements = () =>
      dialog?.querySelectorAll<HTMLElement>(
        "button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), a[href], [tabindex]:not([tabindex='-1'])",
      ) ?? [];

    getFocusableElements()[0]?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setCheckoutOpen(false);
        return;
      }

      if (event.key !== "Tab" || !dialog) return;

      const focusableElements = getFocusableElements();
      const first = focusableElements[0];
      const last = focusableElements[focusableElements.length - 1];
      const activeElement = document.activeElement;

      if (event.shiftKey && (activeElement === first || !dialog.contains(activeElement))) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && (activeElement === last || !dialog.contains(activeElement))) {
        event.preventDefault();
        first?.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      buyButton?.focus();
    };
  }, [checkoutOpen]);

  function startCheckout() {
    if (!user) {
      router.push("/login");
      return;
    }
    setError("");
    setConfirmation("");
    setCheckoutOpen(true);
  }

  function showBrowserNotification(orderId: string) {
    if ("Notification" in window && Notification.permission === "granted") {
      new Notification("Order confirmed", {
        body: `Order ${orderId} was placed successfully.`,
        icon: "/favicon.ico",
      });
    }
  }

  async function placeOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setSubmitting(true);
    setError("");

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          customerName: form.get("name"),
          email: form.get("email"),
          phone: form.get("phone"),
          address: form.get("address"),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to place order");
      setConfirmation(`Order confirmed! Your Order ID is ${data.order.orderId}`);
      showBrowserNotification(data.order.orderId);
      setCheckoutOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to place order");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="productDetailsPage">
      <nav className="productDetailsTopbar" aria-label="Main navigation">
        <Link className="productDetailsBrand" href="/"><span className="brandMark">N</span><span>Nova Store</span></Link>
        <div className="productDetailsNav">
          <Link href="/orders">Orders</Link>
          <Link href={user ? "/account" : "/login"}>{user ? "Account" : "Sign in"}</Link>
        </div>
      </nav>

      <section className="productDetailsShell">
        <div className="breadcrumbs"><Link href="/">Products</Link><span>/</span><span>{product.category}</span><span>/</span><span>{product.name}</span></div>
        {confirmation && <div className="confirmation" role="status"><span>✓</span><div><strong>Order placed</strong><p>{confirmation}</p></div><button onClick={() => setConfirmation("")} aria-label="Dismiss">×</button></div>}

        <div className="productDetailsLayout">
          <div className="productGallery">
            <Image src={product.image} alt={product.name} width={1000} height={1000} sizes="(max-width: 900px) 100vw, 55vw" priority />
            <span className="productGalleryCategory">{product.category}</span>
          </div>

          <div className="productInfo">
            <p className="eyebrow">NOVA COLLECTION</p>
            <h1>{product.name}</h1>
            <p className="productDescription">{product.description}</p>
            <div className="productPriceRow">
              <strong>${product.price.toFixed(2)}</strong>
              <span className={`stockStatus${isOutOfStock ? " outOfStock" : ""}`}>
                <i aria-hidden="true" /> {stockLabel}
              </span>
            </div>
            <div className="productBenefits">
              <span><strong>Free delivery</strong>On this order</span>
              <span><strong>Secure checkout</strong>Protected payment</span>
              <span><strong>Easy returns</strong>30-day policy</span>
            </div>
            {error && <div className="error" role="alert">{error}</div>}
            <button ref={buyButtonRef} className="productBuyButton" type="button" onClick={startCheckout} disabled={isOutOfStock}>
              {isOutOfStock ? "Out of stock" : `Buy now · $${product.price.toFixed(2)}`}
            </button>
          </div>
        </div>

        {related.length > 0 && (
          <section className="productRelated">
            <div className="productRelatedHeading"><h2>You may also like</h2><Link href="/">View collection →</Link></div>
            <div className="relatedGrid">
              {related.map((item) => (
                <Link className="relatedCard" href={`/products/${item.id}`} key={item.id}>
                  <Image src={item.image} alt={item.name} width={600} height={400} sizes="(max-width: 620px) 100vw, 33vw" />
                  <div><h3>{item.name}</h3><strong>${item.price.toFixed(2)}</strong></div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </section>

      {checkoutOpen && (
        <div className="modalBackdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setCheckoutOpen(false); }}>
          <div ref={dialogRef} className="modal" role="dialog" aria-modal="true" aria-labelledby="checkoutTitle" tabIndex={-1}>
            <button className="closeModal" onClick={() => setCheckoutOpen(false)} aria-label="Close">×</button>
            <p className="eyebrow">SECURE CHECKOUT</p>
            <h2 id="checkoutTitle">Complete your order</h2>
            <div className="orderSummary">
              <Image src={product.image} alt="" width={72} height={62} />
              <div><strong>{product.name}</strong><span>{product.category}</span></div>
              <b>${product.price.toFixed(2)}</b>
            </div>
            {error && <div className="authError" role="alert">{error}</div>}
            <form onSubmit={placeOrder}>
              <label>Full name<input name="name" required placeholder="Jane Smith" defaultValue={user?.name || ""} /></label>
              <div className="formRow">
                <label>Email<input name="email" type="email" required placeholder="jane@example.com" defaultValue={user?.email || ""} /></label>
                <label>Phone<input name="phone" type="tel" required placeholder="+1 555 0123" /></label>
              </div>
              <label>Delivery address<textarea name="address" required placeholder="Street, city, postal code" /></label>
              <button className="placeOrder" type="submit" disabled={submitting}>{submitting ? "Processing..." : `Place order · $${product.price.toFixed(2)}`}</button>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
