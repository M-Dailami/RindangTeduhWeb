import { NextResponse } from "next/server";
import { getUsers } from "@/lib/db";
import { OWNER_ROLES, requireSession } from "@/lib/authz";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const guard = await requireSession(request, OWNER_ROLES);
  if (guard.response) return guard.response;

  try {
    const users = await getUsers();
    return NextResponse.json({ success: true, data: users });
  } catch {
    return NextResponse.json(
      { success: false, error: "Gagal memuat pengguna staf." },
      { status: 500 }
    );
  }
}
