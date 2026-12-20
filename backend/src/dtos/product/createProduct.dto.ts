export interface CreateProductDTO {
  name: string;
  sku?: string | null;
  barcode?: string | null;
  description: string;
  price: number;
  physicalPrice?: number;
  costPrice?: number | undefined;
  image_url?: string | undefined;
  stock: number;
  minStock?: number | undefined;
  categoryId?: number | null | undefined;
}
