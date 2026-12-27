import { Bowl, SPICES } from "@/components/bowl";
import { round, seeded } from "@/lib/random";
import type { ProgramItem } from "@/lib/types";

/** Dal giallo del pomeriggio al viola della notte, come il cielo di quel giorno. */
const SKY = [
  { color: "#ffe08a", dark: false },
  { color: "#ffc629", dark: false },
  { color: "#f98a1f", dark: false },
  { color: "#d2490f", dark: true },
  { color: "#c9186f", dark: true },
  { color: "#7a1457", dark: true },
];

/** Usa solo i colori scelti: sfumare dall'arancio al fucsia darebbe un rosso. */
function skyColors(count: number, evening: boolean) {
  const first = evening ? 4 : 0;
  const last = SKY.length - 1;

  return Array.from({ length: count }, (_, index) => {
    const share = count > 1 ? index / (count - 1) : 0;
    return SKY[Math.round(first + (last - first) * share)];
  });
}

const EDGE_WIDTH = 2600;

function PowderEdge({ seed, color }: { seed: number; color: string }) {
  const random = seeded(seed + 11);
  const step = 130;
  let path = `M0 80V${round(34 + random() * 20)}`;

  for (let x = 0; x < EDGE_WIDTH; x += step) {
    path += `S${round(x + step * 0.6)} ${round(18 + random() * 40)} ${x + step} ${round(26 + random() * 28)}`;
  }

  return (
    <svg className="strato-bordo" viewBox={`0 0 ${EDGE_WIDTH} 80`} aria-hidden="true">
      <path d={`${path}V80Z`} fill={color} />
      {Array.from({ length: 260 }, (_, index) => (
        <circle
          key={index}
          cx={round(random() * EDGE_WIDTH)}
          cy={round(4 + Math.sqrt(random()) * 40)}
          r={round(0.8 + random() * 2.2)}
          fill={color}
        />
      ))}
    </svg>
  );
}

/** Il programma come strati di spezie in un vaso: uno per ogni momento. */
export function Program({ items, evening = false }: { items: ProgramItem[]; evening?: boolean }) {
  // Chi arriva per la torta entra quando il cielo è già scuro.
  const colors = skyColors(items.length, evening);

  return (
    <ol className="strati">
      {items.map((item, index) => {
        const { color, dark } = colors[index];

        return (
          <li
            key={index}
            className={dark ? "strato strato-scuro" : "strato"}
            style={{ backgroundColor: color }}
          >
            <PowderEdge seed={index} color={color} />
            <div className="strato-dentro">
              <div className="strato-testo">
                {item.time_label && <p className="strato-ora">{item.time_label}</p>}
                <h3>{item.title}</h3>
                {item.description && <p>{item.description}</p>}
              </div>
              <Bowl spice={SPICES[(index + (evening ? 2 : 0)) % SPICES.length]} seed={index + 20} className="strato-ciotola" />
            </div>
          </li>
        );
      })}
    </ol>
  );
}
