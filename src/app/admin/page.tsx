import React from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AdminClient } from "./AdminClient";
import {
  getCafeSettings,
  getCategories,
  getMenuItems,
  getReservationRules,
  getReservations,
  getActivityLogs,
} from "@/lib/db";
import { OWNER_ROLES } from "@/lib/authz";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/session";
import type { ActivityLog } from "@/types";

export const revalidate = 0;

export const metadata = {
  title: "Panel CMS Admin",
  description:
    "Dashboard pengelola internal untuk manajemen menu, pemrosesan reservasi, dan aturan dinamis.",
};

export default async function AdminPage() {
  const cookieStore = cookies();
  const session = await verifySessionToken(
    cookieStore.get(SESSION_COOKIE)?.value
  );

  if (!session) {
    redirect("/admin/login");
  }

  const canViewLogs = OWNER_ROLES.includes(session.user.role);
  const logsPromise: Promise<ActivityLog[]> = canViewLogs
    ? getActivityLogs()
    : Promise.resolve([]);

  const [settings, categories, items, rules, reservations, logs] =
    await Promise.all([
      getCafeSettings(),
      getCategories(),
      getMenuItems(),
      getReservationRules(),
      getReservations(),
      logsPromise,
    ]);

  return (
    <AdminClient
      session={session}
      initialSettings={settings}
      initialCategories={categories}
      initialItems={items}
      initialRules={rules}
      initialReservations={reservations}
      initialLogs={logs}
    />
  );
}
