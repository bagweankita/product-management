import { NextResponse } from "next/server";
import { getAllProducts } from "@/lib/search";
import { getDatabase } from "@/lib/mongodb";

export async function GET() {
  try {
    const db = await getDatabase();
    if (db) {
      await db.collection("products").find({}).limit(1).hasNext().then(async (hasProducts) => {
        if (!hasProducts) {
          const { products } = await import("@/lib/catalog");
          await db.collection("products").insertMany(products);
        }
      });
    }
    const items = await getAllProducts();
    return NextResponse.json({ items, source: db ? "mongodb" : "mock" });
  } catch (error) {
    console.error("Failed to fetch products", error);
    return NextResponse.json({ error: "Unable to fetch products" }, { status: 500 });
  }
}
