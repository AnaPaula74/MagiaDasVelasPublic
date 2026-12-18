import { connection } from "../config/database.js";
import type { PoolConnection, ResultSetHeader, RowDataPacket } from "mysql2/promise";

export interface ProductRow extends RowDataPacket {
  id: number;
  name: string;
  sku: string | null;
  barcode: string | null;
  description: string;
  price: number;
  physical_price: number;
  cost_price: number;
  image_url: string;
  stock: number;
  min_stock: number;
  category_id: number | null;
  created_at: Date;
}

export interface UpdateProductRepositoryDTO {
  name?: string;
  sku?: string | null;
  barcode?: string | null;
  description?: string;
  price?: number;
  physical_price?: number;
  cost_price?: number;
  image_url?: string;
  stock?: number;
  min_stock?: number;
  category_id?: number | null;
}

function accentInsensitiveExpression(column: string) {
  const replacements = [
    ["á", "a"],
    ["à", "a"],
    ["â", "a"],
    ["ã", "a"],
    ["ä", "a"],
    ["é", "e"],
    ["è", "e"],
    ["ê", "e"],
    ["ë", "e"],
    ["í", "i"],
    ["ì", "i"],
    ["î", "i"],
    ["ï", "i"],
    ["ó", "o"],
    ["ò", "o"],
    ["ô", "o"],
    ["õ", "o"],
    ["ö", "o"],
    ["ú", "u"],
    ["ù", "u"],
    ["û", "u"],
    ["ü", "u"],
    ["ç", "c"],
  ];

  return replacements.reduce(
    (expression, [accented, plain]) =>
      `REPLACE(${expression}, '${accented}', '${plain}')`,
    `LOWER(${column})`
  );
}

function normalizeSearch(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

const productFields = `id, name, sku, barcode, description, price, physical_price,
  cost_price, image_url, stock, min_stock, category_id, active, created_at, updated_at`;

export class ProductRepository {
  async create(
    name: string,
    sku: string | null,
    barcode: string | null,
    description: string,
    price: number,
    physicalPrice: number,
    costPrice: number,
    imageUrl: string,
    stock: number,
    minStock: number,
    categoryId: number | null,
    conn: PoolConnection
  ): Promise<ResultSetHeader> {
    const [result] = (await conn.query(
      `INSERT INTO products
        (name, sku, barcode, description, price, physical_price, cost_price, image_url, stock, min_stock, category_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [name, sku, barcode, description, price, physicalPrice, costPrice, imageUrl, stock, minStock, categoryId]
    )) as [ResultSetHeader, unknown];

    return result;
  }

  async findAll(
    limit: number,
    offset: number,
    search: string,
    order: "ASC" | "DESC",
    categoryId?: number,
    admin = false
  ): Promise<ProductRow[]> {
    const normalizedSearch = normalizeSearch(search);
    const normalizedNameExpression = accentInsensitiveExpression("name");
    const normalizedDescriptionExpression =
      accentInsensitiveExpression("description");
    const conditions: string[] = [
      `(${normalizedNameExpression} LIKE ? OR ${normalizedDescriptionExpression} LIKE ? OR name LIKE ? OR description LIKE ? OR sku LIKE ? OR barcode LIKE ? OR CAST(id AS CHAR) = ?)`,
    ];
    const params: unknown[] = [
      `%${normalizedSearch}%`,
      `%${normalizedSearch}%`,
      `%${search}%`,
      `%${search}%`,
      `%${search}%`,
      `%${search}%`,
      search,
    ];

    conditions.push("archived_at IS NULL");
    if (!admin) conditions.push("active = TRUE");

    if (categoryId !== undefined) {
      conditions.push("category_id = ?");
      params.push(categoryId);
    }

    params.push(limit, offset);

    const [rows] = (await connection.query(
      `SELECT ${productFields}
       FROM products
       WHERE ${conditions.join(" AND ")}
       ORDER BY created_at ${order}, id ${order}
       LIMIT ? OFFSET ?`,
      params
    )) as [ProductRow[], unknown];

    return rows;
  }

  async findById(id: number): Promise<ProductRow | null> {
    const [rows] = (await connection.query(
      `SELECT ${productFields} FROM products WHERE id = ? AND active = TRUE AND archived_at IS NULL`,
      [id]
    )) as [ProductRow[], unknown];

    return rows[0] ?? null;
  }

  async findByIdForUpdate(
    id: number,
    conn: PoolConnection
  ): Promise<ProductRow | null> {
    const [rows] = (await conn.query(
      `SELECT ${productFields}
       FROM products
       WHERE id = ? AND archived_at IS NULL
       FOR UPDATE`,
      [id]
    )) as [ProductRow[], unknown];

    return rows[0] ?? null;
  }

  async update(
    id: number,
    data: UpdateProductRepositoryDTO,
    conn: PoolConnection
  ): Promise<ResultSetHeader> {
    const fields: string[] = [];
    const values: unknown[] = [];

    if (data.name !== undefined) {
      fields.push("name = ?");
      values.push(data.name);
    }

    if (data.sku !== undefined) {
      fields.push("sku = ?");
      values.push(data.sku);
    }

    if (data.barcode !== undefined) {
      fields.push("barcode = ?");
      values.push(data.barcode);
    }

    if (data.description !== undefined) {
      fields.push("description = ?");
      values.push(data.description);
    }

    if (data.price !== undefined) {
      fields.push("price = ?");
      values.push(data.price);
    }

    if (data.physical_price !== undefined) {
      fields.push("physical_price = ?");
      values.push(data.physical_price);
    }

    if (data.cost_price !== undefined) {
      fields.push("cost_price = ?");
      values.push(data.cost_price);
    }

    if (data.image_url !== undefined) {
      fields.push("image_url = ?");
      values.push(data.image_url);
    }

    if (data.stock !== undefined) {
      fields.push("stock = ?");
      values.push(data.stock);
    }

    if (data.min_stock !== undefined) {
      fields.push("min_stock = ?");
      values.push(data.min_stock);
    }

    if (data.category_id !== undefined) {
      fields.push("category_id = ?");
      values.push(data.category_id);
    }

    if (!fields.length) {
      throw new Error("Nenhum campo informado para atualização");
    }

    values.push(id);

    const [result] = (await conn.query(
      `UPDATE products
       SET ${fields.join(", ")}
       WHERE id = ?`,
      values
    )) as [ResultSetHeader, unknown];

    return result;
  }

  async updateStock(
    id: number,
    stock: number,
    conn: PoolConnection
  ): Promise<ResultSetHeader> {
    const [result] = (await conn.query(
      `UPDATE products
       SET stock = ?
       WHERE id = ?`,
      [stock, id]
    )) as [ResultSetHeader, unknown];

    return result;
  }

  async findCategoryById(id: number): Promise<{ id: number } | null> {
    const [rows] = (await connection.query(
      "SELECT id FROM categories WHERE id = ?",
      [id]
    )) as [Array<{ id: number }>, unknown];

    return rows[0] ?? null;
  }

  async delete(id: number): Promise<ResultSetHeader> {
    const [result] = (await connection.query(
      "UPDATE products SET active = FALSE, archived_at = NOW() WHERE id = ? AND archived_at IS NULL",
      [id]
    )) as [ResultSetHeader, unknown];

    return result;
  }
}
