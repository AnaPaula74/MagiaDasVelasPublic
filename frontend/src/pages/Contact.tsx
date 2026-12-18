import { StructuredData } from "../components/StructuredData";
import { pickupAddress, landmark, whatsapp } from "../utils/store";

export function Contact() {
  return (
    <main className="page-shell">
      <StructuredData />
      <section className="surface-card mx-auto max-w-3xl space-y-5 rounded-lg p-6">
        <h1 className="text-4xl font-bold">Fale com a Magia das Velas</h1>
        <h2 className="text-2xl font-bold">Retirada na loja</h2>
        <address className="not-italic">
          {pickupAddress}
          <br />
          {landmark}
        </address>
        <a
          className="underline"
          href={
            "https://www.google.com/maps/search/?api=1&query=" +
            encodeURIComponent(pickupAddress)
          }
        >
          Ver no mapa
        </a>
        <h2 className="text-2xl font-bold">Entrega e atendimento</h2>
        <p>
          Consulte disponibilidade, frete e prazo antes de pagar. Para retirada,
          confirme o horário com a equipe.
        </p>
        <a className="primary-button inline-block" href={whatsapp()}>
          WhatsApp (22) 98154-2972
        </a>
      </section>
    </main>
  );
}
