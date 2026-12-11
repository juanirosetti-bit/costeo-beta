import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import { BRAND } from "@/lib/brand";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", weight: ["600", "700", "800"] });

export const metadata: Metadata = {
  title: `${BRAND.name} · ${BRAND.tagline}`,
  description: "Calculá el costo y el margen real de cada plato, por salón y por delivery, y mantenelo actualizado con una foto del ticket.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0B3D2E" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-AR" className={`h-full antialiased ${inter.variable} ${jakarta.variable}`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
