import { Client } from "@elastic/elasticsearch";
import { Product, products } from "./catalog";

const index = process.env.ELASTICSEARCH_INDEX || "products";

function getClient() {
  if (!process.env.ELASTICSEARCH_URL) return null;
  return new Client({
    node: process.env.ELASTICSEARCH_URL,
    ...(process.env.ELASTICSEARCH_API_KEY
      ? { auth: { apiKey: process.env.ELASTICSEARCH_API_KEY } }
      : {}),
  });
}

export async function getAllProducts(): Promise<Product[]> {
  const db = await import("./mongodb").then((module) => module.getDatabase());
  if (db) {
    const stored = await db.collection<Product>("products").find({}).toArray();
    if (stored.length) return stored;
  }
  return products;
}

export async function searchProducts(query: string): Promise<{ items: Product[]; mode: "elasticsearch" | "mock" }> {
  const term = query.trim();
  const client = getClient();

  if (term && client) {
    try {
      const response = await client.search<Product>({
        index,
        query: {
          bool: {
            should: [
              { multi_match: { query: term, fields: ["name^3", "category^2", "description"], fuzziness: "AUTO" } },
              { match_phrase_prefix: { name: term } },
            ],
            minimum_should_match: 1,
          },
        },
        size: 50,
      });

      const items = response.hits.hits
        .map((hit) => hit._source)
        .filter((item): item is Product => Boolean(item));
      return { items, mode: "elasticsearch" };
    } catch {
      // Fall through to the local implementation if Elasticsearch is unavailable.
    }
  }

  const catalog = await getAllProducts();
  if (!term) return { items: catalog, mode: "mock" };

  const normalized = term.toLowerCase();
  const items = catalog.filter((product) =>
    [product.name, product.category, product.description].some((value) =>
      value.toLowerCase().includes(normalized),
    ),
  );
  return { items, mode: "mock" };
}
