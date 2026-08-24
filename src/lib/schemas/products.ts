import { z } from "zod";
import { UUIDSchema, PaginationQuerySchema } from "./common";
import { ProductUnitEnum } from "./enums";
import { CategorySchema } from "./categories";
import { SupplierSchema } from "./suppliers";

/**
 * Esquema completo de Producto (vista de Dueño / Admin)
 */
export const ProductSchema = z.object({
  id: UUIDSchema,
  storeId: UUIDSchema,
  sku: z.string().min(1).max(50),
  name: z.string().min(1).max(200),
  description: z.string().nullable().optional(),
  categoryId: UUIDSchema.nullable().optional(),
  category: CategorySchema.nullable().optional(),
  supplierId: UUIDSchema.nullable().optional(),
  supplier: SupplierSchema.nullable().optional(),
  unit: ProductUnitEnum,
  price: z.number().positive("El precio de venta debe ser mayor a 0"),
  costPrice: z.number().positive("El precio de costo debe ser mayor a 0").nullable().optional(),
  stockQuantity: z.number().nonnegative("El stock no puede ser negativo"),
  minStockThreshold: z.number().nonnegative("El umbral de alerta debe ser mayor o igual a 0"),
  isPerishable: z.boolean().default(false),
  expiryDate: z.string().nullable().optional(), // YYYY-MM-DD
  isActive: z.boolean().default(true),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type Product = z.infer<typeof ProductSchema>;

/**
 * Vista de Producto para Cajeros (sin datos de costo financiero)
 */
export const ProductCashierSchema = ProductSchema.omit({ costPrice: true });
export type ProductCashier = z.infer<typeof ProductCashierSchema>;

/**
 * Creación de producto
 */
export const CreateProductSchema = z.object({
  sku: z
    .string()
    .trim()
    .min(1, "El SKU es obligatorio")
    .max(50, "El SKU no puede exceder 50 caracteres")
    .regex(/^[A-Za-z0-9\-_.]+$/, "El SKU solo puede contener letras, números, guiones y puntos"),
  name: z
    .string()
    .trim()
    .min(1, "El nombre del producto es obligatorio")
    .max(200, "Máximo 200 caracteres"),
  description: z.string().trim().max(1000).optional(),
  categoryId: UUIDSchema.optional().nullable(),
  supplierId: UUIDSchema.optional().nullable(),
  unit: ProductUnitEnum.default("unit"),
  price: z
    .number({ invalid_type_error: "El precio debe ser un número" })
    .positive("El precio de venta debe ser mayor a 0"),
  costPrice: z
    .number({ invalid_type_error: "El costo debe ser un número" })
    .positive("El costo debe ser mayor a 0")
    .optional()
    .nullable(),
  initialStock: z
    .number({ invalid_type_error: "El stock inicial debe ser un número" })
    .nonnegative("El stock inicial no puede ser negativo")
    .default(0),
  minStockThreshold: z
    .number({ invalid_type_error: "El umbral debe ser un número" })
    .nonnegative("El umbral mínimo no puede ser negativo")
    .default(5),
  isPerishable: z.boolean().default(false),
  expiryDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Formato de fecha inválido (debe ser YYYY-MM-DD)")
    .optional()
    .nullable(),
  isActive: z.boolean().default(true),
});

export type CreateProductInput = z.infer<typeof CreateProductSchema>;

/**
 * Actualización de producto
 */
export const UpdateProductSchema = CreateProductSchema.omit({ initialStock: true }).partial();
export type UpdateProductInput = z.infer<typeof UpdateProductSchema>;

/**
 * Filtros de consulta de productos
 */
export const ProductQuerySchema = PaginationQuerySchema.extend({
  categoryId: UUIDSchema.optional(),
  supplierId: UUIDSchema.optional(),
  isPerishable: z.coerce.boolean().optional(),
  isActive: z.coerce.boolean().optional(),
  belowThreshold: z.coerce.boolean().optional(),
});

export type ProductQuery = z.infer<typeof ProductQuerySchema>;

/**
 * Consulta de productos bajo stock mínimo
 */
export const LowStockQuerySchema = z.object({
  categoryId: UUIDSchema.optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export type LowStockQuery = z.infer<typeof LowStockQuerySchema>;
