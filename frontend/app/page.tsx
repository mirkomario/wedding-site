import { CodeForm } from "@/components/code-form";
import { Program } from "@/components/program";
import { SpiceTitle } from "@/components/spice-title";
import { Venue } from "@/components/venue";
import { load } from "@/lib/server";
import type { Site } from "@/lib/types";
import { WEDDING_DATE } from "@/lib/wedding";

export const dynamic = "force-dynamic";

export default async function Home() {
  const site = await load<Site>("/site");
  if (!site) throw new Error("Mancano i dati del sito");

  return (
    <main>
      <header className="apertura">
        <SpiceTitle>
          <span>Tiziana</span>{" "}
          <span>
            <span className="e">&amp;</span> Mirko
          </span>
        </SpiceTitle>
        <div className="apertura-sotto">
          <p className="apertura-data" data-libero>
            Ci sposiamo {WEDDING_DATE} a {site.venue_name}.
          </p>
          <div className="apertura-invito" data-libero>
            <p>Per confermare inquadra il QR code del tuo invito, oppure scrivi il codice che trovi sotto.</p>
            <CodeForm />
          </div>
        </div>
      </header>
      {site.program.length > 0 && (
        <section aria-labelledby="programma" className="programma">
          <h2 id="programma" data-libero>
            La giornata
          </h2>
          <Program items={site.program} />
        </section>
      )}
      <Venue site={site} />
    </main>
  );
}
