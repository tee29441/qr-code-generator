import type { Metadata } from "next";
import { Kanit, Nunito } from "next/font/google";
import "./globals.css";

const kanit = Kanit({
  weight: ["400", "500", "600", "700"],
  subsets: ["thai", "latin"],
  variable: "--font-kanit",
  display: "swap",
});

const nunito = Nunito({
  subsets: ["latin"],
  variable: "--font-nunito",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Prism QR Studio — สร้าง QR Code ฟรี",
  description: "สร้าง QR Code สำหรับ URL, ข้อความ, WiFi และ vCard พร้อมปรับแต่งสีและดาวน์โหลด PNG/SVG",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="th">
      <body className={`${kanit.variable} ${nunito.variable}`}>{children}</body>
    </html>
  );
}
