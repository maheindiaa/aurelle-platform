import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ELARVYN | Fine Jewellery House",
  description:
    "Discover timeless fine jewellery by ELARVYN. Timeless by Design. Eternal by Nature.",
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
