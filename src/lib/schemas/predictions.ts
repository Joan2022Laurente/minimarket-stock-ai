import { z } from "zod";
import { UUIDSchema, PaginationQuerySchema } from "./common";
import { AlertTypeEnum } from "./enums";
import { ProductSchema } from "./products";
import { UserProfileSchema } from "./auth";

/**
 * Alerta predictiva de inventario
 */
export const PredictionAlertSchema = z.object({
  id: UUIDSchema,
  storeId: UUIDSchema,
  productId: UUIDSchema,
  product: ProductSchema.optional(),
  alertType: AlertTypeEnum,
  estimatedStockoutDate: z.string().nullable().optional(), // YYYY-MM-DD
  daysUntilStockout: z.number().int().nullable().optional(),
  confidenceScore: z.number().min(0).max(1),
  aiReasoning: z.string().min(1),
  recommendedAction: z.string().optional(),
  isResolved: z.boolean().default(false),
  resolvedAt: z.string().datetime().nullable().optional(),
  resolvedBy: UUIDSchema.nullable().optional(),
  resolver: UserProfileSchema.nullable().optional(),
  generatedAt: z.string().datetime(),
});

export type PredictionAlert = z.infer<typeof PredictionAlertSchema>;

/**
 * Petición para disparar análisis de IA
 */
export const AnalyzeRequestSchema = z.object({
  daysHistory: z.coerce.number().int().min(3).max(90).default(30),
  categoryIds: z.array(UUIDSchema).optional(),
  forceRefresh: z.boolean().default(false),
});

export type AnalyzeRequest = z.infer<typeof AnalyzeRequestSchema>;

/**
 * Respuesta del motor de análisis de IA
 */
export const AnalyzeResponseSchema = z.object({
  analyzedProductsCount: z.number().int().nonnegative(),
  generatedAlertsCount: z.number().int().nonnegative(),
  alerts: z.array(PredictionAlertSchema),
  modelUsed: z.string(),
  executionTimeMs: z.number(),
  summary: z.string(),
});

export type AnalyzeResponse = z.infer<typeof AnalyzeResponseSchema>;

/**
 * Petición para marcar alerta como resuelta
 */
export const ResolveAlertSchema = z.object({
  resolutionNotes: z.string().trim().max(500).optional(),
});

export type ResolveAlertInput = z.infer<typeof ResolveAlertSchema>;

/**
 * Filtros de consulta de alertas
 */
export const AlertQuerySchema = PaginationQuerySchema.extend({
  isResolved: z.coerce.boolean().optional(),
  alertType: AlertTypeEnum.optional(),
  productId: UUIDSchema.optional(),
});

export type AlertQuery = z.infer<typeof AlertQuerySchema>;
