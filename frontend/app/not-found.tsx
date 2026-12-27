import { Bowl } from "@/components/bowl";
import { CodeForm } from "@/components/code-form";

export default function NotFound() {
  return (
    <main className="avviso">
      <Bowl spice="pepe-rosa" seed={9} className="avviso-ciotola" />
      <h1>Questa pagina non c'è</h1>
      <p>Inquadra di nuovo il QR code dell'invito, oppure scrivi il codice stampato sotto.</p>
      <CodeForm />
    </main>
  );
}
