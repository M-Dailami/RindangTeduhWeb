import type { Metadata, Viewport } from "next";
import { siteUrl } from "@/lib/site";
import { brandLogoSrc } from "@/components/BrandLogo";
import "./globals.css";

const siteTitle = "Rindang Teduh Warkop - Profil Kafe, Menu Digital & Reservasi";
const siteDescription =
  "Nikmati seduhan kopi lokal, kudapan hangat, dan semilir angin di bawah naungan rindang Politeknik Negeri Media Kreatif Jakarta Selatan.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: siteTitle,
    template: "%s | Rindang Teduh Warkop",
  },
  description: siteDescription,
  icons: { icon: { url: brandLogoSrc, type: "image/jpeg" }, apple: brandLogoSrc },
  keywords: [
    "Rindang Teduh",
    "Warkop Polimedia",
    "Kopi Jagakarsa",
    "Menu Digital NFC QR",
    "Reservasi Kafe Jakarta",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "id_ID",
    url: "/",
    siteName: "Rindang Teduh Warkop",
    title: siteTitle,
    description: siteDescription,
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "Rindang Teduh Warkop, Teduh Bernaung Hangat Berbincang",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: siteTitle,
    description: siteDescription,
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

const initializeTheme = `(() => {
  const system = matchMedia("(prefers-color-scheme: dark)");
  function apply() {
    let stored;
    try { stored = localStorage.getItem("rindang-teduh-theme"); } catch {}
    document.documentElement.dataset.theme =
      stored === "light" || stored === "dark" ? stored : system.matches ? "dark" : "light";
  }
  apply();
  system.addEventListener("change", apply);
  window.addEventListener("storage", (event) => {
    if (event.key === "rindang-teduh-theme" || event.key === null) apply();
  });
})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: initializeTheme }} />
      </head>
      <body className="font-sans antialiased bg-forest-night text-warm-cream selection:bg-moss selection:text-paper">
        {children}
      </body>
    </html>
  );
}
