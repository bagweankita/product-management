import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import type { Product } from "@/lib/catalog";
import { getDatabase } from "@/lib/mongodb";
import { sendPushToTokens } from "@/lib/push";
import { decrementMockProductStock, getAllProducts } from "@/lib/search";
import { getSessionUser } from "@/lib/auth";

const memoryOrders: unknown[] = [];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Please sign in to view your orders" }, { status: 401 });
    const db = await getDatabase();
    if (!db) {
      return NextResponse.json({ orders: memoryOrders.filter((order) => isRecord(order) && order.userId === user.id), count: 0, source: "memory" });
    }

    const orders = await db.collection("orders").find({ userId: user.id }, {
      projection: {
        orderId: 1,
        productId: 1,
        productName: 1,
        price: 1,
        status: 1,
        createdAt: 1,
      },
    }).sort({ createdAt: -1 }).toArray();
    return NextResponse.json({ orders, count: orders.length, source: "mongodb" });
  } catch (error) {
    console.error("Failed to fetch orders", error);
    return NextResponse.json({ error: "Unable to fetch orders" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Please sign in to place an order" }, { status: 401 });
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON" }, { status: 400 });
  }

  if (!isRecord(body)) {
    return NextResponse.json({ error: "Request body must be a JSON object" }, { status: 400 });
  }

  const productId = typeof body.productId === "string" ? body.productId.trim() : "";
  const customerName = typeof body.customerName === "string" ? body.customerName.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const phone = typeof body.phone === "string" ? body.phone.trim() : "";
  const address = typeof body.address === "string" ? body.address.trim() : "";

  if (!productId || !customerName || !email || !phone || !address) {
    return NextResponse.json({ error: "Product ID, customer name, email, phone and address are required" }, { status: 400 });
  }
  if (customerName.length > 120 || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || phone.length > 40 || address.length > 500) {
    return NextResponse.json({ error: "One or more customer details are invalid" }, { status: 400 });
  }

  try {
    const { items } = await getAllProducts();
    const product = items.find((item) => item.id === productId);
    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const orderId = `ORD-${randomUUID().slice(0, 8).toUpperCase()}`;
    const order = {
      orderId,
      userId: user.id,
      productId: product.id,
      productName: product.name,
      price: product.price,
      customer: { name: customerName, email, phone, address },
      status: "confirmed",
      createdAt: new Date(),
    };
    const db = await getDatabase();
    let push: Awaited<ReturnType<typeof sendPushToTokens>> | { mode: "mock"; sent: 0; reason: string };
    if (db) {
      const inventory = await db.collection<Product>("products").updateOne(
        { id: product.id, stockQuantity: { $gt: 0 } },
        { $inc: { stockQuantity: -1 } },
      );
      if (inventory.modifiedCount !== 1) {
        return NextResponse.json({ error: "This product is out of stock" }, { status: 409 });
      }

      try {
        await db.collection("orders").insertOne(order);
      } catch (error) {
        try {
          const restored = await db.collection<Product>("products").updateOne(
            { id: product.id },
            { $inc: { stockQuantity: 1 } },
          );
          if (restored.modifiedCount !== 1) {
            console.error("Failed to restore product inventory after order save failed");
          }
        } catch (restoreError) {
          console.error("Failed to restore product inventory after order save failed", restoreError);
        }
        throw error;
      }

      const tokens = await db.collection("device_tokens").distinct("token");
      try {
        push = await sendPushToTokens(tokens.filter((token): token is string => typeof token === "string"), {
          title: "Order confirmed",
          message: `Your order ${orderId} was placed successfully.`,
          orderId,
        });
      } catch (error) {
        console.error("Order was saved, but push notification failed", error);
        push = { mode: "mock", sent: 0, reason: "Push notification delivery failed" };
      }
    } else {
      if (!decrementMockProductStock(product.id)) {
        return NextResponse.json({ error: "This product is out of stock" }, { status: 409 });
      }
      memoryOrders.push(order);
      push = { mode: "mock", sent: 0, reason: "MongoDB is not configured" };
    }

    return NextResponse.json({
      order,
      storage: db ? "mongodb" : "mock",
      push,
      message: "Your order was placed successfully.",
    }, { status: 201 });
  } catch (error) {
    console.error("Failed to create order", error);
    return NextResponse.json({ error: "Unable to process the order" }, { status: 500 });
  }
}
