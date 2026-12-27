/** I colori della giornata, dal pomeriggio alla notte. Nessun nero, rosso o blu. */
export type SpiceColor = { base: string; grains: [string, string, string]; dark: boolean };

export const SKY: SpiceColor[] = [
  { base: "#ffd976", grains: ["#fff0c2", "#f7b733", "#f08a24"], dark: false },
  { base: "#ffc229", grains: ["#ffe48f", "#f39c12", "#fff3cf"], dark: false },
  { base: "#f98f25", grains: ["#ffc37a", "#d9620f", "#ffe0b0"], dark: false },
  { base: "#cc4a12", grains: ["#ef7a35", "#9c3208", "#ffb070"], dark: true },
  { base: "#c4186c", grains: ["#ea5c9f", "#8f0f4e", "#ffa9cb"], dark: true },
  { base: "#761355", grains: ["#a8327f", "#4f0a3a", "#e271b3"], dark: true },
];

/** Usa solo i colori scelti: sfumare dall'arancio al fucsia darebbe un rosso. */
export function skyColors(count: number, evening: boolean): SpiceColor[] {
  const first = evening ? 4 : 0;
  const last = SKY.length - 1;

  return Array.from({ length: count }, (_, index) => {
    const share = count > 1 ? index / (count - 1) : 0;
    return SKY[Math.round(first + (last - first) * share)];
  });
}

export function rgb(hex: string): [number, number, number] {
  return [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255) as [number, number, number];
}
