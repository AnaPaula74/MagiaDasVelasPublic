import { api } from "./api";

import type { Product } from "../types/product";

interface ProductsResponse {
  success: boolean;
  message: string;
  data: Product[];
}

interface ProductResponse {
  success: boolean;
  message: string;
  data: Product;
}

export interface GetProductsParams {
  signal?: AbortSignal;
  page?: number;
  limit?: number;
  search?: string;
  order?: "ASC" | "DESC";
  categoryId?: number;
}

export async function getProductPage(
  params: GetProductsParams = {},
  admin = false,
) {
  const response = await api.get<ProductsResponse>(
    admin ? "/products/admin" : "/products",
    {
      signal: params.signal,
      params: {
        page: params.page ?? 1,
        limit: params.limit ?? 12,
        search: params.search ?? "",
        order: params.order ?? "DESC",
        categoryId: params.categoryId,
      },
    },
  );

  const products = response.data.data;
  const more = response.headers["x-has-next-page"];
  return {
    products,
    hasNext:
      more == null ? products.length === (params.limit ?? 12) : more === "true",
  };
}

export async function getProducts(params: GetProductsParams = {}) {
  return (await getProductPage(params)).products;
}

export async function getProductById(
  id: string,
  signal?: AbortSignal,
): Promise<Product> {
  const response = await api.get<ProductResponse>(`/products/${id}`, {
    signal,
  });

  return response.data.data;
}
// Os alertas e filtros administrativos precisam cobrir todas as páginas.
export async function getInventory(): Promise<Product[]> {
  const inventory = new Map<number, Product>();
  for (let page = 1; ; page++) {
    const { products: batch, hasNext } = await getProductPage(
      { page, limit: 100, order: "DESC" },
      true,
    );
    const previous = inventory.size;
    for (const product of batch) inventory.set(product.id, product);
    if (!hasNext) return [...inventory.values()];
    if (inventory.size === previous)
      throw new Error("A paginação do estoque não avançou.");
  }
}
