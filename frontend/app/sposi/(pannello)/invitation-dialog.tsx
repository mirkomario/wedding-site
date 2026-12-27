"use client";

import { useState, type FormEvent } from "react";
import { Dialog } from "@/components/dialog";
import { errorMessage, request } from "@/lib/client";
import type { AgeGroup, Guest, Invitation, InvitationKind } from "@/lib/types";
import { ALLERGENS } from "@/lib/wedding";

type Draft = Pick<Guest, "name" | "age_group" | "attending" | "allergens" | "allergy_notes"> & {
  id: number | null;
  key: string;
};

const blank = (): Draft => ({
  id: null,
  key: crypto.randomUUID(),
  name: "",
  age_group: "adult",
  attending: null,
  allergens: [],
  allergy_notes: null,
});

export function InvitationDialog({
  invitation,
  onClose,
  onSaved,
}: {
  invitation: Invitation | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [label, setLabel] = useState(invitation?.label ?? "");
  const [kind, setKind] = useState<InvitationKind>(invitation?.kind ?? "day");
  const [note, setNote] = useState(invitation?.private_note ?? "");
  const [guests, setGuests] = useState<Draft[]>(
    () => invitation?.guests.map((guest) => ({ ...guest, key: String(guest.id) })) ?? [blank()],
  );
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const change = (key: string, values: Partial<Draft>) =>
    setGuests((all) => all.map((guest) => (guest.key === key ? { ...guest, ...values } : guest)));

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError(null);

    try {
      await action();
      onSaved();
    } catch (problem) {
      setError(errorMessage(problem));
      setBusy(false);
    }
  }

  function save(event: FormEvent) {
    event.preventDefault();

    const body = {
      label,
      kind,
      private_note: note || null,
      guests: guests.map(({ key: _, ...guest }) => guest),
    };

    void run(() =>
      invitation
        ? request("PUT", `/admin/invitations/${invitation.id}`, body)
        : request("POST", "/admin/invitations", body),
    );
  }

  if (deleting && invitation) {
    return (
      <Dialog key="elimina" title={`Eliminare l'invito di ${invitation.label}?`} onClose={onClose}>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void run(() => request("DELETE", `/admin/invitations/${invitation.id}`));
          }}
        >
          <p>
            Spariscono anche le persone, le loro risposte e il posto a tavola. Il QR code smette di
            funzionare, e non si può annullare.
          </p>
          {error && <p className="errore">{error}</p>}
          <div className="finestra-piedi">
            <button type="button" className="testuale" onClick={() => setDeleting(false)}>
              Annulla
            </button>
            <button className="pulsante" disabled={busy}>
              Elimina l&apos;invito
            </button>
          </div>
        </form>
      </Dialog>
    );
  }

  return (
    <Dialog key="modifica" title={invitation ? "Modifica invito" : "Nuovo invito"} onClose={onClose}>
      <form onSubmit={save}>
        <div className="riga">
          <label className="campo">
            Intestato a
            <input
              value={label}
              onChange={(event) => setLabel(event.target.value)}
              placeholder="Come li salutate nella loro pagina"
              maxLength={120}
              required
            />
          </label>
          <label className="campo">
            Invitati a
            <select value={kind} onChange={(event) => setKind(event.target.value as InvitationKind)}>
              <option value="day">Tutta la giornata</option>
              <option value="cake">Solo torta</option>
            </select>
          </label>
        </div>

        {guests.map((guest, index) => (
          <div className="ospite" key={guest.key}>
            <div className="ospite-riga">
              <label className="campo">
                Nome e cognome
                <input
                  value={guest.name}
                  onChange={(event) => change(guest.key, { name: event.target.value })}
                  maxLength={120}
                  required
                />
              </label>
              <label className="campo">
                Fascia
                <select
                  value={guest.age_group}
                  onChange={(event) => change(guest.key, { age_group: event.target.value as AgeGroup })}
                >
                  <option value="adult">Adulto</option>
                  <option value="child">Bambino 3-10</option>
                  <option value="baby">Baby 0-3</option>
                  <option value="staff">Staff</option>
                </select>
              </label>
              <label className="campo">
                Risposta
                <select
                  value={String(guest.attending)}
                  onChange={(event) =>
                    change(guest.key, {
                      attending: event.target.value === "null" ? null : event.target.value === "true",
                    })
                  }
                >
                  <option value="null">In attesa</option>
                  <option value="true">Viene</option>
                  <option value="false">Non viene</option>
                </select>
              </label>
              <button
                type="button"
                className="testuale"
                disabled={guests.length === 1}
                aria-label={`Togli ${guest.name || `persona ${index + 1}`}`}
                onClick={() => setGuests((all) => all.filter((other) => other.key !== guest.key))}
              >
                Togli
              </button>
            </div>
            {guest.attending !== false && (
              <details open={guest.allergens.length > 0 || Boolean(guest.allergy_notes)}>
                <summary>Allergie</summary>
                <div className="modulo">
                  <div className="allergeni">
                    {Object.entries(ALLERGENS).map(([key, name]) => (
                      <label key={key}>
                        <input
                          type="checkbox"
                          checked={guest.allergens.includes(key)}
                          onChange={(event) =>
                            change(guest.key, {
                              allergens: event.target.checked
                                ? [...guest.allergens, key]
                                : guest.allergens.filter((other) => other !== key),
                            })
                          }
                        />
                        <span>{name}</span>
                      </label>
                    ))}
                  </div>
                  <label className="campo">
                    Altro da sapere a tavola
                    <input
                      value={guest.allergy_notes ?? ""}
                      maxLength={500}
                      onChange={(event) => change(guest.key, { allergy_notes: event.target.value || null })}
                    />
                  </label>
                </div>
              </details>
            )}
          </div>
        ))}
        <div>
          <button type="button" className="testuale" onClick={() => setGuests((all) => [...all, blank()])}>
            Aggiungi una persona
          </button>
        </div>
        <label className="campo">
          Nota solo per voi
          <input value={note} onChange={(event) => setNote(event.target.value)} maxLength={1000} />
        </label>
        {error && <p className="errore">{error}</p>}
        <div className="finestra-piedi">
          {invitation && (
            <button type="button" className="testuale elimina" onClick={() => setDeleting(true)}>
              Elimina
            </button>
          )}
          <button type="button" className="testuale" onClick={onClose}>
            Annulla
          </button>
          <button className="pulsante" disabled={busy}>
            Salva
          </button>
        </div>
      </form>
    </Dialog>
  );
}
