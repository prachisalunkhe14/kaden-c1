import type { Metadata } from "next";
import { Space_Grotesk, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: "KADEN C1 — Full-Frame Cinema, Distilled",
  description:
    "A CNC-machined graphite and anodized titanium mirrorless cinema camera with a stacked 8K BSI CMOS sensor and 35mm T1.4 prime optics.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${spaceGrotesk.variable} ${jetbrainsMono.variable}`}>
      <body className="bg-[#060608] text-[#f4f2ef] antialiased selection:bg-[#e03a2d]/35">
        <div className="film-grain" aria-hidden="true" />
        {children}
      </body>
    </html>
  );
}
