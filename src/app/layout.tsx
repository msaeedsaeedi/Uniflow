import type { Metadata, Viewport } from "next";
import { ServiceWorkerRegistrar } from "@/components/pwa";
import { Toaster } from "@/components/ui/sonner";
import { mono, sans } from "@/styles/fonts";
import "./globals.css";

export const metadata: Metadata = {
  // Absolute links for Open Graph images and canonical URLs; unset in dev, where Next uses localhost.
  metadataBase: process.env.APP_URL ? new URL(process.env.APP_URL) : undefined,
  title: { default: "Uniflow", template: "%s · Uniflow" },
  description: "Book, run and mark university demos and vivas in one place.",
  applicationName: "Uniflow",
  appleWebApp: { capable: true, title: "Uniflow", statusBarStyle: "default" },
  // Listed explicitly: an icons object here replaces the file-based app/icon.svg.
  icons: { icon: [{ url: "/icon.svg", type: "image/svg+xml" }], apple: "/brand/apple-touch-icon.png" },
};

// The browser bar matches the canvas in each scheme (tokens.css: --p-paper, --p-board).
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f5f1" },
    { media: "(prefers-color-scheme: dark)", color: "#0d0d0c" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The landing and public pages scroll smoothly (landing.css); this tells Next.js to turn that off during route changes.
    <html lang="en" data-scroll-behavior="smooth" className={`${sans.variable} ${mono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        {children}
        <Toaster richColors position="top-center" />
        <ServiceWorkerRegistrar />
      </body>
    </html>
  );
}
