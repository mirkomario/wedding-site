export const COUPLE = "Tiziana e Mirko";
export const WEDDING_DATE = "sabato 25 settembre 2027";

/** I 14 allergeni del Regolamento (UE) 1169/2011. Le chiavi sono le stesse del backend. */
export const ALLERGENS: Record<string, string> = {
  glutine: "Glutine",
  crostacei: "Crostacei",
  uova: "Uova",
  pesce: "Pesce",
  arachidi: "Arachidi",
  soia: "Soia",
  latte: "Latte",
  frutta_a_guscio: "Frutta a guscio",
  sedano: "Sedano",
  senape: "Senape",
  sesamo: "Sesamo",
  solfiti: "Solfiti",
  lupini: "Lupini",
  molluschi: "Molluschi",
};

export function longDate(isoDate: string): string {
  return new Intl.DateTimeFormat("it-IT", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${isoDate}T00:00:00Z`));
}

export function joinNames(names: string[]): string {
  return new Intl.ListFormat("it-IT", { type: "conjunction" }).format(names);
}

export function people(count: number): string {
  return count === 1 ? "1 persona" : `${count} persone`;
}
