# Nova Store - Senior Full-Stack Technical Assessment

A Next.js ecommerce demo with product listing, search, checkout and notification flows.

## Run locally

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`. MongoDB and Elasticsearch are optional for the demo; without their environment variables, seed products and local filtering are used.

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

## APIs

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/products` | List products |
| `GET` | `/api/search?q=` | Search name, category and description |
| `POST` | `/api/orders` | Create and confirm an order |
| `POST` | `/api/device-tokens` | Register an Android or iOS FCM token |

## Architecture

- `src/app/page.tsx`: storefront, search, checkout and browser notifications
- `src/app/api/*`: REST API handlers
- `src/lib/catalog.ts`: seed product data
- `src/lib/mongodb.ts`: MongoDB connection service
- `src/lib/search.ts`: Elasticsearch and local search
- `src/lib/push.ts`: Firebase Admin and mock push service

## Elasticsearch

Set `ELASTICSEARCH_URL` and optionally `ELASTICSEARCH_API_KEY`. Search uses a multi-match query across product name, category and description. If Elasticsearch is unavailable or not configured, the app falls back to local case-insensitive filtering.

## Firebase Cloud Messaging

The order API calls Firebase Admin after order creation if credentials and registered device tokens exist. Without credentials, it explicitly reports mock mode and does not present the integration as live.

Mobile integration:

1. Configure Firebase in the Android/iOS app and enable Cloud Messaging.
2. Request notification permission and generate the FCM registration token.
3. Send the token to `POST /api/device-tokens` with `platform: "android"` or `"ios"`.
4. Store tokens in MongoDB and remove invalid or revoked tokens.
5. Android/iOS foreground handlers render incoming messages in-app; background notifications use the platform notification tray.
6. iOS additionally requires APNs registration and the appropriate foreground/background entitlements.

The backend payload includes title, body message and `orderId`. APK/AAB and IPA builds are not included.
