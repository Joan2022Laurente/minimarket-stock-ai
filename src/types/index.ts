/**
 * Tipos TypeScript estrictos derivados de los esquemas Zod (Única fuente de verdad)
 * No definir tipos manuales que contradigan los esquemas.
 */

export type {
  UserRole,
  ProductUnit,
  PaymentMethod,
  MovementType,
  AlertType,
} from "@/lib/schemas/enums";

export type {
  PaginationQuery,
  PaginationMeta,
  ApiErrorResponse,
} from "@/lib/schemas/common";

export type {
  LoginRequest,
  UserProfile,
  UpdateProfile,
  AuthSessionResponse,
} from "@/lib/schemas/auth";

export type {
  Category,
  CreateCategoryInput,
  UpdateCategoryInput,
  CategoryQuery,
} from "@/lib/schemas/categories";

export type {
  Supplier,
  CreateSupplierInput,
  UpdateSupplierInput,
  SupplierQuery,
} from "@/lib/schemas/suppliers";

export type {
  Product,
  ProductCashier,
  CreateProductInput,
  UpdateProductInput,
  ProductQuery,
  LowStockQuery,
} from "@/lib/schemas/products";

export type {
  SaleItemInput,
  CreateSaleInput,
  SaleItem,
  SaleDetail,
  SaleQuery,
} from "@/lib/schemas/sales";

export type {
  InventoryMovement,
  RestockInput,
  AdjustmentInput,
  MovementQuery,
} from "@/lib/schemas/inventory";

export type {
  PredictionAlert,
  AnalyzeRequest,
  AnalyzeResponse,
  ResolveAlertInput,
  AlertQuery,
} from "@/lib/schemas/predictions";

/**
 * Interface genérica estándar para respuestas exitosas de la API
 */
export interface ApiResponse<T> {
  success: true;
  data: T;
  meta?: {
    timestamp: string;
    requestId?: string;
    pagination?: {
      total: number;
      page: number;
      limit: number;
      totalPages: number;
      hasMore: boolean;
    };
  };
}
