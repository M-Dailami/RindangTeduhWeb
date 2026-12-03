import { NextResponse } from "next/server";
import { deleteCategory, getCategories, saveCategory } from "@/lib/db";
import { MANAGEMENT_ROLES, requestMeta, requireSession } from "@/lib/authz";
import { StorageNotConfiguredError } from "@/lib/errors";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const categories = await getCategories();
    return NextResponse.json({ success: true, data: categories });
  } catch {
    return NextResponse.json(
      { success: false, error: "Gagal memuat kategori menu." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const guard = await requireSession(request, MANAGEMENT_ROLES);
  if (guard.response) return guard.response;

  try {
    const body = await request.json();
    const { ipAddress, userAgent } = requestMeta(request);

    if (!body?.name || typeof body.name !== "string") {
      return NextResponse.json(
        { success: false, error: "Nama kategori wajib diisi." },
        { status: 400 }
      );
    }

    const saved = await saveCategory(
      {
        id: typeof body.id === "string" ? body.id : undefined,
        name: body.name.trim(),
        slug: typeof body.slug === "string" ? body.slug : undefined,
        sortOrder: Number.isFinite(Number(body.sortOrder))
          ? Number(body.sortOrder)
          : undefined,
        isActive:
          body.isActive !== undefined ? Boolean(body.isActive) : true,
      },
      guard.session.user.fullName,
      guard.session.user.role,
      ipAddress,
      userAgent
    );

    return NextResponse.json({ success: true, data: saved });
  } catch (error: any) {
    if (error instanceof StorageNotConfiguredError || error?.name === "StorageNotConfiguredError") {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 503 }
      );
    }
    console.error("Save category failed:", error);
    return NextResponse.json(
      { success: false, error: "Gagal menyimpan kategori menu." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const guard = await requireSession(request, MANAGEMENT_ROLES);
  if (guard.response) return guard.response;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    const { ipAddress, userAgent } = requestMeta(request);

    if (!id) {
      return NextResponse.json(
        { success: false, error: "ID kategori diperlukan." },
        { status: 400 }
      );
    }

    const success = await deleteCategory(
      id,
      guard.session.user.fullName,
      guard.session.user.role,
      ipAddress,
      userAgent
    );

    return NextResponse.json({ success });
  } catch (error: any) {
    if (error instanceof StorageNotConfiguredError || error?.name === "StorageNotConfiguredError") {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 503 }
      );
    }
    console.error("Delete category failed:", error);
    return NextResponse.json(
      { success: false, error: "Gagal menghapus kategori menu." },
      { status: 500 }
    );
  }
}
