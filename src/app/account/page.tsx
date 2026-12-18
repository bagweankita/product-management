"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";

type User = { id: string; name: string; email: string; createdAt: string };

export default function AccountPage() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((response) => response.json())
      .then((data) => setUser(data.user))
      .finally(() => setLoading(false));
  }, []);

  async function updateProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/auth/account", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: form.get("name"), email: form.get("email") }),
    });
    const data = await response.json();
    if (!response.ok) return setError(data.error || "Unable to update profile");
    setUser(data.user);
    setMessage("Profile updated.");
  }

  async function updatePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    const form = new FormData(event.currentTarget);
    if (form.get("newPassword") !== form.get("confirmation")) {
      setError("New passwords do not match");
      return;
    }
    const response = await fetch("/api/auth/account", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword: form.get("currentPassword"), newPassword: form.get("newPassword") }),
    });
    const data = await response.json();
    if (!response.ok) return setError(data.error || "Unable to update password");
    event.currentTarget.reset();
    setMessage("Password updated.");
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/";
  }

  async function deleteAccount() {
    if (!window.confirm("Delete your account and all associated orders? This cannot be undone.")) return;
    const response = await fetch("/api/auth/account", { method: "DELETE" });
    if (response.ok) window.location.href = "/";
  }

  if (loading) return <main className="accountPage"><div className="accountLoading">Loading account...</div></main>;
  if (!user) return (
    <main className="accountPage accountSignedOut">
      <section><p className="eyebrow">NOVA ACCOUNT</p><h1>Sign in to manage your account.</h1><div className="accountActions"><Link className="accountPrimary" href="/login">Sign in</Link><Link href="/register">Create account</Link></div></section>
    </main>
  );

  return (
    <main className="accountPage">
      <nav className="accountTopbar"><Link className="authBrand" href="/"><span className="brandMark">N</span><span>Nova Store</span></Link><div><Link href="/orders">Orders</Link><button type="button" onClick={logout}>Sign out</button></div></nav>
      <section className="accountShell">
        <header className="accountHeader"><div><p className="eyebrow">ACCOUNT SETTINGS</p><h1>Hello, {user.name}.</h1></div><span className="accountAvatar">{user.name.slice(0, 1).toUpperCase()}</span></header>
        {message && <div className="accountMessage" role="status">{message}</div>}
        {error && <div className="authError" role="alert">{error}</div>}
        <div className="accountGrid">
          <form className="accountPanel" onSubmit={updateProfile}>
            <h2>Profile details</h2>
            <label>Full name<input name="name" defaultValue={user.name} required minLength={2} maxLength={80} /></label>
            <label>Email address<input name="email" type="email" defaultValue={user.email} required /></label>
            <button className="accountPrimary" type="submit">Save profile</button>
          </form>
          <form className="accountPanel" onSubmit={updatePassword}>
            <h2>Change password</h2>
            <label>Current password<input name="currentPassword" type="password" required autoComplete="current-password" /></label>
            <label>New password<input name="newPassword" type="password" required minLength={8} autoComplete="new-password" /></label>
            <label>Confirm new password<input name="confirmation" type="password" required autoComplete="new-password" /></label>
            <button className="accountPrimary" type="submit">Update password</button>
          </form>
        </div>
        <section className="accountDanger"><div><h2>Delete account</h2><p>Permanently remove your account and order history.</p></div><button type="button" onClick={deleteAccount}>Delete account</button></section>
      </section>
    </main>
  );
}
