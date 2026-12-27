"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="avviso">
      <h1>La pagina non si è caricata</h1>
      <p>Le risposte già inviate sono al sicuro. Riprova tra qualche istante.</p>
      <button className="pulsante" onClick={reset}>
        Riprova
      </button>
    </main>
  );
}
