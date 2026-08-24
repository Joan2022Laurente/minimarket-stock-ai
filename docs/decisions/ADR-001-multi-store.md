# ADR-001: Modelo de Datos Multi-Tienda desde el Día 0

## Estado
Aprobado

## Contexto
El sistema se implementa inicialmente para un único local del minimarket "El Buen Vecino". Sin embargo, el negocio prevé la apertura de una segunda sucursal a mediano plazo. Si el modelo relacional no incluye partición por tienda desde el inicio, la migración futura requeriría alterar todas las tablas, vistas, índices y políticas de seguridad, lo cual representaría un refactor de alto riesgo con tiempos de inactividad.

## Decisión
Se decide incorporar la columna `store_id UUID NOT NULL REFERENCES public.stores(id)` en todas las entidades operativas (`user_profiles`, `categories`, `suppliers`, `products`, `sales`, `inventory_movements`, `prediction_alerts`).

Para la operación inicial, se crea un registro de tienda predeterminado (`id = '00000000-0000-0000-0000-000000000001'`).

## Consecuencias
- **Positivas:** Escalabilidad horizontal a múltiples tiendas sin cambios estructurales en la base de datos; aislamiento de datos garantizado mediante RLS a nivel de base de datos.
- **Negativas:** Todas las consultas deben incluir el filtro `store_id` (resuelto automáticamente por las políticas de RLS y helpers de autenticación).
