import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./pannello.css";

export const metadata: Metadata = { title: "Pannello sposi" };

export default function CoupleLayout({ children }: { children: ReactNode }) {
  return children;
}
