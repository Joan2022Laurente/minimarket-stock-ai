import { z } from "zod";
import { UUIDSchema, PaginationQuerySchema } from "./common";

/**
 * Esquema de Categoría completa
 */
export const CategorySchema = z.object({
  id: UUIDSchema,
  storeId: UUIDSchema,
  name: z.string().min(1, "El nombre es obligatorio").max(80, "Máximo 80 caracteres"),
  description: z.string().max(500, "Máximo 500 caracteres").nullable().optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type Category = z.infer<typeof CategorySchema>;

/**
 * Creación de categoría
 */
export const CreateCategorySchema = z.object({
  name: z.string().trim().min(1, "El nombre de la categoría es obligatorio").max(80),
  description: z.string().trim().max(500).optional(),
});

export type CreateCategoryInput = z.infer<typeof CreateCategorySchema>;

/**
 * Actualización de categoría
 */
export const UpdateCategorySchema = CreateCategorySchema.partial();
export type UpdateCategoryInput = z.infer<typeof UpdateCategorySchema>;

/**
 * Filtros de consulta para categorías
 */
export const CategoryQuerySchema = PaginationQuerySchema.extend({
  name: z.string().trim().optional(),
});

export type CategoryQuery = z.infer<typeof CategoryQuerySchema>;
