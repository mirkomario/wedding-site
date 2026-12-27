"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useRef, type ReactNode } from "react";
import { createPowder, POUR } from "@/components/powder";
import type { SpiceColor } from "@/lib/spices";

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);

const minutes = (text: string) => {
  const match = /^(\d{1,2}):(\d{2})$/.exec(text.trim());
  return match && Number(match[1]) * 60 + Number(match[2]);
};

const clock = (total: number) =>
  `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;

export function ProgramMotion({ colors, children }: { colors: SpiceColor[]; children: ReactNode }) {
  const list = useRef<HTMLOListElement>(null);

  useGSAP(
    () => {
      const root = list.current;
      if (!root) return;

      const media = gsap.matchMedia();

      media.add("(prefers-reduced-motion: no-preference)", () => {
        const powder = createPowder();
        const layers = gsap.utils.toArray<HTMLElement>(".strato", root);
        const hours: [HTMLElement, string][] = [];
        const repaint: (() => void)[] = [];
        let before: number | null = null;

        if (powder) root.dataset.polvere = "si";

        layers.forEach((layer, index) => {
          const canvas = layer.querySelector<HTMLCanvasElement>(".strato-tela");
          const hour = layer.querySelector<HTMLElement>(".strato-ora");
          const title = layer.querySelector<HTMLElement>("h3");
          const text = layer.querySelector<HTMLElement>("h3 + p");
          const timeline = gsap.timeline({
            scrollTrigger: { trigger: layer, start: "top 82%", once: true },
          });

          if (powder && canvas) {
            const state = { value: 0 };
            const paint = () => powder.paint(canvas, { color: colors[index], seed: index * 3.7 + 1.3 }, state.value);
            repaint.push(paint);
            // Prima che si versi, lo strato è già pieno sotto il bordo.
            paint();
            timeline.to(state, { value: POUR, duration: POUR, ease: "none", onUpdate: paint }, 0);
          }

          // L'orologio corre dall'ora precedente a questa. Quella vera sta in `data-ora`, e il testo
          // cambia solo mentre l'animazione gira: ferma, la pagina mostra sempre l'ora giusta.
          const label = hour?.dataset.ora ?? "";
          const now = minutes(label);
          if (hour && now) {
            const clockTime = { value: before ?? now - 60 };
            hour.textContent = label;
            hours.push([hour, label]);
            timeline.from(hour, { autoAlpha: 0, duration: 0.25 }, 0).to(
              clockTime,
              {
                value: now,
                duration: 1.1,
                ease: "power3.inOut",
                onUpdate: () => (hour.textContent = clock(Math.round(clockTime.value / 5) * 5)),
                onComplete: () => (hour.textContent = label),
              },
              0,
            );
            before = now;
          }

          if (title) {
            const split = SplitText.create(title, { type: "words, chars", mask: "words" });
            timeline.from(
              split.chars,
              {
                yPercent: 115,
                rotation: (at) => (at % 2 ? 14 : -14),
                duration: 0.75,
                ease: "back.out(1.6)",
                stagger: 0.028,
              },
              0.35,
            );
          }

          if (text) timeline.from(text, { autoAlpha: 0, duration: 0.6 }, 0.8);
        });

        let width = window.innerWidth;
        const resize = () => {
          if (window.innerWidth === width) return;
          width = window.innerWidth;
          repaint.forEach((paint) => paint());
        };
        window.addEventListener("resize", resize);

        return () => {
          window.removeEventListener("resize", resize);
          for (const [hour, label] of hours) hour.textContent = label;
          delete root.dataset.polvere;
          powder?.dispose();
        };
      });
    },
    { scope: list },
  );

  return (
    <ol className="strati" ref={list}>
      {children}
    </ol>
  );
}
