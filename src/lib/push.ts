import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getMessaging as createMessaging } from "firebase-admin/messaging";

export type PushPayload = {
  title: string;
  message: string;
  orderId: string;
};

let initialized = false;

function getMessaging() {
  if (initialized) return createMessaging();

  const hasCredentials =
    process.env.FIREBASE_PROJECT_ID &&
    process.env.FIREBASE_CLIENT_EMAIL &&
    process.env.FIREBASE_PRIVATE_KEY;

  if (!hasCredentials) return null;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY;
  if (!privateKey) return null;

  if (!getApps().length) {
    initializeApp({
      credential: cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: privateKey.replace(/\\n/g, "\n"),
      }),
    });
  }
  initialized = true;
  return createMessaging();
}

export async function sendPushToTokens(tokens: string[], payload: PushPayload) {
  const messaging = getMessaging();
  if (!messaging) {
    return { mode: "mock" as const, sent: 0, reason: "Firebase credentials are not configured" };
  }

  if (!tokens.length) {
    return { mode: "firebase" as const, sent: 0, reason: "No registered device tokens" };
  }

  const result = await messaging.sendEachForMulticast({
    tokens,
    notification: { title: payload.title, body: payload.message },
    data: { orderId: payload.orderId },
  });

  return { mode: "firebase" as const, sent: result.successCount, failed: result.failureCount };
}
