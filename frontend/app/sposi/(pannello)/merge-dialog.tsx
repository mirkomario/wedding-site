"use client";

import { useState, type FormEvent } from "react";
import { Dialog } from "@/components/dialog";
import { errorMessage, request } from "@/lib/client";
import type { Invitation } from "@/lib/types";
import { joinNames } from "@/lib/wedding";

export function MergeDialog({
  invitations,
  onClose,
  onSaved,
}: {
  invitations: Invitation[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [label, setLabel] = useState(() =>
    joinNames(invitations.flatMap((invitation) => invitation.label.split(/, | e /))),
  );
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true);

    try {
      await request("POST", "/admin/invitations/merge", {
        ids: invitations.map((invitation) => invitation.id),
        label,
      });
      onSaved();
    } catch (problem) {
      setError(errorMessage(problem));
      setBusy(false);
    }
  }

  return (
    <Dialog title="Unisci in un invito" onClose={onClose}>
      <form onSubmit={save}>
        <label className="campo">
          Intestato a
          <input value={label} onChange={(event) => setLabel(event.target.value)} maxLength={120} required />
        </label>
        <p>
          Avranno un solo QR code, quello di {invitations[0].label}. Se hai già consegnato gli altri,
          smettono di funzionare.
        </p>
        {error && <p className="errore">{error}</p>}
        <div className="finestra-piedi">
          <button type="button" className="testuale" onClick={onClose}>
            Annulla
          </button>
          <button className="pulsante" disabled={busy}>
            Unisci
          </button>
        </div>
      </form>
    </Dialog>
  );
}
