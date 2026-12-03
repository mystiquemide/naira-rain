import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Naira Rain",
  description: "Spray dollars at the party. The celebrant gets naira, an agent pays the vendors.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0b3d2e" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#0b3d2e] text-white antialiased">{children}</body>
    </html>
  );
}
