import fs from "fs/promises";
import path from "path";
import { revalidatePath } from "next/cache";
import {
  ActivityInput,
  ActivityLog,
  CafeSettings,
  DatabaseStore,
  MenuCategory,
  MenuItem,
  NewReservationInput,
  Reservation,
  ReservationRules,
  ReservationStatus,
  UserProfile,
} from "@/types";
import { initialData } from "@/data/initialData";
import { RateLimitError, StorageNotConfiguredError, ValidationError } from "@/lib/errors";
import { validateReservationInput } from "@/lib/reservationValidation";

// Local JSON store. Used for development only. Production on Vercel must set
// the Supabase environment variables so src/lib/db-supabase.ts is selected.
const DATA_DIR = path.join(process.cwd(), "data");
const STORE_PATH = path.join(DATA_DIR, "store.json");

let memoryStore: DatabaseStore | null = null;

function assertWritable() {
  const allowed =
    process.env.NODE_ENV !== "production" ||
    process.env.ALLOW_LOCAL_STORE_WRITES === "true";
  if (!allowed) {
    throw new StorageNotConfiguredError(
      "Penyimpanan data belum dikonfigurasi. Set NEXT_PUBLIC_SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY di Vercel."
    );
  }
}

async function ensureDataStore(): Promise<DatabaseStore> {
  if (memoryStore) return memoryStore;

  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const fileExists = await fs
      .access(STORE_PATH)
      .then(() => true)
      .catch(() => false);

    if (fileExists) {
      const raw = await fs.readFile(STORE_PATH, "utf-8");
      memoryStore = JSON.parse(raw);
      return memoryStore!;
    }

    memoryStore = JSON.parse(JSON.stringify(initialData));
    await fs.writeFile(STORE_PATH, JSON.stringify(memoryStore, null, 2), "utf-8");
    return memoryStore!;
  } catch (error) {
    console.error("Error accessing local data store, falling back to memory:", error);
    if (!memoryStore) {
      memoryStore = JSON.parse(JSON.stringify(initialData));
    }
    return memoryStore!;
  }
}

async function persistStore(store: DatabaseStore): Promise<void> {
  assertWritable();
  memoryStore = store;
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(STORE_PATH, JSON.stringify(store, null, 2), "utf-8");
  } catch (err) {
    console.error("Failed to write data store to disk:", err);
    throw new StorageNotConfiguredError(
      "Gagal menulis data ke penyimpanan lokal. Gunakan Supabase untuk deployment."
    );
  }
}

function triggerCacheRevalidation() {
  try {
    revalidatePath("/");
    revalidatePath("/menu");
    revalidatePath("/reservasi");
    revalidatePath("/admin");
  } catch {
    // Safe to ignore outside a request context.
  }
}

async function logActivity(store: DatabaseStore, input: ActivityInput) {
  const newLog: ActivityLog = {
    id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    userId: input.userId,
    userName: input.userName,
    userRole: input.userRole,
    actionType: input.actionType,
    description: input.description,
    ipAddress: input.ipAddress || "127.0.0.1",
    userAgent: input.userAgent || "Unknown",
    createdAt: new Date().toISOString(),
  };
  store.activityLogs.unshift(newLog);
  if (store.activityLogs.length > 200) {
    store.activityLogs = store.activityLogs.slice(0, 200);
  }
}

export async function recordActivity(input: ActivityInput): Promise<void> {
  try {
    const store = await ensureDataStore();
    await logActivity(store, input);
    await persistStore(store);
  } catch (error) {
    console.error("Failed to write activity log:", error);
  }
}

export async function getCafeSettings(): Promise<CafeSettings> {
  const store = await ensureDataStore();
  return store.cafeSettings;
}

export async function updateCafeSettings(
  updated: Partial<CafeSettings>,
  actorName = "Admin",
  actorRole = "MANAGEMENT",
  ipAddress = "127.0.0.1",
  userAgent = "Browser"
): Promise<CafeSettings> {
  const store = await ensureDataStore();
  store.cafeSettings = {
    ...store.cafeSettings,
    ...updated,
    id: 1,
    updatedAt: new Date().toISOString(),
  };

  await logActivity(store, {
    userName: actorName,
    userRole: actorRole,
    actionType: "SETTINGS_UPDATE",
    description: "Memperbarui profil cafe dan informasi operasional.",
    ipAddress,
    userAgent,
  });

  await persistStore(store);
  triggerCacheRevalidation();
  return store.cafeSettings;
}

export async function getCategories(): Promise<MenuCategory[]> {
  const store = await ensureDataStore();
  return store.menuCategories.sort((a, b) => a.sortOrder - b.sortOrder);
}

export async function saveCategory(
  category: Partial<MenuCategory> & { name: string },
  actorName = "Admin",
  actorRole = "MANAGEMENT",
  ipAddress = "127.0.0.1",
  userAgent = "Browser"
): Promise<MenuCategory> {
  const store = await ensureDataStore();
  const id = category.id || `cat-${Date.now()}`;
  const slug =
    category.slug || category.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const existingIndex = store.menuCategories.findIndex((c) => c.id === id);

  const categoryObj: MenuCategory = {
    id,
    name: category.name,
    slug,
    sortOrder: category.sortOrder ?? store.menuCategories.length + 1,
    isActive: category.isActive !== undefined ? category.isActive : true,
  };

  if (existingIndex >= 0) {
    store.menuCategories[existingIndex] = categoryObj;
  } else {
    store.menuCategories.push(categoryObj);
  }

  await logActivity(store, {
    userName: actorName,
    userRole: actorRole,
    actionType: "CATEGORY_SAVE",
    description: `Menyimpan kategori menu '${category.name}'.`,
    ipAddress,
    userAgent,
  });

  await persistStore(store);
  triggerCacheRevalidation();
  return categoryObj;
}

export async function deleteCategory(
  id: string,
  actorName = "Admin",
  actorRole = "MANAGEMENT",
  ipAddress = "127.0.0.1",
  userAgent = "Browser"
): Promise<boolean> {
  const store = await ensureDataStore();
  const category = store.menuCategories.find((c) => c.id === id);
  if (!category) return false;

  store.menuCategories = store.menuCategories.filter((c) => c.id !== id);
  store.menuItems = store.menuItems.filter((i) => i.categoryId !== id);

  await logActivity(store, {
    userName: actorName,
    userRole: actorRole,
    actionType: "CATEGORY_DELETE",
    description: `Menghapus kategori menu '${category.name}' dan item terkait.`,
    ipAddress,
    userAgent,
  });

  await persistStore(store);
  triggerCacheRevalidation();
  return true;
}

export async function getMenuItems(): Promise<MenuItem[]> {
  const store = await ensureDataStore();
  return store.menuItems.sort((a, b) => a.sortOrder - b.sortOrder);
}

export async function saveMenuItem(
  item: Partial<MenuItem> & { name: string; categoryId: string; price: number },
  actorName = "Admin",
  actorRole = "MANAGEMENT",
  ipAddress = "127.0.0.1",
  userAgent = "Browser"
): Promise<MenuItem> {
  const store = await ensureDataStore();
  const id = item.id || `item-${Date.now()}`;
  const existingIndex = store.menuItems.findIndex((i) => i.id === id);

  const menuItemObj: MenuItem = {
    id,
    categoryId: item.categoryId,
    subcategory: item.subcategory || "",
    name: item.name,
    description: item.description || "",
    price: Number(item.price) || 0,
    imageUrl: item.imageUrl || "",
    isAvailable: item.isAvailable !== undefined ? item.isAvailable : true,
    isFeatured: item.isFeatured !== undefined ? item.isFeatured : false,
    sortOrder: item.sortOrder ?? store.menuItems.length + 1,
    tempOptions: item.tempOptions || [],
    badge: item.badge || "",
    updatedAt: new Date().toISOString(),
  };

  if (existingIndex >= 0) {
    store.menuItems[existingIndex] = menuItemObj;
  } else {
    store.menuItems.push(menuItemObj);
  }

  await logActivity(store, {
    userName: actorName,
    userRole: actorRole,
    actionType: "MENU_SAVE",
    description: `Menyimpan item menu '${menuItemObj.name}' (Rp ${menuItemObj.price.toLocaleString("id-ID")}).`,
    ipAddress,
    userAgent,
  });

  await persistStore(store);
  triggerCacheRevalidation();
  return menuItemObj;
}

export async function toggleMenuItemStock(
  id: string,
  actorName = "Kasir",
  actorRole = "CASHIER",
  ipAddress = "127.0.0.1",
  userAgent = "Browser"
): Promise<MenuItem | null> {
  const store = await ensureDataStore();
  const item = store.menuItems.find((i) => i.id === id);
  if (!item) return null;

  item.isAvailable = !item.isAvailable;
  item.updatedAt = new Date().toISOString();

  await logActivity(store, {
    userName: actorName,
    userRole: actorRole,
    actionType: "STOCK_TOGGLE",
    description: `Mengubah stok '${item.name}' menjadi ${
      item.isAvailable ? "Tersedia" : "Habis"
    }.`,
    ipAddress,
    userAgent,
  });

  await persistStore(store);
  triggerCacheRevalidation();
  return item;
}

export async function deleteMenuItem(
  id: string,
  actorName = "Admin",
  actorRole = "MANAGEMENT",
  ipAddress = "127.0.0.1",
  userAgent = "Browser"
): Promise<boolean> {
  const store = await ensureDataStore();
  const item = store.menuItems.find((i) => i.id === id);
  if (!item) return false;

  store.menuItems = store.menuItems.filter((i) => i.id !== id);

  await logActivity(store, {
    userName: actorName,
    userRole: actorRole,
    actionType: "MENU_DELETE",
    description: `Menghapus item menu '${item.name}'.`,
    ipAddress,
    userAgent,
  });

  await persistStore(store);
  triggerCacheRevalidation();
  return true;
}

export async function getReservationRules(): Promise<ReservationRules> {
  const store = await ensureDataStore();
  return store.reservationRules;
}

export async function updateReservationRules(
  updated: Partial<ReservationRules>,
  actorName = "Owner",
  actorRole = "OWNER",
  ipAddress = "127.0.0.1",
  userAgent = "Browser"
): Promise<ReservationRules> {
  const store = await ensureDataStore();
  store.reservationRules = {
    ...store.reservationRules,
    ...updated,
    id: 1,
    updatedAt: new Date().toISOString(),
  };

  await logActivity(store, {
    userName: actorName,
    userRole: actorRole,
    actionType: "RULES_UPDATE",
    description: `Memperbarui parameter reservasi: min ${store.reservationRules.minGuests}, maks ${store.reservationRules.maxGuests}, mode ${store.reservationRules.overCapacityMode}.`,
    ipAddress,
    userAgent,
  });

  await persistStore(store);
  triggerCacheRevalidation();
  return store.reservationRules;
}

export async function getReservations(): Promise<Reservation[]> {
  const store = await ensureDataStore();
  return store.reservations.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export async function createReservation(
  input: NewReservationInput,
  ipAddress = "127.0.0.1",
  userAgent = "Visitor"
): Promise<Reservation> {
  const store = await ensureDataStore();
  const rules = store.reservationRules;

  const validationError = validateReservationInput(input, rules);
  if (validationError) throw new ValidationError(validationError);

  const oneHourAgo = Date.now() - 60 * 60 * 1000;
  const recentCount = store.reservations.filter(
    (r) =>
      r.customerPhone === input.customerPhone &&
      new Date(r.createdAt).getTime() >= oneHourAgo
  ).length;
  if (recentCount >= 3) {
    throw new RateLimitError(
      "Terlalu banyak pengajuan dari nomor ini. Coba lagi dalam satu jam."
    );
  }

  const estimatedPrice =
    input.guestCount * rules.pricePerPerson +
    input.durationHours * rules.pricePerHour +
    rules.baseFee;

  const now = new Date();
  const prefix = `RT-${String(now.getFullYear()).slice(-2)}${String(
    now.getMonth() + 1
  ).padStart(2, "0")}`;
  const maxSequence = store.reservations.reduce((max, reservation) => {
    if (!reservation.bookingCode.startsWith(`${prefix}-`)) return max;
    const parsed = Number.parseInt(
      reservation.bookingCode.split("-").pop() || "0",
      10
    );
    return Number.isFinite(parsed) && parsed > max ? parsed : max;
  }, 0);
  const bookingCode = `${prefix}-${String(maxSequence + 1).padStart(3, "0")}`;

  const newReservation: Reservation = {
    id: `res-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    bookingCode,
    customerName: input.customerName,
    customerPhone: input.customerPhone,
    bookingDate: input.bookingDate,
    bookingTime: input.bookingTime,
    durationHours: input.durationHours,
    guestCount: input.guestCount,
    estimatedPrice,
    customerNotes: input.customerNotes || "",
    status: "PENDING",
    privacyConsent: input.privacyConsent,
    createdAt: new Date().toISOString(),
  };

  store.reservations.unshift(newReservation);

  await logActivity(store, {
    userName: input.customerName,
    userRole: "PUBLIC",
    actionType: "RESERVATION_CREATE",
    description: `Pengajuan reservasi baru [${bookingCode}] (${input.guestCount} orang).`,
    ipAddress,
    userAgent,
  });

  await persistStore(store);
  triggerCacheRevalidation();
  return newReservation;
}

export async function updateReservationStatus(
  id: string,
  status: ReservationStatus,
  actorName = "Admin",
  actorRole = "MANAGEMENT",
  ipAddress = "127.0.0.1",
  userAgent = "Browser"
): Promise<Reservation | null> {
  const store = await ensureDataStore();
  const reservation = store.reservations.find((r) => r.id === id);
  if (!reservation) return null;

  const oldStatus = reservation.status;
  reservation.status = status;
  reservation.processedBy = actorName;

  await logActivity(store, {
    userName: actorName,
    userRole: actorRole,
    actionType: "RESERVATION_STATUS_CHANGE",
    description: `Mengubah status reservasi [${reservation.bookingCode}] dari ${oldStatus} menjadi ${status}.`,
    ipAddress,
    userAgent,
  });

  await persistStore(store);
  triggerCacheRevalidation();
  return reservation;
}

export async function getUsers(): Promise<UserProfile[]> {
  const store = await ensureDataStore();
  return store.users.map((user) => ({
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    isActive: user.isActive,
    lastLoginAt: user.lastLoginAt,
  }));
}

export async function getActivityLogs(): Promise<ActivityLog[]> {
  const store = await ensureDataStore();
  return store.activityLogs.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}
