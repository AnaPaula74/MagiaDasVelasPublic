import { ProductCard } from "../components/ProductCard";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";

import { getProductPage } from "../services/productService";

import type { Product } from "../types/product";

const PRODUCTS_PER_PAGE = 12;

export function Products() {
  const [canGoNext, setCanGoNext] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [searchParams, setSearchParams] = useSearchParams();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const categoryId = searchParams.get("categoryId");
  const search = searchParams.get("search")?.trim() ?? "";
  const page = useMemo(() => {
    const currentPage = Number(searchParams.get("page") ?? "1");

    return Number.isSafeInteger(currentPage) && currentPage > 0
      ? currentPage
      : 1;
  }, [searchParams]);

  useEffect(() => {
    const controller = new AbortController();
    async function loadProducts() {
      try {
        setLoading(true);
        setError("");

        const data = await getProductPage({
          signal: controller.signal,
          page,
          limit: PRODUCTS_PER_PAGE,
          search,
          categoryId: categoryId ? Number(categoryId) : undefined,
          order: "DESC",
        });

        if (!controller.signal.aborted) {
          setProducts(data.products);
          setCanGoNext(data.hasNext);
        }
      } catch {
        if (!controller.signal.aborted)
          setError("Não foi possível carregar os produtos.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadProducts();
    return () => controller.abort();
  }, [page, search, categoryId]);

  function handlePageChange(nextPage: number) {
    const params = new URLSearchParams(searchParams);

    if (nextPage > 1) {
      params.set("page", String(nextPage));
    } else {
      params.delete("page");
    }

    setSearchParams(params);
  }

  const canGoPrevious = page > 1;

  return (
    <main className="page-shell">
      <section>
        <div className="surface-card mb-10 flex flex-col justify-between gap-4 rounded-lg p-6 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#b88445]">
              Loja
            </p>
            <h1 className="mt-2 text-4xl font-bold text-[#100f14] sm:text-5xl">
              Produtos
            </h1>
            <p className="mt-2 text-[#6f6256]">
              Confira todos os produtos disponíveis na loja.
            </p>
          </div>

          {search && (
            <button
              type="button"
              onClick={() => setSearchParams({})}
              className="secondary-button w-fit px-4 py-2 text-sm"
            >
              Limpar busca
            </button>
          )}
        </div>

        {search && (
          <p className="mb-6 text-sm text-[#6f6256]">
            Resultado para <span className="font-medium">"{search}"</span>
          </p>
        )}

        {loading && <p className="text-[#6f6256]">Carregando produtos...</p>}

        {error && (
          <p className="rounded-lg bg-red-100 p-4 text-red-700">{error}</p>
        )}

        {!loading && !error && products.length === 0 && (
          <div className="surface-card rounded-lg p-8 text-center">
            <p className="text-[#6f6256]">Nenhum produto encontrado.</p>
          </div>
        )}

        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {!error &&
            !loading &&
            products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
        </div>

        {!loading && !error && (products.length > 0 || page > 1) && (
          <div className="mt-10 flex items-center justify-center gap-4">
            <button
              type="button"
              disabled={!canGoPrevious}
              onClick={() => handlePageChange(page - 1)}
              className="secondary-button px-5 py-2"
            >
              Anterior
            </button>

            <span className="text-sm font-medium text-[#6f6256]">
              Página {page}
            </span>

            <button
              type="button"
              disabled={!canGoNext}
              onClick={() => handlePageChange(page + 1)}
              className="secondary-button px-5 py-2"
            >
              Próxima
            </button>
          </div>
        )}
      </section>
    </main>
  );
}
