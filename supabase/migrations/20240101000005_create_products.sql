-- Migration: 20240101000005_create_products.sql
-- Description: Create products table with pricing, stock thresholds, perishability and indices

CREATE TABLE IF NOT EXISTS public.products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
    sku VARCHAR(50) NOT NULL,
    name VARCHAR(200) NOT NULL,
    description TEXT,
    category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
    supplier_id UUID REFERENCES public.suppliers(id) ON DELETE SET NULL,
    unit product_unit NOT NULL DEFAULT 'unit',
    price NUMERIC(10,2) NOT NULL CHECK (price > 0),
    cost_price NUMERIC(10,2) CHECK (cost_price IS NULL OR cost_price > 0),
    stock_quantity NUMERIC(10,3) NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
    min_stock_threshold NUMERIC(10,3) NOT NULL DEFAULT 0 CHECK (min_stock_threshold >= 0),
    is_perishable BOOLEAN NOT NULL DEFAULT FALSE,
    expiry_date DATE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_products_store_sku UNIQUE (store_id, sku)
);

-- Performance indices
CREATE INDEX IF NOT EXISTS idx_products_store_id ON public.products(store_id);
CREATE INDEX IF NOT EXISTS idx_products_category_id ON public.products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_supplier_id ON public.products(supplier_id);
CREATE INDEX IF NOT EXISTS idx_products_sku ON public.products(sku);
CREATE INDEX IF NOT EXISTS idx_products_is_active ON public.products(is_active);
-- Compound index for low-stock real-time query (< 100ms)
CREATE INDEX IF NOT EXISTS idx_products_low_stock ON public.products(store_id, stock_quantity, min_stock_threshold) WHERE is_active = TRUE;
-- Index for perishable expiry query
CREATE INDEX IF NOT EXISTS idx_products_expiry ON public.products(store_id, expiry_date) WHERE is_perishable = TRUE AND is_active = TRUE;

COMMENT ON TABLE public.products IS 'Catálogo de productos con control de stock, umbrales y trazabilidad de perecibles.';
