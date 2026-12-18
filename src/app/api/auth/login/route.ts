import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createSession, findUserByEmail, publicUser, sessionCookieOptions, verifyPassword } from "@/lib/auth";

export async function POST(request: Request) {
  const body = await request.json();
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";

  const user = await findUserByEmail(email);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return NextResponse.json({ error: "Email or password is incorrect" }, { status: 401 });
  }

  const token = await createSession(user.id);
  const cookieStore = await cookies();
  cookieStore.set("nova_session", token, sessionCookieOptions());
  return NextResponse.json({ user: publicUser(user) });
}
