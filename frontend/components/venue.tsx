import type { Site } from "@/lib/types";

export function Venue({ site }: { site: Site }) {
  const place = [site.venue_name, site.venue_address].filter(Boolean).join(", ");

  return (
    <section className="luogo" aria-labelledby="luogo">
      <h2 id="luogo">{site.venue_name}</h2>
      {site.venue_address && <p>{site.venue_address}</p>}
      <a
        className="pulsante pulsante-chiaro"
        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`}
        target="_blank"
        rel="noreferrer"
      >
        Apri la mappa
      </a>
      {site.contact && <p className="luogo-contatto">Per qualsiasi cosa: {site.contact}</p>}
    </section>
  );
}
