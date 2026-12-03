import { revalidatePath } from "next/cache";
import {
  ActivityInput,
  ActivityLog,
  CafeSettings,
  MenuCategory,
  MenuItem,
  NewReservationInput,
  Reservation,
  ReservationRules,
  ReservationStatus,
  UserProfile,
} from "@/types";
import { initialData } from "@/data/initialData";
import { RateLimitError, ValidationError } from "@/lib/errors";
import { validateReservationInput } from "@/lib/reservationValidation";
import { supabaseAdmin } from "@/lib/supabase";

function db() {
  if (!supabaseAdmin) {
    throw new Error(
      "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY."
    );
  }
  return supabaseAdmin;
}

function fail(error: { message: string } | null, context: string): never {
  throw new Error(`${context}: ${error?.message || "unknown error"}`);
}

function triggerCacheRevalidation() {
  try {
    revalidatePath("/");
    revalidatePath("/menu");
    revalidatePath("/reservasi");
    revalidatePath("/admin");
  } catch {
    // revalidatePath is unavailable outside a request context.
  }
}

function mapSettings(row: Record<string, any>): CafeSettings {
  return {
    id: Number(row.id),
    cafeName: row.cafe_name,
    tagline: row.tagline,
    storyTitle: row.story_title,
    storyText: row.story_text,
    features: Array.isArray(row.features) ? row.features : [],
    address: row.address,
    mapsEmbedUrl: row.maps_embed_url || "",
    mapsLinkUrl: row.maps_link_url || "",
    instagramUrl: row.instagram_url || "",
    operatingHours: row.operating_hours,
    heroImageUrl: row.hero_image_url || undefined,
    heroCaptionTitle: row.hero_caption_title,
    heroCaptionDesc: row.hero_caption_desc,
    updatedAt: row.updated_at,
  };
}

function settingsRow(settings: CafeSettings) {
  return {
    id: 1,
    cafe_name: settings.cafeName,
    tagline: settings.tagline,
    story_title: settings.storyTitle,
    story_text: settings.storyText,
    features: settings.features,
    address: settings.address,
    maps_embed_url: settings.mapsEmbedUrl,
    maps_link_url: settings.mapsLinkUrl,
    instagram_url: settings.instagramUrl,
    operating_hours: settings.operatingHours,
    hero_image_url: settings.heroImageUrl || "",
    hero_caption_title: settings.heroCaptionTitle,
    hero_caption_desc: settings.heroCaptionDesc,
    updated_at: settings.updatedAt,
  };
}

function mapCategory(row: Record<string, any>): MenuCategory {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    sortOrder: Number(row.sort_order),
    isActive: Boolean(row.is_active),
  };
}

function mapMenuItem(row: Record<string, any>): MenuItem {
  return {
    id: row.id,
    categoryId: row.category_id,
    subcategory: row.subcategory || "",
    name: row.name,
    description: row.description || "",
    price: Number(row.price),
    imageUrl: row.image_url || "",
    isAvailable: Boolean(row.is_available),
    isFeatured: Boolean(row.is_featured),
    sortOrder: Number(row.sort_order),
    badge: row.badge || "",
    tempOptions: Array.isArray(row.temp_options) ? row.temp_options : [],
    updatedAt: row.updated_at,
  };
}

function mapRules(row: Record<string, any>): ReservationRules {
  return {
    id: Number(row.id),
    isBookingOpen: Boolean(row.is_booking_open),
    minGuests: Number(row.min_guests),
    maxGuests: Number(row.max_guests),
    overCapacityMode: row.over_capacity_mode,
    overCapacityNote: row.over_capacity_note || "",
    pricePerPerson: Number(row.price_per_person),
    pricePerHour: Number(row.price_per_hour),
    baseFee: Number(row.base_fee),
    availableDurations: Array.isArray(row.available_durations)
      ? row.available_durations
      : [],
    availableTimeSlots: Array.isArray(row.available_time_slots)
      ? row.available_time_slots
      : [],
    termsAndConditions: Array.isArray(row.terms_and_conditions)
      ? row.terms_and_conditions
      : [],
    updatedAt: row.updated_at,
  };
}

function rulesRow(rules: ReservationRules) {
  return {
    id: 1,
    is_booking_open: rules.isBookingOpen,
    min_guests: rules.minGuests,
    max_guests: rules.maxGuests,
    over_capacity_mode: rules.overCapacityMode,
    over_capacity_note: rules.overCapacityNote,
    price_per_person: rules.pricePerPerson,
    price_per_hour: rules.pricePerHour,
    base_fee: rules.baseFee,
    available_durations: rules.availableDurations,
    available_time_slots: rules.availableTimeSlots,
    terms_and_conditions: rules.termsAndConditions,
    updated_at: rules.updatedAt,
  };
}

function mapReservation(row: Record<string, any>): Reservation {
  return {
    id: row.id,
    bookingCode: row.booking_code,
    customerName: row.customer_name,
    customerPhone: row.customer_phone,
    bookingDate: row.booking_date,
    bookingTime: row.booking_time,
    durationHours: Number(row.duration_hours),
    guestCount: Number(row.guest_count),
    estimatedPrice: Number(row.estimated_price),
    customerNotes: row.customer_notes || "",
    status: row.status,
    privacyConsent: Boolean(row.privacy_consent),
    processedBy: row.processed_by || undefined,
    createdAt: row.created_at,
  };
}

function mapUser(row: Record<string, any>): UserProfile {
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    role: row.role,
    isActive: Boolean(row.is_active),
    lastLoginAt: row.last_login_at || undefined,
  };
}

function mapLog(row: Record<string, any>): ActivityLog {
  return {
    id: row.id,
    userId: row.user_id || undefined,
    userName: row.user_name,
    userRole: row.user_role,
    actionType: row.action_type,
    description: row.description,
    ipAddress: row.ip_address || "",
    userAgent: row.user_agent || "",
    createdAt: row.created_at,
  };
}

export async function recordActivity(input: ActivityInput): Promise<void> {
  try {
    const { error } = await db()
      .from("activity_logs")
      .insert({
        id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        user_id: input.userId || null,
        user_name: input.userName,
        user_role: input.userRole,
        action_type: input.actionType,
        description: input.description,
        ip_address: input.ipAddress || "",
        user_agent: input.userAgent || "",
      });
    if (error) throw error;
  } catch (error) {
    console.error("Failed to write activity log:", error);
  }
}

export async function getCafeSettings(): Promise<CafeSettings> {
  const { data, error } = await db()
    .from("cafe_settings")
    .select("*")
    .eq("id", 1)
    .maybeSingle();

  if (error) fail(error, "Gagal memuat pengaturan cafe");
  return data ? mapSettings(data) : initialData.cafeSettings;
}

export async function updateCafeSettings(
  updated: Partial<CafeSettings>,
  actorName = "Admin",
  actorRole = "MANAGEMENT",
  ipAddress = "127.0.0.1",
  userAgent = "Browser"
): Promise<CafeSettings> {
  const current = await getCafeSettings();
  const merged: CafeSettings = {
    ...current,
    ...updated,
    id: 1,
    updatedAt: new Date().toISOString(),
  };

  const { data, error } = await db()
    .from("cafe_settings")
    .upsert(settingsRow(merged), { onConflict: "id" })
    .select("*")
    .single();

  if (error) fail(error, "Gagal menyimpan pengaturan cafe");

  await recordActivity({
    userName: actorName,
    userRole: actorRole,
    actionType: "SETTINGS_UPDATE",
    description: "Memperbarui profil cafe dan informasi operasional.",
    ipAddress,
    userAgent,
  });

  triggerCacheRevalidation();
  return mapSettings(data);
}

export async function getCategories(): Promise<MenuCategory[]> {
  const { data, error } = await db()
    .from("menu_categories")
    .select("*")
    .order("sort_order", { ascending: true });

  if (error) fail(error, "Gagal memuat kategori menu");
  return (data || []).map(mapCategory);
}

export async function saveCategory(
  category: Partial<MenuCategory> & { name: string },
  actorName = "Admin",
  actorRole = "MANAGEMENT",
  ipAddress = "127.0.0.1",
  userAgent = "Browser"
): Promise<MenuCategory> {
  const { data: existingRows, error: countError } = await db()
    .from("menu_categories")
    .select("id");
  if (countError) fail(countError, "Gagal memuat kategori menu");

  const id = category.id || `cat-${Date.now()}`;
  const slug =
    category.slug ||
    category.name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  const sortOrder =
    category.sortOrder ?? (existingRows ? existingRows.length + 1 : 1);

  const { data, error } = await db()
    .from("menu_categories")
    .upsert(
      {
        id,
        name: category.name,
        slug,
        sort_order: sortOrder,
        is_active: category.isActive !== undefined ? category.isActive : true,
      },
      { onConflict: "id" }
    )
    .select("*")
    .single();

  if (error) fail(error, "Gagal menyimpan kategori menu");

  await recordActivity({
    userName: actorName,
    userRole: actorRole,
    actionType: "CATEGORY_SAVE",
    description: `Menyimpan kategori menu '${category.name}'.`,
    ipAddress,
    userAgent,
  });

  triggerCacheRevalidation();
  return mapCategory(data);
}

export async function deleteCategory(
  id: string,
  actorName = "Admin",
  actorRole = "MANAGEMENT",
  ipAddress = "127.0.0.1",
  userAgent = "Browser"
): Promise<boolean> {
  const { data, error } = await db()
    .from("menu_categories")
    .delete()
    .eq("id", id)
    .select("id");

  if (error) fail(error, "Gagal menghapus kategori menu");
  if (!data || data.length === 0) return false;

  await recordActivity({
    userName: actorName,
    userRole: actorRole,
    actionType: "CATEGORY_DELETE",
    description: `Menghapus kategori menu dengan id '${id}' dan item terkait.`,
    ipAddress,
    userAgent,
  });

  triggerCacheRevalidation();
  return true;
}

export async function getMenuItems(): Promise<MenuItem[]> {
  const { data, error } = await db()
    .from("menu_items")
    .select("*")
    .order("sort_order", { ascending: true });

  if (error) fail(error, "Gagal memuat item menu");
  return (data || []).map(mapMenuItem);
}

export async function saveMenuItem(
  item: Partial<MenuItem> & { name: string; categoryId: string; price: number },
  actorName = "Admin",
  actorRole = "MANAGEMENT",
  ipAddress = "127.0.0.1",
  userAgent = "Browser"
): Promise<MenuItem> {
  const { data: existingRows, error: countError } = await db()
    .from("menu_items")
    .select("id");
  if (countError) fail(countError, "Gagal memuat item menu");

  const id = item.id || `item-${Date.now()}`;
  const price = Number(item.price) || 0;
  const sortOrder =
    item.sortOrder ?? (existingRows ? existingRows.length + 1 : 1);

  const { data, error } = await db()
    .from("menu_items")
    .upsert(
      {
        id,
        category_id: item.categoryId,
        subcategory: item.subcategory || "",
        name: item.name,
        description: item.description || "",
        price,
        image_url: item.imageUrl || "",
        is_available: item.isAvailable !== undefined ? item.isAvailable : true,
        is_featured: item.isFeatured !== undefined ? item.isFeatured : false,
        sort_order: sortOrder,
        badge: item.badge || "",
        temp_options: item.tempOptions || [],
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" }
    )
    .select("*")
    .single();

  if (error) fail(error, "Gagal menyimpan item menu");

  await recordActivity({
    userName: actorName,
    userRole: actorRole,
    actionType: "MENU_SAVE",
    description: `Menyimpan item menu '${item.name}' (Rp ${price.toLocaleString("id-ID")}).`,
    ipAddress,
    userAgent,
  });

  triggerCacheRevalidation();
  return mapMenuItem(data);
}

export async function toggleMenuItemStock(
  id: string,
  actorName = "Kasir",
  actorRole = "CASHIER",
  ipAddress = "127.0.0.1",
  userAgent = "Browser"
): Promise<MenuItem | null> {
  const { data: current, error: readError } = await db()
    .from("menu_items")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (readError) fail(readError, "Gagal memuat item menu");
  if (!current) return null;

  const { data, error } = await db()
    .from("menu_items")
    .update({
      is_available: !current.is_available,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select("*")
    .single();

  if (error) fail(error, "Gagal mengubah ketersediaan menu");

  await recordActivity({
    userName: actorName,
    userRole: actorRole,
    actionType: "STOCK_TOGGLE",
    description: `Mengubah stok '${data.name}' menjadi ${
      data.is_available ? "Tersedia" : "Habis"
    }.`,
    ipAddress,
    userAgent,
  });

  triggerCacheRevalidation();
  return mapMenuItem(data);
}

export async function deleteMenuItem(
  id: string,
  actorName = "Admin",
  actorRole = "MANAGEMENT",
  ipAddress = "127.0.0.1",
  userAgent = "Browser"
): Promise<boolean> {
  const { data, error } = await db()
    .from("menu_items")
    .delete()
    .eq("id", id)
    .select("id");

  if (error) fail(error, "Gagal menghapus item menu");
  if (!data || data.length === 0) return false;

  await recordActivity({
    userName: actorName,
    userRole: actorRole,
    actionType: "MENU_DELETE",
    description: `Menghapus item menu dengan id '${id}'.`,
    ipAddress,
    userAgent,
  });

  triggerCacheRevalidation();
  return true;
}

export async function getReservationRules(): Promise<ReservationRules> {
  const { data, error } = await db()
    .from("reservation_rules")
    .select("*")
    .eq("id", 1)
    .maybeSingle();

  if (error) fail(error, "Gagal memuat aturan reservasi");
  return data ? mapRules(data) : initialData.reservationRules;
}

export async function updateReservationRules(
  updated: Partial<ReservationRules>,
  actorName = "Owner",
  actorRole = "OWNER",
  ipAddress = "127.0.0.1",
  userAgent = "Browser"
): Promise<ReservationRules> {
  const current = await getReservationRules();
  const merged: ReservationRules = {
    ...current,
    ...updated,
    id: 1,
    updatedAt: new Date().toISOString(),
  };

  const { data, error } = await db()
    .from("reservation_rules")
    .upsert(rulesRow(merged), { onConflict: "id" })
    .select("*")
    .single();

  if (error) fail(error, "Gagal menyimpan aturan reservasi");

  await recordActivity({
    userName: actorName,
    userRole: actorRole,
    actionType: "RULES_UPDATE",
    description: `Memperbarui parameter reservasi: min ${merged.minGuests}, maks ${merged.maxGuests}, mode ${merged.overCapacityMode}.`,
    ipAddress,
    userAgent,
  });

  triggerCacheRevalidation();
  return mapRules(data);
}

export async function getReservations(): Promise<Reservation[]> {
  const { data, error } = await db()
    .from("reservations")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) fail(error, "Gagal memuat data reservasi");
  return (data || []).map(mapReservation);
}

export async function createReservation(
  input: NewReservationInput,
  ipAddress = "127.0.0.1",
  userAgent = "Visitor"
): Promise<Reservation> {
  const client = db();
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { count, error: countError } = await client
    .from("reservations")
    .select("id", { count: "exact", head: true })
    .eq("customer_phone", input.customerPhone)
    .gte("created_at", since);

  if (countError) fail(countError, "Gagal memeriksa batas pengajuan reservasi");
  if ((count || 0) >= 3) {
    throw new RateLimitError(
      "Terlalu banyak pengajuan dari nomor ini. Coba lagi dalam satu jam."
    );
  }

  const rules = await getReservationRules();
  const validationError = validateReservationInput(input, rules);
  if (validationError) throw new ValidationError(validationError);

  const estimatedPrice =
    input.guestCount * rules.pricePerPerson +
    input.durationHours * rules.pricePerHour +
    rules.baseFee;

  const now = new Date();
  const prefix = `RT-${String(now.getFullYear()).slice(-2)}${String(
    now.getMonth() + 1
  ).padStart(2, "0")}`;

  let lastError: { message: string; code?: string } | null = null;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const { data: codes, error: codesError } = await client
      .from("reservations")
      .select("booking_code")
      .like("booking_code", `${prefix}-%`);
    if (codesError) fail(codesError, "Gagal membuat kode booking");

    const maxSequence = (codes || []).reduce((max, row) => {
      const parsed = Number.parseInt(
        String(row.booking_code).split("-").pop() || "0",
        10
      );
      return Number.isFinite(parsed) && parsed > max ? parsed : max;
    }, 0);

    const bookingCode = `${prefix}-${String(maxSequence + 1).padStart(3, "0")}`;
    const { data, error } = await client
      .from("reservations")
      .insert({
        id: `res-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        booking_code: bookingCode,
        customer_name: input.customerName,
        customer_phone: input.customerPhone,
        booking_date: input.bookingDate,
        booking_time: input.bookingTime,
        duration_hours: input.durationHours,
        guest_count: input.guestCount,
        estimated_price: estimatedPrice,
        customer_notes: input.customerNotes || "",
        status: "PENDING",
        privacy_consent: input.privacyConsent,
      })
      .select("*")
      .single();

    if (!error) {
      await recordActivity({
        userName: input.customerName,
        userRole: "PUBLIC",
        actionType: "RESERVATION_CREATE",
        description: `Pengajuan reservasi baru [${bookingCode}] (${input.guestCount} orang).`,
        ipAddress,
        userAgent,
      });

      triggerCacheRevalidation();
      return mapReservation(data);
    }

    lastError = error;
    if (error.code !== "23505") break;
  }

  fail(lastError, "Gagal menyimpan pengajuan reservasi");
}

export async function updateReservationStatus(
  id: string,
  status: ReservationStatus,
  actorName = "Admin",
  actorRole = "MANAGEMENT",
  ipAddress = "127.0.0.1",
  userAgent = "Browser"
): Promise<Reservation | null> {
  const { data: current, error: readError } = await db()
    .from("reservations")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (readError) fail(readError, "Gagal memuat reservasi");
  if (!current) return null;

  const { data, error } = await db()
    .from("reservations")
    .update({ status, processed_by: actorName })
    .eq("id", id)
    .select("*")
    .single();

  if (error) fail(error, "Gagal memperbarui status reservasi");

  await recordActivity({
    userName: actorName,
    userRole: actorRole,
    actionType: "RESERVATION_STATUS_CHANGE",
    description: `Mengubah status reservasi [${current.booking_code}] dari ${current.status} menjadi ${status}.`,
    ipAddress,
    userAgent,
  });

  triggerCacheRevalidation();
  return mapReservation(data);
}

export async function getUsers(): Promise<UserProfile[]> {
  const { data, error } = await db()
    .from("user_profiles")
    .select("id, email, full_name, role, is_active, last_login_at")
    .order("created_at", { ascending: true });

  if (error) fail(error, "Gagal memuat pengguna staf");
  return (data || []).map(mapUser);
}

export async function getActivityLogs(): Promise<ActivityLog[]> {
  const { data, error } = await db()
    .from("activity_logs")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) fail(error, "Gagal memuat log aktivitas");
  return (data || []).map(mapLog);
}
