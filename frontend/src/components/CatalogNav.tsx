import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useCategories } from "../hooks/useCategories";
import type { Category } from "../types/category";

const featured = [
  ["Velas", /\bvelas?\b/, "vela"],
  ["Incensos", /\bincensos?\b/, "incenso"],
  ["Ervas", /\bervas?\b/, "erva"],
  ["Perfumes", /\bperfumes?\b/, "perfume"],
  ["Baralhos", /\bbaralhos?\b/, "baralho"],
  [
    "Imagens personalizadas",
    /\bimagem personalizada\b|\bimagens personalizadas\b/,
    "imagem personalizada",
  ],
  ["Encomendas", /\bencomendas?\b/, "encomenda"],
  ["Barro", /\bbarro\b/, "barro"],
] as const;

function normalize(name: string) {
  return name
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function CatalogNav({
  mobile = false,
  close,
}: {
  mobile?: boolean;
  close: () => void;
}) {
  const categories = useCategories();
  const location = useLocation();
  const active =
    location.pathname === "/"
      ? new URLSearchParams(location.search).get("categoryId")
      : null;
  const [open, setOpen] = useState("");
  const menu = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      if (!menu.current?.contains(event.target as Node)) setOpen("");
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);
  const groups = featured.map(([label, pattern, search]) => ({
    label,
    search,
    items: categories.filter((item) => pattern.test(normalize(item.name))),
  }));
  const more = categories.filter(
    (item) => !groups.some((group) => group.items.includes(item)),
  );
  function finish() {
    setOpen("");
    close();
  }
  function link(item: Category, label = item.name) {
    return (
      <Link
        key={label + item.id}
        title={label}
        to={"/?categoryId=" + item.id}
        onClick={finish}
        aria-current={String(item.id) === active ? "page" : undefined}
      >
        {label}
      </Link>
    );
  }
  const all = (
    <Link to="/?allProducts=true" onClick={finish}>
      Todos os produtos
    </Link>
  );
  function dropdown(label: string, items: Category[], includeAll = false) {
    const expanded = open === label;
    return (
      <div
        key={label}
        className="catalog-all"
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setOpen("");
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape" && expanded) {
            e.preventDefault();
            e.stopPropagation();
            setOpen("");
            e.currentTarget.querySelector("button")?.focus();
          }
        }}
      >
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setOpen(expanded ? "" : label)}
        >
          {label}
          <svg
            aria-hidden="true"
            width="16"
            height="16"
            viewBox="0 0 20 20"
            fill="none"
          >
            <path
              d="m5 7.5 5 5 5-5"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
        {expanded && (
          <div className="catalog-list">
            {includeAll && all}
            {items.map((item) => link(item))}
          </div>
        )}
      </div>
    );
  }
  return (
    <nav
      ref={menu}
      className={mobile ? "catalog-mobile" : "catalog-bar"}
      aria-label="Categorias principais"
    >
      <div className="catalog-primary">
        {groups.map(({ label, items, search }) => {
          if (items.length > 1) return dropdown(label, items);
          if (items.length === 1) return link(items[0], label);
          return (
            <Link
              key={label}
              to={"/?search=" + encodeURIComponent(search)}
              onClick={finish}
            >
              {label}
            </Link>
          );
        })}
      </div>
      {dropdown("Todos os produtos", more, true)}
      {!mobile && (
        <Link to="/contact" onClick={finish}>
          Contato
        </Link>
      )}
    </nav>
  );
}
