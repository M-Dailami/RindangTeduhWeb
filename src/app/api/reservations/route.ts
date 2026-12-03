import { NextResponse } from "next/server";
import {
  createReservation,
  getReservations,
  updateReservationStatus,
} from "@/lib/db";
import { RateLimitError, StorageNotConfiguredError, ValidationError } from "@/lib/errors";
import { checkRateLimit } from "@/lib/rateLimit";
import {
  STAFF_ROLES,
  requestMeta,
  requireSession,
} from "@/lib/authz";
import type { ReservationStatus } from "@/types";

export const dynamic = "force-dynamic";

const VALID_STATUSES: ReservationStatus[] = [
  "PENDING",
  "CONFIRMED",
  "REJECTED",
  "CANCELLED",
  "COMPLETED",
];

export async function GET(request: Request) {
  const guard = await requireSession(request, STAFF_ROLES);
  if (guard.response) return guard.response;

  try {
    const reservations = await getReservations();
    return NextResponse.json({ success: true, data: reservations });
  } catch (error) {
    console.error("Load reservations failed:", error);
    return NextResponse.json(
      { success: false, error: "Gagal memuat data reservasi." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const { ipAddress, userAgent } = requestMeta(request);
  const limit = checkRateLimit(`reservation:${ipAddress}`, 5, 10 * 60 * 1000);

  if (!limit.allowed) {
    return NextResponse.json(
      {
        success: false,
        error: "Terlalu banyak pengajuan. Silakan coba lagi beberapa menit lagi.",
      },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      }
    );
  }

  try {
    const body = await request.json();

    if (
      !body?.customerName ||
      !body?.customerPhone ||
      !body?.bookingDate ||
      !body?.bookingTime ||
      !body?.durationHours ||
      !body?.guestCount ||
      !body?.privacyConsent
    ) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Mohon lengkapi seluruh kolom formulir dan centang persetujuan privasi.",
        },
        { status: 400 }
      );
    }

    const created = await createReservation(
      {
        customerName: String(body.customerName).trim(),
        customerPhone: String(body.customerPhone).trim(),
        bookingDate: String(body.bookingDate),
        bookingTime: String(body.bookingTime),
        durationHours: Number(body.durationHours),
        guestCount: Number(body.guestCount),
        customerNotes:
          typeof body.customerNotes === "string"
            ? body.customerNotes.trim()
            : "",
        privacyConsent: Boolean(body.privacyConsent),
      },
      ipAddress,
      userAgent
    );

    return NextResponse.json({ success: true, data: created });
  } catch (error: any) {
    if (error instanceof ValidationError || error?.name === "ValidationError") {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 400 }
      );
    }
    if (error instanceof RateLimitError || error?.name === "RateLimitError") {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 429 }
      );
    }
    if (error instanceof StorageNotConfiguredError || error?.name === "StorageNotConfiguredError") {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 503 }
      );
    }
    console.error("Create reservation failed:", error);
    return NextResponse.json(
      { success: false, error: "Gagal menyimpan pengajuan reservasi." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const guard = await requireSession(request, STAFF_ROLES);
  if (guard.response) return guard.response;

  try {
    const body = await request.json();
    const { ipAddress, userAgent } = requestMeta(request);

    if (!body?.id || !body?.status) {
      return NextResponse.json(
        { success: false, error: "ID dan status reservasi wajib disertakan." },
        { status: 400 }
      );
    }

    if (!VALID_STATUSES.includes(body.status)) {
      return NextResponse.json(
        { success: false, error: "Status reservasi tidak valid." },
        { status: 400 }
      );
    }

    const updated = await updateReservationStatus(
      String(body.id),
      body.status as ReservationStatus,
      guard.session.user.fullName,
      guard.session.user.role,
      ipAddress,
      userAgent
    );

    if (!updated) {
      return NextResponse.json(
        { success: false, error: "Reservasi tidak ditemukan." },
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
    console.error("Update reservation status failed:", error);
    return NextResponse.json(
      { success: false, error: "Gagal memperbarui status reservasi." },
      { status: 500 }
    );
  }
}
