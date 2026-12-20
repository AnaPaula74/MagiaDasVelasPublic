import { api } from "./api";

import type { Product } from "../types/product";

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface ProductFormData {
  name: string;
  description: string;
  price: string;
  physicalPrice?: string;
  costPrice?: string;
  stock: string;
  minStock?: string;
  categoryId?: string;
  image?: File | null;
}

type ProductChanges = Partial<ProductFormData> & { expectedStock?: number };

function buildProductFormData(data: ProductChanges) {
  const formData = new FormData();
  for (const [field, value] of Object.entries(data)) {
    if (value == null) continue;
    formData.append(field, value instanceof File ? value : String(value));
  }
  return formData;
}

export async function createProduct(
  data: ProductFormData
): Promise<Product> {
  const formData = buildProductFormData(data);

  const response = await api.post<ApiResponse<Product>>(
    "/products",
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    }
  );

  return response.data.data;
}

export async function updateProduct(
  id: number,
  data: ProductChanges
): Promise<Product> {
  const formData = buildProductFormData(data);

  const response = await api.put<ApiResponse<Product>>(
    `/products/${id}`,
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    }
  );

  return response.data.data;
}

export async function updateProductStock(
  product: Product,
  stock: number
): Promise<Product> {
  return updateProduct(product.id, {
    stock: String(stock),
    expectedStock: product.stock,
  });
}

export async function deleteProduct(id: number): Promise<void> {
  await api.delete(`/products/${id}`);
}
