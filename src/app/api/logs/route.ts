import { NextResponse } from "next/server";
import { getActivityLogs } from "@/lib/db";
import { OWNER_ROLES, requireSession } from "@/lib/authz";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const guard = await requireSession(request, OWNER_ROLES);
  if (guard.response) return guard.response;

  try {
    const logs = await getActivityLogs();
    return NextResponse.json({ success: true, data: logs });
  } catch {
    return NextResponse.json(
      { success: false, error: "Gagal memuat log aktivitas." },
      { status: 500 }
    );
  }
}
