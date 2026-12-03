"use client";

import React, { useState, useMemo, useEffect, useRef } from "react";
import { Navbar } from "@/components/Navbar";
import { MenuItem, MenuCategory } from "@/types";
import { Search, X, ChevronRight } from "lucide-react";

interface MenuClientProps {
  initialCategories: MenuCategory[];
  initialItems: MenuItem[];
}

export function MenuClient({
  initialCategories,
  initialItems,
}: MenuClientProps) {
  const categories = initialCategories;
  const items = initialItems;
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [availableOnly, setAvailableOnly] = useState(false);
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);
  const [tempChoice, setTempChoice] = useState<string>("");

  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!selectedItem || !dialog) return;

    dialog.showModal();
    return () => dialog.close();
  }, [selectedItem]);

  // Filter items
  const filteredItems = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    return items.filter((item) => {
      const matchCategory =
        selectedCategory === "all" || item.categoryId === selectedCategory;
      const matchSearch =
        !query ||
        item.name.toLowerCase().includes(query) ||
        (item.subcategory && item.subcategory.toLowerCase().includes(query)) ||
        (item.description && item.description.toLowerCase().includes(query));
      return matchCategory && matchSearch && (!availableOnly || item.isAvailable);
    });
  }, [items, selectedCategory, searchQuery, availableOnly]);

  // Find category name helper
  const getCategoryName = (catId: string) => {
    const cat = categories.find((c) => c.id === catId);
    return cat ? cat.name : "Menu";
  };

  // Group items by category and subcategory
  const groupedByCategory = useMemo(() => {
    const activeCats =
      selectedCategory === "all"
        ? categories
        : categories.filter((c) => c.id === selectedCategory);

    return activeCats
      .map((cat) => {
        const catItems = filteredItems.filter((i) => i.categoryId === cat.id);

        const subcategoryMap = new Map<string, MenuItem[]>();
        for (const item of catItems) {
          const sub = item.subcategory || "Daftar Menu";
          if (!subcategoryMap.has(sub)) {
            subcategoryMap.set(sub, []);
          }
          subcategoryMap.get(sub)!.push(item);
        }

        return {
          category: cat,
          subcategories: Array.from(subcategoryMap.entries()).map(
            ([subName, subItems]) => ({
              name: subName,
              items: subItems,
            })
          ),
          totalItems: catItems.length,
        };
      })
      .filter((group) => group.totalItems > 0);
  }, [categories, filteredItems, selectedCategory]);

  const openDetailModal = (item: MenuItem) => {
    setSelectedItem(item);
    if (item.tempOptions && item.tempOptions.length > 0) {
      setTempChoice(item.tempOptions[0]);
    } else {
      setTempChoice("");
    }
  };

  function closeDetailModal() {
    dialogRef.current?.close();
    setSelectedItem(null);
  }

  return (
    <>
      <Navbar
        secondaryNav={
          <div className="border-t border-edge/50">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div role="group" aria-label="Kategori menu" className="flex items-center gap-2 overflow-x-auto px-1 py-2">
                {[{ id: "all", name: "Semua menu" }, ...categories].map((category) => {
                  const active = selectedCategory === category.id;
                  const count = category.id === "all"
                    ? items.length
                    : items.filter((item) => item.categoryId === category.id).length;
                  return (
                    <button
                      key={category.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSelectedCategory(category.id)}
                      className={`shrink-0 min-h-11 rounded-full px-4 text-sm font-medium whitespace-nowrap transition-colors ${active
                        ? "glass-nav-active text-ink font-semibold"
                        : "text-muted-ink hover:bg-control/70 hover:text-ink"}`}
                    >
                      {category.name} <span className="ml-1 tabular-nums text-muted-ink">({count})</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        }
      />
      <main className="motion-enter flex-1">
        <section className="border-b border-canopy py-12 md:py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div className="space-y-2">
                <span className="text-xs uppercase tracking-widest text-moss font-semibold block">
                  KATALOG RESMI MEJA NFC & QR
                </span>
                <h1 className="text-3xl sm:text-5xl font-bold text-warm-cream">
                  Daftar Menu Rindang Teduh
                </h1>
                <p className="text-xs sm:text-sm text-warm-cream/70 max-w-xl">
                  Lihat harga dan pilih menu sebelum memesan.
                </p>
              </div>

              {/* Search Input */}
              <div className="w-full md:w-80">
                <label htmlFor="menu-search" className="sr-only">
                  Cari Menu
                </label>
                <div className="relative">
                  <Search
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-moss"
                    aria-hidden="true"
                  />
                  <input
                    id="menu-search"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari kopi, mi instan, atau pancong"
                    className="w-full pl-10 pr-4 py-2.5 glass-panel rounded-xl text-warm-cream text-xs placeholder:text-muted-ink/80 focus:border-matcha-mist focus:ring-1 focus:ring-matcha-mist transition-colors min-h-[44px]"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-moss hover:text-warm-cream p-1"
                      aria-label="Bersihkan pencarian"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* MENU CATALOG (WARM CREAM SURFACE) */}
        <section className="text-ink py-10 md:py-14 min-h-[500px]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-edge/50 pb-4">
              <h2 aria-live="polite" aria-atomic="true" className="text-sm text-muted-ink font-semibold">
                {selectedCategory === "all"
                  ? `Semua menu (${filteredItems.length})`
                  : `${getCategoryName(selectedCategory)} (${filteredItems.length} menu)`}
              </h2>
              <label className="inline-flex min-h-11 items-center gap-2 rounded-full border border-edge/60 bg-control px-3.5 text-sm text-ink hover:bg-recessed">
                <input
                  type="checkbox"
                  checked={availableOnly}
                  onChange={(event) => setAvailableOnly(event.target.checked)}
                  className="size-4 accent-accent"
                />
                Tersedia saja
              </label>
            </div>

            {/* Empty State per R-27 */}
            {filteredItems.length === 0 ? (
              <div className="glass-panel p-12 rounded-[1.5rem] text-center space-y-4 max-w-md mx-auto my-12">
                <div className="w-12 h-12 rounded-full bg-recessed flex items-center justify-center text-muted-ink mx-auto">
                  <Search className="w-6 h-6" aria-hidden="true" />
                </div>
                <h3 className="text-lg font-bold text-ink">
                  Menu tidak ditemukan
                </h3>
                <p className="text-xs text-muted-ink leading-relaxed">
                  Coba kata kunci lain atau hapus filter untuk melihat semua menu.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedCategory("all");
                    setAvailableOnly(false);
                  }}
                  className="px-5 py-2.5 glass-action rounded-full text-warm-cream text-xs font-semibold tracking-wider uppercase min-h-[44px]"
                >
                  Lihat semua menu
                </button>
              </div>
            ) : (
              /* Category Sections */
              <div className="space-y-12">
                {groupedByCategory.map((group) => (
                  <div key={group.category.id} className="space-y-6">
                    {/* Category Header */}
                    <div className="flex items-center gap-3">
                      <span className="w-2.5 h-2.5 rounded-full bg-accent" aria-hidden="true" />
                      <h3 className="text-2xl sm:text-3xl font-bold text-ink">
                        {group.category.name}
                      </h3>
                      <span className="text-xs tabular-nums font-medium text-muted-ink">
                        ({group.totalItems} menu)
                      </span>
                    </div>

                    {/* Subcategories Grid */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8">
                      {group.subcategories.map((sub) => (
                        <div
                          key={sub.name}
                          className="glass-card-motion glass-panel rounded-[1.5rem] p-4 sm:p-5 flex flex-col"
                        >
                          {/* Subcategory Title */}
                          <div className="border-b border-edge/50 pb-3 mb-1 flex items-center justify-between gap-3">
                            <h4 className="text-base sm:text-lg font-bold text-accent">
                              {sub.name}
                            </h4>
                            <span className="text-xs text-muted-ink tabular-nums shrink-0">
                              {sub.items.length} pilihan
                            </span>
                          </div>

                          <ul className="divide-y divide-edge/40">
                            {sub.items.map((item) => (
                              <li key={item.id} className="py-1">
                                <button
                                  type="button"
                                  onClick={() => openDetailModal(item)}
                                  aria-label={`Lihat detail ${item.name}${item.isAvailable ? "" : ", habis"}`}
                                  aria-haspopup="dialog"
                                  className="group grid min-h-14 w-full grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-recessed/70 focus-visible:bg-recessed/70 sm:gap-3"
                                >
                                  <span className="min-w-0">
                                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                      <span className="break-words text-sm font-medium text-ink group-hover:text-accent sm:text-base">
                                        {item.name}
                                      </span>
                                      {!item.isAvailable ? (
                                        <span className="rounded-full bg-recessed px-2 py-0.5 text-[10px] font-semibold text-muted-ink">
                                          Habis
                                        </span>
                                      ) : item.badge && (
                                        <span className="rounded-full bg-recessed px-2 py-0.5 text-[10px] font-semibold text-accent">
                                          {item.badge}
                                        </span>
                                      )}
                                    </span>
                                    {item.tempOptions?.length ? (
                                      <span className="mt-0.5 block text-xs text-muted-ink">
                                        {item.tempOptions.join(" / ")}
                                      </span>
                                    ) : null}
                                  </span>
                                  <span className="whitespace-nowrap text-sm font-semibold tabular-nums text-ink sm:text-base">
                                    Rp {item.price.toLocaleString("id-ID")}
                                  </span>
                                  <ChevronRight aria-hidden="true" className="size-4 text-muted-ink group-hover:text-accent motion-safe:group-hover:translate-x-0.5 motion-safe:transition-transform" />
                                </button>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* DETAIL MODAL / BOTTOM SHEET */}
        {selectedItem && (
          <dialog
            ref={dialogRef}
            aria-labelledby="modal-title"
            onCancel={(event) => {
              event.preventDefault();
              closeDetailModal();
            }}
            onClick={(event) => {
              if (event.target === event.currentTarget) closeDetailModal();
            }}
            className="motion-pop m-auto max-h-[90dvh] w-[calc(100%_-_2rem)] max-w-md bg-transparent p-0 text-ink backdrop:bg-black/70 backdrop:backdrop-blur-sm"
          >
            <div className="glass-panel glass-dialog rounded-[1.5rem] p-5 sm:p-7 space-y-5">
              {/* Header & Close */}
              <div className="flex items-start justify-between gap-4">
                <span className="text-[10px] tracking-wider uppercase font-semibold text-muted-ink">
                  {getCategoryName(selectedItem.categoryId)}
                  {selectedItem.subcategory ? ` · ${selectedItem.subcategory}` : ""}
                </span>
                <button
                  type="button"
                  onClick={closeDetailModal}
                  className="-mr-2 -mt-2 grid size-11 shrink-0 place-items-center rounded-full text-muted-ink hover:bg-recessed hover:text-ink"
                  aria-label="Tutup detail modal"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Title & Price */}
              <div className="space-y-1">
                <h2 id="modal-title" className="text-2xl font-bold text-ink">
                  {selectedItem.name}
                </h2>
                <div className="tabular-nums text-xl font-bold text-accent">
                  Rp {selectedItem.price.toLocaleString("id-ID")}
                </div>
              </div>

              {/* Status */}
              <div className="flex items-center gap-2 pt-1 border-t border-edge">
                <span
                  className={`w-2 h-2 rounded-full ${
                    selectedItem.isAvailable ? "bg-green-600" : "bg-red-600"
                  }`}
                />
                <span
                  className={`text-xs font-semibold ${
                    selectedItem.isAvailable ? "text-accent" : "text-muted-ink"
                  }`}
                >
                  {selectedItem.isAvailable ? "Status: Tersedia" : "Status: Stok Habis"}
                </span>
              </div>

              {/* Temperature Choice */}
              {selectedItem.tempOptions && selectedItem.tempOptions.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-edge">
                  <span className="text-xs uppercase font-semibold tracking-wider text-muted-ink block">
                    Pilihan Suhu Penyajian:
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {selectedItem.tempOptions.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setTempChoice(opt)}
                        aria-pressed={tempChoice === opt}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-md border min-h-[44px] transition-colors ${
                          tempChoice === opt
                            ? "bg-deep-forest text-warm-cream border-deep-forest"
                            : "bg-paper text-ink border-edge hover:bg-recessed"
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Ordering Note */}
              <div className="p-3 rounded-lg bg-recessed/60 text-muted-ink text-xs leading-relaxed">
                {tempChoice ? `Saat memesan, sebutkan ${selectedItem.name} dengan pilihan ${tempChoice}.` : "Sebutkan nama menu ini saat memesan."}
              </div>

              {/* Close Button */}
              <button
                type="button"
                onClick={closeDetailModal}
                className="w-full py-3 px-4 glass-action rounded-full text-warm-cream text-xs font-semibold tracking-wider uppercase min-h-[44px]"
              >
                Tutup
              </button>
            </div>
          </dialog>
        )}
      </main>
    </>
  );
}
