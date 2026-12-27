"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { request } from "@/lib/client";

const PAGES = [
  ["/sposi", "Invitati"],
  ["/sposi/tavoli", "Tavoli"],
  ["/sposi/qr", "QR code"],
  ["/sposi/sito", "Programma"],
] as const;

export default function PanelLayout({ children }: { children: ReactNode }) {
  const path = usePathname();

  async function signOut() {
    await request("DELETE", "/session").catch(() => undefined);
    window.location.assign("/sposi/accesso");
  }

  return (
    <div className="pannello">
      <header className="barra">
        <Link href="/">Tiziana &amp; Mirko</Link>
        <nav aria-label="Pannello">
          {PAGES.map(([href, label]) => (
            <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>
              {label}
            </Link>
          ))}
        </nav>
        <button className="testuale" onClick={signOut}>
          Esci
        </button>
      </header>
      <main className="pagina">{children}</main>
    </div>
  );
}
