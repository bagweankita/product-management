"use client";

import { FormEvent, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";

type Product = { id: string; name: string; description: string; price: number; category: string; image: string };
type User = { id: string; name: string; email: string };

export default function Home() {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<Product | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const [notificationStatus, setNotificationStatus] = useState("Enable notifications");
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((response) => response.json())
      .then((data) => setUser(data.user))
      .catch(() => setUser(null));
  }, []);

  useEffect(() => {
    const timeout = window.setTimeout(async () => {
      try {
        setLoading(true);
        setError("");
        const response = await fetch(search ? `/api/search?q=${encodeURIComponent(search)}` : "/api/products");
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Unable to load products");
        setProducts(data.items);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unable to load products");
      } finally {
        setLoading(false);
      }
    }, search ? 300 : 0);
    return () => window.clearTimeout(timeout);
  }, [search]);

  async function enableNotifications() {
    if (!("Notification" in window)) {
      setNotificationStatus("Notifications unavailable");
      return;
    }
    const permission = await Notification.requestPermission();
    setNotificationStatus(permission === "granted" ? "Notifications enabled" : permission === "denied" ? "Notifications blocked" : "Notifications not requested");
  }

  function showBrowserNotification(orderId: string) {
    if ("Notification" in window && Notification.permission === "granted") {
      new Notification("Order confirmed", { body: `Order ${orderId} was placed successfully.`, icon: "/favicon.ico" });
    }
  }

  function startCheckout(product: Product) {
    if (!user) {
      router.push("/login");
      return;
    }
    setSelected(product);
  }

  async function placeOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return;
    const form = new FormData(event.currentTarget);
    setSubmitting(true);
    setError("");
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: selected.id,
          productName: selected.name,
          price: selected.price,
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
      setSelected(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to place order");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main>
      <header className="topbar">
        <button className="brand" onClick={() => setSearch("")} aria-label="Home"><span className="brandMark">N</span><span>Nova Store</span></button>
        <div className="searchWrap"><span aria-hidden="true">⌕</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search products or categories" aria-label="Search products" />{search && <button className="clearSearch" onClick={() => setSearch("")} aria-label="Clear search">×</button>}</div>
        <a className="ordersLink" href="/orders">Orders</a>
        {user ? (
          <a className="accountLink" href="/account" aria-label="Manage account">{user.name.slice(0, 1).toUpperCase()}</a>
        ) : (
          <a className="authLink" href="/login">Sign in</a>
        )}
        <button className="notificationButton" onClick={enableNotifications}><span aria-hidden="true">🔔</span><span>{notificationStatus}</span></button>
      </header>

      <section className="hero">
        <div><p className="eyebrow">CURATED TECHNOLOGY</p><h1>Discover your next<br />favorite device.</h1></div>
        <p className="heroNote">Thoughtfully selected gear for work, play and everything between.</p>
      </section>

      {confirmation && <div className="confirmation" role="status"><span>✓</span><div><strong>Order placed</strong><p>{confirmation}</p></div><button onClick={() => setConfirmation("")} aria-label="Dismiss">×</button></div>}
      {error && <div className="error" role="alert">{error}</div>}

      <section className="catalogSection">
        <div className="sectionHeading"><h2>{search ? "Search results" : "Featured collection"}</h2><span>{loading ? "Loading..." : `${products.length} products`}</span></div>
        {loading ? (
          <div className="grid">{[1,2,3,4,5,6].map((item) => <div className="skeleton" key={item} />)}</div>
        ) : products.length === 0 ? (
          <div className="emptyState"><span>⌕</span><h3>No products found</h3><p>Try another name or category.</p><button onClick={() => setSearch("")}>View all products</button></div>
        ) : (
          <div className="grid">{products.map((product) => (
            <article className="card" key={product.id}>
              <Link className="imageLink" href={`/products/${product.id}`} aria-label={`View ${product.name}`}>
                <div className="imageWrap"><Image src={product.image} alt={product.name} width={900} height={700} sizes="(max-width: 620px) 100vw, (max-width: 900px) 50vw, 33vw" /><span>{product.category}</span></div>
              </Link>
              <div className="cardBody">
                <Link className="cardTitle" href={`/products/${product.id}`}><h3>{product.name}</h3></Link>
                <p>{product.description}</p>
                <div className="cardFooter">
                  <strong>${product.price.toFixed(2)}</strong>
                  <div className="cardActions">
                    <Link href={`/products/${product.id}`}>Details</Link>
                    <button onClick={() => startCheckout(product)}>Buy now <span>→</span></button>
                  </div>
                </div>
              </div>
            </article>
          ))}</div>
        )}
      </section>

      {selected && (
        <div className="modalBackdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelected(null); }}>
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="checkoutTitle">
            <button className="closeModal" onClick={() => setSelected(null)} aria-label="Close">×</button>
            <p className="eyebrow">SECURE CHECKOUT</p><h2 id="checkoutTitle">Complete your order</h2>
            <div className="orderSummary"><Image src={selected.image} alt="" width={72} height={62} /><div><strong>{selected.name}</strong><span>{selected.category}</span></div><b>${selected.price.toFixed(2)}</b></div>
            <form onSubmit={placeOrder}>
              <label>Full name<input name="name" required placeholder="Jane Smith" defaultValue={user?.name || ""} /></label>
              <div className="formRow"><label>Email<input name="email" type="email" required placeholder="jane@example.com" defaultValue={user?.email || ""} /></label><label>Phone<input name="phone" type="tel" required placeholder="+1 555 0123" /></label></div>
              <label>Delivery address<textarea name="address" required placeholder="Street, city, postal code" /></label>
              <button className="placeOrder" type="submit" disabled={submitting}>{submitting ? "Processing..." : `Place order · $${selected.price.toFixed(2)}`}</button>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
