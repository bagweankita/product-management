# Nova Store

A responsive ecommerce demo built for the Senior Full-Stack Developer practical assessment. It includes a Next.js storefront, MongoDB-backed product and order APIs, optional Elasticsearch search, browser notifications, and a Firebase Cloud Messaging backend.

**Live demo:** [product-management-nine-omega.vercel.app](https://product-management-nine-omega.vercel.app)

## Features

- Product listing with responsive cards, loading, error, and empty states
- Product search by name, category, and description
- Product and order persistence with MongoDB
- Checkout form, server-side product/price lookup, validation, and unique order IDs
- Public order history page at `/orders`, showing order summaries without customer contact details
- Browser notification after successful order placement when permission is granted
- FCM backend and Android/iOS device-token registration endpoint
- Explicit mock fallbacks when MongoDB, Elasticsearch, or Firebase is unavailable

## Requirements

- Node.js and npm
- MongoDB locally or a MongoDB Atlas cluster
- Optional: Elasticsearch endpoint
- Optional: Firebase service-account credentials and registered mobile device tokens

## Run locally

Install dependencies and copy the example environment file:

```powershell
npm install
Copy-Item .env.example .env.local
npm run dev
```

In Command Prompt or a Unix shell, use `copy .env.example .env.local` or `cp .env.example .env.local`, respectively.

Open [http://localhost:3000](http://localhost:3000). Add your MongoDB connection string to `.env.local`:

```env
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-host>/product_management?retryWrites=true&w=majority
MONGODB_DB_NAME=product_management
```

Do not commit `.env.local` or paste database credentials into source files or chat. `.env*` files are ignored by Git.

If MongoDB is available and the `products` collection is empty, the app inserts the sample catalog. Without MongoDB, product listing and order creation use an explicit mock fallback; mock orders are not persisted.

## Environment variables

| Variable | Required for | Description |
|---|---|---|
| `MONGODB_URI` | Live MongoDB | MongoDB connection URI |
| `MONGODB_DB_NAME` | Live MongoDB | Database name; defaults to `product_management` |
| `ELASTICSEARCH_URL` | Live Elasticsearch | Elasticsearch node URL |
| `ELASTICSEARCH_API_KEY` | Secured Elasticsearch | Optional API key |
| `ELASTICSEARCH_INDEX` | Elasticsearch | Product index; defaults to `products` |
| `FIREBASE_PROJECT_ID` | Live FCM | Firebase project ID |
| `FIREBASE_CLIENT_EMAIL` | Live FCM | Service-account client email |
| `FIREBASE_PRIVATE_KEY` | Live FCM | Service-account private key; escaped newlines are supported |

For Vercel, add `MONGODB_URI` and `MONGODB_DB_NAME` in **Project Settings → Environment Variables**, choose the appropriate deployment environments, save, and redeploy. Confirm the Atlas network access rules allow connections from the deployment.

## Pages

| Path | Description |
|---|---|
| `/` | Product catalog, search, checkout, and browser notification permission |
| `/orders` | Order history from MongoDB, with search, refresh, and summary metrics |

## API

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/products` | Read products from MongoDB; seed the catalog when the collection is empty; sync products to Elasticsearch when configured |
| `GET` | `/api/search?q=<term>` | Search via Elasticsearch when configured, otherwise search the MongoDB catalog |
| `POST` | `/api/orders` | Validate customer details, retrieve the product and price server-side, save an order, and attempt FCM delivery |
| `GET` | `/api/orders` | Fetch order summaries from MongoDB; customer contact details are excluded |
| `POST` | `/api/device-tokens` | Register an Android/iOS FCM token in MongoDB |

### Place an order

`POST /api/orders` accepts JSON:

```json
{
  "productId": "prd-headphones",
  "customerName": "Jane Smith",
  "email": "jane@example.com",
  "phone": "+1 555 0123",
  "address": "123 Main Street"
}
```

The server uses the product record to determine its name and price; client-submitted prices are not trusted. Successful responses include the generated order ID, storage mode, and push-notification result.

### Register a mobile device token

`POST /api/device-tokens` accepts:

```json
{
  "token": "<FCM-registration-token>",
  "platform": "android"
}
```

Use `"ios"` for iOS devices. Tokens are upserted into MongoDB's `device_tokens` collection.

## Data collections

- `products`: product catalog
- `orders`: order IDs, product details, customer details, status, and creation time
- `device_tokens`: FCM registration tokens and platform

The `GET /api/orders` endpoint is currently public and returns order summaries only. It does not expose customer name, email, phone, or address.

## Search integration

When `ELASTICSEARCH_URL` is configured, a product-list request creates the configured index if needed and syncs MongoDB products. Search then uses Elasticsearch multi-match queries across product name, category, and description. If Elasticsearch is not configured or a search request fails, the search service logs the failure and falls back to MongoDB.

## Notifications

### Browser notifications

The storefront requests permission only after the user selects the notifications control. A successful order triggers a browser notification containing the order ID. Notifications require a supported browser and permission; deployed sites must use HTTPS.

### Firebase Cloud Messaging

After an order is saved, the backend sends an FCM notification to registered tokens when Firebase credentials are configured. The payload contains the notification title, message, and `orderId`. Missing Firebase credentials or tokens are reported as mock/no-recipient results; a push failure does not undo a saved order.

For a mobile app:

1. Configure Firebase Cloud Messaging for the Android or iOS application.
2. Request notification permission and generate an FCM registration token using the platform Firebase SDK.
3. Send that token to `POST /api/device-tokens`.
4. Handle messages in the foreground with the platform SDK's foreground callback; background notification messages are displayed through the platform notification system.
5. For iOS, configure APNs credentials and enable remote-notification capabilities.

This repository contains the backend integration and token API, but no native Android/iOS project or APK/AAB/IPA builds.

## Project structure

```text
src/
  app/
    api/
      device-tokens/route.ts
      orders/route.ts
      products/route.ts
      search/route.ts
    orders/page.tsx
    page.tsx
  lib/
    catalog.ts
    mongodb.ts
    push.ts
    search.ts
```

## Validation

```powershell
npm run lint
npm run build
```

## Assessment status

- Product listing, checkout, validation, order storage, and order history: implemented
- MongoDB: live when `MONGODB_URI` is configured
- Elasticsearch: integration and index synchronization implemented; requires an Elasticsearch service to run live
- Browser notifications: implemented; requires browser permission
- FCM backend: implemented; live delivery requires Firebase credentials and mobile registration tokens
- Native mobile builds and deployment configuration: not included in this repository
