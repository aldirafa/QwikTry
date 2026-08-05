import type { Metadata } from "next";
import { proximaNova } from "@/lib/font";
import "./globals.css";

export const metadata: Metadata = {
  title: "Aplikasi CBT Latihan TKA",
  description: "Latihan TKA dengan CBT custom agar lebih siap menghadapi TKA di hari-H!",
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
