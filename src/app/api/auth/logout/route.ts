import { NextResponse } from "next/server";
import { recordActivity } from "@/lib/db";
import { requestMeta } from "@/lib/authz";
import { getSessionFromRequest, SESSION_COOKIE } from "@/lib/session";

export async function POST(request: Request) {
  const { ipAddress, userAgent } = requestMeta(request);

  try {
    const session = await getSessionFromRequest(request);

    if (session) {
      await recordActivity({
        userId: session.user.id,
        userName: session.user.fullName,
        userRole: session.user.role,
        actionType: "LOGOUT",
        description: `Pengguna ${session.user.fullName} keluar dari sistem (logout).`,
        ipAddress,
        userAgent,
      });
    }

    const response = NextResponse.json({
      success: true,
      message: "Berhasil keluar dari sesi.",
    });

    response.cookies.set({
      name: SESSION_COOKIE,
      value: "",
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    });

    return response;
  } catch (error) {
    console.error("Logout failed:", error);
    return NextResponse.json(
      { success: false, error: "Gagal memproses logout." },
      { status: 500 }
    );
  }
}
