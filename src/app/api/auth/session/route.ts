import { NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/session";

export async function GET(request: Request) {
  const session = await getSessionFromRequest(request);

  if (!session) {
    return NextResponse.json(
      { success: false, error: "Sesi tidak valid atau sudah berakhir." },
      { status: 401 }
    );
  }

  return NextResponse.json({
    success: true,
    data: { user: session.user, expiresAt: session.expiresAt },
  });
}
