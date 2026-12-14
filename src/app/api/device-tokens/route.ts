import { NextRequest, NextResponse } from "next/server";
import { getDatabase } from "@/lib/mongodb";

export async function POST(request: NextRequest) {
  try {
    const body: unknown = await request.json();
    if (typeof body !== "object" || body === null || Array.isArray(body)) {
      return NextResponse.json({ error: "Request body must be a JSON object" }, { status: 400 });
    }
    const { token, platform } = body as { token?: unknown; platform?: unknown };
    if (typeof token !== "string" || token.trim().length < 20 || token.length > 4096) {
      return NextResponse.json({ error: "A valid device token is required" }, { status: 400 });
    }
    if (platform !== "android" && platform !== "ios") {
      return NextResponse.json({ error: "Platform must be android or ios" }, { status: 400 });
    }

    const db = await getDatabase();
    if (!db) {
      return NextResponse.json({ stored: false, mode: "mock", message: "MongoDB is not configured" });
    }

    await db.collection("device_tokens").updateOne(
      { token },
      { $set: { token, platform, updatedAt: new Date() } },
      { upsert: true },
    );
    return NextResponse.json({ stored: true, mode: "mongodb" });
  } catch (error) {
    console.error("Failed to register device token", error);
    return NextResponse.json({ error: "Unable to register device token" }, { status: 500 });
  }
}
