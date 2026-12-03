"use client";

import { Moon, Sun } from "lucide-react";

export function ThemeToggle() {
  function toggleTheme() {
    const root = document.documentElement;
    const theme = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = theme;

    try {
      localStorage.setItem("rindang-teduh-theme", theme);
    } catch {
      // The current page can still change theme when storage is unavailable.
    }
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="glass-theme-toggle inline-grid size-11 shrink-0 place-items-center rounded-full"
    >
      <span className="theme-to-dark inline-flex items-center justify-center">
        <Moon size={18} aria-hidden="true" />
        <span className="sr-only">Aktifkan tema gelap</span>
      </span>
      <span className="theme-to-light items-center justify-center">
        <Sun size={18} aria-hidden="true" />
        <span className="sr-only">Aktifkan tema terang</span>
      </span>
    </button>
  );
}
