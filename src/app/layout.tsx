import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono" });

export const metadata: Metadata = {
  title: "Apex Syndicate — Global Economy Tycoon",
  description: "Asynchroner Wirtschaftssimulator & Tech-Tycoon mit Spieler-Börse, Tech-Stores und Halbleiter-Produktionsketten.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="de" className={`${inter.variable} ${mono.variable} dark`}>
      <body className="min-h-screen bg-[#0b0b0d] text-zinc-100 antialiased selection:bg-zinc-600/40 selection:text-zinc-100">
        {children}
      </body>
    </html>
  );
}
