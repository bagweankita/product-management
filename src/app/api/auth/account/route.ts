import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { deleteSession, deleteUser, findUserByEmail, getSessionUser, hashPassword, publicUser, updateUser, verifyPassword } from "@/lib/auth";

export async function PATCH(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Please sign in" }, { status: 401 });
  const body = await request.json();
  const name = typeof body.name === "string" ? body.name.trim() : user.name;
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : user.email;
  if (name.length < 2 || name.length > 80) return NextResponse.json({ error: "Enter a name between 2 and 80 characters" }, { status: 400 });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: "Enter a valid email address" }, { status: 400 });
  if (email !== user.email) {
    const existing = await findUserByEmail(email);
    if (existing && existing.id !== user.id) return NextResponse.json({ error: "An account with this email already exists" }, { status: 409 });
  }

  await updateUser(user.id, { name, email });
  const updated = await (await import("@/lib/auth")).findUserById(user.id);
  return NextResponse.json({ user: updated ? publicUser(updated) : publicUser({ ...user, name, email }) });
}

export async function PUT(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Please sign in" }, { status: 401 });
  const body = await request.json();
  const currentPassword = typeof body.currentPassword === "string" ? body.currentPassword : "";
  const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";
  if (!verifyPassword(currentPassword, user.passwordHash)) return NextResponse.json({ error: "Current password is incorrect" }, { status: 401 });
  if (newPassword.length < 8 || newPassword.length > 128) return NextResponse.json({ error: "New password must be at least 8 characters" }, { status: 400 });
  await updateUser(user.id, { passwordHash: hashPassword(newPassword) });
  return NextResponse.json({ success: true });
}

export async function DELETE() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Please sign in" }, { status: 401 });
  await deleteUser(user.id);
  await deleteSession();
  const cookieStore = await cookies();
  cookieStore.set("nova_session", "", { httpOnly: true, path: "/", maxAge: 0 });
  return NextResponse.json({ success: true });
}
