-- Migration: 20240101000007_create_inventory.sql
-- Description: Create inventory_movements audit log table

CREATE TABLE IF NOT EXISTS public.inventory_movements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE RESTRICT,
    product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
    movement_type movement_type NOT NULL,
    quantity_change NUMERIC(10,3) NOT NULL,
    stock_before NUMERIC(10,3) NOT NULL CHECK (stock_before >= 0),
    stock_after NUMERIC(10,3) NOT NULL CHECK (stock_after >= 0),
    reference_id UUID,
    performed_by UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE RESTRICT,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Performance indices for AI training & audit queries
CREATE INDEX IF NOT EXISTS idx_inv_movements_store_product ON public.inventory_movements(store_id, product_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_inv_movements_type ON public.inventory_movements(movement_type, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_inv_movements_created_at ON public.inventory_movements(created_at DESC);

COMMENT ON TABLE public.inventory_movements IS 'Registro inmutable de auditoría de cada entrada/salida de inventario. Alimenta el motor de IA.';
