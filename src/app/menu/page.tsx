import React from "react";
import { Footer } from "@/components/Footer";
import { MenuClient } from "./MenuClient";
import { getCategories, getMenuItems } from "@/lib/db";

// On-Demand ISR: Cached at edge and refreshed instantaneously when stock/menu updates
export const revalidate = 3600;

export const metadata = {
  title: "Daftar Menu Digital (NFC & QR Code)",
  description:
    "Katalog menu resmi meja NFC & QR Code Rindang Teduh Warkop. Espresso robusta, matcha latte, indomie warkop, roti bakar, dan kudapan khas.",
};

export default async function MenuPage() {
  const [categories, items] = await Promise.all([
    getCategories(),
    getMenuItems(),
  ]);

  return (
    <div className="glass-page min-h-screen flex flex-col text-warm-cream">
      <MenuClient initialCategories={categories} initialItems={items} />
      <Footer />
    </div>
  );
}
