import { recordActivity } from "@/lib/db";
import { isSupabaseConfigured, supabase, supabaseAdmin } from "@/lib/supabase";
import type { UserRole } from "@/types";

export type StaffUser = {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
};

type LoginResult =
  | { success: true; user: StaffUser }
  | { success: false; error: string };

export async function loginStaff(
  email: string,
  password: string,
  ipAddress: string,
  userAgent: string
): Promise<LoginResult> {
  const normalizedEmail = email.trim().toLowerCase();

  if (isSupabaseConfigured && !supabaseAdmin) {
    return {
      success: false,
      error:
        "Konfigurasi server belum lengkap. Hubungi pengelola sistem (service role key belum diatur).",
    };
  }

  if (isSupabaseConfigured && supabase && supabaseAdmin) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });

    if (error || !data.user) {
      await recordActivity({
        userName: normalizedEmail,
        userRole: "GUEST",
        actionType: "LOGIN_FAILED",
        description: `Percobaan login gagal untuk email '${normalizedEmail}'.`,
        ipAddress,
        userAgent,
      });
      return { success: false, error: "Email atau kata sandi tidak valid." };
    }

    const { data: profile, error: profileError } = await supabaseAdmin
      .from("user_profiles")
      .select("id, email, full_name, role, is_active")
      .eq("id", data.user.id)
      .maybeSingle();

    if (profileError) {
      console.error("Failed to load staff profile:", profileError.message);
      return {
        success: false,
        error: "Gagal memuat profil staf. Hubungi pengelola sistem.",
      };
    }

    if (!profile) {
      return {
        success: false,
        error: "Akun ini belum terdaftar sebagai staf Rindang Teduh.",
      };
    }

    if (!profile.is_active) {
      return { success: false, error: "Akun staf ini sedang dinonaktifkan." };
    }

    await supabaseAdmin
      .from("user_profiles")
      .update({ last_login_at: new Date().toISOString() })
      .eq("id", profile.id);

    const user: StaffUser = {
      id: profile.id,
      email: profile.email,
      fullName: profile.full_name,
      role: profile.role as UserRole,
    };

    await recordActivity({
      userId: user.id,
      userName: user.fullName,
      userRole: user.role,
      actionType: "LOGIN_SUCCESS",
      description: `Pengguna berhasil login sebagai ${user.role}.`,
      ipAddress,
      userAgent,
    });

    return { success: true, user };
  }

  // Development fallback. Never active in production because production
  // requires Supabase Auth to be configured.
  const devEmail = process.env.DEV_ADMIN_EMAIL;
  const devPassword = process.env.DEV_ADMIN_PASSWORD;

  if (
    process.env.NODE_ENV !== "production" &&
    devEmail &&
    devPassword &&
    normalizedEmail === devEmail.trim().toLowerCase() &&
    password === devPassword
  ) {
    const user: StaffUser = {
      id: "dev-owner",
      email: devEmail.trim().toLowerCase(),
      fullName: process.env.DEV_ADMIN_NAME || "Developer Lokal",
      role: "DEVELOPER",
    };

    await recordActivity({
      userId: user.id,
      userName: user.fullName,
      userRole: user.role,
      actionType: "LOGIN_SUCCESS",
      description: "Login lokal (mode development).",
      ipAddress,
      userAgent,
    });

    return { success: true, user };
  }

  await recordActivity({
    userName: normalizedEmail,
    userRole: "GUEST",
    actionType: "LOGIN_FAILED",
    description: `Percobaan login gagal untuk email '${normalizedEmail}'.`,
    ipAddress,
    userAgent,
  });

  if (process.env.NODE_ENV === "production") {
    return {
      success: false,
      error:
        "Sistem autentikasi belum dikonfigurasi. Hubungi pengelola sistem.",
    };
  }

  return { success: false, error: "Email atau kata sandi tidak valid." };
}
