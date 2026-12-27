import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource/rozha-one/latin.css";
import "@fontsource/rozha-one/latin-ext.css";
import "@fontsource-variable/anek-latin/index.css";
import "./globals.css";
import { COUPLE, WEDDING_DATE } from "@/lib/wedding";

export const metadata: Metadata = {
  title: { default: COUPLE, template: `%s | ${COUPLE}` },
  description: `Il matrimonio di ${COUPLE}, ${WEDDING_DATE}`,
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#ffe08a" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="it">
      <body>{children}</body>
    </html>
  );
}
