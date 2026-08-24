-- Migration: 20240101000003_create_categories.sql
-- Description: Create categories table for product classification

CREATE TABLE IF NOT EXISTS public.categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
    name VARCHAR(80) NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_categories_store_name UNIQUE (store_id, name)
);

CREATE INDEX IF NOT EXISTS idx_categories_store_id ON public.categories(store_id);

COMMENT ON TABLE public.categories IS 'Categorías de productos por tienda (ej. Lácteos, Panadería, Abarrotes).';
