import { useEffect, useRef, useState } from "react";
import type { Category } from "../types/category";

type CategoryFilterProps = {
  categories: Category[];
  value: string;
  onChange: (value: string) => void;
};

export function CategoryFilter({ categories, value, onChange }: CategoryFilterProps) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const selected = categories.find((category) => String(category.id) === value);

  useEffect(() => {
    if (!open) return;
    function dismiss(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        root.current?.querySelector("button")?.focus();
      }
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  function moveFocus(event: React.KeyboardEvent<HTMLButtonElement>) {
    if (!open || !["ArrowDown", "ArrowUp"].includes(event.key)) return;
    event.preventDefault();
    const options = Array.from(root.current?.querySelectorAll<HTMLButtonElement>("[role=option]") ?? []);
    const index = options.indexOf(event.currentTarget);
    const step = event.key === "ArrowDown" ? 1 : -1;
    options[(index + step + options.length) % options.length]?.focus();
  }

  return (
    <div className="category-filter" ref={root}>
      <span className="category-filter-label" id="category-filter-label">Categoria</span>
      <button
        type="button"
        className="category-filter-trigger"
        aria-labelledby="category-filter-label"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        onKeyDown={moveFocus}
      >
        <span>{selected?.name ?? "Todas as categorias"}</span>
        <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6" /></svg>
      </button>
      {open && (
        <div className="category-filter-menu" role="listbox" aria-labelledby="category-filter-label">
          {[{ id: "", name: "Todas as categorias" }, ...categories.map((category) => ({ id: String(category.id), name: category.name }))].map((option, index, options) => (
            <button
              type="button"
              role="option"
              aria-selected={option.id === value}
              key={option.id || "all"}
              onClick={() => { onChange(option.id); setOpen(false); root.current?.querySelector<HTMLButtonElement>(".category-filter-trigger")?.focus(); }}
              onKeyDown={(event) => {
                moveFocus(event);
                if (event.key === "Home") { event.preventDefault(); root.current?.querySelector<HTMLButtonElement>("[role=option]")?.focus(); }
                if (event.key === "End") { event.preventDefault(); root.current?.querySelectorAll<HTMLButtonElement>("[role=option]")[options.length - 1]?.focus(); }
              }}
              autoFocus={index === 0 && open}
            >
              <span>{option.name}</span>
              {option.id === value && <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m5 12 4 4L19 6" /></svg>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
