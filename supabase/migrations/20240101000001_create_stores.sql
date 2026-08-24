-- Migration: 20240101000001_create_stores.sql
-- Description: Create stores table for multi-store support from Day 0

CREATE TABLE IF NOT EXISTS public.stores (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    address TEXT,
    phone VARCHAR(20),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Index for active stores
CREATE INDEX IF NOT EXISTS idx_stores_is_active ON public.stores(is_active);

COMMENT ON TABLE public.stores IS 'Sucursales o tiendas del minimarket. Soporta multi-tienda desde el día 0.';
