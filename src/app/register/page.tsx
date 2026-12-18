"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function RegisterPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") || "");
    const confirmation = String(form.get("confirmation") || "");
    if (password !== confirmation) {
      setError("Passwords do not match");
      setLoading(false);
      return;
    }
    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: form.get("name"), email: form.get("email"), password }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to create account");
      router.push("/account");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create account");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="authPage">
      <Link className="authBrand" href="/"><span className="brandMark">N</span><span>Nova Store</span></Link>
      <section className="authCard authRegister">
        <p className="eyebrow">JOIN NOVA</p>
        <h1>Create your account.</h1>
        <p className="authSubtitle">Save your details and keep every order in one place.</p>
        {error && <div className="authError" role="alert">{error}</div>}
        <form onSubmit={submit}>
          <label>Full name<input name="name" required minLength={2} maxLength={80} autoComplete="name" placeholder="Jane Smith" /></label>
          <label>Email address<input name="email" type="email" required autoComplete="email" placeholder="you@example.com" /></label>
          <div className="authFormRow">
            <label>Password<input name="password" type="password" required minLength={8} maxLength={128} autoComplete="new-password" placeholder="8+ characters" /></label>
            <label>Confirm password<input name="confirmation" type="password" required autoComplete="new-password" placeholder="Repeat password" /></label>
          </div>
          <button className="authSubmit" type="submit" disabled={loading}>{loading ? "Creating account..." : "Create account"}</button>
        </form>
        <p className="authSwitch">Already have an account? <Link href="/login">Sign in</Link></p>
      </section>
    </main>
  );
}
