"use client";

import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { errorMessage, request } from "@/lib/client";
import type { InvitationPage, InvitedGuest } from "@/lib/types";
import { ALLERGENS, joinNames } from "@/lib/wedding";

const GRAIN_COLORS = ["#ffc629", "#f98a1f", "#cf4f12", "#f0799b", "#c9186f", "#8fa583"];

export function AnswerForm({ code, invitation }: { code: string; invitation: InvitationPage }) {
  const [saved, setSaved] = useState(invitation);
  const [guests, setGuests] = useState(invitation.guests);
  const [editing, setEditing] = useState(!invitation.responded);
  const [celebrate, setCelebrate] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const summary = useRef<HTMLDivElement>(null);
  const several = guests.length > 1;

  useEffect(() => {
    if (celebrate) summary.current?.focus();
  }, [celebrate]);

  const change = (id: number, values: Partial<InvitedGuest>) => {
    setError(null);
    setGuests((all) => all.map((guest) => (guest.id === id ? { ...guest, ...values } : guest)));
  };

  async function send(event: FormEvent) {
    event.preventDefault();
    const missing = guests.filter((guest) => guest.attending === null);

    if (missing.length) {
      setError(
        several
          ? `Manca la risposta per ${joinNames(missing.map((guest) => guest.name))}.`
          : "Scegli una delle due risposte.",
      );
      return;
    }

    setSending(true);
    setError(null);

    try {
      const answer = await request<InvitationPage>("PUT", `/i/${code}`, {
        guests: guests.map(({ id, attending, allergens, allergy_notes }) => ({
          id,
          attending,
          allergens,
          allergy_notes,
        })),
      });

      setSaved(answer);
      setGuests(answer.guests);
      setEditing(false);
      setCelebrate(true);
    } catch (problem) {
      setError(errorMessage(problem));
    } finally {
      setSending(false);
    }
  }

  if (!saved.accepts_answers || !editing) {
    return (
      <Summary
        ref={summary}
        invitation={saved}
        celebrate={celebrate}
        onEdit={() => {
          setCelebrate(false);
          setEditing(true);
        }}
      />
    );
  }

  return (
    <form onSubmit={send} noValidate>
      {guests.map((guest) => (
        <GuestFields key={guest.id} guest={guest} onChange={(values) => change(guest.id, values)} />
      ))}
      {error && (
        <p className="errore" role="alert">
          {error}
        </p>
      )}
      <button className="pulsante pulsante-grande" disabled={sending}>
        {sending ? "Invio in corso" : "Invia la risposta"}
      </button>
    </form>
  );
}

function GuestFields({
  guest,
  onChange,
}: {
  guest: InvitedGuest;
  onChange: (values: Partial<InvitedGuest>) => void;
}) {
  const toggle = (key: string) =>
    onChange({
      allergens: guest.allergens.includes(key)
        ? guest.allergens.filter((allergen) => allergen !== key)
        : [...guest.allergens, key],
    });

  return (
    <fieldset className="persona">
      <legend>{guest.name}</legend>
      <div className="scelta">
        <label>
          <input
            type="radio"
            name={`presenza-${guest.id}`}
            checked={guest.attending === true}
            onChange={() => onChange({ attending: true })}
          />
          <span>Ci sarò</span>
        </label>
        <label>
          <input
            type="radio"
            name={`presenza-${guest.id}`}
            checked={guest.attending === false}
            onChange={() => onChange({ attending: false })}
          />
          <span>Non riesco a venire</span>
        </label>
      </div>
      {guest.attending && (
        <div className="allergie">
          <p id={`allergie-${guest.id}`}>Allergie o intolleranze? Tocca quelle da segnalare.</p>
          <div className="allergeni" role="group" aria-labelledby={`allergie-${guest.id}`}>
            {Object.entries(ALLERGENS).map(([key, label]) => (
              <label key={key}>
                <input
                  type="checkbox"
                  checked={guest.allergens.includes(key)}
                  onChange={() => toggle(key)}
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
          <label className="campo">
            Altro da sapere a tavola
            <textarea
              rows={2}
              maxLength={500}
              value={guest.allergy_notes ?? ""}
              onChange={(event) => onChange({ allergy_notes: event.target.value || null })}
              placeholder="Altre allergie, dieta vegetariana, niente carne"
            />
          </label>
          <p className="nota">Lo leggono solo Tiziana e Mirko, che lo comunicano a chi cucina.</p>
        </div>
      )}
    </fieldset>
  );
}

function Summary({
  ref,
  invitation,
  celebrate,
  onEdit,
}: {
  ref: React.Ref<HTMLDivElement>;
  invitation: InvitationPage;
  celebrate: boolean;
  onEdit: () => void;
}) {
  const { guests, responded, accepts_answers, site } = invitation;
  const coming = guests.filter((guest) => guest.attending);
  const several = guests.length > 1;

  const title = !responded
    ? "Il termine per rispondere è passato"
    : coming.length === 0
      ? several
        ? "Ci mancherete"
        : "Ci mancherai"
      : several && coming.length > 1
        ? "Evviva, vi aspettiamo!"
        : "Evviva, ti aspettiamo!";

  return (
    <div className="riepilogo" ref={ref} tabIndex={-1} role="status">
      {celebrate && coming.length > 0 && <Grains />}
      <h3>{title}</h3>
      {responded && (
        <ul>
          {guests.map((guest) => (
            <li key={guest.id}>
              <strong>{guest.name}</strong> {guest.attending ? "ci sarà" : "non riesce a venire"}
              {guest.attending && (guest.allergens.length > 0 || guest.allergy_notes) && (
                <span>
                  {" "}
                  (
                  {[...guest.allergens.map((key) => ALLERGENS[key]), guest.allergy_notes]
                    .filter(Boolean)
                    .join(", ")}
                  )
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
      {accepts_answers ? (
        <button type="button" className="pulsante pulsante-chiaro" onClick={onEdit}>
          Modifica la risposta
        </button>
      ) : (
        <p>
          Per qualsiasi cambiamento {several ? "scrivete" : "scrivi"} a Tiziana e Mirko
          {site.contact ? `: ${site.contact}` : "."}
        </p>
      )}
    </div>
  );
}

/** Una manciata di spezie lanciata in aria quando qualcuno conferma. */
function Grains() {
  return (
    <div className="grani" aria-hidden="true">
      {Array.from({ length: 70 }, (_, index) => {
        const angle = (index * 137.5 * Math.PI) / 180;
        const reach = 90 + ((index * 53) % 190);

        return (
          <i
            key={index}
            style={
              {
                "--x": `${Math.round(Math.cos(angle) * reach)}px`,
                "--y": `${Math.round(Math.sin(angle) * reach * 0.7 - 50)}px`,
                "--giro": `${(index * 97) % 360}deg`,
                width: 5 + (index % 4) * 3,
                height: index % 3 ? 5 + (index % 4) * 3 : 3,
                background: GRAIN_COLORS[index % GRAIN_COLORS.length],
                animationDelay: `${(index % 7) * 18}ms`,
              } as CSSProperties
            }
          />
        );
      })}
    </div>
  );
}
