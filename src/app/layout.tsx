import type { Metadata, Viewport } from "next";
import { siteUrl } from "@/lib/site";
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

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400..900;1,400..900&family=Plus+Jakarta+Sans:ital,wght@0,200..800;1,200..800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-sans antialiased bg-forest-night text-warm-cream selection:bg-moss selection:text-paper">
        {children}
      </body>
    </html>
  );
}
