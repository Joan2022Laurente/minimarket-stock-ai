# Diagrama Entidad-Relación — Sistema "El Buen Vecino"

> **Versión:** 1.0.0 (Producción / Supabase PostgreSQL)  
> **Patrón:** Multi-tenant preparado (columna `store_id` en todas las entidades), auditoría inmutable, soft-delete e integridad transaccional atómica.

---

## 1. Diagrama Visual (Mermaid)

```mermaid
erDiagram
    STORES ||--o{ USER_PROFILES : "emplea"
    STORES ||--o{ CATEGORIES : "organiza"
    STORES ||--o{ SUPPLIERS : "comercializa con"
    STORES ||--o{ PRODUCTS : "almacena"
    STORES ||--o{ SALES : "registra"
    STORES ||--o{ INVENTORY_MOVEMENTS : "audita"
    STORES ||--o{ PREDICTION_ALERTS : "genera"

    USER_PROFILES ||--o{ SALES : "emite (como cajero)"
    USER_PROFILES ||--o{ INVENTORY_MOVEMENTS : "ejecuta movimiento"
    USER_PROFILES ||--o{ PREDICTION_ALERTS : "atiende / resuelve"

    CATEGORIES ||--o{ PRODUCTS : "clasifica"
    SUPPLIERS ||--o{ PRODUCTS : "provee"

    PRODUCTS ||--o{ SALE_ITEMS : "incluido en"
    PRODUCTS ||--o{ INVENTORY_MOVEMENTS : "sufre variacion"
    PRODUCTS ||--o{ PREDICTION_ALERTS : "evaluado por IA"

    SALES ||--|{ SALE_ITEMS : "contiene lineas"
    SALES ||--o{ INVENTORY_MOVEMENTS : "genera trazabilidad"

    STORES {
        UUID id PK
        VARCHAR name
        TEXT address
        VARCHAR phone
        BOOLEAN is_active
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    USER_PROFILES {
        UUID id PK "FK auth.users"
        UUID store_id FK
        user_role role "owner | cashier"
        VARCHAR full_name
        BOOLEAN is_active
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    CATEGORIES {
        UUID id PK
        UUID store_id FK
        VARCHAR name
        TEXT description
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    SUPPLIERS {
        UUID id PK
        UUID store_id FK
        VARCHAR name
        VARCHAR contact_name
        VARCHAR phone
        VARCHAR email
        TEXT address
        BOOLEAN is_active
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    PRODUCTS {
        UUID id PK
        UUID store_id FK
        VARCHAR sku "UNIQUE per store"
        VARCHAR name
        TEXT description
        UUID category_id FK
        UUID supplier_id FK
        product_unit unit "unit | kg | liter | pack | dozen"
        NUMERIC price "CHECK > 0"
        NUMERIC cost_price "Solo visible para Owner"
        NUMERIC stock_quantity "CHECK >= 0"
        NUMERIC min_stock_threshold "CHECK >= 0"
        BOOLEAN is_perishable
        DATE expiry_date
        BOOLEAN is_active
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    SALES {
        UUID id PK
        UUID store_id FK
        UUID cashier_id FK
        NUMERIC total_amount "Recalculado por trigger"
        payment_method payment_method "cash | card | transfer | other"
        TEXT notes
        TIMESTAMPTZ created_at
    }

    SALE_ITEMS {
        UUID id PK
        UUID sale_id FK "ON DELETE CASCADE"
        UUID product_id FK
        NUMERIC quantity "CHECK > 0"
        NUMERIC unit_price "Snapshot inmutable"
        NUMERIC subtotal "GENERATED ALWAYS AS (quantity * unit_price)"
        TIMESTAMPTZ created_at
    }

    INVENTORY_MOVEMENTS {
        UUID id PK
        UUID store_id FK
        UUID product_id FK
        movement_type movement_type "sale | restock | adjustment | expiry_waste"
        NUMERIC quantity_change "+ o - segun tipo"
        NUMERIC stock_before "Snapshot antes"
        NUMERIC stock_after "Snapshot despues"
        UUID reference_id "FK a sale_id si aplica"
        UUID performed_by FK
        TEXT notes
        TIMESTAMPTZ created_at
    }

    PREDICTION_ALERTS {
        UUID id PK
        UUID store_id FK
        UUID product_id FK
        alert_type alert_type "stockout_risk | expiry_risk | overstock"
        DATE estimated_stockout_date
        INT days_until_stockout
        NUMERIC confidence_score "0.00 a 1.00"
        TEXT ai_reasoning
        TEXT recommended_action
        BOOLEAN is_resolved
        TIMESTAMPTZ resolved_at
        UUID resolved_by FK
        TIMESTAMPTZ generated_at
    }
```

---

## 2. Decisiones Relacionales Clave

1. **Inmutabilidad de Ventas e Historial:**
   - La tabla `sales` no posee columna `updated_at`. Una venta registrada es un evento contable inmutable.
   - La tabla `sale_items` almacena `unit_price` como snapshot numérico al instante de la transacción para proteger el historial financiero frente a futuros incrementos de precio de los productos.

2. **Garantía Transaccional y Atomicidad (Trigger PostgreSQL):**
   - Al insertar en `sale_items`, se dispara `trg_sale_items_deduct_stock` con `SELECT ... FOR UPDATE` sobre la fila del producto en `products`. Esto previene condiciones de carrera cuando múltiples cajeros registran ventas del mismo producto simultáneamente.
   - El mismo trigger inserta la traza en `inventory_movements` con el `stock_before` y `stock_after` exactos.

3. **Auditoría e Insumo para IA:**
   - `inventory_movements` registra toda entrada o salida (`sale`, `restock`, `adjustment`, `expiry_waste`). Este histórico es consultado por el backend para calcular la velocidad de rotación diaria (`avgDailySales`) y alimentar el prompt de OpenRouter.

4. **Multi-Tienda Preparado (`store_id`):**
   - Cada tabla operativa contiene `store_id UUID NOT NULL REFERENCES stores(id)`. Esto permite agregar nuevas sucursales en el futuro sin modificar la arquitectura relacional.
