import type { Metadata } from "next";
import "./globals.css";
import { bodyFont, displayFont, monoFont } from "@/lib/fontsCustom";

export const metadata: Metadata = {
  title: "AgriVision — Ultimate Farmer Helper",
  description:
    "Crop recommendations, yield estimates, market prices, and plant disease checks for farmers.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        suppressHydrationWarning
        className={`${bodyFont.variable} ${displayFont.variable} ${monoFont.variable} ${bodyFont.className} font-body`}
      >
        {children}
      </body>
    </html>
  );
}
