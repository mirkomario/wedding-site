"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

export function CodeForm() {
  const router = useRouter();
  const [code, setCode] = useState("");

  function open(event: FormEvent) {
    event.preventDefault();
    const clean = code.toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (clean) router.push(`/i/${clean}`);
  }

  return (
    <form className="codice" onSubmit={open}>
      <label htmlFor="codice">Codice dell'invito</label>
      <div>
        <input
          id="codice"
          value={code}
          onChange={(event) => setCode(event.target.value)}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={20}
          required
        />
        <button className="pulsante">Apri l'invito</button>
      </div>
    </form>
  );
}
