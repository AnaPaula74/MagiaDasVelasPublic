import { Link } from "react-router-dom";
import type { Product } from "../types/product";
import { getAssetUrl } from "../utils/assets";
import { money } from "../utils/store";

export function ProductCard({ product }: { product: Product }) {
  return (
    <Link
      to={"/products/" + product.id}
      className="product-card group flex min-w-0 flex-col gap-3 p-3 transition hover:-translate-y-1"
    >
      <div className="grid h-64 place-items-center rounded bg-[#f6eadc] text-lunar-wine">
        {product.image_url ? (
          <img
            loading="lazy"
            className="h-52 w-full object-contain p-4 transition group-hover:scale-105"
            src={getAssetUrl(product.image_url)}
            alt=""
          />
        ) : (
          "Sem imagem"
        )}
      </div>
      <h2 className="text-xl font-bold">{product.name}</h2>
      <p className="line-clamp-2 text-sm text-[#6f6256]">
        {product.description}
      </p>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
        <strong className="text-lg">{money(product.price)}</strong>
        <span className="text-sm text-lunar-wine">
          {product.stock > 0 ? "Em estoque" : "Indisponível"}
        </span>
      </div>
      <span className="font-semibold text-lunar-wine group-hover:underline">
        Ver detalhes →
      </span>
    </Link>
  );
}
