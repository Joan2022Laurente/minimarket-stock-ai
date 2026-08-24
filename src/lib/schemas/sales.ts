import { z } from "zod";
import { UUIDSchema, PaginationQuerySchema } from "./common";
import { PaymentMethodEnum } from "./enums";
import { ProductSchema } from "./products";
import { UserProfileSchema } from "./auth";

/**
 * Item individual en el registro de una venta
 */
export const SaleItemInputSchema = z.object({
  productId: UUIDSchema,
  quantity: z
    .number({ invalid_type_error: "La cantidad debe ser numérica" })
    .positive("La cantidad debe ser mayor a 0")
    .max(10000, "Cantidad excede el límite permitido por venta"),
});

export type SaleItemInput = z.infer<typeof SaleItemInputSchema>;

/**
 * Petición para registrar una venta (transaccional)
 */
export const CreateSaleSchema = z.object({
  paymentMethod: PaymentMethodEnum.default("cash"),
  notes: z.string().trim().max(500).optional(),
  items: z
    .array(SaleItemInputSchema)
    .min(1, "La venta debe contener al menos un producto")
    .refine(
      (items) => {
        const productIds = items.map((i) => i.productId);
        return new Set(productIds).size === productIds.length;
      },
      { message: "No se permiten productos duplicados en la misma venta" }
    ),
});

export type CreateSaleInput = z.infer<typeof CreateSaleSchema>;

/**
 * Detalle de línea de venta persistido
 */
export const SaleItemSchema = z.object({
  id: UUIDSchema,
  saleId: UUIDSchema,
  productId: UUIDSchema,
  product: ProductSchema.optional(),
  quantity: z.number().positive(),
  unitPrice: z.number().positive(),
  subtotal: z.number().positive(),
});

export type SaleItem = z.infer<typeof SaleItemSchema>;

/**
 * Cabecera y detalle de venta completa
 */
export const SaleDetailSchema = z.object({
  id: UUIDSchema,
  storeId: UUIDSchema,
  cashierId: UUIDSchema,
  cashier: UserProfileSchema.optional(),
  totalAmount: z.number().nonnegative(),
  paymentMethod: PaymentMethodEnum,
  notes: z.string().nullable().optional(),
  items: z.array(SaleItemSchema),
  createdAt: z.string().datetime(),
});

export type SaleDetail = z.infer<typeof SaleDetailSchema>;

/**
 * Filtros de consulta de ventas
 */
export const SaleQuerySchema = PaginationQuerySchema.extend({
  cashierId: UUIDSchema.optional(),
  paymentMethod: PaymentMethodEnum.optional(),
  dateFrom: z.string().datetime().optional(),
  dateTo: z.string().datetime().optional(),
});

export type SaleQuery = z.infer<typeof SaleQuerySchema>;
