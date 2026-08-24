-- Migration: 20240101000009_create_triggers.sql
-- Description: Implement atomic stock deduction trigger with row locking (SELECT ... FOR UPDATE), sale total calculation, and updated_at triggers

-- 1. Helper function for updated_at timestamps
CREATE OR REPLACE FUNCTION public.fn_set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply updated_at triggers to all relevant tables
DROP TRIGGER IF EXISTS trg_stores_updated_at ON public.stores;
CREATE TRIGGER trg_stores_updated_at BEFORE UPDATE ON public.stores
    FOR EACH ROW EXECUTE FUNCTION public.fn_set_updated_at();

DROP TRIGGER IF EXISTS trg_user_profiles_updated_at ON public.user_profiles;
CREATE TRIGGER trg_user_profiles_updated_at BEFORE UPDATE ON public.user_profiles
    FOR EACH ROW EXECUTE FUNCTION public.fn_set_updated_at();

DROP TRIGGER IF EXISTS trg_categories_updated_at ON public.categories;
CREATE TRIGGER trg_categories_updated_at BEFORE UPDATE ON public.categories
    FOR EACH ROW EXECUTE FUNCTION public.fn_set_updated_at();

DROP TRIGGER IF EXISTS trg_suppliers_updated_at ON public.suppliers;
CREATE TRIGGER trg_suppliers_updated_at BEFORE UPDATE ON public.suppliers
    FOR EACH ROW EXECUTE FUNCTION public.fn_set_updated_at();

DROP TRIGGER IF EXISTS trg_products_updated_at ON public.products;
CREATE TRIGGER trg_products_updated_at BEFORE UPDATE ON public.products
    FOR EACH ROW EXECUTE FUNCTION public.fn_set_updated_at();

-- 2. Atomic Stock Deduction Trigger Function
CREATE OR REPLACE FUNCTION public.fn_deduct_stock_on_sale()
RETURNS TRIGGER AS $$
DECLARE
    v_current_stock NUMERIC(10,3);
    v_store_id UUID;
    v_cashier_id UUID;
BEGIN
    -- Get store and cashier from parent sale
    SELECT store_id, cashier_id INTO v_store_id, v_cashier_id
    FROM public.sales
    WHERE id = NEW.sale_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Venta % no encontrada', NEW.sale_id;
    END IF;

    -- Row level lock on product to prevent race condition between concurrent cashiers
    SELECT stock_quantity INTO v_current_stock
    FROM public.products
    WHERE id = NEW.product_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Producto % no encontrado', NEW.product_id;
    END IF;

    -- Validate stock availability
    IF v_current_stock < NEW.quantity THEN
        RAISE EXCEPTION 'Stock insuficiente para el producto (Disponible: %, Solicitado: %)', v_current_stock, NEW.quantity
            USING ERRCODE = '23514'; -- check_violation
    END IF;

    -- Atomically deduct stock
    UPDATE public.products
    SET stock_quantity = v_current_stock - NEW.quantity,
        updated_at = now()
    WHERE id = NEW.product_id;

    -- Automatically log audit inventory movement
    INSERT INTO public.inventory_movements (
        store_id,
        product_id,
        movement_type,
        quantity_change,
        stock_before,
        stock_after,
        reference_id,
        performed_by,
        notes,
        created_at
    ) VALUES (
        v_store_id,
        NEW.product_id,
        'sale',
        -NEW.quantity,
        v_current_stock,
        v_current_stock - NEW.quantity,
        NEW.sale_id,
        v_cashier_id,
        'Descuento automático por venta #' || NEW.sale_id,
        now()
    );

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_sale_items_deduct_stock ON public.sale_items;
CREATE TRIGGER trg_sale_items_deduct_stock
    AFTER INSERT ON public.sale_items
    FOR EACH ROW EXECUTE FUNCTION public.fn_deduct_stock_on_sale();

-- 3. Sale Total Calculation Trigger Function
CREATE OR REPLACE FUNCTION public.fn_update_sale_total()
RETURNS TRIGGER AS $$
DECLARE
    v_sale_id UUID;
    v_total NUMERIC(10,2);
BEGIN
    IF TG_OP = 'DELETE' THEN
        v_sale_id = OLD.sale_id;
    ELSE
        v_sale_id = NEW.sale_id;
    END IF;

    SELECT COALESCE(SUM(subtotal), 0) INTO v_total
    FROM public.sale_items
    WHERE sale_id = v_sale_id;

    UPDATE public.sales
    SET total_amount = v_total
    WHERE id = v_sale_id;

    RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_sale_items_update_total ON public.sale_items;
CREATE TRIGGER trg_sale_items_update_total
    AFTER INSERT OR UPDATE OR DELETE ON public.sale_items
    FOR EACH ROW EXECUTE FUNCTION public.fn_update_sale_total();
