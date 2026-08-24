import { z } from "zod";
import { UUIDSchema, PaginationQuerySchema } from "./common";

/**
 * Proveedor completo
 */
export const SupplierSchema = z.object({
  id: UUIDSchema,
  storeId: UUIDSchema,
  name: z.string().min(1, "El nombre de la empresa/proveedor es obligatorio").max(150),
  contactName: z.string().max(150).nullable().optional(),
  phone: z.string().max(20).nullable().optional(),
  email: z.string().email("Correo de proveedor inválido").max(254).nullable().optional(),
  address: z.string().max(300).nullable().optional(),
  isActive: z.boolean().default(true),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type Supplier = z.infer<typeof SupplierSchema>;

/**
 * Creación de proveedor
 */
export const CreateSupplierSchema = z.object({
  name: z.string().trim().min(1, "El nombre del proveedor es obligatorio").max(150),
  contactName: z.string().trim().max(150).optional(),
  phone: z.string().trim().max(20).optional(),
  email: z.string().trim().email("Formato de correo inválido").max(254).optional().or(z.literal("")),
  address: z.string().trim().max(300).optional(),
  isActive: z.boolean().default(true).optional(),
});

export type CreateSupplierInput = z.infer<typeof CreateSupplierSchema>;

/**
 * Actualización de proveedor
 */
export const UpdateSupplierSchema = CreateSupplierSchema.partial();
export type UpdateSupplierInput = z.infer<typeof UpdateSupplierSchema>;

/**
 * Filtros de consulta para proveedores
 */
export const SupplierQuerySchema = PaginationQuerySchema.extend({
  isActive: z.coerce.boolean().optional(),
});

export type SupplierQuery = z.infer<typeof SupplierQuerySchema>;
