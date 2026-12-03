import { isSupabaseAdminConfigured } from "@/lib/supabase";
import * as localStore from "@/lib/db-local";
import * as supabaseStore from "@/lib/db-supabase";

// Supabase is the production store. The local JSON store only runs when the
// Supabase service role key is absent (development), and refuses writes in
// production so data is never silently lost on Vercel.
const store = isSupabaseAdminConfigured ? supabaseStore : localStore;

export const getCafeSettings = store.getCafeSettings;
export const updateCafeSettings = store.updateCafeSettings;
export const getCategories = store.getCategories;
export const saveCategory = store.saveCategory;
export const deleteCategory = store.deleteCategory;
export const getMenuItems = store.getMenuItems;
export const saveMenuItem = store.saveMenuItem;
export const toggleMenuItemStock = store.toggleMenuItemStock;
export const deleteMenuItem = store.deleteMenuItem;
export const getReservationRules = store.getReservationRules;
export const updateReservationRules = store.updateReservationRules;
export const getReservations = store.getReservations;
export const createReservation = store.createReservation;
export const updateReservationStatus = store.updateReservationStatus;
export const getUsers = store.getUsers;
export const getActivityLogs = store.getActivityLogs;
export const recordActivity = store.recordActivity;
