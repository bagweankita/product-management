import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { Product } from "@/lib/catalog";
import { getAllProducts } from "@/lib/search";
import ProductDetails from "./ProductDetails";

export const instant = false;

function toClientProduct(product: Product): Product {
  return {
    id: product.id,
    name: product.name,
    description: product.description,
    price: product.price,
    category: product.category,
    image: product.image,
    stockQuantity: product.stockQuantity,
  };
}

export async function generateMetadata({
  params,
}: PageProps<"/products/[id]">): Promise<Metadata> {
  const { id } = await params;
  const { items } = await getAllProducts();
  const product = items.find((item) => item.id === id);

  return {
    title: product ? `${product.name} | Nova Store` : "Product not found | Nova Store",
    description: product?.description,
  };
}

export default async function ProductDetailsPage({
  params,
}: PageProps<"/products/[id]">) {
  const { id } = await params;
  const { items } = await getAllProducts();
  const product = items.find((item) => item.id === id);

  if (!product) notFound();

  const related = items
    .filter((item) => item.id !== product.id)
    .slice(0, 3);

  return (
    <ProductDetails
      product={toClientProduct(product)}
      related={related.map(toClientProduct)}
    />
  );
}
