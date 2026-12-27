export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly fields: Record<string, string[]> = {},
  ) {
    super(message);
  }
}

function xsrfToken(): string | undefined {
  const row = document.cookie.split("; ").find((cookie) => cookie.startsWith("XSRF-TOKEN="));

  return row && decodeURIComponent(row.slice("XSRF-TOKEN=".length));
}

export async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  // I browser meno recenti hanno bisogno del token; gli altri dichiarano già la provenienza.
  if (method !== "GET" && !xsrfToken()) await fetch("/api/csrf");

  const token = xsrfToken();
  let response: Response;

  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: {
        accept: "application/json",
        ...(body !== undefined && { "content-type": "application/json" }),
        ...(token && { "x-xsrf-token": token }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "Il sito non risponde. Controlla la connessione e riprova.");
  }

  if (response.status === 204) return undefined as T;

  const data = await response.json().catch(() => null);

  if (response.ok) return data;

  if (response.status === 422 || response.status === 429) {
    throw new ApiError(response.status, data?.message ?? "Controlla i dati e riprova.", data?.errors);
  }

  throw new ApiError(
    response.status,
    response.status === 401
      ? "La sessione è scaduta. Accedi di nuovo."
      : "Qualcosa è andato storto e non ho salvato. Riprova tra poco.",
  );
}

export function errorMessage(error: unknown): string {
  return error instanceof ApiError ? error.message : "Qualcosa è andato storto. Riprova.";
}
