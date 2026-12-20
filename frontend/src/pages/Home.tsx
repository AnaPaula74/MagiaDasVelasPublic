import { ProductCard } from "../components/ProductCard";
import { useCategories } from "../hooks/useCategories";
import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { getProductPage } from "../services/productService";
import { getStoreContent } from "../services/storeContentService";

import type { Product } from "../types/product";
import type { StoreContent } from "../types/storeContent";
import { getAssetUrl } from "../utils/assets";

const PRODUCTS_PER_PAGE = 6;
const heroSlides = [
  {
    eyebrow: "Feito à mão com intenção",
    title: "Velas, banhos e kits para iluminar seus rituais",
    cta: "Conhecer a seleção",
    imageUrl: "/banner-luxo-lunar-temporario.png",
    imageAlt: "Banner temporário com velas artesanais e elementos lunares",
    fullImage: true,
    hideText: false,
  },
  {
    eyebrow: "Presentes com significado",
    title: "Composições especiais para acolher, proteger e encantar",
    cta: "Ver kits especiais",
    imageUrl: "/banner-luxo-lunar-temporario.png",
    imageAlt: "Banner temporário com velas, cristais e botanicos",
    fullImage: true,
    hideText: false,
  },
  {
    eyebrow: "Magia para o dia a dia",
    title: "Escolhas delicadas para perfumar a casa e a alma",
    cta: "Explorar produtos",
    imageUrl: "/banner-luxo-lunar-temporario.png",
    imageAlt: "Banner temporário em tons vinho, bege e dourado",
    fullImage: true,
    hideText: false,
  },
];

const defaultStoreContent: StoreContent = {
  heroSlides,
  homeSectionEyebrow: "Seleção lunar",
  homeSectionTitle: "Ofertas em destaque",
  homeSectionDescription:
    "Velas, kits e cuidados artesanais escolhidos para momentos especiais.",
};

export function Home() {
  const [canGoNext, setCanGoNext] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [storeContent, setStoreContent] =
    useState<StoreContent>(defaultStoreContent);

  const [searchParams, setSearchParams] = useSearchParams();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);

  const search = searchParams.get("search")?.trim() ?? "";
  const selectedCategoryId = searchParams.get("categoryId") ?? "";
  const categories = useCategories();
  const categoryName = categories.find(
    (c) => String(c.id) === selectedCategoryId,
  )?.name;

  const allProductsMode = searchParams.get("allProducts") === "true";
  const activeSlides = storeContent.heroSlides.length
    ? storeContent.heroSlides
    : defaultStoreContent.heroSlides;
  const activeSlide = activeSlides[activeSlideIndex] ?? activeSlides[0];
  const isSearchMode = search.length > 0;
  const showHero = !isSearchMode && !selectedCategoryId && !allProductsMode;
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
          order: "DESC",
          categoryId: selectedCategoryId
            ? Number(selectedCategoryId)
            : undefined,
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
  }, [page, search, selectedCategoryId]);

  useEffect(() => {
    async function loadStoreContent() {
      try {
        const content = await getStoreContent();
        setStoreContent(content);
      } catch {
        setStoreContent(defaultStoreContent);
      }
    }

    void loadStoreContent();
  }, []);

  function selectCategory(value: string) {
    const params = new URLSearchParams(searchParams);
    params.delete("page");
    params.delete("categoria");
    params.delete("promotion");
    if (value) params.set("categoryId", value);
    else params.delete("categoryId");
    setSearchParams(params);
  }

  function handlePageChange(nextPage: number) {
    const params = new URLSearchParams(searchParams);

    if (nextPage > 1) {
      params.set("page", String(nextPage));
    } else {
      params.delete("page");
    }

    setSearchParams(params);
  }

  function showPreviousSlide() {
    setActiveSlideIndex((currentIndex) =>
      currentIndex === 0 ? activeSlides.length - 1 : currentIndex - 1,
    );
  }

  function showNextSlide() {
    setActiveSlideIndex((currentIndex) =>
      currentIndex === activeSlides.length - 1 ? 0 : currentIndex + 1,
    );
  }

  const canGoPrevious = page > 1;

  const sectionEyebrow = isSearchMode
    ? "Busca"
    : selectedCategoryId
      ? "Categoria"
      : allProductsMode
        ? "Catálogo"
        : storeContent.homeSectionEyebrow;
  const sectionTitle = isSearchMode
    ? "Resultado da busca"
    : categoryName ||
      (allProductsMode || selectedCategoryId
        ? "Todos os produtos"
        : storeContent.homeSectionTitle);
  const SectionHeading = showHero && !activeSlide.hideText ? "h2" : "h1";
  const sectionDescription = showHero
    ? storeContent.homeSectionDescription
    : search
      ? "Busca por “" + search + "”"
      : "";

  return (
    <main>
      {showHero && (
        <div>
          <section className="relative h-[calc(100vh-124px)] min-h-[420px] overflow-hidden bg-[#100f14] px-6 py-10 text-white sm:px-14">
            {activeSlide.fullImage && activeSlide.imageUrl && (
              <img
                src={getAssetUrl(activeSlide.imageUrl)}
                srcSet={
                  activeSlide.imageUrl === "/banner-luxo-lunar-temporario.png"
                    ? "/capa-800.webp 800w, /capa-1600.webp 1600w"
                    : undefined
                }
                sizes="100vw"
                alt={activeSlide.imageAlt}
                className="absolute inset-0 h-full w-full object-cover"
              />
            )}

            {!activeSlide.hideText && (
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(9,9,17,0.10),transparent_36%,rgba(9,9,17,0.18)_100%)]" />
            )}

            {!activeSlide.hideText && (
              <div className="relative z-10 mx-auto flex h-full max-w-2xl flex-col items-center justify-center text-center">
                <p className="rounded-full border border-[#c99a62] bg-[#f5efe6] px-4 py-2 text-xs font-bold uppercase tracking-[0.22em] text-[#7d1f2d] shadow-[0_10px_24px_rgba(9,9,17,0.16)]">
                  {activeSlide.eyebrow}
                </p>

                <h1 className="mt-6 max-w-2xl text-4xl font-bold leading-tight text-[#f5efe6] drop-shadow-[0_3px_16px_rgba(9,9,17,0.68)] sm:text-5xl">
                  {activeSlide.title}
                </h1>

                <Link
                  to="/?allProducts=true"
                  className="mt-8 inline-flex w-fit items-center gap-3 rounded-full border border-[#c99a62] bg-[#7d1f2d] px-5 py-3 text-sm font-bold text-[#f5efe6] shadow-[0_14px_30px_rgba(74,31,45,0.24)] transition hover:bg-[#4a1f2d]"
                >
                  {activeSlide.cta}
                  <span aria-hidden="true">→</span>
                </Link>
              </div>
            )}

            <div
              className={`absolute bottom-0 right-0 top-0 hidden w-1/2 md:block ${
                activeSlide.fullImage ? "md:hidden" : ""
              }`}
            >
              {activeSlide.imageUrl ? (
                <img
                  src={getAssetUrl(activeSlide.imageUrl)}
                  srcSet={
                    activeSlide.imageUrl === "/banner-luxo-lunar-temporario.png"
                      ? "/capa-800.webp 800w, /capa-1600.webp 1600w"
                      : undefined
                  }
                  sizes="100vw"
                  alt={activeSlide.imageAlt}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-[radial-gradient(circle,#2c1b17_0%,#100f14_64%)]">
                  <img
                    src="/logo-magia-das-velas.png"
                    alt=""
                    className="h-56 w-56 rounded-full object-cover opacity-90"
                  />
                </div>
              )}
            </div>

            {activeSlides.length > 1 && (
              <div className="absolute inset-x-3 bottom-2 z-20 flex items-center justify-center lg:static">
                <button
                  type="button"
                  onClick={showPreviousSlide}
                  className="absolute left-3 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/18 text-2xl text-white shadow-lg backdrop-blur transition hover:bg-white hover:text-[#100f14] sm:left-5"
                  aria-label="Imagem anterior"
                >
                  ‹
                </button>
                <button
                  type="button"
                  onClick={showNextSlide}
                  className="absolute right-3 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/18 text-2xl text-white shadow-lg backdrop-blur transition hover:bg-white hover:text-[#100f14] sm:right-5"
                  aria-label="Próxima imagem"
                >
                  ›
                </button>
                <div className="absolute bottom-6 left-1/2 flex -translate-x-1/2 gap-3">
                  {activeSlides.map((slide, index) => (
                    <button
                      key={index}
                      type="button"
                      onClick={() => setActiveSlideIndex(index)}
                      className="grid h-10 w-8 shrink-0 place-items-center focus-visible:-outline-offset-2"
                      aria-current={index === activeSlideIndex}
                      aria-label={`Ver destaque ${index + 1}: ${slide.title}`}
                    >
                      <span
                        className={`h-3 w-3 rounded-full ${
                          index === activeSlideIndex
                            ? "border-2 border-white bg-[#b88445]"
                            : "bg-white/45"
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      <section className="w-full px-3 py-8 sm:px-4 sm:py-10 lg:px-5">
        <section className={showHero ? "mt-8 mb-10" : "mb-10"}>
          <div className="overflow-hidden rounded-lg border border-[#d8b88f]/80 bg-[#f5efe6]/88 text-[#090911] shadow-[0_16px_38px_rgba(74,31,45,0.09)]">
            <div className="flex flex-col justify-between gap-5 bg-[radial-gradient(circle_at_8%_18%,rgba(201,154,98,0.22),transparent_24rem),linear-gradient(135deg,rgba(245,239,230,0.96),rgba(216,184,143,0.34)_58%,rgba(74,31,45,0.12))] px-5 py-5 md:flex-row md:items-end lg:px-7">
              <div className="flex flex-col gap-4 md:flex-row md:items-end md:gap-10">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#7d1f2d]">
                    {sectionEyebrow}
                  </p>
                  <SectionHeading className="mt-2 break-words text-4xl font-bold tracking-normal text-lunar-ink sm:text-5xl">
                    {sectionTitle}
                  </SectionHeading>
                  <p className="mt-2 max-w-2xl text-sm text-[#6f6256]">
                    {sectionDescription}
                  </p>
                </div>
              </div>

              <label className="md:hidden">
                Categoria
                <select
                  className="h-11 w-full rounded border border-[#d8b88f]/70 bg-[#f5efe6] px-4 text-sm text-[#090911] outline-none focus:border-[#c99a62]"
                  value={selectedCategoryId}
                  onChange={(e) => selectCategory(e.target.value)}
                >
                  <option value="">Todas as categorias</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>
        </section>

        {loading && <p className="mb-6 rounded border border-[#d8b88f]/60 bg-[#f5efe6]/70 px-4 py-3 text-sm text-[#6f6256]">Carregando produtos...</p>}

        {error && (
          <p className="text-[#6f6256]">{error}</p>
        )}

        {!loading && !error && products.length === 0 && (
          <div className="surface-card rounded-lg p-8 text-center">
            <p className="text-[#6f6256]">Nenhum produto encontrado.</p>

            <button
              type="button"
              onClick={() => setSearchParams({ allProducts: "true" })}
              className="primary-button mt-5"
            >
              Ver todos os produtos
            </button>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
          {!error &&
            !loading &&
            products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
        </div>

        {!loading && !error && (products.length > 0 || page > 1) && (
          <div className="mt-8 flex items-center justify-center gap-4">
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
