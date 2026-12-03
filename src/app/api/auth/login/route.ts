import { NextResponse } from "next/server";
import { loginStaff } from "@/lib/auth";
import { requestMeta } from "@/lib/authz";
import { checkRateLimit } from "@/lib/rateLimit";
import { createSession, sessionCookieOptions } from "@/lib/session";

export async function POST(request: Request) {
  const { ipAddress, userAgent } = requestMeta(request);
  const limit = checkRateLimit(`login:${ipAddress}`, 10, 5 * 60 * 1000);

  if (!limit.allowed) {
    return NextResponse.json(
      {
        success: false,
        error: "Terlalu banyak percobaan login. Silakan coba lagi nanti.",
      },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      }
    );
  }

  try {
    const body = await request.json();
    const email = typeof body?.email === "string" ? body.email.trim() : "";
    const password = typeof body?.password === "string" ? body.password : "";

    if (!email || !password) {
      return NextResponse.json(
        { success: false, error: "Email dan kata sandi wajib diisi." },
        { status: 400 }
      );
    }

    const result = await loginStaff(email, password, ipAddress, userAgent);

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: 401 }
      );
    }

    const session = await createSession(result.user);
    const response = NextResponse.json({
      success: true,
      data: { user: session.user, expiresAt: session.expiresAt },
    });

    response.cookies.set({
      ...sessionCookieOptions(),
      value: session.token,
    });

    return response;
  } catch (error) {
    console.error("Login failed:", error);
    return NextResponse.json(
      { success: false, error: "Terjadi kesalahan server saat login." },
      { status: 500 }
    );
  }
}
