import { StructuredData } from "../components/StructuredData";
import { pickupAddress, landmark, whatsapp } from "../utils/store";

export function Contact() {
  return (
    <main className="page-shell">
      <StructuredData />
      <section className="mx-auto max-w-5xl">
        <h1 className="mt-4 text-4xl font-bold text-[#100f14] sm:text-5xl">Fale com a Magia das Velas</h1>
        <h2 className="font-semibold text-[#100f14]">Retirada na loja</h2>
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
        <h2 className="font-semibold text-[#100f14]">Entrega e atendimento</h2>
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
