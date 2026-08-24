-- Migration: 20240101000010_create_rls_policies.sql
-- Description: Enable Row Level Security (RLS) and define role-based policies for owner and cashier

-- 1. Helper functions to extract store_id and role from authenticated user
CREATE OR REPLACE FUNCTION public.fn_auth_user_store_id()
RETURNS UUID AS $$
    SELECT store_id FROM public.user_profiles WHERE id = auth.uid() AND is_active = TRUE;
$$ LANGUAGE sql STABLE SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.fn_auth_user_role()
RETURNS user_role AS $$
    SELECT role FROM public.user_profiles WHERE id = auth.uid() AND is_active = TRUE;
$$ LANGUAGE sql STABLE SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.fn_is_owner()
RETURNS BOOLEAN AS $$
    SELECT COALESCE(public.fn_auth_user_role() = 'owner', FALSE);
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- 2. Enable RLS on all tables
ALTER TABLE public.stores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sale_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prediction_alerts ENABLE ROW LEVEL SECURITY;

-- =========================================================================
-- STORES POLICIES
-- =========================================================================
CREATE POLICY "Users can view their assigned store"
    ON public.stores FOR SELECT
    TO authenticated
    USING (id = public.fn_auth_user_store_id());

CREATE POLICY "Owners can update their store"
    ON public.stores FOR UPDATE
    TO authenticated
    USING (id = public.fn_auth_user_store_id() AND public.fn_is_owner())
    WITH CHECK (id = public.fn_auth_user_store_id() AND public.fn_is_owner());

-- =========================================================================
-- USER PROFILES POLICIES
-- =========================================================================
CREATE POLICY "Users can view profile in their store"
    ON public.user_profiles FOR SELECT
    TO authenticated
    USING (
        id = auth.uid() 
        OR (store_id = public.fn_auth_user_store_id() AND public.fn_is_owner())
    );

CREATE POLICY "Owners can create profiles in their store"
    ON public.user_profiles FOR INSERT
    TO authenticated
    WITH CHECK (store_id = public.fn_auth_user_store_id() AND public.fn_is_owner());

CREATE POLICY "Owners can update profiles in their store"
    ON public.user_profiles FOR UPDATE
    TO authenticated
    USING (store_id = public.fn_auth_user_store_id() AND public.fn_is_owner());

-- =========================================================================
-- CATEGORIES POLICIES
-- =========================================================================
CREATE POLICY "All authenticated users can view categories of their store"
    ON public.categories FOR SELECT
    TO authenticated
    USING (store_id = public.fn_auth_user_store_id());

CREATE POLICY "Owners can insert categories"
    ON public.categories FOR INSERT
    TO authenticated
    WITH CHECK (store_id = public.fn_auth_user_store_id() AND public.fn_is_owner());

CREATE POLICY "Owners can update categories"
    ON public.categories FOR UPDATE
    TO authenticated
    USING (store_id = public.fn_auth_user_store_id() AND public.fn_is_owner());

CREATE POLICY "Owners can delete categories"
    ON public.categories FOR DELETE
    TO authenticated
    USING (store_id = public.fn_auth_user_store_id() AND public.fn_is_owner());

-- =========================================================================
-- SUPPLIERS POLICIES
-- =========================================================================
CREATE POLICY "All authenticated users can view suppliers"
    ON public.suppliers FOR SELECT
    TO authenticated
    USING (store_id = public.fn_auth_user_store_id());

CREATE POLICY "Owners can insert suppliers"
    ON public.suppliers FOR INSERT
    TO authenticated
    WITH CHECK (store_id = public.fn_auth_user_store_id() AND public.fn_is_owner());

CREATE POLICY "Owners can update suppliers"
    ON public.suppliers FOR UPDATE
    TO authenticated
    USING (store_id = public.fn_auth_user_store_id() AND public.fn_is_owner());

CREATE POLICY "Owners can delete suppliers"
    ON public.suppliers FOR DELETE
    TO authenticated
    USING (store_id = public.fn_auth_user_store_id() AND public.fn_is_owner());

-- =========================================================================
-- PRODUCTS POLICIES
-- =========================================================================
CREATE POLICY "Authenticated users can view products of their store"
    ON public.products FOR SELECT
    TO authenticated
    USING (store_id = public.fn_auth_user_store_id());

CREATE POLICY "Owners can insert products"
    ON public.products FOR INSERT
    TO authenticated
    WITH CHECK (store_id = public.fn_auth_user_store_id() AND public.fn_is_owner());

CREATE POLICY "Owners can update products"
    ON public.products FOR UPDATE
    TO authenticated
    USING (store_id = public.fn_auth_user_store_id() AND public.fn_is_owner());

-- =========================================================================
-- SALES POLICIES
-- =========================================================================
CREATE POLICY "Cashiers view their own sales; Owners view all store sales"
    ON public.sales FOR SELECT
    TO authenticated
    USING (
        store_id = public.fn_auth_user_store_id()
        AND (public.fn_is_owner() OR cashier_id = auth.uid())
    );

CREATE POLICY "Cashiers and Owners can insert sales"
    ON public.sales FOR INSERT
    TO authenticated
    WITH CHECK (
        store_id = public.fn_auth_user_store_id()
        AND cashier_id = auth.uid()
    );

-- =========================================================================
-- SALE ITEMS POLICIES
-- =========================================================================
CREATE POLICY "Users can view sale items of accessible sales"
    ON public.sale_items FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.sales s
            WHERE s.id = sale_items.sale_id
            AND s.store_id = public.fn_auth_user_store_id()
            AND (public.fn_is_owner() OR s.cashier_id = auth.uid())
        )
    );

CREATE POLICY "Authenticated users can insert sale items for their sales"
    ON public.sale_items FOR INSERT
    TO authenticated
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.sales s
            WHERE s.id = sale_items.sale_id
            AND s.store_id = public.fn_auth_user_store_id()
            AND s.cashier_id = auth.uid()
        )
    );

-- =========================================================================
-- INVENTORY MOVEMENTS POLICIES
-- =========================================================================
CREATE POLICY "Owners can view all inventory movements in store"
    ON public.inventory_movements FOR SELECT
    TO authenticated
    USING (store_id = public.fn_auth_user_store_id() AND public.fn_is_owner());

CREATE POLICY "System/Users can insert inventory movements"
    ON public.inventory_movements FOR INSERT
    TO authenticated
    WITH CHECK (
        store_id = public.fn_auth_user_store_id()
        AND performed_by = auth.uid()
    );

-- =========================================================================
-- PREDICTION ALERTS POLICIES
-- =========================================================================
CREATE POLICY "All authenticated users can view prediction alerts"
    ON public.prediction_alerts FOR SELECT
    TO authenticated
    USING (store_id = public.fn_auth_user_store_id());

CREATE POLICY "Owners can manage prediction alerts"
    ON public.prediction_alerts FOR ALL
    TO authenticated
    USING (store_id = public.fn_auth_user_store_id() AND public.fn_is_owner())
    WITH CHECK (store_id = public.fn_auth_user_store_id() AND public.fn_is_owner());

-- =========================================================================
-- SECURE VIEW FOR CASHIERS (Hides cost_price)
-- =========================================================================
CREATE OR REPLACE VIEW public.products_cashier_view AS
SELECT
    id,
    store_id,
    sku,
    name,
    description,
    category_id,
    supplier_id,
    unit,
    price,
    stock_quantity,
    min_stock_threshold,
    is_perishable,
    expiry_date,
    is_active,
    created_at,
    updated_at
FROM public.products
WHERE is_active = TRUE;
