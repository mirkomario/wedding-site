"use client";

import { useState, type FormEvent } from "react";
import { errorMessage, request } from "@/lib/client";

export default function SignIn() {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);

    try {
      await request("POST", "/session", {
        email: form.get("email"),
        password: form.get("password"),
      });
      window.location.assign("/sposi");
    } catch (problem) {
      setError(errorMessage(problem));
      setBusy(false);
    }
  }

  return (
    <main className="accesso">
      <h1>Ciao sposi</h1>
      <form className="modulo" onSubmit={signIn}>
        <label className="campo">
          Email
          <input name="email" type="email" autoComplete="username" required />
        </label>
        <label className="campo">
          Password
          <input name="password" type="password" autoComplete="current-password" required />
        </label>
        {error && (
          <p className="errore" role="alert">
            {error}
          </p>
        )}
        <button className="pulsante" disabled={busy}>
          Accedi
        </button>
      </form>
    </main>
  );
}
