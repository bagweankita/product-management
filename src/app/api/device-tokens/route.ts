import { NextRequest, NextResponse } from "next/server";
import { getDatabase } from "@/lib/mongodb";

export async function POST(request: NextRequest) {
  const { token, platform = "unknown" } = await request.json();
  if (!token) return NextResponse.json({ error: "Device token is required" }, { status: 400 });

  const db = await getDatabase();
  if (!db) return NextResponse.json({ stored: true, mode: "mock", tokenRegistered: true });

  await db.collection("device_tokens").updateOne(
    { token },
    { $set: { token, platform, updatedAt: new Date() } },
    { upsert: true },
  );
  return NextResponse.json({ stored: true, mode: "mongodb", tokenRegistered: true });
}
