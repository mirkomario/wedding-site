"use client";

import {
  DndContext,
  DragOverlay,
  MouseSensor,
  TouchSensor,
  pointerWithin,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { useState, type FormEvent, type ReactNode } from "react";
import { Dialog } from "@/components/dialog";
import { errorMessage, request } from "@/lib/client";
import type { DiningTable, Guest, Invitation } from "@/lib/types";
import { useData } from "@/lib/use-data";
import { people } from "@/lib/wedding";
import { TableCircle } from "./table-circle";

const TABLE_NAMES = [
  "Zafferano",
  "Curcuma",
  "Paprika",
  "Cannella",
  "Cardamomo",
  "Zenzero",
  "Pepe rosa",
  "Anice stellato",
  "Vaniglia",
  "Noce moscata",
  "Coriandolo",
  "Cumino",
  "Sommacco",
  "Finocchietto",
  "Macis",
  "Curry",
];

export default function TablesPage() {
  const tables = useData<DiningTable[]>("/admin/tables");
  const invitations = useData<Invitation[]>("/admin/invitations");
  const [selected, setSelected] = useState<number[]>([]);
  const [dragged, setDragged] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<DiningTable | "nuovo" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }),
  );

  const problem = tables.error ?? invitations.error;
  if (problem) return <p className="errore">{problem}</p>;
  if (!tables.data || !invitations.data) return <p className="attesa">Carico i tavoli</p>;

  const dinner = invitations.data
    .filter((invitation) => invitation.kind === "day")
    .map((invitation) => ({
      ...invitation,
      guests: invitation.guests.filter((guest) => guest.attending !== false),
    }));
  const guests = dinner.flatMap((invitation) => invitation.guests);
  const seats = tables.data.reduce((total, table) => total + table.seats, 0);
  const text = search.trim().toLowerCase();
  const waiting = dinner
    .map((invitation) => ({
      ...invitation,
      guests: invitation.guests.filter((guest) => guest.dining_table_id === null),
    }))
    .filter((invitation) => invitation.guests.length > 0);
  const listed = waiting.filter((invitation) =>
    [invitation.label, ...invitation.guests.map((guest) => guest.name)].some((name) =>
      name.toLowerCase().includes(text),
    ),
  );
  const withoutSeat = waiting.reduce((total, invitation) => total + invitation.guests.length, 0);

  const toggle = (ids: number[]) =>
    setSelected((current) =>
      ids.every((id) => current.includes(id))
        ? current.filter((id) => !ids.includes(id))
        : [...new Set([...current, ...ids])],
    );

  async function seat(ids: number[], tableId: number | null) {
    setBusy(true);

    try {
      await request("PUT", "/admin/seating", { guest_ids: ids, table_id: tableId });
      setSelected([]);
      setError(null);
    } catch (failure) {
      setError(errorMessage(failure));
    }

    await invitations.reload();
    setBusy(false);
  }

  function drop({ active, over }: DragEndEvent) {
    setDragged(null);
    if (!over) return;

    const id = Number(active.id);
    const target = over.id === "senza-posto" ? null : Number(over.id);
    const ids = selected.includes(id) ? selected : [id];
    const moves = ids.some(
      (guestId) => guests.find((guest) => guest.id === guestId)?.dining_table_id !== target,
    );

    if (moves) void seat(ids, target);
  }

  const chip = (guest: Guest) => (
    <GuestChip
      key={guest.id}
      guest={guest}
      selected={selected.includes(guest.id)}
      onSelect={() => toggle([guest.id])}
    />
  );
  const draggedGuest = guests.find((guest) => guest.id === dragged);
  const draggedCount = dragged !== null && selected.includes(dragged) ? selected.length : 1;

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={pointerWithin}
      onDragStart={({ active }) => setDragged(Number(active.id))}
      onDragCancel={() => setDragged(null)}
      onDragEnd={drop}
    >
      <div className="pagina-testa">
        <h1>Tavoli</h1>
        <div className="azioni non-stampare">
          {tables.data.length > 0 && (
            <button className="testuale" onClick={() => window.print()}>
              Stampa
            </button>
          )}
          <button className="pulsante" onClick={() => setEditing("nuovo")}>
            Nuovo tavolo
          </button>
        </div>
      </div>
      <p>
        {seats} posti per {people(guests.length)} tra chi viene e chi non ha ancora risposto.
      </p>
      {error && (
        <p className="errore" role="alert">
          {error}
        </p>
      )}

      <div className="sala">
        <DropZone id="senza-posto" className="senza-posto non-stampare" as="aside">
          <h2>Senza posto: {withoutSeat}</h2>
          <p>
            {withoutSeat > 0
              ? "Trascina una persona su un tavolo. Per spostarne più di una, toccale prima."
              : guests.length > 0
                ? "Tutti hanno un posto."
                : "Qui compaiono gli invitati alla cena."}
          </p>
          {withoutSeat > 0 && (
            <div className="filtri">
              <input
                type="search"
                aria-label="Cerca un nome"
                placeholder="Cerca un nome"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
          )}
          {listed.map((invitation) => (
            <div className="gruppo" key={invitation.id}>
              <button onClick={() => toggle(invitation.guests.map((guest) => guest.id))}>
                {invitation.label}
              </button>
              <div className="gettoni">{invitation.guests.map(chip)}</div>
            </div>
          ))}
        </DropZone>

        {tables.data.length === 0 ? (
          <div className="vuoto">
            <p>Create il primo tavolo. I nomi proposti sono spezie, ma potete scrivere quello che volete.</p>
            <button className="pulsante" onClick={() => setEditing("nuovo")}>
              Nuovo tavolo
            </button>
          </div>
        ) : (
          <div className="tavoli">
            {tables.data.map((table, index) => {
              const seated = guests.filter((guest) => guest.dining_table_id === table.id);

              return (
                <DropZone id={String(table.id)} className="tavolo" as="section" key={table.id}>
                  <TableCircle table={table} guests={seated} index={index} />
                  <div className="gettoni">{seated.map(chip)}</div>
                  <div className="tavolo-azioni non-stampare">
                    {selected.length > 0 && (
                      <button
                        className="testuale"
                        disabled={busy}
                        onClick={() => void seat(selected, table.id)}
                        aria-label={`Metti ${people(selected.length)} al tavolo ${table.name}`}
                      >
                        Metti qui
                      </button>
                    )}
                    <button
                      className="testuale"
                      onClick={() => setEditing(table)}
                      aria-label={`Modifica il tavolo ${table.name}`}
                    >
                      Modifica
                    </button>
                  </div>
                </DropZone>
              );
            })}
          </div>
        )}
      </div>

      {selected.length > 0 && (
        <div className="barra-scelta non-stampare" role="status">
          <span>
            {selected.length === 1 ? "1 persona scelta" : `${selected.length} persone scelte`}. Premi
            &quot;Metti qui&quot; sotto un tavolo.
          </span>
          {selected.some((id) => guests.find((guest) => guest.id === id)?.dining_table_id) && (
            <button className="testuale" disabled={busy} onClick={() => void seat(selected, null)}>
              Togli dal tavolo
            </button>
          )}
          <button className="testuale" onClick={() => setSelected([])}>
            Annulla la scelta
          </button>
        </div>
      )}

      <DragOverlay dropAnimation={null}>
        {draggedGuest && (
          <span className="gettone" aria-hidden="true">
            {draggedCount > 1 ? people(draggedCount) : draggedGuest.name}
          </span>
        )}
      </DragOverlay>

      {editing && (
        <TableDialog
          table={editing === "nuovo" ? null : editing}
          suggestion={TABLE_NAMES.find((name) => !tables.data?.some((table) => table.name === name)) ?? ""}
          onClose={() => setEditing(null)}
          onSaved={async () => {
            setEditing(null);
            await Promise.all([tables.reload(), invitations.reload()]);
          }}
        />
      )}
    </DndContext>
  );
}

function DropZone({
  id,
  className,
  as: Tag,
  children,
}: {
  id: string;
  className: string;
  as: "aside" | "section";
  children: ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id });

  return (
    <Tag ref={setNodeRef} className={isOver ? `${className} tavolo-sopra` : className}>
      {children}
    </Tag>
  );
}

function GuestChip({ guest, selected, onSelect }: { guest: Guest; selected: boolean; onSelect: () => void }) {
  const { setNodeRef, listeners, isDragging } = useDraggable({ id: guest.id });
  const allergic = guest.allergens.length > 0 || Boolean(guest.allergy_notes);

  return (
    <button
      ref={setNodeRef}
      {...listeners}
      className={[
        "gettone",
        guest.attending === null && "gettone-incerto",
        isDragging && "gettone-trascinato",
      ]
        .filter(Boolean)
        .join(" ")}
      aria-pressed={selected}
      title={guest.attending === null ? "Non ha ancora risposto" : undefined}
      onClick={onSelect}
    >
      {guest.name}
      {allergic && <span className="segno">allergie</span>}
    </button>
  );
}

function TableDialog({
  table,
  suggestion,
  onClose,
  onSaved,
}: {
  table: DiningTable | null;
  suggestion: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(table?.name ?? suggestion);
  const [seats, setSeats] = useState(String(table?.seats ?? 8));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function run(action: () => Promise<unknown>) {
    setBusy(true);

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
    const body = { name, seats: Number(seats) };

    void run(() =>
      table ? request("PUT", `/admin/tables/${table.id}`, body) : request("POST", "/admin/tables", body),
    );
  }

  return (
    <Dialog title={table ? `Tavolo ${table.name}` : "Nuovo tavolo"} onClose={onClose}>
      <form onSubmit={save}>
        <div className="riga">
          <label className="campo">
            Nome
            <input value={name} onChange={(event) => setName(event.target.value)} maxLength={60} required />
          </label>
          <label className="campo">
            Posti
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={40}
              value={seats}
              onChange={(event) => setSeats(event.target.value)}
              required
            />
          </label>
        </div>
        {error && <p className="errore">{error}</p>}
        <div className="finestra-piedi">
          {table && (
            <button
              type="button"
              className="testuale elimina"
              disabled={busy}
              onClick={() => void run(() => request("DELETE", `/admin/tables/${table.id}`))}
            >
              Elimina, le persone tornano senza posto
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
