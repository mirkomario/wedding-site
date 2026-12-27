"use client";

import QRCode from "qrcode";
import { useEffect, useState } from "react";
import type { Invitation, InvitationKind } from "@/lib/types";
import { useData } from "@/lib/use-data";

type Tag = { invitation: Invitation; svg: string };

const draw = (origin: string, code: string) =>
  QRCode.toString(`${origin}/i/${code}`, {
    type: "svg",
    errorCorrectionLevel: "M",
    margin: 4,
    color: { dark: "#4a0e38", light: "#ffffff" },
  });

const fileName = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .toLowerCase();

export default function QrPage() {
  const { data: invitations, error } = useData<Invitation[]>("/admin/invitations");
  const [tags, setTags] = useState<Tag[]>([]);
  const [show, setShow] = useState<InvitationKind | "all">("all");
  const [origin, setOrigin] = useState("");

  useEffect(() => {
    if (!invitations) return;
    const { origin } = window.location;
    let current = true;

    setOrigin(origin);
    void Promise.all(
      invitations.map(async (invitation) => ({ invitation, svg: await draw(origin, invitation.code) })),
    ).then((drawn) => current && setTags(drawn));

    return () => {
      current = false;
    };
  }, [invitations]);

  if (error) return <p className="errore">{error}</p>;
  if (!invitations) return <p className="attesa">Preparo i QR code</p>;

  const shown = tags.filter(({ invitation }) => show === "all" || invitation.kind === show);

  async function download() {
    const { default: JSZip } = await import("jszip");
    const zip = new JSZip();

    for (const { invitation, svg } of shown) {
      zip.file(`${fileName(invitation.label)}-${invitation.code}.svg`, svg);
    }

    const url = URL.createObjectURL(await zip.generateAsync({ type: "blob" }));
    const link = Object.assign(document.createElement("a"), { href: url, download: "qr-inviti.zip" });
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <>
      <div className="pagina-testa non-stampare">
        <h1>QR code</h1>
        {invitations.length > 0 && (
          <div className="azioni">
            <div className="filtri" style={{ margin: 0 }}>
              <select
                aria-label="Mostra"
                value={show}
                onChange={(event) => setShow(event.target.value as InvitationKind | "all")}
              >
                <option value="all">Tutti gli inviti</option>
                <option value="day">Tutta la giornata</option>
                <option value="cake">Solo torta</option>
              </select>
            </div>
            <button className="pulsante pulsante-chiaro" onClick={download}>
              Scarica per la tipografia
            </button>
            <button className="pulsante" onClick={() => window.print()}>
              Stampa
            </button>
          </div>
        )}
      </div>
      {origin && !origin.startsWith("https://") && (
        <p className="avvertenza non-stampare">
          Non stampateli ancora: questi codici puntano a {origin}. Apri questa pagina dal dominio definitivo,
          e i codici useranno quello.
        </p>
      )}
      {invitations.length === 0 ? (
        <p className="vuoto">Ogni invito riceve il suo QR code appena lo create, nella pagina Invitati.</p>
      ) : (
        <div className="cartellini">
          {shown.map(({ invitation, svg }) => (
            <div className="cartellino" key={invitation.id}>
              <strong>{invitation.label}</strong>
              <div style={{ display: "contents" }} dangerouslySetInnerHTML={{ __html: svg }} />
              <span>Inquadra per rispondere</span>
              <code>{invitation.code}</code>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
