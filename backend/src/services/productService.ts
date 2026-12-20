import { transaction } from "../database/transaction.js";
import { assertCurrentStock } from "./stockService.js";
import { logger } from "../utils/logger.js";
import { NotFoundError, ValidationError } from "../errors/customErrors.js";
import { ProductRepository } from "../repositories/productRepository.js";
import { StockMovementRepository } from "../repositories/stockMovementRepository.js";

import type { CreateProductDTO } from "../dtos/product/createProduct.dto.js";
import type { UpdateProductDTO } from "../dtos/product/updateProduct.dto.js";
import type { ProductQueryDTO } from "../dtos/product/productQuery.dto.js";

export class ProductService {
  constructor(
    private productRepository = new ProductRepository(),
    private stockMovementRepository = new StockMovementRepository()
  ) {}

  async createProduct(dto: CreateProductDTO, userId?: number) {
    if (dto.price <= 0) {
      throw new ValidationError("Preço deve ser maior que zero");
    }

    if (dto.stock < 0) {
      throw new ValidationError("Estoque não pode ser negativo");
    }

    if ((dto.minStock ?? 5) < 0) {
      throw new ValidationError("Estoque mínimo não pode ser negativo");
    }

    if ((dto.costPrice ?? 0) < 0) {
      throw new ValidationError("Custo do produto não pode ser negativo");
    }

    await this.ensureCategoryExists(dto.categoryId);

    const result = await transaction(async conn => {
      const result = await this.productRepository.create(
        dto.name,
        dto.sku?.trim() || null,
        dto.barcode?.trim() || null,
        dto.description,
        dto.price,
        dto.physicalPrice ?? dto.price,
        dto.costPrice ?? 0,
        dto.image_url ?? "",
        dto.stock,
        dto.minStock ?? 5,
        dto.categoryId ?? null,
        conn
      );

      if (dto.stock > 0) {
        await this.stockMovementRepository.create({
          productId: result.insertId,
          userId: userId ?? null,
          type: "entry",
          quantityChange: dto.stock,
          previousStock: 0,
          nextStock: dto.stock,
          reason: "Estoque inicial do produto",
          referenceType: "product",
          referenceId: result.insertId,
        }, conn);
      }
      return result;
    });

    logger.info(`Produto criado: ${dto.name}`);

    return {
      id: result.insertId,
      name: dto.name,
      sku: dto.sku?.trim() || null,
      barcode: dto.barcode?.trim() || null,
      description: dto.description,
      price: dto.price,
      physical_price: dto.physicalPrice ?? dto.price,
      cost_price: dto.costPrice ?? 0,
      image_url: dto.image_url ?? "",
      stock: dto.stock,
      min_stock: dto.minStock ?? 5,
      categoryId: dto.categoryId ?? null,
    };
  }

  async getProducts(dto: ProductQueryDTO, admin = false, lookAhead = false) {
    const limit = dto.limit ?? 10;
    const page = dto.page ?? 1;
    const offset = (page - 1) * limit;
    const search = dto.search ?? "";
    const order = dto.order === "ASC" ? "ASC" : "DESC";

    if (dto.categoryId !== undefined) {
      await this.ensureCategoryExists(dto.categoryId);
    }

    const products = await this.productRepository.findAll(
      lookAhead ? limit + 1 : limit,
      offset,
      search,
      order,
      dto.categoryId,
      admin
    );

    logger.info(
      `Produtos listados: busca="${search}", categoria=${dto.categoryId ?? "todas"}, ordem=${order}, limite=${limit}, offset=${offset}`
    );

    return products;
  }

  async getProductById(id: number) {
    const product = await this.productRepository.findById(id);

    if (!product) {
      logger.warn(`Produto não encontrado: ID ${id}`);
      throw new NotFoundError("Produto não encontrado");
    }

    logger.info(`Produto consultado: ID ${id}`);

    return product;
  }

  async updateProduct(id: number, dto: UpdateProductDTO, userId?: number) {
    await this.ensureCategoryExists(dto.categoryId);
    return transaction(async conn => {
      const current = await this.productRepository.findByIdForUpdate(id, conn);
      if (!current) throw new NotFoundError("Produto não encontrado");
      const previousStock = Number(current.stock);

      const categoryId =
        dto.categoryId !== undefined ? dto.categoryId : current.category_id ?? null;

      if (dto.stock !== undefined) assertCurrentStock(previousStock, dto.expectedStock);

      const next = {
        name: dto.name ?? current.name,
        sku: dto.sku !== undefined ? dto.sku?.trim() || null : current.sku ?? null,
        barcode:
          dto.barcode !== undefined
            ? dto.barcode?.trim() || null
            : current.barcode ?? null,
        description: dto.description ?? current.description,
        price: dto.price ?? Number(current.price),
        physical_price:
          dto.physicalPrice !== undefined
            ? dto.physicalPrice
            : Number(current.physical_price),
        cost_price:
          dto.costPrice !== undefined ? dto.costPrice : Number(current.cost_price ?? 0),
        image_url: dto.removeImage ? "" : dto.image_url ?? current.image_url ?? "",
        stock: dto.stock ?? current.stock,
        min_stock: dto.minStock !== undefined ? dto.minStock : current.min_stock ?? 5,
        category_id: categoryId,
      };

      if (next.price <= 0) {
        throw new ValidationError("Preço deve ser maior que zero");
      }

      if (next.physical_price <= 0) {
        throw new ValidationError("Preço da loja física deve ser maior que zero");
      }

      if (next.stock < 0) {
        throw new ValidationError("Estoque não pode ser negativo");
      }

      if (next.min_stock < 0) {
        throw new ValidationError("Estoque mínimo não pode ser negativo");
      }

      if (next.cost_price < 0) {
        throw new ValidationError("Custo do produto não pode ser negativo");
      }

      const result = await this.productRepository.update(id, next, conn);

      if (result.affectedRows === 0) {
        throw new NotFoundError("Produto não encontrado");
      }

      if (dto.stock !== undefined && next.stock !== previousStock) {
        await this.stockMovementRepository.create({
          productId: id,
          userId: userId ?? null,
          type: "adjustment",
          quantityChange: next.stock - previousStock,
          previousStock,
          nextStock: next.stock,
          reason: "Ajuste manual no cadastro do produto",
          referenceType: "product",
          referenceId: id,
        }, conn);
      }

      logger.info(`Produto atualizado: ID ${id}`);

      return {
        ...current,
        ...next,
      };
    });
  }

  async deleteProduct(id: number) {
    const result = await this.productRepository.delete(id);

    if (result.affectedRows === 0) {
      throw new NotFoundError("Produto não encontrado");
    }

    logger.info(`Produto deletado: ID ${id}`);

    return {
      id,
      deleted: true,
    };
  }

  private async ensureCategoryExists(categoryId?: number | null) {
    if (categoryId === undefined || categoryId === null) {
      return;
    }

    if (categoryId <= 0) {
      throw new ValidationError("Categoria inválida");
    }

    const category = await this.productRepository.findCategoryById(categoryId);

    if (!category) {
      throw new NotFoundError("Categoria não encontrada");
    }
  }
}
