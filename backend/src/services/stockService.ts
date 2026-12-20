import { ConflictError, NotFoundError, ValidationError } from "../errors/customErrors.js";
import { ProductRepository } from "../repositories/productRepository.js";
import {
  StockMovementRepository,
  type StockMovementType,
} from "../repositories/stockMovementRepository.js";

export function assertCurrentStock(stock: number, expected?: number) {
  if (expected !== undefined && expected !== stock) {
    throw new ConflictError("O estoque mudou. Recarregue o produto antes de ajustar.");
  }
}

export class StockService {
  constructor(
    private stockMovementRepository = new StockMovementRepository(),
    private productRepository = new ProductRepository()
  ) {}

  async listMovements(filters: {
    productId?: number;
    type?: StockMovementType;
    limit?: number;
  }) {
    const query: {
      productId?: number;
      type?: StockMovementType;
      limit: number;
    } = {
      limit: Math.min(200, Math.max(1, filters.limit ?? 80)),
    };

    if (filters.productId !== undefined) {
      query.productId = filters.productId;
    }

    if (filters.type) {
      query.type = filters.type;
    }

    return this.stockMovementRepository.findAll(query);
  }

  async adjustStock(dto: {
    productId: number;
    expectedStock?: number;
    nextStock: number;
    reason: string;
    type?: StockMovementType;
    userId: number;
  }) {
    if (!Number.isInteger(dto.nextStock) || dto.nextStock < 0) {
      throw new ValidationError("Estoque deve ser um inteiro maior ou igual a zero");
    }

    if (!dto.reason.trim()) {
      throw new ValidationError("Informe o motivo do ajuste de estoque");
    }

    const conn = await this.stockMovementRepository.getConnection();

    try {
      await conn.beginTransaction();

      const product = await this.productRepository.findByIdForUpdate(
        dto.productId,
        conn
      );

      if (!product) {
        throw new NotFoundError("Produto não encontrado");
      }

      const previousStock = Number(product.stock);
      assertCurrentStock(previousStock, dto.expectedStock);
      const quantityChange = dto.nextStock - previousStock;

      if (quantityChange === 0) {
        throw new ValidationError("O estoque informado é igual ao estoque atual");
      }

      await this.productRepository.updateStock(dto.productId, dto.nextStock, conn);

      await this.stockMovementRepository.create(
        {
          productId: dto.productId,
          userId: dto.userId,
          type: dto.type ?? "adjustment",
          quantityChange,
          previousStock,
          nextStock: dto.nextStock,
          reason: dto.reason.trim(),
          referenceType: "manual",
        },
        conn
      );

      await conn.commit();

      return {
        productId: dto.productId,
        previousStock,
        nextStock: dto.nextStock,
        quantityChange,
      };
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
  }
}
