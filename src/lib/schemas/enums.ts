import { z } from "zod";

/**
 * Roles de usuario del sistema
 * - owner: dueño/administrador con acceso total y financiero
 * - cashier: cajero con permisos de venta, consulta de stock y alertas
 */
export const UserRoleEnum = z.enum(["owner", "cashier"]);
export type UserRole = z.infer<typeof UserRoleEnum>;

/**
 * Unidades de medida de productos
 */
export const ProductUnitEnum = z.enum([
  "unit",     // Unidad
  "kg",       // Kilogramos
  "liter",    // Litros
  "pack",     // Paquete
  "dozen",    // Docena
]);
export type ProductUnit = z.infer<typeof ProductUnitEnum>;

/**
 * Medios de pago aceptados
 */
export const PaymentMethodEnum = z.enum([
  "cash",     // Efectivo
  "card",     // Tarjeta de débito/crédito
  "transfer", // Transferencia bancaria / billetera digital (Yape/Plin)
  "other",    // Otro
]);
export type PaymentMethod = z.infer<typeof PaymentMethodEnum>;

/**
 * Tipos de movimientos de inventario (auditoría)
 */
export const MovementTypeEnum = z.enum([
  "sale",         // Descuento por venta (automático por trigger)
  "restock",      // Entrada por compra o reabastecimiento
  "adjustment",   // Ajuste manual de inventario (con justificación)
  "expiry_waste", // Salida por vencimiento o merma
]);
export type MovementType = z.infer<typeof MovementTypeEnum>;

/**
 * Tipos de alertas predictivas generadas por IA
 */
export const AlertTypeEnum = z.enum([
  "stockout_risk", // Riesgo inminente de quiebre de stock
  "expiry_risk",   // Riesgo de vencimiento por baja rotación
  "overstock",     // Sobrestock acumulado inmovilizando capital
]);
export type AlertType = z.infer<typeof AlertTypeEnum>;
