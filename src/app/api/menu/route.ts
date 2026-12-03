import { NextResponse } from "next/server";
import { deleteMenuItem, getMenuItems, saveMenuItem } from "@/lib/db";
import { MANAGEMENT_ROLES, requestMeta, requireSession } from "@/lib/authz";
import { StorageNotConfiguredError } from "@/lib/errors";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const items = await getMenuItems();
    return NextResponse.json({ success: true, data: items });
  } catch {
    return NextResponse.json(
      { success: false, error: "Gagal memuat item menu." },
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

    if (
      !body?.name ||
      !body?.categoryId ||
      body.price === undefined ||
      !Number.isFinite(Number(body.price)) ||
      Number(body.price) < 0
    ) {
      return NextResponse.json(
        { success: false, error: "Nama, kategori, dan harga wajib diisi." },
        { status: 400 }
      );
    }

    const saved = await saveMenuItem(
      {
        id: typeof body.id === "string" ? body.id : undefined,
        categoryId: String(body.categoryId),
        subcategory: typeof body.subcategory === "string" ? body.subcategory : "",
        name: String(body.name).trim(),
        description:
          typeof body.description === "string" ? body.description : "",
        price: Number(body.price),
        imageUrl: typeof body.imageUrl === "string" ? body.imageUrl : "",
        isAvailable:
          body.isAvailable !== undefined ? Boolean(body.isAvailable) : true,
        isFeatured:
          body.isFeatured !== undefined ? Boolean(body.isFeatured) : false,
        sortOrder: Number.isFinite(Number(body.sortOrder))
          ? Number(body.sortOrder)
          : undefined,
        tempOptions: Array.isArray(body.tempOptions)
          ? body.tempOptions.map(String)
          : [],
        badge: typeof body.badge === "string" ? body.badge : "",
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
    console.error("Save menu item failed:", error);
    return NextResponse.json(
      { success: false, error: "Gagal menyimpan menu item." },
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
        { success: false, error: "ID menu item diperlukan." },
        { status: 400 }
      );
    }

    const success = await deleteMenuItem(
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
    console.error("Delete menu item failed:", error);
    return NextResponse.json(
      { success: false, error: "Gagal menghapus menu item." },
      { status: 500 }
    );
  }
}
