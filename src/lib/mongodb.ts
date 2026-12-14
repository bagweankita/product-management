import { MongoClient, Db } from "mongodb";

let clientPromise: Promise<MongoClient> | null = null;

export function isMongoConfigured() {
  return Boolean(process.env.MONGODB_URI);
}

export async function getDatabase(): Promise<Db | null> {
  if (!isMongoConfigured()) return null;

  if (!clientPromise) {
    clientPromise = new MongoClient(process.env.MONGODB_URI as string).connect();
  }

  const client = await clientPromise;
  return client.db(process.env.MONGODB_DB_NAME || "product_management");
}
