import { z } from "zod";
import { UUIDSchema, PaginationQuerySchema } from "./common";
import { MovementTypeEnum } from "./enums";
import { ProductSchema } from "./products";
import { UserProfileSchema } from "./auth";

/**
 * Movimiento de inventario (auditoría inmutable)
 */
export const InventoryMovementSchema = z.object({
  id: UUIDSchema,
  storeId: UUIDSchema,
  productId: UUIDSchema,
  product: ProductSchema.optional(),
  movementType: MovementTypeEnum,
  quantityChange: z.number(), // positivo: entrada, negativo: salida
  stockBefore: z.number().nonnegative(),
  stockAfter: z.number().nonnegative(),
  referenceId: UUIDSchema.nullable().optional(),
  performedBy: UUIDSchema,
  performer: UserProfileSchema.optional(),
  notes: z.string().nullable().optional(),
  createdAt: z.string().datetime(),
});

export type InventoryMovement = z.infer<typeof InventoryMovementSchema>;

/**
 * Reabastecimiento de producto (entrada)
 */
export const RestockInputSchema = z.object({
  productId: UUIDSchema,
  quantity: z
    .number({ invalid_type_error: "La cantidad debe ser numérica" })
    .positive("La cantidad a ingresar debe ser mayor a 0"),
  costPrice: z
    .number({ invalid_type_error: "El costo debe ser numérico" })
    .positive("El costo debe ser mayor a 0")
    .optional(),
  expiryDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Formato de fecha inválido (YYYY-MM-DD)")
    .optional(),
  supplierId: UUIDSchema.optional(),
  notes: z.string().trim().max(500).optional(),
});

export type RestockInput = z.infer<typeof RestockInputSchema>;

/**
 * Ajuste manual de inventario (cuadre o merma con justificación)
 */
export const AdjustmentInputSchema = z.object({
  productId: UUIDSchema,
  movementType: z.enum(["adjustment", "expiry_waste"]),
  newStockQuantity: z
    .number({ invalid_type_error: "La nueva cantidad debe ser numérica" })
    .nonnegative("La cantidad no puede ser negativa"),
  reason: z
    .string()
    .trim()
    .min(5, "Debe ingresar una justificación detallada de al menos 5 caracteres")
    .max(500, "Máximo 500 caracteres"),
});

export type AdjustmentInput = z.infer<typeof AdjustmentInputSchema>;

/**
 * Filtros de consulta para historial de movimientos
 */
export const MovementQuerySchema = PaginationQuerySchema.extend({
  productId: UUIDSchema.optional(),
  movementType: MovementTypeEnum.optional(),
  performedBy: UUIDSchema.optional(),
  dateFrom: z.string().datetime().optional(),
  dateTo: z.string().datetime().optional(),
});

export type MovementQuery = z.infer<typeof MovementQuerySchema>;
