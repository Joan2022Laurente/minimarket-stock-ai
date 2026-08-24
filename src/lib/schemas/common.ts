import { z } from "zod";

/**
 * Validador UUID v4
 */
export const UUIDSchema = z
  .string()
  .uuid({ message: "Debe ser un identificador UUID válido" });

/**
 * Parámetros de paginación estándar para endpoints GET de listado
 */
export const PaginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().optional(),
  sortBy: z.string().trim().optional(),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export type PaginationQuery = z.infer<typeof PaginationQuerySchema>;

/**
 * Metadatos de paginación devueltos en la respuesta API
 */
export const PaginationMetaSchema = z.object({
  total: z.number().int().nonnegative(),
  page: z.number().int().positive(),
  limit: z.number().int().positive(),
  totalPages: z.number().int().nonnegative(),
  hasMore: z.boolean(),
});

export type PaginationMeta = z.infer<typeof PaginationMetaSchema>;

/**
 * Estructura única y consistente de error en toda la API
 */
export const ApiErrorDetailSchema = z.object({
  code: z.string(),
  message: z.string(),
  details: z.record(z.any()).optional(),
  requestId: z.string().optional(),
  timestamp: z.string().datetime().optional(),
});

export const ApiErrorResponseSchema = z.object({
  success: z.literal(false).default(false),
  error: ApiErrorDetailSchema,
});

export type ApiErrorResponse = z.infer<typeof ApiErrorResponseSchema>;

/**
 * Helper para construir esquema de respuesta exitosa
 */
export function createSuccessResponseSchema<T extends z.ZodTypeAny>(dataSchema: T) {
  return z.object({
    success: z.literal(true).default(true),
    data: dataSchema,
    meta: z
      .object({
        timestamp: z.string().datetime(),
        requestId: z.string().optional(),
        pagination: PaginationMetaSchema.optional(),
      })
      .optional(),
  });
}
