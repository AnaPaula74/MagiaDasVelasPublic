export interface UpdateProductDTO {
  name?: string | undefined;
  sku?: string | null | undefined;
  barcode?: string | null | undefined;
  description?: string | undefined;
  price?: number | undefined;
  physicalPrice?: number | undefined;
  costPrice?: number | undefined;
  image_url?: string | undefined;
  removeImage?: boolean | undefined;
  expectedStock?: number | undefined;
  stock?: number | undefined;
  minStock?: number | undefined;
  categoryId?: number | null | undefined;
}
