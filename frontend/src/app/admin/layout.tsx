import type { Metadata, Viewport } from "next";
import "./admin.css";

export const metadata: Metadata = { title: { default: "LADEE dashboard", template: "%s · LADEE dashboard" }, robots: { index: false, follow: false } };
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#163f37" };

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr">
      <body>{children}</body>
    </html>
  );
}
