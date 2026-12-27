import { CodeForm } from "@/components/code-form";

export default function NotFound() {
  return (
    <main className="avviso">
      <h1>Questa pagina non c'è</h1>
      <p>Inquadra di nuovo il QR code dell'invito, oppure scrivi il codice stampato sotto.</p>
      <CodeForm />
    </main>
  );
}
