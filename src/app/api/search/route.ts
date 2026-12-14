import { NextRequest, NextResponse } from "next/server";
import { searchProducts } from "@/lib/search";

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q")?.trim() || "";
  const result = await searchProducts(query);
  return NextResponse.json({ items: result.items, source: result.source });
}
