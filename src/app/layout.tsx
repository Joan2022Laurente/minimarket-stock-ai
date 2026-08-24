import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "El Buen Vecino — Sistema de Inventario & Predicción IA",
  description: "Sistema cloud de gestión de inventario y predicción de quiebres de stock para minimarkets",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className="antialiased">{children}</body>
    </html>
  );
}
