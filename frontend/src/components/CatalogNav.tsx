import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useCategories } from "../hooks/useCategories";
import { getProducts } from "../services/productService";
import type { Category } from "../types/category";
import type { Product } from "../types/product";

const groups = [
  { label: "Velas", term: "vela", match: /\bvelas?\b/ },
  { label: "Incensos", term: "incenso", match: /\bincensos?\b/ },
  { label: "Ervas", term: "erva", match: /\b(ervas?|banhos?)\b/ },
  { label: "Defumadores", term: "defumador", match: /\bdefumadores?\b/ },
  {
    label: "Baralhos",
    term: "baralho",
    match: /\b(baralhos?|tarot|cartas?)\b/,
  },
] as const;

const normalize = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("pt-BR");

function Chevron({ expanded = false }: { expanded?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      fill="none"
      className={expanded ? "catalog-chevron is-open" : "catalog-chevron"}
    >
      <path
        d="m3 6 5 5 5-5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function Hamburger() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-5 w-5">
      <path
        d="M4 6h16M4 12h16M4 18h16"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function CatalogNav({
  open,
  onToggle,
  close,
}: {
  open: boolean;
  onToggle: () => void;
  close: () => void;
}) {
  const categories = useCategories();
  const location = useLocation();
  const activeId =
    location.pathname === "/"
      ? new URLSearchParams(location.search).get("categoryId")
      : null;
  const [expanded, setExpanded] = useState("");
  const [products, setProducts] = useState<Record<string, Product[]>>({});
  const [loading, setLoading] = useState("");
  const root = useRef<HTMLElement>(null);

  const mapped = useMemo(
    () =>
      groups.map((group) => ({
        ...group,
        categories: categories.filter((category) =>
          group.match.test(normalize(category.name)),
        ),
      })),
    [categories],
  );
  const included = new Set(
    mapped.flatMap((group) => group.categories.map((category) => category.id)),
  );
  const remaining = categories.filter((category) => !included.has(category.id));
  const currentGroup = mapped.find((group) => group.label === expanded);

  useEffect(() => {
    if (!expanded) return;
    function dismiss(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setExpanded("");
    }
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [expanded]);

  useEffect(() => {
    if (!currentGroup || products[currentGroup.label]) return;
    const exactParent =
      currentGroup.categories.length === 1 &&
      normalize(currentGroup.categories[0].name) ===
        normalize(currentGroup.label)
        ? currentGroup.categories[0]
        : undefined;
    if (currentGroup.categories.length && !exactParent) return;

    let active = true;
    setLoading(currentGroup.label);
    getProducts({
      ...(exactParent
        ? { categoryId: exactParent.id }
        : { search: currentGroup.term }),
      limit: 20,
      page: 1,
    })
      .then((result) => {
        if (active)
          setProducts((existing) => ({
            ...existing,
            [currentGroup.label]: result,
          }));
      })
      .catch(() => {
        if (active)
          setProducts((existing) => ({
            ...existing,
            [currentGroup.label]: [],
          }));
      })
      .finally(() => {
        if (active) setLoading("");
      });
    return () => {
      active = false;
    };
  }, [currentGroup, products]);

  function finish() {
    setExpanded("");
    close();
  }

  function categoryLink(category: Category) {
    return (
      <Link
        key={category.id}
        to={"/?categoryId=" + category.id}
        onClick={finish}
        aria-current={String(category.id) === activeId ? "page" : undefined}
        title={category.name}
      >
        {category.name}
      </Link>
    );
  }

  function productLink(product: Product) {
    return (
      <Link
        key={product.id}
        className="catalog-product-link"
        to={"/products/" + product.id}
        onClick={finish}
      >
        <span>{product.name}</span>
        <span>
          {new Intl.NumberFormat("pt-BR", {
            style: "currency",
            currency: "BRL",
          }).format(Number(product.price))}
        </span>
      </Link>
    );
  }

  function dropdown(
    label: string,
    items: Category[],
    options: { all?: boolean; term?: string } = {},
  ) {
    const isOpen = expanded === label;
    const isActive = items.some((category) => String(category.id) === activeId);
    const loadedProducts = products[label];
    return (
      <div
        key={label}
        className="catalog-item catalog-dropdown"
        onPointerEnter={(event) => {
          if (event.pointerType === "mouse") setExpanded(label);
        }}
        onPointerLeave={(event) => {
          if (event.pointerType === "mouse") setExpanded("");
        }}
        onFocus={() => setExpanded(label)}
        onBlur={(event) => {
          if (
            !event.currentTarget.contains(event.relatedTarget as Node | null)
          ) {
            setExpanded("");
          }
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape" && isOpen) {
            event.preventDefault();
            event.stopPropagation();
            setExpanded("");
            event.currentTarget.querySelector("button")?.focus();
          }
        }}
      >
        <button
          type="button"
          aria-expanded={isOpen}
          aria-current={isActive ? "page" : undefined}
          onClick={() => setExpanded(isOpen ? "" : label)}
        >
          {label}
          <Chevron expanded={isOpen} />
        </button>
        {isOpen && (
          <div className="catalog-dropdown-menu">
            {options.all && (
              <Link to="/?allProducts=true" onClick={finish}>
                Todos os produtos
              </Link>
            )}
            {items.map(categoryLink)}
            {options.term &&
              (!items.length ||
                (items.length === 1 &&
                  normalize(items[0].name) === normalize(label))) && (
                <>
                  {loading === label && (
                    <span className="catalog-menu-status">
                      Carregando produtos…
                    </span>
                  )}
                  {loadedProducts?.map(productLink)}
                  {loadedProducts?.length === 0 && (
                    <span className="catalog-menu-status">
                      Nenhum produto encontrado.
                    </span>
                  )}
                </>
              )}
          </div>
        )}
      </div>
    );
  }

  return (
    <nav
      className="reference-category-bar"
      aria-label="Navegação da loja"
      ref={root}
    >
      <div className="reference-category-inner">
        <button
          id="menu-toggle"
          type="button"
          className="all-categories-button"
          aria-label={
            open ? "Fechar todas as categorias" : "Todas as categorias"
          }
          aria-expanded={open}
          aria-controls="all-categories-panel"
          onClick={onToggle}
        >
          <Hamburger />
          <span>Todas as categorias</span>
        </button>

        <div className="reference-category-links">
          {mapped.map(({ label, term, categories: matches }) =>
            dropdown(label, matches, { term }),
          )}
        </div>

        <div className="reference-category-actions">
          {dropdown("Todos os produtos", remaining, { all: true })}
          <Link
            className="catalog-item contact-link"
            to="/contact"
            onClick={finish}
          >
            Contato
          </Link>
        </div>
      </div>
    </nav>
  );
}
