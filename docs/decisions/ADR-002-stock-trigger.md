# ADR-002: Descuento Atómico de Stock mediante Triggers PostgreSQL

## Estado
Aprobado

## Contexto
El sistema cuenta con 2 cajeros que pueden registrar ventas de forma concurrente desde terminales distintas. Si dos clientes intentan comprar la última unidad de un producto al mismo tiempo, una verificación de stock realizada únicamente a nivel de aplicación (Next.js) es propensa a condiciones de carrera (Race Conditions / Time-of-check to time-of-use), lo que resultaría en stock negativo y ventas no surtibles.

## Decisión
Se delega la verificación y descuento de stock a una función trigger en PostgreSQL (`fn_deduct_stock_on_sale`) ejecutada `AFTER INSERT ON sale_items`. La función realiza un bloqueo pesimista de fila (`SELECT ... FOR UPDATE`) sobre la fila del producto antes de descontar la cantidad.

Si `stock_quantity < NEW.quantity`, la base de datos genera una excepción con código `23514` (`check_violation`), provocando el rollback automático de la transacción.

Adicionalmente, el trigger inserta la traza de auditoría en `inventory_movements` de forma indivisible.

## Consecuencias
- **Positivas:** Atomicidad, Consistencia, Aislamiento y Durabilidad (ACID) 100% garantizadas por PostgreSQL; imposibilidad de inventario negativo; reducción del tráfico de red entre la API y la BD.
- **Negativas:** La lógica de descuento de stock reside en la base de datos (controlada por migraciones versionadas en el repositorio).
