"use client";

import { useEffect, useState, type FormEvent } from "react";
import { errorMessage, request } from "@/lib/client";
import type { ProgramItem, Site } from "@/lib/types";
import { useData } from "@/lib/use-data";

type Moment = ProgramItem & { key: string };

const keyed = (item: ProgramItem): Moment => ({ ...item, key: crypto.randomUUID() });

export default function SitePage() {
  const { data, error: loadError } = useData<Site>("/admin/settings");
  const [site, setSite] = useState<Site | null>(null);
  const [moments, setMoments] = useState<Moment[]>([]);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!data) return;
    setSite(data);
    setMoments(data.program.map(keyed));
  }, [data]);

  if (loadError) return <p className="errore">{loadError}</p>;
  if (!site) return <p className="attesa">Carico il programma</p>;

  const change = (values: Partial<Site>) => {
    setMessage(null);
    setSite({ ...site, ...values });
  };

  const changeMoment = (key: string, values: Partial<ProgramItem>) => {
    setMessage(null);
    setMoments((all) => all.map((moment) => (moment.key === key ? { ...moment, ...values } : moment)));
  };

  const move = (index: number, by: number) => {
    setMessage(null);
    setMoments((all) => {
      const next = [...all];
      const [moment] = next.splice(index, 1);
      next.splice(index + by, 0, moment);
      return next;
    });
  };

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!site) return;
    setBusy(true);

    try {
      await request("PUT", "/admin/settings", {
        venue_name: site.venue_name,
        venue_address: site.venue_address || null,
        rsvp_deadline: site.rsvp_deadline || null,
        contact: site.contact || null,
        program_is_public: site.program_is_public,
        program: moments.map(({ time_label, title, description, for_cake_guests }) => ({
          time_label: time_label || null,
          title,
          description: description || null,
          for_cake_guests,
        })),
      });
      setMessage({ ok: true, text: "Salvato. Il sito è già aggiornato." });
    } catch (problem) {
      setMessage({ ok: false, text: errorMessage(problem) });
    }

    setBusy(false);
  }

  return (
    <>
      <h1>Programma e dettagli</h1>
      <form className="sito-modulo" onSubmit={save}>
        <div className="riga">
          <label className="campo">
            Luogo
            <input
              value={site.venue_name}
              onChange={(event) => change({ venue_name: event.target.value })}
              maxLength={120}
              required
            />
          </label>
          <label className="campo">
            Indirizzo
            <input
              value={site.venue_address ?? ""}
              onChange={(event) => change({ venue_address: event.target.value })}
              maxLength={200}
            />
          </label>
        </div>
        <div className="riga">
          <label className="campo">
            Contatto per gli invitati
            <input
              value={site.contact ?? ""}
              onChange={(event) => change({ contact: event.target.value })}
              placeholder="Un telefono o un'email"
              maxLength={200}
            />
          </label>
          <label className="campo">
            Ultimo giorno per rispondere
            <input
              type="date"
              value={site.rsvp_deadline ?? ""}
              onChange={(event) => change({ rsvp_deadline: event.target.value })}
            />
          </label>
        </div>
        <label className="spunta">
          <input
            type="checkbox"
            checked={site.program_is_public}
            onChange={(event) => change({ program_is_public: event.target.checked })}
          />
          Mostra il programma anche nella home, che vede chiunque abbia l&apos;indirizzo
        </label>

        <div>
          {moments.map((moment, index) => (
            <div className="momento" key={moment.key}>
              <div className="momento-riga">
                <label className="campo">
                  Ora
                  <input
                    value={moment.time_label ?? ""}
                    onChange={(event) => changeMoment(moment.key, { time_label: event.target.value })}
                    placeholder="Facoltativa"
                    maxLength={30}
                  />
                </label>
                <label className="campo">
                  Momento
                  <input
                    value={moment.title}
                    onChange={(event) => changeMoment(moment.key, { title: event.target.value })}
                    maxLength={120}
                    required
                  />
                </label>
              </div>
              <label className="campo">
                Descrizione
                <textarea
                  rows={2}
                  value={moment.description ?? ""}
                  onChange={(event) => changeMoment(moment.key, { description: event.target.value })}
                  maxLength={600}
                />
              </label>
              <div className="azioni">
                <label className="spunta" style={{ marginRight: "auto" }}>
                  <input
                    type="checkbox"
                    checked={moment.for_cake_guests}
                    onChange={(event) => changeMoment(moment.key, { for_cake_guests: event.target.checked })}
                  />
                  Lo vede anche chi è invitato solo alla torta
                </label>
                <button
                  type="button"
                  className="testuale"
                  disabled={index === 0}
                  onClick={() => move(index, -1)}
                  aria-label={`Sposta su ${moment.title}`}
                >
                  Su
                </button>
                <button
                  type="button"
                  className="testuale"
                  disabled={index === moments.length - 1}
                  onClick={() => move(index, 1)}
                  aria-label={`Sposta giù ${moment.title}`}
                >
                  Giù
                </button>
                <button
                  type="button"
                  className="testuale"
                  onClick={() => {
                    setMessage(null);
                    setMoments((all) => all.filter((other) => other.key !== moment.key));
                  }}
                  aria-label={`Togli ${moment.title}`}
                >
                  Togli
                </button>
              </div>
            </div>
          ))}
          <button
            type="button"
            className="testuale"
            onClick={() =>
              setMoments((all) => [
                ...all,
                keyed({ time_label: null, title: "", description: null, for_cake_guests: false }),
              ])
            }
          >
            Aggiungi un momento
          </button>
        </div>
        <div className="azioni">
          <button className="pulsante" disabled={busy}>
            Salva
          </button>
          {message && (
            <p className={message.ok ? "salvato" : "errore"} role="status">
              {message.text}
            </p>
          )}
        </div>
      </form>
    </>
  );
}
