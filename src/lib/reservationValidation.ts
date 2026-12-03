import type { NewReservationInput, ReservationRules } from "@/types";

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const PHONE_PATTERN = /^[+()\d\s-]{7,30}$/;

export function validateReservationInput(
  input: NewReservationInput,
  rules: ReservationRules
): string | null {
  const name = input.customerName.trim();
  if (name.length < 2 || name.length > 120) {
    return "Nama pemesan harus antara 2 dan 120 karakter.";
  }

  const phone = input.customerPhone.trim();
  if (!PHONE_PATTERN.test(phone)) {
    return "Nomor WhatsApp tidak valid.";
  }

  if (!DATE_PATTERN.test(input.bookingDate)) {
    return "Tanggal reservasi tidak valid.";
  }

  const bookingDate = new Date(`${input.bookingDate}T00:00:00`);
  if (Number.isNaN(bookingDate.getTime())) {
    return "Tanggal reservasi tidak valid.";
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (bookingDate < today) {
    return "Tanggal reservasi tidak boleh di masa lalu.";
  }

  if (!rules.isBookingOpen) {
    return "Penerimaan reservasi sedang ditutup. Silakan hubungi admin via Instagram.";
  }

  if (!Number.isInteger(input.guestCount) || input.guestCount < 1) {
    return "Jumlah tamu tidak valid.";
  }

  if (input.guestCount < rules.minGuests) {
    return `Jumlah tamu minimal ${rules.minGuests} orang.`;
  }

  if (
    input.guestCount > rules.maxGuests &&
    rules.overCapacityMode === "STRICT"
  ) {
    return `Jumlah tamu maksimal ${rules.maxGuests} orang.`;
  }

  if (!rules.availableDurations.includes(input.durationHours)) {
    return "Durasi reservasi yang dipilih tidak tersedia.";
  }

  if (!rules.availableTimeSlots.includes(input.bookingTime)) {
    return "Slot waktu reservasi yang dipilih tidak tersedia.";
  }

  if (!input.privacyConsent) {
    return "Persetujuan pelindungan data pribadi wajib dicentang.";
  }

  if ((input.customerNotes || "").length > 500) {
    return "Catatan reservasi maksimal 500 karakter.";
  }

  return null;
}
