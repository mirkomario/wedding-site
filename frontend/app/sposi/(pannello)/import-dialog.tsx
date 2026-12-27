"use client";

import { useState, type FormEvent } from "react";
import { Dialog } from "@/components/dialog";
import { errorMessage, request } from "@/lib/client";
import type { InvitationKind } from "@/lib/types";
import { joinNames, people } from "@/lib/wedding";

function parse(text: string) {
  return text
    .split("\n")
    .map((line) =>
      line
        .split(/[,;\t]/)
        .map((name) => name.trim())
        .filter(Boolean),
    )
    .filter((names) => names.length > 0)
    .map((guests) => ({ guests, label: joinNames(guests.map((name) => name.split(/\s+/)[0])) }));
}

export function ImportDialog({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [text, setText] = useState("");
  const [kind, setKind] = useState<InvitationKind>("day");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const invitations = parse(text);
  const guests = invitations.reduce((total, invitation) => total + invitation.guests.length, 0);

  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true);

    try {
      await request("POST", "/admin/invitations/import", {
        invitations: invitations.map((invitation) => ({ ...invitation, kind })),
      });
      onSaved();
    } catch (problem) {
      setError(errorMessage(problem));
      setBusy(false);
    }
  }

  return (
    <Dialog title="Incolla un elenco" onClose={onClose}>
      <form onSubmit={save}>
        <label className="campo">
          Un invito per riga, con le persone separate da una virgola
          <textarea
            rows={9}
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder={"Nome Cognome, Nome Cognome\nNome Cognome"}
          />
        </label>
        <label className="campo">
          Invitati a
          <select value={kind} onChange={(event) => setKind(event.target.value as InvitationKind)}>
            <option value="day">Tutta la giornata</option>
            <option value="cake">Solo torta</option>
          </select>
        </label>
        <p className="nota">
          {invitations.length > 0
            ? `${invitations.length === 1 ? "1 invito" : `${invitations.length} inviti`} per ${people(guests)}. Il primo sarà intestato a "${invitations[0].label}".`
            : "Entrano tutti come adulti: bambini, baby e staff si segnano dopo, da Modifica."}
        </p>
        {error && <p className="errore">{error}</p>}
        <div className="finestra-piedi">
          <button type="button" className="testuale" onClick={onClose}>
            Annulla
          </button>
          <button className="pulsante" disabled={busy || invitations.length === 0}>
            Aggiungi gli inviti
          </button>
        </div>
      </form>
    </Dialog>
  );
}
