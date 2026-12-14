import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { getDatabase } from "@/lib/mongodb";
import { sendPushToTokens } from "@/lib/push";

const memoryOrders: unknown[] = [];

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { productId, productName, price, customerName, email, phone, address } = body;

    if (!productId || !customerName || !email || !phone || !address) {
      return NextResponse.json({ error: "Customer name, email, phone and address are required" }, { status: 400 });
    }

    const orderId = `ORD-${randomUUID().slice(0, 8).toUpperCase()}`;
    const order = {
      orderId,
      productId,
      productName,
      price,
      customer: { name: customerName, email, phone, address },
      status: "confirmed",
      createdAt: new Date(),
    };

    const db = await getDatabase();
    if (db) {
      await db.collection("orders").insertOne(order);
      const tokens = await db.collection("device_tokens").distinct("token");
      await sendPushToTokens(tokens, {
        title: "Order confirmed",
        message: `Your order ${orderId} was placed successfully.`,
        orderId,
      });
    } else {
      memoryOrders.push(order);
    }

    return NextResponse.json({
      order,
      push: db ? "processed" : "mock",
      message: "Your order was placed successfully.",
    }, { status: 201 });
  } catch (error) {
    console.error("Failed to create order", error);
    return NextResponse.json({ error: "Unable to process the order" }, { status: 500 });
  }
}
