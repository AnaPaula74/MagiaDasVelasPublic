import { getAssetUrl } from "../utils/assets";
import { CatalogNav } from "./CatalogNav";
import "./header.css";
import { FormEvent, useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";

import { useAuth } from "../hooks/useAuth";
import { useCart } from "../hooks/useCart";
import { getProducts } from "../services/productService";

import type { Product } from "../types/product";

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

  const isAdmin = user?.role === "admin";
  const isCashier = user?.role === "cashier";
  const isStaff = isAdmin || isCashier;
  const homePath = isAdmin ? "/admin" : isCashier ? "/admin/pos" : "/";
  const drawer = useRef<HTMLDialogElement>(null);
  const account = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isAccountMenuOpen) return;
    function dismiss(event: PointerEvent) {
      if (!account.current?.contains(event.target as Node))
        setIsAccountMenuOpen(false);
    }
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [isAccountMenuOpen]);

  useEffect(() => {
    if (!isMenuOpen) return;
    const panel = drawer.current;
    const desktop = matchMedia("(min-width:1024px)");
    function dismiss() {
      setIsMenuOpen(false);
    }
    panel?.showModal();
    desktop.addEventListener("change", dismiss);
    return () => {
      desktop.removeEventListener("change", dismiss);
      panel?.close();
    };
  }, [isMenuOpen]);

  useEffect(() => {
    closeMenu();
    setShowSuggestions(false);
  }, [location.key]);
  function searchKeys(event: React.KeyboardEvent<HTMLFormElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      event.currentTarget.querySelector("input")?.focus();
      setShowSuggestions(false);
      return;
    }
    if (!["ArrowDown", "ArrowUp"].includes(event.key)) return;
    const buttons = Array.from(
      event.currentTarget.querySelectorAll<HTMLButtonElement>(
        "button[data-result]",
      ),
    );
    if (!buttons.length) return;
    event.preventDefault();
    const i = buttons.findIndex((button) => button === document.activeElement);
    buttons[
      (i + (event.key === "ArrowDown" ? 1 : i < 0 ? 0 : -1) + buttons.length) %
        buttons.length
    ].focus();
  }

  function closeMenu() {
    setIsMenuOpen(false);
    setIsAccountMenuOpen(false);
  }

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    setSearchTerm(params.get("search") ?? "");
  }, [location.search]);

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
    navigate("/products/" + product.id);
    setShowSuggestions(false);
    closeMenu();
  }

  async function handleLogout() {
    await logout();
    closeMenu();
    navigate("/");
  }

  return (
    <header
      className="store-header sticky top-0 z-40"
      onKeyDown={(event) => {
        if (event.key === "Escape" && !isMenuOpen) {
          if (isAccountMenuOpen)
            account.current?.querySelector("button")?.focus();
          closeMenu();
          setShowSuggestions(false);
        }
      }}
    >
      <div className="store-top">
        {!isStaff && (
          <button
            id="menu-toggle"
            type="button"
            className="store-toggle"
            aria-label="Abrir menu"
            aria-expanded={isMenuOpen}
            aria-controls="category-drawer"
            onClick={() => setIsMenuOpen(true)}
          >
            ☰
          </button>
        )}
        <Link
          to={homePath}
          onClick={closeMenu}
          className="store-brand font-display"
        >
          <img src="/logo-128.webp" alt="" width="64" height="64" />
          Magia das Velas
        </Link>
        {!isStaff && (
          <span className="store-assurance">Compra 100% segura</span>
        )}
        {!isStaff && (
          <form
            onSubmit={handleSearchSubmit}
            onKeyDown={searchKeys}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget))
                setShowSuggestions(false);
            }}
            className="store-search relative"
          >
            <span className="sr-only">Buscar produtos</span>
            <input
              type="search"
              value={searchTerm}
              onChange={(event) => {
                setShowSuggestions(true);
                setSearchTerm(event.target.value);
              }}
              onFocus={() => setShowSuggestions(true)}
              aria-label="Buscar produtos"
              placeholder="Digite sua busca"
              maxLength={80}
              id="site-search"
            />
            <button
              type="submit"
              className="store-submit"
              aria-label="Buscar produtos"
            >
              <SearchIcon className="h-5 w-5" />
            </button>

            {showSuggestions && searchTerm.trim().length >= 3 && (
              <div className="absolute left-0 right-0 top-full mt-2 max-h-[55dvh] overflow-y-auto z-[90]  rounded border border-lunar-sand bg-lunar-light text-lunar-ink shadow-[0_22px_55px_rgba(9,9,17,0.24)]">
                {searchSuggestions.length > 0 ? (
                  searchSuggestions.map((product) => (
                    <button
                      type="button"
                      key={product.id}
                      data-result
                      onClick={() => handleSuggestionClick(product)}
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
        )}
        <nav className="store-actions" aria-label="Acesso rápido">
          {!isStaff && (
            <Link
              to="/wishlist"
              className="hidden h-11 w-11 items-center justify-center rounded-full transition hover:bg-lunar-sand/16 sm:flex"
              aria-label="Favoritos"
            >
              <HeartIcon className="h-8 w-8" />
            </Link>
          )}
          <div
            ref={account}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget))
                setIsAccountMenuOpen(false);
            }}
            className={isStaff ? "relative" : "relative hidden sm:block"}
          >
            <button
              type="button"
              onClick={() => setIsAccountMenuOpen((current) => !current)}
              className="flex h-11 w-11 items-center justify-center rounded-full transition hover:bg-lunar-sand/16"
              aria-expanded={isAccountMenuOpen}
              aria-label="Minha conta"
            >
              <UserIcon className="h-8 w-8" />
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
              className="relative flex h-11 w-11 items-center justify-center rounded-full transition hover:bg-lunar-sand/16"
              aria-label={
                itemsCount
                  ? `Carrinho, ${itemsCount} ${itemsCount === 1 ? "item" : "itens"}`
                  : "Carrinho"
              }
            >
              <BagIcon className="h-8 w-8" />
              {itemsCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-lunar-gold px-1 text-[10px] font-bold text-lunar-ink shadow">
                  {itemsCount}
                </span>
              )}
            </Link>
          )}
        </nav>
      </div>
      {!isStaff && (
        <>
          <CatalogNav key={location.key} close={closeMenu} />
          <dialog
            id="category-drawer"
            aria-label="Categorias"
            ref={drawer}
            onCancel={closeMenu}
            onClick={(event) => {
              if (event.target === event.currentTarget) closeMenu();
            }}
          >
            <div className="min-h-full p-5">
              <div className="flex items-center justify-between border-b border-[#b89562] pb-3">
                <h2 className="font-display text-3xl font-bold">Categorias</h2>
                <button
                  type="button"
                  aria-label="Fechar menu"
                  className="h-11 w-11 text-3xl"
                  onClick={closeMenu}
                >
                  ×
                </button>
              </div>
              {isMenuOpen && <CatalogNav mobile close={closeMenu} />}
              <nav
                aria-label="Links da loja"
                className="flex flex-col gap-1 text-sm"
              >
                <Link to="/contact" onClick={closeMenu} className="p-3">
                  Contato
                </Link>
                <NavLink
                  to="/wishlist"
                  onClick={closeMenu}
                  className={({ isActive }) => mobileNavLinkClass(isActive)}
                >
                  Favoritos
                </NavLink>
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
                          className={({ isActive }) =>
                            mobileNavLinkClass(isActive)
                          }
                        >
                          Meus pedidos
                        </NavLink>

                        <NavLink
                          to="/addresses"
                          onClick={closeMenu}
                          className={({ isActive }) =>
                            mobileNavLinkClass(isActive)
                          }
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
          </dialog>
        </>
      )}
    </header>
  );
}
