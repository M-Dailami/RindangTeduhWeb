"use client";

import { BrandLogo } from "@/components/BrandLogo";
import { ThemeToggle } from "@/components/ThemeToggle";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";

export function Navbar({ secondaryNav }: { secondaryNav?: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeHomeSection, setActiveHomeSection] = useState<"profil" | "lokasi">("profil");
  const hasEnteredLocation = useRef(false);

  useEffect(() => {
    if (pathname !== "/") {
      return;
    }

    const updateActiveSection = () => {
      const locationSection = document.getElementById("lokasi");
      const header = document.querySelector("header");
      if (!locationSection) return;

      const activationLine = header?.getBoundingClientRect().bottom ?? 0;
      const locationIsActive = locationSection.getBoundingClientRect().top <= activationLine;
      setActiveHomeSection(locationIsActive ? "lokasi" : "profil");

      if (locationIsActive) {
        hasEnteredLocation.current = true;
      } else if (hasEnteredLocation.current) {
        hasEnteredLocation.current = false;
        if (window.location.hash === "#lokasi") {
          window.history.replaceState(
            window.history.state,
            "",
            `${window.location.pathname}${window.location.search}`
          );
        }
      }
    };

    updateActiveSection();
    window.addEventListener("scroll", updateActiveSection, { passive: true });
    window.addEventListener("hashchange", updateActiveSection);

    return () => {
      window.removeEventListener("scroll", updateActiveSection);
      window.removeEventListener("hashchange", updateActiveSection);
    };
  }, [pathname]);

  const navLinks = [
    { label: "Profil kafe", href: "/" },
    { label: "Daftar menu", href: "/menu" },
    { label: "Kalkulator reservasi", href: "/reservasi" },
    { label: "Lokasi", href: "/#lokasi" },
  ];

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/" && activeHomeSection === "profil";
    if (href.startsWith("/#")) {
      return pathname === "/" && activeHomeSection === "lokasi";
    }
    return pathname.startsWith(href);
  };

  return (
    <header className="glass-header sticky top-0 z-50 text-warm-cream">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-2 sm:gap-4 h-20">
          {/* Logo & Brand Identity */}
          <Link
            href="/"
            className="flex items-center gap-2 sm:gap-3 group focus-visible:ring-2 focus-visible:ring-matcha-mist rounded-sm p-1"
            aria-label="Rindang Teduh Warkop - Beranda"
          >
            <BrandLogo className="size-11 sm:size-14" />
            <div className="flex flex-col">
              <span className="tracking-wide sm:tracking-widest text-sm sm:text-lg font-bold text-warm-cream leading-tight group-hover:text-matcha-mist transition-colors">
                Rindang Teduh
              </span>
              <span className="text-[9px] tracking-wide sm:text-[10px] sm:tracking-wide text-moss font-medium">
                Warkop & Ruang Temu
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <nav
              className="glass-nav hidden lg:flex items-center gap-0.5 p-1.5"
              aria-label="Navigasi Utama"
            >
              {navLinks.map((link) => {
                const active = isActive(link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`text-sm font-medium px-3.5 py-2.5 rounded-full transition-colors focus-visible:ring-1 focus-visible:ring-matcha-mist ${
                      active
                        ? "glass-nav-active text-warm-cream font-semibold"
                        : "text-warm-cream/80 hover:bg-control/70 hover:text-warm-cream"
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>

            <ThemeToggle />

            {/* Mobile Menu Trigger */}
            <div className="flex lg:hidden items-center">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="glass-theme-toggle p-2.5 text-warm-cream hover:text-matcha-mist rounded-full focus-visible:ring-2 focus-visible:ring-matcha-mist min-h-[44px] min-w-[44px] flex items-center justify-center"
                aria-expanded={mobileMenuOpen}
                aria-label={mobileMenuOpen ? "Tutup navigasi" : "Buka navigasi"}
              >
                {mobileMenuOpen ? (
                  <X className="w-6 h-6" aria-hidden="true" />
                ) : (
                  <Menu className="w-6 h-6" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-edge px-4 pt-3 pb-4">
          <nav className="flex flex-col space-y-2" aria-label="Navigasi Mobile">
            {navLinks.map((link) => {
              const active = isActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`px-4 py-3 text-sm rounded-xl font-medium transition-colors ${
                    active
                      ? "glass-nav-active text-warm-cream font-semibold"
                      : "text-warm-cream hover:bg-canopy/60"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>
      )}
      {secondaryNav}
    </header>
  );
}
