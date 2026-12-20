import { money } from "../utils/store";
import { getAssetUrl } from "../utils/assets";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  getWishlist,
  removeFromWishlist,
} from "../services/wishlistService";

import type { WishlistItem } from "../types/wishlist";

export function Wishlist() {
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    loadWishlist();
  }, []);

  async function loadWishlist() {
    try {
      setLoading(true);
      setError("");

      const data = await getWishlist();

      setItems(data.items);
    } catch {
      setError("Não foi possível carregar seus favoritos.");
    } finally {
      setLoading(false);
    }
  }

  async function handleRemove(productId: number) {
    try {
      setError("");

      await removeFromWishlist(productId);
      await loadWishlist();
    } catch {
      setError("Não foi possível remover dos favoritos.");
    }
  }

  return (
    <main className="px-6 py-8">
      <section className="mx-auto max-w-6xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-[#070914]">
            Meus favoritos
          </h1>

          <p className="mt-2 text-zinc-700">
            Produtos que você salvou para ver depois.
          </p>
        </div>

        {loading && (
          <p className="text-zinc-700">Carregando favoritos...</p>
        )}

        {error && (
          <p className="rounded-lg bg-red-100 p-4 text-red-700">
            {error}
          </p>
        )}

        {!loading && !error && items.length === 0 && (
          <div className="rounded-lg bg-white p-8 text-center shadow-sm">
            <p className="text-zinc-700">
              Você ainda não adicionou favoritos.
            </p>

            <Link
              to="/"
              className="mt-5 inline-block rounded-full bg-[#070914] px-6 py-3 font-semibold text-white transition hover:bg-[#c9965a]"
            >
              Ver produtos
            </Link>
          </div>
        )}

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => {
            const productId = item.product_id ?? item.id;

            return (
              <article
                key={productId}
                className="rounded-lg bg-white p-4 shadow-sm"
              >
                <Link to={`/products/${productId}`}>
                  {item.image_url ? (
                    <img
                      src={getAssetUrl(item.image_url)}
                      alt={item.name}
                      className="h-56 w-full rounded-lg object-cover"
                    />
                  ) : (
                    <div className="flex h-56 items-center justify-center rounded-lg bg-zinc-100 text-zinc-600">
                      Sem imagem
                    </div>
                  )}

                  <div className="mt-4">
                    <h2 className="text-lg font-semibold text-[#070914]">
                      {item.name}
                    </h2>

                    <p className="mt-2 line-clamp-2 text-sm text-zinc-700">
                      {item.description}
                    </p>

                    <strong className="mt-4 block text-xl text-[#070914]">
                      {money(item.price)}
                    </strong>
                  </div>
                </Link>

                <button
                  type="button"
                  onClick={() => handleRemove(productId)}
                  className="mt-5 w-full rounded-full border border-red-600 px-4 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-50"
                >
                  Remover dos favoritos
                </button>
              </article>
            );
          })}
        </div>
      </section>
    </main>
  );
}