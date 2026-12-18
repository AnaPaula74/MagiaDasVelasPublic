import { StructuredData } from "../components/StructuredData";
import { money } from "../utils/store";
import { useAuth } from "../hooks/useAuth";
import { isAxiosError } from "axios";
import { getAssetUrl } from "../utils/assets";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { ReviewsSection } from "../components/ReviewsSection";
import { useCart } from "../hooks/useCart";
import { getProductById } from "../services/productService";
import {
  addToWishlist,
  checkWishlistExists,
  removeFromWishlist,
} from "../services/wishlistService";

import type { Product } from "../types/product";

export function ProductDetails() {
  const { id } = useParams();
  return <ProductView key={id} id={id} />;
}

function ProductView({ id }: { id?: string }) {
  const navigate = useNavigate();

  const { isAuthenticated } = useAuth();
  function actionError(error: unknown) {
    const status = isAxiosError(error) ? error.response?.status : undefined;
    if (status === 401) return "Entre na sua conta para continuar.";
    if (status === 409 || status === 400)
      return "Confira o estoque e a quantidade no carrinho.";
    return "Não foi possível concluir a ação. Tente novamente.";
  }
  const { addProduct } = useCart();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [buying, setBuying] = useState(false);
  const [favoriteLoading, setFavoriteLoading] = useState(false);
  const [isFavorite, setIsFavorite] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    setLoading(true);
    setProduct(null);
    setError("");
    setSuccessMessage("");
    setIsFavorite(false);
    const controller = new AbortController();
    const { signal } = controller;
    async function loadProduct() {
      try {
        if (!id) {
          setError("Produto inválido.");
          return;
        }

        const data = await getProductById(id, signal);
        if (signal.aborted) return;
        if (data.id !== Number(id)) throw new Error("Produto divergente");

        setProduct(data);

        if (!isAuthenticated) return;
        try {
          const exists = await checkWishlistExists(data.id);
          if (!signal.aborted) setIsFavorite(exists);
        } catch {
          if (!signal.aborted) setIsFavorite(false);
        }
      } catch {
        if (!signal.aborted) setError("Não foi possível carregar o produto.");
      } finally {
        if (!signal.aborted) setLoading(false);
      }
    }

    void loadProduct();
    return () => controller.abort();
  }, [id, isAuthenticated]);

  async function handleAddToCart() {
    if (!product) return;
    if (!isAuthenticated) {
      navigate("/login", { state: { from: "/products/" + id } });
      return;
    }

    try {
      setAdding(true);
      setError("");
      setSuccessMessage("");

      await addProduct(product.id, 1);

      setSuccessMessage("Produto adicionado ao carrinho!");
    } catch (error) {
      setError(actionError(error));
    } finally {
      setAdding(false);
    }
  }

  async function handleBuyNow() {
    if (!product) return;
    if (!isAuthenticated) {
      navigate("/login", { state: { from: "/products/" + id } });
      return;
    }

    try {
      setBuying(true);
      setError("");
      setSuccessMessage("");

      await addProduct(product.id, 1);
      navigate("/cart");
    } catch (error) {
      setError(actionError(error));
    } finally {
      setBuying(false);
    }
  }

  async function handleToggleFavorite() {
    if (!product) return;
    if (!isAuthenticated) {
      navigate("/login", { state: { from: "/products/" + id } });
      return;
    }

    try {
      setFavoriteLoading(true);
      setError("");
      setSuccessMessage("");

      if (isFavorite) {
        await removeFromWishlist(product.id);
        setIsFavorite(false);
        setSuccessMessage("Produto removido dos favoritos.");
      } else {
        await addToWishlist(product.id);
        setIsFavorite(true);
        setSuccessMessage("Produto adicionado aos favoritos.");
      }
    } catch (error) {
      setError(actionError(error));
    } finally {
      setFavoriteLoading(false);
    }
  }

  if (loading) {
    return (
      <main className="px-6 py-8">
        <section className="mx-auto max-w-6xl">
          <p className="text-zinc-700">Carregando produto...</p>
        </section>
      </main>
    );
  }

  if (!product) {
    return (
      <main className="px-6 py-8">
        <section className="mx-auto max-w-6xl">
          <p
            data-unavailable
            className="rounded-lg bg-red-100 p-4 text-red-700"
          >
            {error || "Produto não encontrado."}
          </p>

          <Link
            to="/"
            className="mt-4 inline-block text-zinc-700 hover:text-[#070914]"
          >
            Voltar para produtos
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="page-shell">
      <StructuredData product={product} />
      <nav
        aria-label="Caminho da página"
        className="mx-auto mb-4 max-w-6xl text-sm"
      >
        <Link className="underline" to="/">
          Início
        </Link>{" "}
        /{" "}
        <Link className="underline" to="/products">
          Produtos
        </Link>{" "}
        / <span aria-current="page">{product.name}</span>
      </nav>
      <section className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-2">
        {product.image_url ? (
          <img
            src={getAssetUrl(product.image_url)}
            alt={product.name}
            className="h-[420px] w-full rounded-lg border border-lunar-sand/80 bg-lunar-light object-contain shadow-[0_18px_50px_rgba(9,9,17,0.08)]"
          />
        ) : (
          <div className="surface-card flex h-[420px] items-center justify-center rounded-lg text-[#6f6256]">
            Sem imagem
          </div>
        )}

        <div className="surface-card rounded-lg p-6">
          <h1 className="mt-6 text-4xl font-bold text-lunar-ink">
            {product.name}
          </h1>

          <p data-description className="mt-4 leading-relaxed text-[#6f6256]">
            {product.description}
          </p>

          <div className="mt-6">
            <strong className="text-3xl text-lunar-wine">
              {money(product.price)}
            </strong>
          </div>

          <p className="mt-3 text-sm text-[#6f6256]">
            Estoque disponível: {product.stock}
          </p>

          <Link className="underline" to="/contact">
            Retirada na loja ou entrega a combinar pelo WhatsApp
          </Link>
          {successMessage && (
            <p className="mt-5 rounded-lg bg-green-100 p-3 text-sm text-green-700">
              {successMessage}
            </p>
          )}

          {error && (
            <p className="mt-5 rounded-lg bg-red-100 p-3 text-sm text-red-700">
              {error}
            </p>
          )}

          <div className="mt-8 grid gap-3 sm:grid-cols-3">
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={product.stock <= 0 || adding || buying}
              className="primary-button"
            >
              {adding
                ? "Adicionando..."
                : product.stock > 0
                  ? "Adicionar ao carrinho"
                  : "Produto esgotado"}
            </button>

            <button
              type="button"
              onClick={handleBuyNow}
              disabled={product.stock <= 0 || adding || buying}
              className="primary-button"
            >
              {buying
                ? "Abrindo..."
                : product.stock > 0
                  ? "Comprar agora"
                  : "Indisponível"}
            </button>

            <button
              type="button"
              onClick={handleToggleFavorite}
              disabled={favoriteLoading}
              className="secondary-button"
            >
              {favoriteLoading
                ? "Salvando..."
                : isFavorite
                  ? "Remover favorito"
                  : "Favoritar"}
            </button>
          </div>
        </div>
      </section>

      <ReviewsSection productId={product.id} />
    </main>
  );
}
