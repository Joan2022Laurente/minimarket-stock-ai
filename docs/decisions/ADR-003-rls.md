# ADR-003: Seguridad Basada en Roles con Row Level Security (RLS) en Supabase

## Estado
Aprobado

## Contexto
El sistema tiene dos perfiles de usuario con privilegios claramente diferenciados:
1. **Dueño (Owner):** Administra el catálogo, proveedores, precios de costo, márgenes de ganancia, histórico completo de ventas, auditoría y alertas de IA.
2. **Cajero (Cashier):** Consulta precios y stock para facturar, registra ventas de su turno y consulta alertas operativas. No debe tener visibilidad sobre costos ni reportes financieros globales.

## Decisión
Se implementa Row Level Security (RLS) en todas las tablas de PostgreSQL, apoyado en las funciones `auth.uid()` de Supabase y `fn_auth_user_role()`.

Para proteger el campo `cost_price` en `products`, se define una vista segura `products_cashier_view` que omite dicha columna, y los endpoints de la API filtran condicionalmente la proyección de datos en base al rol autenticado.

## Consecuencias
- **Positivas:** Seguridad en profundidad (Defense in Depth). Incluso si un endpoint tuviera un bug de autorización en la capa TypeScript, la base de datos rechaza la consulta no autorizada.
- **Negativas:** Requiere mantener sincronizadas las políticas RLS y las funciones de base de datos en las migraciones.
