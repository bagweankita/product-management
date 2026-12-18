"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

type Order = {
  orderId: string;
  productName: string;
  productId: string;
  price: number;
  status: string;
  createdAt: string;
};

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function formatCompactDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function fetchOrders() {
      try {
        setError("");
        const response = await fetch("/api/orders", { cache: "no-store" });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Unable to fetch orders");
        if (!cancelled) setOrders(data.orders);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Unable to fetch orders");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchOrders();
    return () => { cancelled = true; };
  }, [refreshKey]);

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return orders;
    return orders.filter((order) =>
      [order.orderId, order.productName, order.status].some((value) =>
        value.toLowerCase().includes(query),
      ),
    );
  }, [orders, search]);

  const latestOrder = orders[0];
  const uniqueProducts = new Set(orders.map((order) => order.productId)).size;

  function refreshOrders() {
    setLoading(true);
    setRefreshKey((key) => key + 1);
  }

  return (
    <main className="ordersPage">
      <nav className="ordersTopbar" aria-label="Main navigation">
        <Link className="ordersBrand" href="/">
          <span className="brandMark">N</span>
          <span>Nova Store</span>
        </Link>
        <div className="ordersNavLinks">
          <Link href="/">Shop</Link>
          <Link href="/orders" aria-current="page" className="active">Orders</Link>
        </div>
        <Link className="ordersShopLink" href="/account">Manage account <span aria-hidden="true">↗</span></Link>
      </nav>

      <section className="ordersHero">
        <div className="ordersHeroCopy">
          <p className="ordersEyebrow"><span /> ORDER DESK · MONGODB</p>
          <h1>Every order,<br />all in one place.</h1>
          <p>Keep track of what you have picked up from the Nova collection.</p>
        </div>
        <div className="ordersHeroCard">
          <span className="ordersHeroCardLabel">YOUR STORE ACTIVITY</span>
          <strong>{loading ? "— —" : String(orders.length).padStart(2, "0")}</strong>
          <span className="ordersHeroCardFoot"><i /> Live records from MongoDB</span>
          <div className="ordersDecor" aria-hidden="true">N</div>
        </div>
      </section>

      <section className="ordersContent">
        <div className="ordersStats">
          <article className="ordersStat">
            <span className="statIcon" aria-hidden="true">↗</span>
            <div><small>ORDERS PLACED</small><strong>{loading ? "—" : orders.length}</strong></div>
          </article>
          <article className="ordersStat">
            <span className="statIcon" aria-hidden="true">◇</span>
            <div><small>PRODUCTS ORDERED</small><strong>{loading ? "—" : uniqueProducts}</strong></div>
          </article>
          <article className="ordersStat latestStat">
            <span className="statIcon" aria-hidden="true">◷</span>
            <div><small>LATEST ORDER</small><strong>{loading ? "Loading" : latestOrder ? formatCompactDate(latestOrder.createdAt) : "No orders yet"}</strong></div>
          </article>
        </div>

        <div className="ordersSectionHeading">
          <div>
            <p className="ordersSectionLabel">YOUR ACTIVITY</p>
            <h2>Order history</h2>
          </div>
          <button className="refreshOrders" type="button" onClick={refreshOrders} disabled={loading}>
            <span className={loading ? "refreshIcon spinning" : "refreshIcon"} aria-hidden="true">↻</span>
            {loading ? "Refreshing" : "Refresh"}
          </button>
        </div>

        <div className="ordersToolbar">
          <div className="ordersSearch">
            <span aria-hidden="true">⌕</span>
            <input
              aria-label="Search orders"
              placeholder="Search order ID, product or status"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            {search && <button type="button" onClick={() => setSearch("")} aria-label="Clear search">×</button>}
          </div>
          <span className="ordersCount">{loading ? "Loading orders" : `Showing ${filteredOrders.length} of ${orders.length}`}</span>
        </div>

        {error ? (
          <div className="ordersMessage ordersErrorState" role="alert">
            <span className="messageIcon" aria-hidden="true">!</span>
            <h3>We couldn’t load your orders</h3>
            <p>{error}</p>
            <button type="button" onClick={refreshOrders}>Try again</button>
          </div>
        ) : loading ? (
          <div className="ordersList" aria-label="Loading orders">
            {[1, 2].map((item) => <div className="orderSkeleton" key={item} />)}
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="ordersMessage">
            <span className="emptyOrderIcon" aria-hidden="true">□</span>
            <h3>{orders.length ? "No matching orders" : "Your next favorite is waiting"}</h3>
            <p>{orders.length ? "Try a different search term." : "Once you place an order, its details will show up here."}</p>
            {orders.length ? (
              <button type="button" onClick={() => setSearch("")}>Clear search</button>
            ) : (
              <Link href="/">Explore the collection <span aria-hidden="true">→</span></Link>
            )}
          </div>
        ) : (
          <div className="ordersList">
            {filteredOrders.map((order) => (
              <article className="orderCard" key={order.orderId}>
                <div className="orderArtwork" aria-hidden="true">
                  <svg viewBox="0 0 48 48" fill="none">
                    <path d="m8 16 16-8 16 8v17L24 42 8 33V16Z" />
                    <path d="m8 16 16 9 16-9M24 25v17M16 12l16 9" />
                  </svg>
                </div>
                <div className="orderCardMain">
                  <div className="orderCardTop">
                    <div>
                      <span className="orderNumberLabel">ORDER {order.orderId}</span>
                      <h3>{order.productName}</h3>
                    </div>
                    <span className={`orderStatus ${order.status.toLowerCase()}`}>
                      <i /> {order.status}
                    </span>
                  </div>
                  <div className="orderCardBottom">
                    <div className="orderCardMeta">
                      <span><small>PLACED</small>{formatDate(order.createdAt)}</span>
                      <span><small>ITEM</small>{order.productId}</span>
                    </div>
                    <div className="orderAmount">
                      <small>ORDER TOTAL</small>
                      <strong>${Number(order.price).toFixed(2)}</strong>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        <footer className="ordersFooter">
          <span><i /> Synced with your MongoDB database</span>
          <Link href="/">Back to Nova Store <span aria-hidden="true">→</span></Link>
        </footer>
      </section>
    </main>
  );
}
