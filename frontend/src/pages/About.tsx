export function About() {
  return (
    <main className="page-shell">
      <section className="mx-auto max-w-5xl">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#b88445]">
          Sobre nós
        </p>

        <h1 className="mt-4 text-4xl font-bold text-[#100f14] sm:text-5xl">
          Artigos religiosos para criar presença, cuidado e intenção.
        </h1>

        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
          <div className="surface-card rounded-lg p-6 text-[#6f6256] sm:p-8">
            <p>
              A Magia das Velas nasceu para reunir produtos feitos com cuidado,
              estética limpa e uma experiência de compra simples e acolhedora.
            </p>

            <p className="mt-5">
              Nosso foco é oferecer velas, kits e itens especiais para presentes,
              rituais pessoais e momentos de pausa no dia a dia.
            </p>
          </div>

          <div className="surface-card rounded-lg p-6">
            <h2 className="text-lg font-semibold text-[#100f14]">
              O que valorizamos
            </h2>

            <ul className="mt-4 space-y-3 text-sm text-[#6f6256]">
              <li>Produtos selecionados com acabamento artesanal.</li>
              <li>Compra objetiva, segura e fácil de acompanhar.</li>
              <li>Atendimento claro antes e depois do pedido.</li>
            </ul>
          </div>
        </div>
      </section>
    </main>
  );
}
