"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import { Dialog } from "@/components/dialog";
import { errorMessage, request } from "@/lib/client";
import type { AgeGroup, Invitation, InvitationKind } from "@/lib/types";
import { joinNames, people } from "@/lib/wedding";

type Imported = {
  label: string;
  kind: InvitationKind;
  private_note?: string | null;
  guests: { name: string; age_group: AgeGroup; allergens?: string[]; allergy_notes?: string | null }[];
};

function parse(text: string, kind: InvitationKind): Imported[] {
  return text
    .split("\n")
    .map((line) =>
      line
        .split(/[,;\t]/)
        .map((name) => name.trim())
        .filter(Boolean),
    )
    .filter((names) => names.length > 0)
    .map((names) => ({
      label: joinNames(names.map((name) => name.split(/\s+/)[0])),
      kind,
      guests: names.map((name) => ({ name, age_group: "adult" as const })),
    }));
}

export function ImportDialog({
  existing,
  onClose,
  onSaved,
}: {
  existing: Invitation[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [text, setText] = useState("");
  const [kind, setKind] = useState<InvitationKind>("day");
  const [file, setFile] = useState<Imported[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const invitations = file ?? parse(text, kind);
  const names = invitations.flatMap((invitation) => invitation.guests.map((guest) => guest.name));
  const known = new Set(existing.flatMap((invitation) => invitation.guests.map((guest) => guest.name)));
  const repeated = names.filter((name) => known.has(name)).length;

  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const chosen = event.target.files?.[0];
    setError(null);
    setFile(null);
    if (!chosen) return;

    try {
      const { invitations } = JSON.parse(await chosen.text());
      if (!Array.isArray(invitations) || !invitations.every((one) => Array.isArray(one?.guests))) {
        throw new Error();
      }
      setFile(invitations);
    } catch {
      setError("Questo file non contiene un elenco di inviti. Scegline un altro.");
    }
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true);

    try {
      await request("POST", "/admin/invitations/import", { invitations });
      onSaved();
    } catch (problem) {
      setError(errorMessage(problem));
      setBusy(false);
    }
  }

  return (
    <Dialog title="Aggiungi un elenco" onClose={onClose}>
      <form onSubmit={save}>
        {!file && (
          <>
            <label className="campo">
              Un invito per riga, con le persone separate da una virgola
              <textarea
                rows={8}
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
          </>
        )}
        <label className="campo">
          Oppure carica il file invitati.json
          <input type="file" accept=".json,application/json" onChange={choose} />
        </label>
        <p className="nota">
          {invitations.length > 0
            ? `${invitations.length === 1 ? "1 invito" : `${invitations.length} inviti`} per ${people(names.length)}. Il primo sarà intestato a "${invitations[0].label}".`
            : "Chi scrivi a mano entra come adulto: bambini, baby e staff si segnano dopo, da Modifica."}
        </p>
        {repeated > 0 && (
          <p className="avvertenza">
            {repeated === 1 ? "1 nome è già" : `${repeated} nomi sono già`} tra gli invitati. Se continui,
            compariranno due volte.
          </p>
        )}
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
