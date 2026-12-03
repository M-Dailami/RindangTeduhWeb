import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        "forest-night": "rgb(var(--tone-forest) / <alpha-value>)",
        canopy: "rgb(var(--tone-canopy) / <alpha-value>)",
        "deep-forest": "#244333",
        moss: "rgb(var(--tone-moss) / <alpha-value>)",
        "matcha-mist": "rgb(var(--tone-matcha) / <alpha-value>)",
        "warm-cream": "rgb(var(--tone-cream) / <alpha-value>)",
        paper: "rgb(var(--tone-paper) / <alpha-value>)",
        ink: "rgb(var(--tone-ink) / <alpha-value>)",
        control: "rgb(var(--tone-control) / <alpha-value>)",
        recessed: "rgb(var(--tone-recessed) / <alpha-value>)",
        edge: "rgb(var(--tone-edge) / <alpha-value>)",
        accent: "rgb(var(--tone-accent) / <alpha-value>)",
        "muted-ink": "rgb(var(--tone-muted) / <alpha-value>)",
      },
      fontFamily: {
        sans: ["-apple-system", "BlinkMacSystemFont", "system-ui", "Segoe UI", "sans-serif"],
      },
    },
  },
  plugins: [],
};
export default config;
