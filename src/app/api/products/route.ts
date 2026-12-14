import { NextResponse } from "next/server";
import { getAllProducts, indexProducts } from "@/lib/search";
import { getDatabase } from "@/lib/mongodb";

export async function GET() {
  try {
    const result = await getAllProducts();
    const db = await getDatabase();
    if (db && process.env.ELASTICSEARCH_URL) {
      try {
        await indexProducts(result.items);
      } catch (error) {
        console.error("Failed to sync MongoDB products to Elasticsearch", error);
      }
    }
    return NextResponse.json({ items: result.items, source: result.source });
  } catch (error) {
    console.error("Failed to fetch products", error);
    return NextResponse.json({ error: "Unable to fetch products" }, { status: 500 });
  }
}
