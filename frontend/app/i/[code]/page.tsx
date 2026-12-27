import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Bowl } from "@/components/bowl";
import { Program } from "@/components/program";
import { Venue } from "@/components/venue";
import { load } from "@/lib/server";
import type { InvitationPage } from "@/lib/types";
import { WEDDING_DATE, longDate } from "@/lib/wedding";
import { AnswerForm } from "./answer-form";

export const metadata: Metadata = { title: "Il tuo invito" };
export const dynamic = "force-dynamic";

export default async function InvitationRoute({ params }: { params: Promise<{ code: string }> }) {
  const code = decodeURIComponent((await params).code).toUpperCase();
  if (!/^[A-Z0-9]{6,20}$/.test(code)) notFound();

  const invitation = await load<InvitationPage>(`/i/${code}`);
  if (!invitation) notFound();

  const { site, kind, guests } = invitation;
  const several = guests.length > 1;
  const forCake = kind === "cake";

  return (
    <main>
      <header className="saluto">
        <Bowl spice={forCake ? "ibisco" : "zafferano"} seed={5} className="saluto-ciotola" />
        <div>
          <h1>Ciao {invitation.label}!</h1>
          <p>
            {forCake
              ? `Tiziana e Mirko ${several ? "vi" : "ti"} aspettano al taglio della torta e per ballare insieme, `
              : `Tiziana e Mirko si sposano e ${several ? "vi vogliono" : "ti vogliono"} con loro, `}
            {WEDDING_DATE} a {site.venue_name}.
          </p>
        </div>
      </header>

      <section className="risposta" aria-labelledby="risposta">
        <h2 id="risposta">{several ? "Ci sarete?" : "Ci sarai?"}</h2>
        {site.rsvp_deadline && invitation.accepts_answers && (
          <p className="risposta-termine">
            {several ? "Rispondete" : "Rispondi"} entro il {longDate(site.rsvp_deadline)}.
          </p>
        )}
        <AnswerForm code={code} invitation={invitation} />
      </section>

      {site.program.length > 0 && (
        <section aria-labelledby="programma" className="programma">
          <h2 id="programma">{forCake ? "La serata" : "La giornata"}</h2>
          <Program items={site.program} evening={forCake} />
        </section>
      )}
      <Venue site={site} />
    </main>
  );
}
