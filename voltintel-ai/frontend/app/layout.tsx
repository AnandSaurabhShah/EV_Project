import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "VoltIntel AI",
  description: "Local industrial EV intelligence platform"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

