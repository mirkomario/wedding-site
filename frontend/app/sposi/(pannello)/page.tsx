"use client";

import { useMemo, useState } from "react";
import type { Guest, Invitation } from "@/lib/types";
import { useData } from "@/lib/use-data";
import { ALLERGENS, people } from "@/lib/wedding";
import { ImportDialog } from "./import-dialog";
import { InvitationDialog } from "./invitation-dialog";
import { MergeDialog } from "./merge-dialog";

const FILTERS = {
  tutti: "Tutti gli inviti",
  attesa: "Senza risposta",
  si: "Con qualcuno che viene",
  no: "Con qualcuno che non viene",
  allergie: "Con allergie",
  giornata: "Tutta la giornata",
  torta: "Solo torta",
};

type Filter = keyof typeof FILTERS;

const hasAllergies = (guest: Guest) => guest.allergens.length > 0 || Boolean(guest.allergy_notes);

function matches(invitation: Invitation, filter: Filter): boolean {
  switch (filter) {
    case "tutti":
      return true;
    case "attesa":
      return invitation.guests.some((guest) => guest.attending === null);
    case "si":
      return invitation.guests.some((guest) => guest.attending === true);
    case "no":
      return invitation.guests.some((guest) => guest.attending === false);
    case "allergie":
      return invitation.guests.some(hasAllergies);
    case "giornata":
      return invitation.kind === "day";
    case "torta":
      return invitation.kind === "cake";
  }
}

export default function InvitationsPage() {
  const { data: invitations, error, reload } = useData<Invitation[]>("/admin/invitations");
  const [open, setOpen] = useState<Invitation | "nuovo" | "elenco" | "unisci" | null>(null);
  const [selected, setSelected] = useState<number[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("tutti");

  const shown = useMemo(() => {
    const text = search.trim().toLowerCase();

    return (invitations ?? []).filter(
      (invitation) =>
        matches(invitation, filter) &&
        [
          invitation.label,
          invitation.private_note ?? "",
          ...invitation.guests.map((guest) => guest.name),
        ].some((name) => name.toLowerCase().includes(text)),
    );
  }, [invitations, search, filter]);

  if (error) return <p className="errore">{error}</p>;
  if (!invitations) return <p className="attesa">Carico gli invitati</p>;

  const close = () => setOpen(null);
  const saved = async () => {
    close();
    setSelected([]);
    await reload();
  };

  return (
    <>
      <div className="pagina-testa">
        <h1>Invitati</h1>
        <div className="azioni">
          {invitations.length > 0 && (
            <a className="testuale" href="/api/admin/guests.csv" download>
              Scarica per Excel
            </a>
          )}
          <button className="pulsante pulsante-chiaro" onClick={() => setOpen("elenco")}>
            Aggiungi un elenco
          </button>
          <button className="pulsante" onClick={() => setOpen("nuovo")}>
            Nuovo invito
          </button>
        </div>
      </div>

      {invitations.length === 0 ? (
        <div className="vuoto">
          <p>
            Un invito è una persona, una coppia o una famiglia, e ha il suo QR code. Se avete già i nomi
            in Excel o in una nota, incollateli tutti insieme.
          </p>
          <button className="pulsante" onClick={() => setOpen("elenco")}>
            Aggiungi un elenco
          </button>
        </div>
      ) : (
        <>
          <Totals invitations={invitations} />
          <div className="filtri">
            <input
              type="search"
              aria-label="Cerca un nome o una nota"
              placeholder="Cerca un nome o una nota"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <select
              aria-label="Mostra"
              value={filter}
              onChange={(event) => setFilter(event.target.value as Filter)}
            >
              {Object.entries(FILTERS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <ul className="elenco">
            {shown.map((invitation) => (
              <li key={invitation.id}>
                <label className="elenco-nome">
                  <input
                    type="checkbox"
                    checked={selected.includes(invitation.id)}
                    onChange={(event) =>
                      setSelected((current) =>
                        event.target.checked
                          ? [...current, invitation.id]
                          : current.filter((id) => id !== invitation.id),
                      )
                    }
                  />
                  <strong>{invitation.label}</strong>
                  {invitation.kind === "cake" && <span>Solo torta</span>}
                  {invitation.private_note && <span>{invitation.private_note}</span>}
                </label>
                <ul className="persone">
                  {invitation.guests.map((guest) => (
                    <GuestLine key={guest.id} guest={guest} />
                  ))}
                </ul>
                <div className="azioni">
                  <CopyLink code={invitation.code} label={invitation.label} />
                  <button
                    className="testuale"
                    onClick={() => setOpen(invitation)}
                    aria-label={`Modifica ${invitation.label}`}
                  >
                    Modifica
                  </button>
                </div>
              </li>
            ))}
          </ul>
          {shown.length === 0 && <p className="attesa">Nessun invito corrisponde alla ricerca.</p>}
        </>
      )}

      {selected.length > 0 && (
        <div className="barra-scelta" role="status">
          <span>
            {selected.length === 1
              ? "1 invito scelto. Spunta anche quelli da unire."
              : `${selected.length} inviti scelti`}
          </span>
          {selected.length > 1 && (
            <button className="testuale" onClick={() => setOpen("unisci")}>
              Unisci in un invito
            </button>
          )}
          <button className="testuale" onClick={() => setSelected([])}>
            Annulla la scelta
          </button>
        </div>
      )}

      {open === "elenco" && <ImportDialog existing={invitations} onClose={close} onSaved={saved} />}
      {open === "unisci" && (
        <MergeDialog
          invitations={selected.flatMap((id) => invitations.find((one) => one.id === id) ?? [])}
          onClose={close}
          onSaved={saved}
        />
      )}
      {open && open !== "elenco" && open !== "unisci" && (
        <InvitationDialog invitation={open === "nuovo" ? null : open} onClose={close} onSaved={saved} />
      )}
    </>
  );
}

function GuestLine({ guest }: { guest: Guest }) {
  const [style, label] =
    guest.attending === null
      ? ["", "In attesa"]
      : guest.attending
        ? ["stato-si", "Viene"]
        : ["stato-no", "Non viene"];

  return (
    <li>
      <span className={`stato ${style}`}>{label}</span>
      <span>{guest.name}</span>
      {guest.age_group !== "adult" && (
        <small>{{ child: "bambino", baby: "baby", staff: "staff" }[guest.age_group]}</small>
      )}
      {hasAllergies(guest) && (
        <span className="allergico">
          {[...guest.allergens.map((key) => ALLERGENS[key]), guest.allergy_notes].filter(Boolean).join(", ")}
        </span>
      )}
    </li>
  );
}

function CopyLink({ code, label }: { code: string; label: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(`${window.location.origin}/i/${code}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <button className="testuale" onClick={copy} aria-label={`Copia il link di ${label}`}>
      {copied ? "Copiato" : "Copia link"}
    </button>
  );
}

function Totals({ invitations }: { invitations: Invitation[] }) {
  const guests = invitations.flatMap((invitation) => invitation.guests);
  const yes = guests.filter((guest) => guest.attending === true);
  const no = guests.filter((guest) => guest.attending === false);
  const waiting = guests.length - yes.length - no.length;

  const day = new Set(
    invitations.filter((invitation) => invitation.kind === "day").map((invitation) => invitation.id),
  );
  const dinner = yes.filter((guest) => day.has(guest.invitation_id));
  const count = (group: Guest["age_group"]) => dinner.filter((guest) => guest.age_group === group).length;

  const allergies = Object.entries(ALLERGENS)
    .map(([key, label]) => ({ label, count: yes.filter((guest) => guest.allergens.includes(key)).length }))
    .filter((allergy) => allergy.count > 0)
    .sort((a, b) => b.count - a.count);
  const notes = yes.filter((guest) => guest.allergy_notes).length;

  return (
    <section aria-label="Riepilogo">
      <div className="conteggi" aria-hidden="true">
        <span className="si" style={{ flexGrow: yes.length }} />
        <span className="no" style={{ flexGrow: no.length }} />
        <span className="attesa-risposta" style={{ flexGrow: waiting }} />
      </div>
      <div className="legenda">
        <div>
          <i style={{ background: "var(--salvia)" }} />
          <span>
            Vengono <strong>{yes.length}</strong>
          </span>
        </div>
        <div>
          <i style={{ background: "#f3a7b9" }} />
          <span>
            Non vengono <strong>{no.length}</strong>
          </span>
        </div>
        <div>
          <i style={{ background: "var(--giallo)" }} />
          <span>
            Senza risposta <strong>{waiting}</strong>
          </span>
        </div>
        <div>
          <span>
            In tutto <strong>{guests.length}</strong>, inviti <strong>{invitations.length}</strong>
          </span>
        </div>
      </div>
      <div className="dettagli">
        <div>
          <h2>Confermati</h2>
          <p>
            A cena {people(dinner.length)}: {count("adult")} adulti, {count("child")} bambini,{" "}
            {count("baby")} baby, {count("staff")} staff.
          </p>
          <p>Solo per la torta {people(yes.length - dinner.length)}.</p>
        </div>
        <div>
          <h2>Allergie segnalate</h2>
          <p>
            {allergies.length === 0 && notes === 0
              ? "Nessuna per ora."
              : [
                  ...allergies.map((allergy) => `${allergy.label} ${allergy.count}`),
                  notes > 0 && `Note scritte ${notes}`,
                ]
                  .filter(Boolean)
                  .join(", ")}
          </p>
        </div>
      </div>
    </section>
  );
}
