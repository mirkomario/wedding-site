import { round } from "@/lib/random";
import type { DiningTable, Guest } from "@/lib/types";

const COLORS = ["#ffe08a", "#fbd3dc", "#e6ecdc", "#ffd2a1"];

function initials(name: string): string {
  const words = name.trim().split(/\s+/);
  const last = words.length > 1 ? words[words.length - 1][0] : "";
  return (words[0][0] + last).toUpperCase();
}

/** Il tavolo visto dall'alto, con un cerchio per ogni posto. I nomi sono elencati sotto. */
export function TableCircle({ table, guests, index }: { table: DiningTable; guests: Guest[]; index: number }) {
  const seat = Math.min(17, 260 / table.seats);

  return (
    <svg
      viewBox="0 0 240 240"
      role="img"
      aria-label={`Tavolo ${table.name}: ${guests.length} persone su ${table.seats} posti`}
    >
      <circle cx="120" cy="120" r="76" fill={COLORS[index % COLORS.length]} />
      {Array.from({ length: table.seats }, (_, place) => {
        const angle = (place / table.seats) * Math.PI * 2 - Math.PI / 2;
        const x = round(120 + 98 * Math.cos(angle));
        const y = round(120 + 98 * Math.sin(angle));
        const guest = guests[place];

        return (
          <g key={place}>
            <circle
              cx={x}
              cy={y}
              r={seat}
              fill={guest ? "#4a0e38" : "#fff"}
              stroke={guest ? "#4a0e38" : "#c9a9bf"}
              strokeWidth="1.5"
              strokeDasharray={guest ? undefined : "3 3"}
            />
            {guest && seat > 11 && (
              <text x={x} y={y} dy=".36em" textAnchor="middle" fill="#fff" fontSize="12" fontWeight="600">
                {initials(guest.name)}
              </text>
            )}
          </g>
        );
      })}
      <text
        x="120"
        y="118"
        textAnchor="middle"
        fill="#4a0e38"
        fontFamily="var(--titoli)"
        fontSize={table.name.length > 10 ? Math.max(11, 220 / table.name.length) : 23}
      >
        {table.name}
      </text>
      <text x="120" y="142" textAnchor="middle" fill="#4a0e38" fontSize="16">
        {guests.length} su {table.seats}
      </text>
    </svg>
  );
}
