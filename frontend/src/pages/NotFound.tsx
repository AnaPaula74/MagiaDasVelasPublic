import { Link } from "react-router-dom";

export function NotFound() {
  return (
    <main className="flex min-h-[calc(100vh-73px)] items-center justify-center px-6 py-10">
      <section className="max-w-lg rounded-lg bg-white p-8 text-center shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-wide text-zinc-600">
          Erro 404
        </p>

        <h1 className="mt-3 text-3xl font-bold text-[#070914]">
          Página não encontrada
        </h1>

        <p className="mt-3 text-zinc-700">
          A página que você tentou acessar não existe ou foi removida.
        </p>

        <Link
          to="/"
          className="mt-6 inline-block rounded-full bg-[#070914] px-6 py-3 font-semibold text-white transition hover:bg-[#c9965a]"
        >
          Voltar para a loja
        </Link>
      </section>
    </main>
  );
}