import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "VoltIntel AI",
  description: "Single-process EV fleet intelligence platform"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
