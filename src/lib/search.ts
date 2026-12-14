import { Client } from "@elastic/elasticsearch";
import { Product, products } from "./catalog";
import { getDatabase } from "./mongodb";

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

export async function indexProducts(items: Product[]): Promise<void> {
  const client = getClient();
  if (!client || items.length === 0) return;

  const exists = await client.indices.exists({ index });
  if (!exists) {
    await client.indices.create({
      index,
      mappings: {
        properties: {
          id: { type: "keyword" },
          name: { type: "text" },
          category: { type: "text" },
          description: { type: "text" },
          price: { type: "double" },
          image: { type: "keyword", index: false },
        },
      },
    });
  }

  const response = await client.bulk({
    refresh: "wait_for",
    operations: items.flatMap((product) => [
      { index: { _index: index, _id: product.id } },
      product,
    ]),
  });

  if (response.errors) {
    throw new Error(`Elasticsearch failed to index products in "${index}"`);
  }
}

export async function getAllProducts(): Promise<{ items: Product[]; source: "mongodb" | "mock" }> {
  const db = await getDatabase();
  if (db) {
    const stored = await db.collection<Product>("products").find({}).toArray();
    if (stored.length) return { items: stored, source: "mongodb" };

    await db.collection<Product>("products").insertMany(products);
    return { items: products, source: "mongodb" };
  }
  return { items: products, source: "mock" };
}

export async function searchProducts(query: string): Promise<{ items: Product[]; source: "elasticsearch" | "mongodb" | "mock" }> {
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
      return { items, source: "elasticsearch" };
    } catch (error) {
      console.error("Elasticsearch search failed; falling back to MongoDB", error);
    }
  }

  const catalog = await getAllProducts();
  if (!term) return catalog;

  const normalized = term.toLowerCase();
  const items = catalog.items.filter((product) =>
    [product.name, product.category, product.description].some((value) =>
      value.toLowerCase().includes(normalized),
    ),
  );
  return { items, source: catalog.source };
}
