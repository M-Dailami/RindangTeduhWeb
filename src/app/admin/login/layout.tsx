import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Masuk Panel Admin",
  description: "Halaman login staf Rindang Teduh Warkop.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminLoginLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
