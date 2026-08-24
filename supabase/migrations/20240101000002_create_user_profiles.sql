-- Migration: 20240101000002_create_user_profiles.sql
-- Description: Create user_profiles table extending Supabase auth.users with role and store assignment

CREATE TABLE IF NOT EXISTS public.user_profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE RESTRICT,
    role user_role NOT NULL DEFAULT 'cashier',
    full_name VARCHAR(150) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes for quick lookups
CREATE INDEX IF NOT EXISTS idx_user_profiles_store_id ON public.user_profiles(store_id);
CREATE INDEX IF NOT EXISTS idx_user_profiles_role ON public.user_profiles(role);
CREATE INDEX IF NOT EXISTS idx_user_profiles_is_active ON public.user_profiles(is_active);

COMMENT ON TABLE public.user_profiles IS 'Perfiles de usuario extendidos de auth.users, con rol y tienda asignada.';
