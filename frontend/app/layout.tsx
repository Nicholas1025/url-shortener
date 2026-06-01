import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "short.me — Shorten the web",
  description: "Turn long, messy URLs into clean, trackable links in one click.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
