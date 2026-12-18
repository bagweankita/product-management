import { randomUUID, scryptSync, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { getDatabase } from "@/lib/mongodb";

export type PublicUser = {
  id: string;
  name: string;
  email: string;
  createdAt: string;
};

type UserRecord = PublicUser & {
  passwordHash: string;
};

const SESSION_COOKIE = "nova_session";
const memoryUsers = new Map<string, UserRecord>();
const memorySessions = new Map<string, string>();

export function hashPassword(password: string) {
  const salt = randomUUID().replace(/-/g, "");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

export function verifyPassword(password: string, storedHash: string) {
  const [algorithm, salt, expected] = storedHash.split("$");
  if (algorithm !== "scrypt" || !salt || !expected) return false;
  const actual = scryptSync(password, salt, 64);
  const expectedBuffer = Buffer.from(expected, "hex");
  return expectedBuffer.length === actual.length && timingSafeEqual(expectedBuffer, actual);
}

export function publicUser(user: UserRecord): PublicUser {
  return { id: user.id, name: user.name, email: user.email, createdAt: user.createdAt };
}

export async function findUserByEmail(email: string) {
  const db = await getDatabase();
  if (db) {
    const user = await db.collection("users").findOne({ email });
    if (user) {
      return {
        id: String(user._id),
        name: String(user.name),
        email: String(user.email),
        createdAt: user.createdAt instanceof Date ? user.createdAt.toISOString() : String(user.createdAt),
        passwordHash: String(user.passwordHash),
      } satisfies UserRecord;
    }
  }
  return Array.from(memoryUsers.values()).find((user) => user.email === email) || null;
}

export async function findUserById(id: string) {
  const db = await getDatabase();
  if (db) {
    try {
      const { ObjectId } = await import("mongodb");
      const user = await db.collection("users").findOne({ _id: new ObjectId(id) });
      if (user) {
        return {
          id: String(user._id),
          name: String(user.name),
          email: String(user.email),
          createdAt: user.createdAt instanceof Date ? user.createdAt.toISOString() : String(user.createdAt),
          passwordHash: String(user.passwordHash),
        } satisfies UserRecord;
      }
    } catch {
      // Invalid or non-Mongo user IDs fall through to memory users.
    }
  }
  return memoryUsers.get(id) || null;
}

export async function createUser(name: string, email: string, password: string) {
  if (await findUserByEmail(email)) throw new Error("An account with this email already exists");

  const id = randomUUID();
  const createdAt = new Date().toISOString();
  const user: UserRecord = { id, name, email, createdAt, passwordHash: hashPassword(password) };
  const db = await getDatabase();
  if (db) {
    const result = await db.collection("users").insertOne({
      name,
      email,
      passwordHash: user.passwordHash,
      createdAt: new Date(createdAt),
    });
    user.id = String(result.insertedId);
  } else {
    memoryUsers.set(id, user);
  }
  return user;
}

export async function createSession(userId: string) {
  const token = randomUUID();
  const db = await getDatabase();
  if (db) {
    await db.collection("sessions").insertOne({
      token,
      userId,
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    });
  } else {
    memorySessions.set(token, userId);
  }
  return token;
}

export async function getSessionUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const db = await getDatabase();
  let userId: string | null = null;
  if (db) {
    const session = await db.collection("sessions").findOne({ token, expiresAt: { $gt: new Date() } });
    userId = session ? String(session.userId) : null;
  } else {
    userId = memorySessions.get(token) || null;
  }
  return userId ? findUserById(userId) : null;
}

export async function getSessionToken() {
  const cookieStore = await cookies();
  return cookieStore.get(SESSION_COOKIE)?.value || null;
}

export async function deleteSession() {
  const token = await getSessionToken();
  if (!token) return;
  const db = await getDatabase();
  if (db) await db.collection("sessions").deleteMany({ token });
  memorySessions.delete(token);
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 30 * 24 * 60 * 60,
  };
}

export async function updateUser(userId: string, updates: { name?: string; email?: string; passwordHash?: string }) {
  const db = await getDatabase();
  if (db) {
    const { ObjectId } = await import("mongodb");
    await db.collection("users").updateOne({ _id: new ObjectId(userId) }, { $set: updates });
  } else {
    const user = memoryUsers.get(userId);
    if (user) Object.assign(user, updates);
  }
}

export async function deleteUser(userId: string) {
  const db = await getDatabase();
  if (db) {
    const { ObjectId } = await import("mongodb");
    await db.collection("users").deleteOne({ _id: new ObjectId(userId) });
    await db.collection("sessions").deleteMany({ userId });
    await db.collection("orders").deleteMany({ userId });
  } else {
    memoryUsers.delete(userId);
    for (const [token, ownerId] of memorySessions) {
      if (ownerId === userId) memorySessions.delete(token);
    }
  }
}

