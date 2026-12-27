import { ProgramMotion } from "@/components/program-motion";
import { round, seeded } from "@/lib/random";
import { skyColors } from "@/lib/spices";
import type { ProgramItem } from "@/lib/types";

const EDGE_WIDTH = 2600;

/** Il bordo fermo, per quando le animazioni sono ridotte o WebGL non c'è. */
function StillEdge({ seed, color }: { seed: number; color: string }) {
  const random = seeded(seed + 11);
  const step = 130;
  let path = `M0 80V${round(34 + random() * 20)}`;

  for (let x = 0; x < EDGE_WIDTH; x += step) {
    path += `S${round(x + step * 0.6)} ${round(18 + random() * 40)} ${x + step} ${round(26 + random() * 28)}`;
  }

  return (
    <svg className="strato-bordo" viewBox={`0 0 ${EDGE_WIDTH} 80`} aria-hidden="true">
      <path d={`${path}V80Z`} fill={color} />
    </svg>
  );
}

/** Il programma come strati di spezie: ogni momento si versa su quello prima. */
export function Program({ items, evening = false }: { items: ProgramItem[]; evening?: boolean }) {
  // Chi arriva per la torta entra quando il cielo è già scuro.
  const colors = skyColors(items.length, evening);

  return (
    <ProgramMotion colors={colors}>
      {items.map((item, index) => (
        <li
          key={index}
          className={colors[index].dark ? "strato strato-scuro" : "strato"}
          style={{ backgroundColor: colors[index].base }}
        >
          <StillEdge seed={index} color={colors[index].base} />
          <canvas className="strato-tela" aria-hidden="true" />
          <div className="strato-dentro">
            <p className="strato-ora" data-ora={item.time_label ?? ""}>
              {item.time_label}
            </p>
            <div className="strato-testo">
              <h3>{item.title}</h3>
              {item.description && <p>{item.description}</p>}
            </div>
          </div>
        </li>
      ))}
    </ProgramMotion>
  );
}
