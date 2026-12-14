# Nova Store - Senior Full-Stack Technical Assessment

A Next.js ecommerce app with MongoDB-backed product listing and orders, Elasticsearch search integration, browser notifications and an FCM backend.

## Run locally

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`. MongoDB Atlas is configured through `MONGODB_URI`. The app seeds the MongoDB `products` collection with demo products when it is empty. Without MongoDB, the storefront uses an explicit mock catalog.

## Environment variables

| Variable | Purpose |
|---|---|
| `MONGODB_URI` | MongoDB connection string |
| `MONGODB_DB_NAME` | Database name, defaults to `product_management` |
| `ELASTICSEARCH_URL` | Elasticsearch node URL |
| `ELASTICSEARCH_API_KEY` | Optional Elasticsearch API key |
| `ELASTICSEARCH_INDEX` | Product index, defaults to `products` |
| `FIREBASE_PROJECT_ID` | Firebase project ID |
| `FIREBASE_CLIENT_EMAIL` | Firebase service-account client email |
| `FIREBASE_PRIVATE_KEY` | Firebase service-account private key |

Never commit `.env.local` or Firebase credentials.

The local `.env.local` file is git-ignored. Set the database and service variables there, then restart the development server.

## APIs

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/products` | List products |
| `GET` | `/api/search?q=` | Search name, category and description |
| `GET` | `/api/orders` | Fetch order summaries from MongoDB |
| `POST` | `/api/orders` | Validate customer data, look up the product price from the catalog, save the order and attempt FCM delivery |
| `POST` | `/api/device-tokens` | Upsert an Android or iOS FCM token into MongoDB |

Orders are stored in the `orders` collection, and mobile FCM tokens are stored in `device_tokens`. The order response reports whether storage and push used live services or a mock fallback.
Use `/orders` to view MongoDB order summaries. The public listing intentionally excludes customer contact details.

## Architecture

- `src/app/page.tsx`: storefront, search, checkout and browser notifications
- `src/app/api/*`: REST API handlers
- `src/lib/catalog.ts`: seed product data
- `src/lib/mongodb.ts`: MongoDB connection service
- `src/lib/search.ts`: Elasticsearch indexing/search and MongoDB-backed fallback search
- `src/lib/push.ts`: Firebase Admin and mock push service

## Elasticsearch

Set `ELASTICSEARCH_URL` and optionally `ELASTICSEARCH_API_KEY`. Loading the product listing syncs MongoDB products into the configured index, creating it with text mappings when needed. Search uses a multi-match query across product name, category and description. If Elasticsearch is unavailable or not configured, search falls back to the live MongoDB catalog; without MongoDB, it uses seed data.

## Firebase Cloud Messaging

The order API calls Firebase Admin after saving an order if credentials and registered device tokens exist. Without credentials, it explicitly reports mock mode and does not present the integration as live. A push delivery failure does not invalidate an order that was already saved.

Mobile integration:

1. Configure Firebase in the Android/iOS app and enable Cloud Messaging.
2. Request notification permission and generate the FCM registration token.
3. Send the token to `POST /api/device-tokens` with `platform: "android"` or `"ios"`.
4. Store tokens in MongoDB and remove invalid or revoked tokens.
5. Android/iOS foreground handlers render incoming messages in-app; background notifications use the platform notification tray.
6. iOS additionally requires APNs registration and the appropriate foreground/background entitlements.

The backend payload includes title, body message and `orderId`. Browser notifications run independently through the Web Notifications API after permission is granted. APK/AAB and IPA builds are not included.

## Assessment checklist

- Product listing, responsive layout, loading/error/empty states: implemented
- MongoDB product and order persistence: implemented; Atlas connection is configured locally
- Search by product name/category: Elasticsearch indexing and query are implemented; MongoDB fallback works when Elasticsearch is not configured
- Checkout, server-side product/price lookup, validation and unique order ID: implemented
- Browser order confirmation notification: implemented; requires browser permission
- FCM backend and device-token registration: implemented; live delivery requires Firebase credentials and real Android/iOS registration tokens
- Mobile app builds, deployment and GitHub submission: not included
