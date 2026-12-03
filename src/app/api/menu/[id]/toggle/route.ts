import { NextResponse } from "next/server";
import { toggleMenuItemStock } from "@/lib/db";
import { STAFF_ROLES, requestMeta, requireSession } from "@/lib/authz";
import { StorageNotConfiguredError } from "@/lib/errors";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  const guard = await requireSession(request, STAFF_ROLES);
  if (guard.response) return guard.response;

  try {
    const { ipAddress, userAgent } = requestMeta(request);

    const updated = await toggleMenuItemStock(
      params.id,
      guard.session.user.fullName,
      guard.session.user.role,
      ipAddress,
      userAgent
    );

    if (!updated) {
      return NextResponse.json(
        { success: false, error: "Menu tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: updated });
  } catch (error: any) {
    if (error instanceof StorageNotConfiguredError || error?.name === "StorageNotConfiguredError") {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 503 }
      );
    }
    console.error("Toggle menu stock failed:", error);
    return NextResponse.json(
      { success: false, error: "Gagal mengubah ketersediaan menu." },
      { status: 500 }
    );
  }
}
