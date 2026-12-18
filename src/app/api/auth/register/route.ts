import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createSession, createUser, publicUser, sessionCookieOptions } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    if (name.length < 2 || name.length > 80) return NextResponse.json({ error: "Enter a name between 2 and 80 characters" }, { status: 400 });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: "Enter a valid email address" }, { status: 400 });
    if (password.length < 8 || password.length > 128) return NextResponse.json({ error: "Password must be at least 8 characters" }, { status: 400 });

    const user = await createUser(name, email, password);
    const token = await createSession(user.id);
    const cookieStore = await cookies();
    cookieStore.set("nova_session", token, sessionCookieOptions());
    return NextResponse.json({ user: publicUser(user) }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to create account" }, { status: 409 });
  }
}
