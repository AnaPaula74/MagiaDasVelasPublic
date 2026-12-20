import { Link } from "react-router-dom";

export function Forbidden() {
  return (
    <main className="flex min-h-[calc(100vh-73px)] items-center justify-center px-6 py-10">
      <section className="max-w-lg rounded-lg bg-white p-8 text-center shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-wide text-red-600">
          Acesso negado
        </p>

        <h1 className="mt-3 text-3xl font-bold text-[#070914]">
          Você não tem permissão
        </h1>

        <p className="mt-3 text-zinc-700">
          Esta área é exclusiva para administradores da loja.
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