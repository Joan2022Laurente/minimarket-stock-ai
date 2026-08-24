# ADR-004: Estrategia de Soft-Delete en Catálogo y Proveedores

## Estado
Aprobado

## Contexto
En un entorno de minimarket, los productos pueden ser descontinuados y los proveedores cambiados con frecuencia. Si se utiliza eliminación física (`DELETE FROM products`), se generarían violaciones de clave foránea o datos huérfanos en `sale_items` e `inventory_movements`, rompiendo los reportes contables de años anteriores.

## Decisión
Se implementa Soft-Delete mediante la columna `is_active BOOLEAN NOT NULL DEFAULT TRUE` en las tablas `products` y `suppliers`. Los endpoints `DELETE` ejecutan un `UPDATE ... SET is_active = FALSE`.

Los listados para cajeros y consultas por defecto filtran automáticamente `is_active = TRUE`, mientras que el histórico de ventas mantiene intactas sus referencias relacionales.

## Consecuencias
- **Positivas:** Integridad referencial y contable histórica 100% preservada; posibilidad de reactivar un producto previamente descontinuado sin perder su SKU ni estadísticas.
- **Negativas:** Los índices únicos de SKU y nombre deben considerar el estado o manejarse a nivel de tienda.
