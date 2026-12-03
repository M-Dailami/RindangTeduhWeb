import type { AuthSession } from "@/types";

export const SESSION_COOKIE = "rt_session";
export const SESSION_TTL_MS = 30 * 60 * 1000;

const encoder = new TextEncoder();

type SessionPayload = {
  user: AuthSession["user"];
  iat: number;
  exp: number;
};

function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (secret && secret.length >= 32) {
    return secret;
  }
  if (process.env.NODE_ENV !== "production") {
    // Local development only. Production requires SESSION_SECRET.
    return "dev-only-session-secret-change-before-deploying";
  }
  throw new Error(
    "SESSION_SECRET is missing or shorter than 32 characters. Set it in the Vercel project environment variables."
  );
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(value: string): Uint8Array<ArrayBuffer> {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  const buffer = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function importKey(): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(getSessionSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

export async function createSession(
  user: AuthSession["user"]
): Promise<AuthSession> {
  const issuedAt = Date.now();
  const expiresAt = issuedAt + SESSION_TTL_MS;
  const payload: SessionPayload = { user, iat: issuedAt, exp: expiresAt };
  const body = toBase64Url(encoder.encode(JSON.stringify(payload)));
  const key = await importKey();
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(body));
  const token = `${body}.${toBase64Url(new Uint8Array(signature))}`;

  return { user, token, expiresAt };
}

export async function verifySessionToken(
  token: string | undefined | null
): Promise<AuthSession | null> {
  if (!token) return null;

  try {
    const separator = token.lastIndexOf(".");
    if (separator <= 0 || separator === token.length - 1) return null;

    const body = token.slice(0, separator);
    const signature = fromBase64Url(token.slice(separator + 1));
    const key = await importKey();
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      signature,
      encoder.encode(body)
    );
    if (!valid) return null;

    const payload = JSON.parse(
      new TextDecoder().decode(fromBase64Url(body))
    ) as SessionPayload;

    if (!payload?.user?.id || !payload?.user?.role || !payload?.exp) {
      return null;
    }
    if (Date.now() >= payload.exp) return null;

    return {
      user: payload.user,
      token,
      expiresAt: payload.exp,
    };
  } catch {
    return null;
  }
}

export function readSessionCookie(cookieHeader: string | null): string | null {
  if (!cookieHeader) return null;
  const match = cookieHeader.match(/(?:^|;\s*)rt_session=([^;]+)/);
  if (!match) return null;
  const value = match[1].trim();
  return value || null;
}

export async function getSessionFromRequest(
  request: Request
): Promise<AuthSession | null> {
  const token = readSessionCookie(request.headers.get("cookie"));
  return verifySessionToken(token);
}

export function sessionCookieOptions() {
  return {
    name: SESSION_COOKIE,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  };
}
