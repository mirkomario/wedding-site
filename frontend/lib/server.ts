import "server-only";

const api = process.env.API_URL ?? "http://127.0.0.1:8000";

/** Legge dal backend durante il rendering. `null` significa che la risorsa non esiste. */
export async function load<T>(path: string): Promise<T | null> {
  const response = await fetch(`${api}/api${path}`, {
    cache: "no-store",
    headers: { accept: "application/json" },
  });

  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Il backend ha risposto ${response.status} a ${path}`);

  return response.json();
}
