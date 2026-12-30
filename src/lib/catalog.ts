export const DEMO_STOCK_QUANTITY = 2;

export type Product = {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  image: string;
  stockQuantity: number;
};

export const products: Product[] = [
  {
    id: "prd-headphones",
    name: "Nova Wireless Headphones",
    description: "Immersive sound with active noise cancellation and 30-hour battery life.",
    price: 149.99,
    category: "Audio",
    image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80",
    stockQuantity: DEMO_STOCK_QUANTITY,
  },
  {
    id: "prd-watch",
    name: "Pulse Smart Watch",
    description: "Track fitness, sleep and notifications with a bright always-on display.",
    price: 219.00,
    category: "Wearables",
    image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80",
    stockQuantity: DEMO_STOCK_QUANTITY,
  },
  {
    id: "prd-camera",
    name: "Frame Mirrorless Camera",
    description: "A compact 24MP camera built for sharp stills and cinematic 4K video.",
    price: 899.00,
    category: "Cameras",
    image: "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=900&q=80",
    stockQuantity: DEMO_STOCK_QUANTITY,
  },
  {
    id: "prd-speaker",
    name: "Echo Mini Speaker",
    description: "Room-filling portable sound with water resistance and voice assistant support.",
    price: 79.50,
    category: "Audio",
    image: "https://images.unsplash.com/photo-1608156639585-b3a032ef9689?auto=format&fit=crop&w=900&q=80",
    stockQuantity: DEMO_STOCK_QUANTITY,
  },
  {
    id: "prd-laptop",
    name: "AirLite 14 Laptop",
    description: "Thin, light and fast with a 14-inch display for work and entertainment.",
    price: 1299.00,
    category: "Computers",
    image: "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=900&q=80",
    stockQuantity: DEMO_STOCK_QUANTITY,
  },
  {
    id: "prd-phone",
    name: "Orbit Pro Phone",
    description: "A premium triple-camera smartphone with all-day battery and 5G.",
    price: 749.00,
    category: "Phones",
    image: "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=900&q=80",
    stockQuantity: DEMO_STOCK_QUANTITY,
  },
];
