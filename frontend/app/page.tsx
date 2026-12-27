import { Bowl } from "@/components/bowl";
import { CodeForm } from "@/components/code-form";
import { Program } from "@/components/program";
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
        <div className="apertura-testo">
          <h1>
            Tiziana <span className="e">&amp;</span> <span className="nome">Mirko</span>
          </h1>
          <p className="apertura-data">
            Ci sposiamo {WEDDING_DATE} a {site.venue_name}.
          </p>
          <div className="apertura-invito">
            <p>Per confermare inquadra il QR code del tuo invito, oppure scrivi il codice che trovi sotto.</p>
            <CodeForm />
          </div>
        </div>
        <div className="ciotole" aria-hidden="true">
          <Bowl spice="ibisco" seed={3} />
          <Bowl spice="zafferano" seed={5} />
          <Bowl spice="cardamomo" seed={2} />
          <Bowl spice="pepe-rosa" seed={8} />
          <Bowl spice="paprika" seed={4} />
          <Bowl spice="anice" seed={6} />
        </div>
      </header>
      {site.program.length > 0 && (
        <section aria-labelledby="programma" className="programma">
          <h2 id="programma">La giornata</h2>
          <Program items={site.program} />
        </section>
      )}
      <Venue site={site} />
    </main>
  );
}
