import type { Metadata } from "next";
import { proximaNova } from "@/lib/font";
import "./globals.css";

export const metadata: Metadata = {
  title: "TKA English CBT",
  description: "Tes membaca bahasa Inggris berbasis komputer",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${proximaNova.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
