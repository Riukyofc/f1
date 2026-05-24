import type { Metadata } from "next";
import { Sora, Inter, Syncopate, Syne } from "next/font/google";
import "./globals.css";

const sora = Sora({
  variable: "--font-sora",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
});

const syncopate = Syncopate({
  variable: "--font-syncopate",
  subsets: ["latin"],
  weight: ["400", "700"],
});

const syne = Syne({
  variable: "--font-syne",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "Oracle Red Bull Racing // Cinematic Experience",
  description:
    "An immersive WebGL scrollytelling experience for Red Bull Racing Formula 1.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="pt-BR"
      className={`${sora.variable} ${inter.variable} ${syncopate.variable} ${syne.variable} antialiased`}
    >
      <body className="min-h-screen bg-rb-dark text-white">{children}</body>
    </html>
  );
}

