import { FormEvent, useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useCategories } from "../hooks/useCategories";
import { getAssetUrl } from "../utils/assets";

import { useAuth } from "../hooks/useAuth";
import { useCart } from "../hooks/useCart";
import { getProducts } from "../services/productService";

import type { Product } from "../types/product";

const categoryGroupDefinitions = [
  { key: "velas", label: "Velas", matches: /vela/i },
  { key: "incensos", label: "Incensos", matches: /incenso/i },
  { key: "ervas", label: "Ervas", matches: /erva|chá|banho/i },
  { key: "defumadores", label: "Defumadores", matches: /defumador/i },
  { key: "baralhos", label: "Baralhos", matches: /baralho/i },
];

function categoryLinkClass(isActive: boolean, isScrolled: boolean) {
  if (isScrolled) {
    return isActive
      ? "border-b border-[#c99a62] pb-1 !text-white"
      : "pb-1 !text-white transition hover:border-b hover:border-[#c99a62]";
  }

  return isActive
    ? "border-b border-[#c99a62] pb-1 text-[#7d1f2d]"
    : "pb-1 text-[#7d1f2d]/82 transition hover:border-b hover:border-[#c99a62] hover:text-[#7d1f2d]";
}

function mobileNavLinkClass(isActive: boolean) {
  return isActive
    ? "rounded bg-lunar-gold/22 px-4 py-3 text-lunar-wine"
    : "rounded px-4 py-3 text-lunar-ink/78 hover:bg-lunar-sand/24 hover:text-lunar-wine";
}

function SearchIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.2-3.2" />
    </svg>
  );
}

function HeartIcon({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M20.8 4.6a5.3 5.3 0 0 0-7.5 0L12 5.9l-1.3-1.3a5.3 5.3 0 0 0-7.5 7.5L12 21l8.8-8.9a5.3 5.3 0 0 0 0-7.5Z" />
    </svg>
  );
}

function UserIcon({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M20 21a8 8 0 0 0-16 0" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

function BagIcon({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M6 8h12l-1 13H7L6 8Z" />
      <path d="M9 8V6a3 3 0 0 1 6 0v2" />
    </svg>
  );
}

export function Header() {
  const navigate = useNavigate();
  const location = useLocation();

  const { user, isAuthenticated, logout } = useAuth();
  const { itemsCount } = useCart();

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [searchSuggestions, setSearchSuggestions] = useState<Product[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [expandedMobileGroup, setExpandedMobileGroup] = useState<string | null>(null);
  const [groupProducts, setGroupProducts] = useState<Record<string, Product[]>>({});
  const [loadingGroup, setLoadingGroup] = useState<string | null>(null);
  const accountRef = useRef<HTMLDivElement>(null);
  const categories = useCategories();

  const isAdmin = user?.role === "admin";
  const isCashier = user?.role === "cashier";
  const isStaff = isAdmin || isCashier;
  const homePath = isAdmin ? "/admin" : isCashier ? "/admin/pos" : "/";
  const selectedCategoryId = new URLSearchParams(location.search).get("categoryId") ?? "";
  const categoryGroups = categoryGroupDefinitions.map((definition) => ({
    ...definition,
    items: categories
      .filter((category) => definition.matches.test(category.name))
      .map((category) => ({
        key: String(category.id),
        label: category.name,
        to: `/?categoryId=${category.id}`,
        isActive:
          location.pathname === "/" &&
          selectedCategoryId === String(category.id),
      })),
  }));

  async function loadProductsForGroup(key: string, label: string) {
    if (groupProducts[key] || loadingGroup === key) return;
    setLoadingGroup(key);
    try {
      const products = await getProducts({ search: label, limit: 10, page: 1 });
      setGroupProducts((current) => ({ ...current, [key]: products }));
    } catch {
      setGroupProducts((current) => ({ ...current, [key]: [] }));
    } finally {
      setLoadingGroup((current) => (current === key ? null : current));
    }
  }

  function openCategoryGroup(key: string, label: string, hasCategories: boolean) {
    if (!hasCategories) void loadProductsForGroup(key, label);
  }

  function closeMenu() {
    setIsMenuOpen(false);
    setIsAccountMenuOpen(false);
  }

  useEffect(() => {
    if (!isAccountMenuOpen) return;
    function dismiss(event: PointerEvent) {
      if (!accountRef.current?.contains(event.target as Node)) {
        setIsAccountMenuOpen(false);
      }
    }
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [isAccountMenuOpen]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    setSearchTerm(params.get("search") ?? "");
  }, [location.search]);

  useEffect(() => {
    function handleScroll() {
      setIsScrolled(window.scrollY > 8);
    }

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  useEffect(() => {
    const trimmedSearch = searchTerm.trim();

    if (trimmedSearch.length < 3) {
      setSearchSuggestions([]);
      return;
    }

    let isActive = true;

    const timeoutId = window.setTimeout(async () => {
      try {
        const products = await getProducts({
          search: trimmedSearch,
          limit: 5,
          page: 1,
        });

        if (isActive) {
          setSearchSuggestions(products);
        }
      } catch {
        if (isActive) {
          setSearchSuggestions([]);
        }
      }
    }, 250);

    return () => {
      isActive = false;
      window.clearTimeout(timeoutId);
    };
  }, [searchTerm]);

  function handleSearchSubmit(event: FormEvent) {
    event.preventDefault();

    const params = new URLSearchParams();
    const trimmedSearch = searchTerm.trim();

    if (trimmedSearch) {
      params.set("search", trimmedSearch);
    }

    navigate({
      pathname: "/",
      search: params.toString(),
    });
    setShowSuggestions(false);
    closeMenu();
  }

  function handleSuggestionClick(product: Product) {
    const params = new URLSearchParams({
      search: product.name,
    });

    navigate({
      pathname: "/",
      search: params.toString(),
    });
    setSearchTerm(product.name);
    setShowSuggestions(false);
    closeMenu();
  }

  async function handleLogout() {
    await logout();
    closeMenu();
    navigate("/");
  }

  return (
    <header className="sticky top-0 z-40 shadow-[0_10px_24px_rgba(9,9,17,0.2)]">
      <div className="relative z-[70] bg-[#7d1f2d] text-lunar-light">
        <div className="relative flex min-h-[54px] w-full items-center justify-center px-4 sm:px-6 lg:px-20">
          <Link
            to={homePath}
            onClick={closeMenu}
            className="absolute left-4 top-1/2 flex -translate-y-1/2 shrink-0 items-center gap-3 text-lg font-bold tracking-normal text-lunar-light sm:left-6 sm:text-xl lg:left-20"
          >
            <img
              src="/logo-magia-das-velas.png"
              alt="Logo Magia das Velas"
              className="h-10 w-10 rounded-full border border-lunar-light/55 object-cover shadow-sm"
            />
            <span className="hidden font-display text-3xl font-bold leading-none tracking-normal sm:inline">
              Magia das Velas
            </span>
          </Link>

          {!isStaff && (
            <div className="promo-message-viewport mx-24 flex h-4 w-full max-w-[360px] items-center justify-center overflow-hidden text-center text-[10px] font-medium uppercase tracking-[0.08em] sm:text-xs lg:mx-80">
              <span className="promo-message promo-message-first">
                Frete grátis em compras acima de R$ 250
              </span>
              <span className="promo-message promo-message-second">
                Compra 100% segura
              </span>
            </div>
          )}

          <div className="absolute right-4 top-1/2 flex -translate-y-1/2 shrink-0 items-center justify-end gap-3 sm:right-6 sm:gap-4 lg:right-20">
            {!isStaff && (
              <>
                <form
                  onSubmit={handleSearchSubmit}
                  className="relative hidden w-[220px] lg:block xl:w-[240px]"
                >
                  <span className="sr-only">Buscar produtos</span>
                  <input
                    type="search"
                    value={searchTerm}
                    onChange={(event) => setSearchTerm(event.target.value)}
                    onFocus={() => setShowSuggestions(true)}
                    onBlur={() => window.setTimeout(() => setShowSuggestions(false), 120)}
                    placeholder="Digite sua busca"
                    maxLength={80}
                    className="h-9 w-full rounded-md border border-lunar-sand/55 bg-white/92 px-3 pr-10 text-sm text-lunar-ink outline-none transition placeholder:text-lunar-ink/55 focus:border-lunar-sand focus:bg-white focus:shadow-[0_0_0_3px_rgba(216,184,143,0.18)]"
                  />
                  <button
                    type="submit"
                    className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center text-lunar-sand"
                    aria-label="Buscar produtos"
                  >
                    <SearchIcon className="h-5 w-5" />
                  </button>

                  {showSuggestions && searchTerm.trim().length >= 3 && (
                    <div className="absolute left-0 right-0 top-11 z-[90] overflow-hidden rounded border border-lunar-sand bg-lunar-light text-lunar-ink shadow-[0_22px_55px_rgba(9,9,17,0.24)]">
                      {searchSuggestions.length > 0 ? (
                        searchSuggestions.map((product) => (
                          <button
                            type="button"
                            key={product.id}
                            onMouseDown={(event) => {
                              event.preventDefault();
                              handleSuggestionClick(product);
                            }}
                            className="flex w-full items-center gap-3 px-3 py-3 text-left transition hover:bg-lunar-sand/25"
                          >
                            {product.image_url ? (
                              <img
                                src={getAssetUrl(product.image_url)}
                                alt=""
                                className="h-10 w-10 object-contain"
                              />
                            ) : (
                              <span className="flex h-10 w-10 items-center justify-center rounded bg-lunar-sand/35 text-xs text-[#6b5a48]">
                                Sem
                              </span>
                            )}

                            <span className="min-w-0">
                              <span className="block truncate text-sm font-semibold text-lunar-ink">
                                {product.name}
                              </span>
                              <span className="block text-xs text-zinc-500">
                                R$ {Number(product.price).toFixed(2)}
                              </span>
                            </span>
                          </button>
                        ))
                      ) : (
                        <p className="px-3 py-3 text-sm text-zinc-500">
                          Nenhuma sugestão encontrada.
                        </p>
                      )}
                    </div>
                  )}
                </form>

                <Link
                  to="/wishlist"
                  className="hidden h-9 w-9 items-center justify-center rounded-full text-lunar-light transition hover:bg-lunar-sand/16 sm:flex"
                  aria-label="Favoritos"
                >
                  <HeartIcon className="h-[25px] w-[25px]" />
                </Link>
              </>
            )}

            <div ref={accountRef} className={isStaff ? "relative block" : "relative hidden sm:block"}>
              <button
                type="button"
                onClick={() => setIsAccountMenuOpen((current) => !current)}
                className="flex h-9 w-9 items-center justify-center rounded-full text-lunar-light transition hover:bg-lunar-sand/16"
                aria-expanded={isAccountMenuOpen}
                aria-haspopup="menu"
                aria-label="Minha conta"
              >
                <UserIcon className="h-[25px] w-[25px]" />
              </button>

              {isAccountMenuOpen && (
                <div className="absolute right-0 top-11 z-[90] w-72 overflow-hidden rounded border border-lunar-sand bg-lunar-light p-3 text-lunar-ink shadow-[0_22px_60px_rgba(9,9,17,0.22)]">
                  {isAuthenticated ? (
                    <>
                      <div className="border-b border-lunar-sand px-3 pb-3">
                        <p className="text-sm font-bold">
                          Olá, {isAdmin ? user?.email : user?.name}
                        </p>
                        <p className="mt-1 text-xs text-[#6b5a48]">
                          {isAdmin
                            ? "Bem-vinda à sua loja."
                            : "Acompanhe seus pedidos e dados da conta."}
                        </p>
                      </div>

                      <Link
                        to="/profile"
                        onClick={closeMenu}
                        className="mt-2 block rounded px-3 py-2 text-sm font-semibold transition hover:bg-lunar-sand/28"
                      >
                        Minha conta
                      </Link>

                      {!isAdmin && (
                        <>
                          <Link
                            to="/orders"
                            onClick={closeMenu}
                            className="block rounded px-3 py-2 text-sm font-medium text-[#6b5a48] transition hover:bg-lunar-sand/28 hover:text-lunar-ink"
                          >
                            Meus pedidos
                          </Link>

                          <Link
                            to="/addresses"
                            onClick={closeMenu}
                            className="block rounded px-3 py-2 text-sm font-medium text-[#6b5a48] transition hover:bg-lunar-sand/28 hover:text-lunar-ink"
                          >
                            Endereços
                          </Link>
                        </>
                      )}

                      <button
                        type="button"
                        onClick={handleLogout}
                        className="mt-2 block w-full border-t border-lunar-sand px-3 py-3 text-left text-sm font-semibold transition hover:bg-lunar-sand/18"
                      >
                        Sair
                      </button>
                    </>
                  ) : (
                    <>
                      <div className="px-3 pb-3">
                        <p className="text-sm font-bold">Acesse sua conta</p>
                        <p className="mt-1 text-xs text-[#6b5a48]">
                          Veja pedidos, favoritos e finalize compras mais rápido.
                        </p>
                      </div>

                      <Link
                        to="/login"
                        onClick={closeMenu}
                        className="primary-button block px-3 py-3 text-center text-sm"
                      >
                        Entrar
                      </Link>

                      <Link
                        to="/register"
                        onClick={closeMenu}
                        className="mt-2 block rounded border border-lunar-sand px-3 py-3 text-center text-sm font-semibold transition hover:border-lunar-gold hover:bg-lunar-sand/18"
                      >
                        Criar conta
                      </Link>
                    </>
                  )}
                </div>
              )}
            </div>

            {!isStaff && (
              <Link
                to="/cart"
                className="relative flex h-9 w-9 items-center justify-center rounded-full text-lunar-light transition hover:bg-lunar-sand/16"
                aria-label="Carrinho"
              >
                <BagIcon className="h-[25px] w-[25px]" />
                {itemsCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-lunar-gold px-1 text-[10px] font-bold text-lunar-ink shadow">
                    {itemsCount}
                  </span>
                )}
              </Link>
            )}
          </div>
        </div>
      </div>

      {!isStaff && (
      <div className="relative z-40 border-b border-white/10 bg-lunar-ink/42 text-[#7d1f2d] backdrop-blur-md">
        <div className="flex min-h-[66px] w-full items-center justify-between gap-6 px-4 sm:px-6 lg:grid lg:grid-cols-[minmax(0,1fr)_auto] lg:px-20">
        <nav className="hidden min-w-0 flex-wrap items-center justify-center gap-x-5 gap-y-3 text-[11px] font-semibold uppercase tracking-[0.02em] lg:flex xl:gap-x-6">
          {categoryGroups.map((group) => {
            const isActive = group.items.some((item) => item.isActive);
            const hasSubcategories = group.items.length > 0;
            return (
              <div
                key={group.key}
                className="group relative py-5"
                onMouseEnter={() => openCategoryGroup(group.key, group.label, hasSubcategories)}
              >
                <Link
                  to={group.items[0]?.to ?? `/?search=${encodeURIComponent(group.label)}`}
                  onClick={closeMenu}
                  className={`${categoryLinkClass(isActive, isScrolled)} inline-flex items-center gap-1.5`}
                  aria-haspopup="true"
                >
                  {group.label}
                  <svg aria-hidden="true" viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="m3 6 5 5 5-5" /></svg>
                </Link>
                <div className="invisible absolute left-0 top-full z-[90] min-w-56 translate-y-1 rounded-b-lg border border-lunar-gold/55 bg-lunar-light p-2 opacity-0 shadow-[0_14px_32px_rgba(52,35,38,0.18)] transition duration-150 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100">
                  {hasSubcategories ? group.items.map((item) => (
                    <Link key={item.key} to={item.to} onClick={closeMenu} className="block rounded px-3 py-2.5 text-left text-sm normal-case tracking-normal text-lunar-ink transition hover:bg-lunar-sand/35 hover:text-lunar-wine">
                      {item.label}
                    </Link>
                  )) : loadingGroup === group.key ? (
                    <p className="px-3 py-2.5 text-sm normal-case tracking-normal text-lunar-ink/65">Carregando produtos…</p>
                  ) : groupProducts[group.key]?.length ? groupProducts[group.key].map((product) => (
                    <Link key={product.id} to={`/products/${product.id}`} onClick={closeMenu} className="block rounded px-3 py-2.5 text-left text-sm normal-case tracking-normal text-lunar-ink transition hover:bg-lunar-sand/35 hover:text-lunar-wine">
                      {product.name}
                    </Link>
                  )) : (
                    <p className="px-3 py-2.5 text-sm normal-case tracking-normal text-lunar-ink/65">Nenhum produto encontrado.</p>
                  )}
                </div>
              </div>
            );
          })}
        </nav>

          <div className="hidden items-center justify-end gap-4 text-[11px] font-semibold uppercase tracking-[0.02em] text-[#7d1f2d] md:flex">
            <Link
              to="/?allProducts=true"
              onClick={closeMenu}
              className={`transition ${
                isScrolled
                  ? "text-white hover:text-lunar-sand"
                  : "text-[#7d1f2d] hover:text-lunar-sand"
              }`}
            >
              Todos os produtos
            </Link>

            <Link
              to="/?promotion=true"
              onClick={closeMenu}
              className={`border-l pl-4 transition ${
                isScrolled
                  ? "border-white/35 text-white hover:text-lunar-sand"
                  : "border-[#7d1f2d]/35 text-[#7d1f2d] hover:text-lunar-sand"
              }`}
            >
              Promoções
            </Link>
          </div>

        <button
          type="button"
          onClick={() => setIsMenuOpen((current) => !current)}
          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#7d1f2d]/35 bg-[#7d1f2d]/10 text-[#7d1f2d] shadow-sm lg:hidden"
          aria-label={isMenuOpen ? "Fechar menu" : "Abrir menu"}
          aria-expanded={isMenuOpen}
        >
          {isMenuOpen ? "✕" : "☰"}
        </button>
        </div>
      </div>
      )}

      {isMenuOpen && (
        <div className="border-t border-lunar-sand bg-lunar-light/98 px-4 py-4 text-lunar-ink shadow-[0_16px_40px_rgba(9,9,17,0.16)] backdrop-blur lg:hidden">
          <nav className="mx-auto flex max-w-6xl flex-col gap-2 text-sm font-medium">
            <form
              onSubmit={handleSearchSubmit}
              className="relative mb-3 flex gap-2"
            >
              <input
                type="search"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => window.setTimeout(() => setShowSuggestions(false), 120)}
                placeholder="Digite sua busca"
                maxLength={80}
                className="h-11 min-w-0 flex-1 rounded-md border border-lunar-sand bg-white/70 px-4 text-sm text-lunar-ink outline-none placeholder:text-lunar-ink/55 focus:border-lunar-gold"
              />

              <button
                type="submit"
                className="h-11 rounded-md bg-lunar-gold px-4 text-lg text-lunar-ink transition hover:bg-lunar-sand"
                aria-label="Buscar produtos"
              >
                <SearchIcon className="h-5 w-5" />
              </button>

              {showSuggestions && searchTerm.trim().length >= 3 && (
                <div className="absolute left-0 right-0 top-12 z-50 overflow-hidden rounded border border-lunar-sand bg-lunar-light shadow-lg">
                  {searchSuggestions.length > 0 ? (
                    searchSuggestions.map((product) => (
                      <button
                        type="button"
                        key={product.id}
                        onMouseDown={(event) => {
                          event.preventDefault();
                          handleSuggestionClick(product);
                        }}
                        className="flex w-full items-center gap-3 px-3 py-3 text-left transition hover:bg-lunar-sand/25"
                      >
                        {product.image_url ? (
                          <img
                            src={getAssetUrl(product.image_url)}
                            alt=""
                            className="h-10 w-10 object-contain"
                          />
                        ) : (
                          <span className="flex h-10 w-10 items-center justify-center rounded bg-lunar-sand/35 text-xs text-[#6b5a48]">
                            Sem
                          </span>
                        )}

                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold text-lunar-ink">
                            {product.name}
                          </span>
                          <span className="block text-xs text-zinc-500">
                            R$ {Number(product.price).toFixed(2)}
                          </span>
                        </span>
                      </button>
                    ))
                  ) : (
                    <p className="px-3 py-3 text-sm text-zinc-500">
                      Nenhuma sugestão encontrada.
                    </p>
                  )}
                </div>
              )}
            </form>

            {!isStaff && (
              <>
                {categoryGroups.map((group) => {
                  const isExpanded = expandedMobileGroup === group.key;
                  const hasSubcategories = group.items.length > 0;
                  return (
                    <div key={group.key} className="overflow-hidden rounded border border-lunar-sand/75">
                      <div className="flex items-center">
                        <Link
                          to={group.items[0]?.to ?? `/?search=${encodeURIComponent(group.label)}`}
                          onClick={closeMenu}
                          className="flex-1 px-4 py-3 font-semibold text-lunar-ink hover:bg-lunar-sand/24 hover:text-lunar-wine"
                        >
                          {group.label}
                        </Link>
                        <button
                          type="button"
                          aria-label={`${isExpanded ? "Recolher" : "Expandir"} ${group.label}`}
                          aria-expanded={isExpanded}
                          onClick={() => {
                            setExpandedMobileGroup(isExpanded ? null : group.key);
                            openCategoryGroup(group.key, group.label, hasSubcategories);
                          }}
                          className="mr-2 flex h-10 w-10 items-center justify-center rounded text-lunar-wine hover:bg-lunar-sand/35"
                        >
                          <svg aria-hidden="true" viewBox="0 0 16 16" className={`h-4 w-4 transition-transform ${isExpanded ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="1.7"><path d="m3 6 5 5 5-5" /></svg>
                        </button>
                      </div>
                      {isExpanded && (
                        <div className="border-t border-lunar-sand/75 bg-white/50 px-2 py-1">
                          {hasSubcategories ? group.items.map((item) => (
                            <Link key={item.key} to={item.to} onClick={closeMenu} className="block rounded px-3 py-2.5 text-sm text-lunar-ink/85 hover:bg-lunar-sand/35 hover:text-lunar-wine">{item.label}</Link>
                          )) : loadingGroup === group.key ? (
                            <p className="px-3 py-2.5 text-sm text-lunar-ink/65">Carregando produtos…</p>
                          ) : groupProducts[group.key]?.length ? groupProducts[group.key].map((product) => (
                            <Link key={product.id} to={`/products/${product.id}`} onClick={closeMenu} className="block rounded px-3 py-2.5 text-sm text-lunar-ink/85 hover:bg-lunar-sand/35 hover:text-lunar-wine">{product.name}</Link>
                          )) : (
                            <p className="px-3 py-2.5 text-sm text-lunar-ink/65">Nenhum produto encontrado.</p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}

                <Link
                  to="/?allProducts=true"
                  onClick={closeMenu}
                  className="rounded px-4 py-3 font-semibold text-lunar-wine transition hover:bg-lunar-sand/24"
                >
                  Todos os produtos
                </Link>

                <Link
                  to="/?promotion=true"
                  onClick={closeMenu}
                  className="rounded px-4 py-3 font-semibold text-lunar-wine transition hover:bg-lunar-sand/24"
                >
                  Promoções
                </Link>
              </>
            )}

            <NavLink
              to="/cart"
              onClick={closeMenu}
              className={({ isActive }) => mobileNavLinkClass(isActive)}
            >
              <span className="flex items-center gap-2">
                <BagIcon className="h-5 w-5" />
                Carrinho
              </span>
              {itemsCount > 0 && (
                <span className="ml-2 rounded-full bg-lunar-gold px-2 py-0.5 text-xs font-bold text-lunar-ink">
                  {itemsCount}
                </span>
              )}
            </NavLink>

            {isAuthenticated ? (
              <>
                <NavLink
                  to="/wishlist"
                  onClick={closeMenu}
                  className={({ isActive }) => mobileNavLinkClass(isActive)}
                >
                  <span className="flex items-center gap-2">
                    <HeartIcon className="h-5 w-5" />
                    Favoritos
                  </span>
                </NavLink>

                {isStaff && (
                  <>
                    <div className="mt-2 border-t border-lunar-sand pt-2 text-xs font-bold uppercase tracking-wide text-lunar-wine/70">
                      Administração
                    </div>

                    <NavLink
                      to="/admin"
                      onClick={closeMenu}
                      className={({ isActive }) =>
                        mobileNavLinkClass(isActive)
                      }
                    >
                      Dashboard
                    </NavLink>
                  </>
                )}

                <div className="mt-2 rounded border border-lunar-sand bg-white/55 px-4 py-3 shadow-sm">
                  <span className="block text-xs text-lunar-ink/58">
                    Olá, {isAdmin ? user?.email : user?.name}
                  </span>
                  <span className="block text-sm font-bold text-lunar-wine">
                    {isAdmin ? "Bem-vinda à sua loja" : "Minha conta"}
                  </span>
                </div>

                <NavLink
                  to="/profile"
                  onClick={closeMenu}
                  className={({ isActive }) => mobileNavLinkClass(isActive)}
                >
                  Minha conta
                </NavLink>

                {!isAdmin && (
                  <>
                    <NavLink
                      to="/orders"
                      onClick={closeMenu}
                      className={({ isActive }) => mobileNavLinkClass(isActive)}
                    >
                      Meus pedidos
                    </NavLink>

                    <NavLink
                      to="/addresses"
                      onClick={closeMenu}
                      className={({ isActive }) => mobileNavLinkClass(isActive)}
                    >
                      Endereços
                    </NavLink>
                  </>
                )}

                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded px-4 py-3 text-left text-lunar-ink/78 transition hover:bg-lunar-sand/24 hover:text-lunar-wine"
                >
                  Sair
                </button>
              </>
            ) : (
              <>
                <div className="mt-2 rounded border border-lunar-sand bg-white/55 px-4 py-3 shadow-sm">
                  <span className="block text-xs text-lunar-ink/58">
                    Entre ou cadastre-se
                  </span>
                  <span className="block text-sm font-bold text-lunar-wine">
                    Minha conta
                  </span>
                </div>

                <NavLink
                  to="/login"
                  onClick={closeMenu}
                  className={({ isActive }) => mobileNavLinkClass(isActive)}
                >
                  Entrar
                </NavLink>

                <Link
                  to="/register"
                  onClick={closeMenu}
                  className="rounded bg-lunar-gold px-4 py-3 font-semibold text-lunar-ink transition hover:bg-lunar-sand"
                >
                  Criar conta
                </Link>
              </>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
