import { NextResponse } from "next/server";
import { getReservationRules, updateReservationRules } from "@/lib/db";
import { MANAGEMENT_ROLES, requestMeta, requireSession } from "@/lib/authz";
import { StorageNotConfiguredError } from "@/lib/errors";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const rules = await getReservationRules();
    return NextResponse.json({ success: true, data: rules });
  } catch {
    return NextResponse.json(
      { success: false, error: "Gagal memuat aturan reservasi." },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  const guard = await requireSession(request, MANAGEMENT_ROLES);
  if (guard.response) return guard.response;

  try {
    const body = await request.json();
    const { ipAddress, userAgent } = requestMeta(request);
    const updated = await updateReservationRules(
      body,
      guard.session.user.fullName,
      guard.session.user.role,
      ipAddress,
      userAgent
    );

    return NextResponse.json({ success: true, data: updated });
  } catch (error: any) {
    if (error instanceof StorageNotConfiguredError || error?.name === "StorageNotConfiguredError") {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 503 }
      );
    }
    console.error("Update reservation rules failed:", error);
    return NextResponse.json(
      { success: false, error: "Gagal memperbarui aturan reservasi." },
      { status: 500 }
    );
  }
}
