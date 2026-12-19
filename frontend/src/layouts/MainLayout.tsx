import { useEffect, useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { Header } from "../components/Header";
import { Categories } from "../hooks/useCategories";
import { getCategories } from "../services/categoryService";
import type { Category } from "../types/category";
import { whatsapp } from "../utils/store";

export function MainLayout() {
  const { pathname, search } = useLocation();
  const staff = pathname.startsWith("/admin");
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryError, setCategoryError] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (staff) return;
    let active = true;
    let request = 0;
    async function refresh() {
      const current = ++request;
      try {
        const rows = await getCategories();
        if (!active || current !== request) return;
        setCategories(rows);
        setCategoryError(false);
      } catch {
        if (active && current === request) setCategoryError(true);
      }
    }
    void refresh();
    window.addEventListener("focus", refresh);
    return () => {
      active = false;
      window.removeEventListener("focus", refresh);
    };
  }, [staff, retry]);
  useEffect(() => {
    const root = document.getElementById("conteudo")!;
    const update = () => {
      const heading = root.querySelector("h1,h2")?.textContent?.trim();
      const title = (heading ? heading + " | " : "") + "Magia das Velas";
      document.title = title;
      const params = new URLSearchParams(search);
      const canonical = new URL(pathname, window.location.origin);
      for (const key of ["categoryId", "allProducts", "page"]) {
        const value = params.get(key);
        if (value) canonical.searchParams.set(key, value);
      }
      document.querySelector<HTMLLinkElement>('link[rel="canonical"]')!.href =
        canonical.href;
      const indexable =
        /^\/(about|contact|products(\/\d+)?)?$/.test(pathname) &&
        !params.has("search") &&
        !root.querySelector("[data-unavailable]");
      const description =
        root.querySelector("[data-description]")?.textContent ||
        (heading ? heading + ". " : "") +
          "Artigos religiosos em Araruama, RJ. Retirada na loja e entrega a combinar pelo WhatsApp.";
      for (const [key, value] of Object.entries({
        robots: indexable ? "index,follow" : "noindex,follow",
        description: description,
        "og:title": title,
        "og:description": description,
        "og:url": canonical.href,
      })) {
        document.querySelector<HTMLMetaElement>(
          'meta[name="' + key + '"],meta[property="' + key + '"]',
        )!.content = value;
      }
    };
    update();
    const observer = new MutationObserver(update);
    observer.observe(root, {
      childList: true,
      subtree: true,
      characterData: true,
    });
    return () => observer.disconnect();
  }, [pathname, search]);
  return (
    <Categories.Provider value={categories}>
      <div
        className="min-h-screen"
        onErrorCapture={(event) => {
          const image = event.target;
          if (image instanceof HTMLImageElement && !image.dataset.failed) {
            image.dataset.failed = "true";
            image.srcset = "";
            image.alt = "Imagem indisponível";
            image.src = "/sem-imagem.svg";
          }
        }}
      >
        <a
          className="sr-only focus:not-sr-only focus:fixed focus:z-[110] focus:bg-white focus:p-4"
          href="#conteudo"
        >
          Ir ao conteúdo
        </a>
        <Header />
        {!staff && categoryError && (
          <div role="alert" className="page-shell text-lunar-wine">
            Não foi possível atualizar as categorias.{" "}
            <button
              type="button"
              className="underline"
              onClick={() => setRetry((value) => value + 1)}
            >
              Tentar novamente
            </button>
          </div>
        )}
        <div id="conteudo" tabIndex={-1}>
          <Outlet />
        </div>
        {!staff && (
          <footer className="page-shell flex flex-wrap justify-center gap-6 text-lunar-wine underline">
            <Link to="/about">Sobre a loja</Link>
            <Link to="/contact">Contato e retirada</Link>
            <a href={whatsapp()}>WhatsApp (22) 98154-2972</a>
          </footer>
        )}
      </div>
    </Categories.Provider>
  );
}
