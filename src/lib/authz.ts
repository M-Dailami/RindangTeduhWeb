import { NextResponse } from "next/server";
import type { AuthSession, UserRole } from "@/types";
import { getSessionFromRequest } from "@/lib/session";

export const MANAGEMENT_ROLES: UserRole[] = [
  "OWNER",
  "MANAGEMENT",
  "DEVELOPER",
];

export const STAFF_ROLES: UserRole[] = [
  "OWNER",
  "MANAGEMENT",
  "DEVELOPER",
  "CASHIER",
];

export const OWNER_ROLES: UserRole[] = ["OWNER", "DEVELOPER"];

type GuardResult =
  | { session: AuthSession; response: null }
  | { session: null; response: NextResponse };

export async function requireSession(
  request: Request,
  allowedRoles?: UserRole[]
): Promise<GuardResult> {
  const session = await getSessionFromRequest(request);

  if (!session) {
    return {
      session: null,
      response: NextResponse.json(
        { success: false, error: "Sesi tidak valid atau sudah berakhir." },
        { status: 401 }
      ),
    };
  }

  if (allowedRoles && !allowedRoles.includes(session.user.role)) {
    return {
      session: null,
      response: NextResponse.json(
        { success: false, error: "Anda tidak memiliki akses untuk tindakan ini." },
        { status: 403 }
      ),
    };
  }

  return { session, response: null };
}

export function requestMeta(request: Request) {
  return {
    ipAddress:
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      "127.0.0.1",
    userAgent: request.headers.get("user-agent") || "Browser",
  };
}
