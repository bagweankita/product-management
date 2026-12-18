import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { deleteSession } from "@/lib/auth";

export async function POST() {
  await deleteSession();
  const cookieStore = await cookies();
  cookieStore.set("nova_session", "", { httpOnly: true, path: "/", maxAge: 0 });
  return NextResponse.json({ success: true });
}
