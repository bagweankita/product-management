"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.get("email"), password: form.get("password") }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to sign in");
      router.push("/");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign in");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="authPage">
      <Link className="authBrand" href="/"><span className="brandMark">N</span><span>Nova Store</span></Link>
      <section className="authCard">
        <p className="eyebrow">WELCOME BACK</p>
        <h1>Sign in to Nova.</h1>
        <p className="authSubtitle">Access your account and order history.</p>
        {error && <div className="authError" role="alert">{error}</div>}
        <form onSubmit={submit}>
          <label>Email address<input name="email" type="email" required autoComplete="email" placeholder="you@example.com" /></label>
          <label>Password<input name="password" type="password" required autoComplete="current-password" placeholder="Your password" /></label>
          <button className="authSubmit" type="submit" disabled={loading}>{loading ? "Signing in..." : "Sign in"}</button>
        </form>
        <p className="authSwitch">New to Nova? <Link href="/register">Create an account</Link></p>
      </section>
    </main>
  );
}
