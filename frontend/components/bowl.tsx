import type { ReactNode } from "react";
import { round, seeded } from "@/lib/random";

export type Spice =
  | "zafferano"
  | "curcuma"
  | "paprika"
  | "pepe-rosa"
  | "cardamomo"
  | "anice"
  | "ibisco"
  | "cannella";

export const SPICES: Spice[] = [
  "curcuma",
  "pepe-rosa",
  "zafferano",
  "cardamomo",
  "ibisco",
  "anice",
  "paprika",
  "cannella",
];

const BASE: Record<Spice, string> = {
  zafferano: "#ffd45c",
  curcuma: "#ffc01f",
  paprika: "#ee6c1b",
  "pepe-rosa": "#f9c3cf",
  cardamomo: "#dfe6cf",
  anice: "#ffd9a0",
  ibisco: "#a3145c",
  cannella: "#ffe3bd",
};

type Spot = { x: number; y: number; turn: number; random: () => number };

/** Sparge i pezzi in modo uniforme nel cerchio, senza griglia visibile. */
function scatter(count: number, seed: number, draw: (spot: Spot, index: number) => ReactNode) {
  const random = seeded(seed);

  return Array.from({ length: count }, (_, index) => {
    const radius = 84 * Math.sqrt((index + 0.5) / count);
    const angle = index * 2.39996 + random() * 0.7;

    return draw(
      {
        x: round(100 + radius * Math.cos(angle) + (random() - 0.5) * 9),
        y: round(100 + radius * Math.sin(angle) + (random() - 0.5) * 9),
        turn: Math.round(random() * 360),
        random,
      },
      index,
    );
  });
}

const pick = (random: () => number, colors: string[]) =>
  colors[Math.floor(random() * colors.length)];

function star(points: number, outer: number, inner: number): string {
  return Array.from({ length: points * 2 }, (_, index) => {
    const radius = index % 2 ? inner : outer;
    const angle = (index * Math.PI) / points;
    return `${round(radius * Math.cos(angle))},${round(radius * Math.sin(angle))}`;
  }).join(" ");
}

const CONTENTS: Record<Spice, (seed: number) => ReactNode> = {
  zafferano: (seed) =>
    scatter(130, seed, ({ x, y, turn, random }, index) => (
      <path
        key={index}
        d={`M-12 0q${round(6 + random() * 6)} ${round(-9 + random() * 18)} 24 ${round(-3 + random() * 6)}`}
        transform={`translate(${x} ${y}) rotate(${turn})`}
        fill="none"
        stroke={pick(random, ["#cf4f12", "#e2661a", "#f08a24", "#b8400c"])}
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    )),
  curcuma: (seed) => (
    <>
      <path d="M22 118Q60 40 104 62T182 96Q150 176 92 178T22 118" fill="#ffd257" />
      {grains(seed, ["#fff0b3", "#f39c12", "#ffdf7a", "#e88a0c"])}
    </>
  ),
  paprika: (seed) => (
    <>
      <path d="M20 96Q66 34 112 58T180 122Q128 182 78 170T20 96" fill="#f98a1f" />
      {grains(seed, ["#ffb45c", "#cf4f12", "#ffc98a", "#c2470f"])}
    </>
  ),
  "pepe-rosa": (seed) =>
    scatter(74, seed, ({ x, y, random }, index) => {
      const radius = round(7.5 + random() * 3);

      return (
        <g key={index}>
          <circle
            cx={x}
            cy={y}
            r={radius}
            fill={pick(random, ["#e0457a", "#f0799b", "#d42d6b", "#f59ab0"])}
          />
          <circle cx={x - 2.5} cy={y - 3} r="1.9" fill="#fff" opacity=".6" />
        </g>
      );
    }),
  cardamomo: (seed) =>
    scatter(38, seed, ({ x, y, turn, random }, index) => (
      <g key={index} transform={`translate(${x} ${y}) rotate(${turn})`}>
        <path
          d="M-16 0Q-6-10 16 0Q-6 10-16 0"
          fill={pick(random, ["#8fa583", "#a9bb95", "#768f6b", "#bccaa6"])}
        />
        <path d="M-12-1Q-2-5 13 0M-12 1Q-2 5 13 0" fill="none" stroke="#5d7553" strokeWidth=".9" />
      </g>
    )),
  anice: (seed) =>
    scatter(17, seed, ({ x, y, turn, random }, index) => (
      <g key={index} transform={`translate(${x} ${y}) rotate(${turn})`}>
        <polygon
          points={star(8, 21, 7)}
          fill={pick(random, ["#c2560f", "#a8460b", "#d56a1c"])}
          stroke="#8f3a08"
          strokeWidth="1"
          strokeLinejoin="round"
        />
        {[0, 90, 180, 270].map((angle) => (
          <ellipse key={angle} cx="10" rx="3.6" ry="1.9" fill="#ffc56e" transform={`rotate(${angle})`} />
        ))}
      </g>
    )),
  ibisco: (seed) =>
    scatter(48, seed, ({ x, y, turn, random }, index) => (
      <path
        key={index}
        d="M-19 2Q-10-15 6-11Q22-8 17 5Q4 2-3 12Q-14 12-19 2"
        transform={`translate(${x} ${y}) rotate(${turn})`}
        fill={pick(random, ["#c9186f", "#7a1457", "#e04591", "#93134f"])}
        stroke="#6b0f45"
        strokeWidth=".8"
      />
    )),
  cannella: (seed) =>
    scatter(15, seed, ({ x, y, turn, random }, index) => (
      <g key={index} transform={`translate(${x} ${y}) rotate(${turn})`}>
        <rect
          x="-44"
          y="-8.5"
          width="88"
          height="17"
          rx="5"
          fill={pick(random, ["#cf6a24", "#b9530f", "#dd8038"])}
        />
        <path d="M-42-1.5H42M-42 2.5H42" stroke="#8f3a08" strokeWidth="1.5" />
      </g>
    )),
};

function grains(seed: number, colors: string[]) {
  return scatter(230, seed, ({ x, y, random }, index) => (
    <circle key={index} cx={x} cy={y} r={round(0.8 + random() * 1.7)} fill={pick(random, colors)} />
  ));
}

/** Una ciotola di spezie vista dall'alto. È solo decorazione: il testo sta fuori. */
export function Bowl({ spice, seed = 1, className }: { spice: Spice; seed?: number; className?: string }) {
  const clip = `ciotola-${spice}-${seed}`;

  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden="true">
      <clipPath id={clip}>
        <circle cx="100" cy="100" r="86" />
      </clipPath>
      <circle cx="100" cy="100" r="99" fill="#fffdf8" />
      <circle cx="100" cy="100" r="94" fill="none" stroke="#f3dfc4" strokeWidth="2" />
      <circle cx="100" cy="100" r="86" fill={BASE[spice]} />
      <g clipPath={`url(#${clip})`}>{CONTENTS[spice](seed)}</g>
    </svg>
  );
}
