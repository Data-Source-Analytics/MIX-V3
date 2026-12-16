import type { Metadata, Viewport } from "next";
// Шрифты Geist подключены локально через пакет `geist` —
// при сборке не нужен доступ к Google Fonts (важно для CI).
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#141419",
};

export const metadata: Metadata = {
  title: "MIX — Студия рисования",
  description:
    "Профессиональная студия рисования для iPad: кисти с Apple Pencil, слои, режимы наложения, симметрия, экспорт. PWA — работает офлайн.",
  applicationName: "MIX",
  manifest: "manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "MIX",
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: [
      { url: "icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "icons/icon-180.png", sizes: "180x180", type: "image/png" }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru" className="dark" suppressHydrationWarning>
      <body
        className={`${GeistSans.variable} ${GeistMono.variable} antialiased bg-[#0b0b0e] text-zinc-100`}
      >
        {children}
      </body>
    </html>
  );
}
