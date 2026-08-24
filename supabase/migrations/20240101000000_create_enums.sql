-- Migration: 20240101000000_create_enums.sql
-- Description: Create enum types for roles, product units, payment methods, inventory movement types, and alert types

DO $$ BEGIN
    CREATE TYPE user_role AS ENUM ('owner', 'cashier');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE product_unit AS ENUM ('unit', 'kg', 'liter', 'pack', 'dozen');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE payment_method AS ENUM ('cash', 'card', 'transfer', 'other');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE movement_type AS ENUM ('sale', 'restock', 'adjustment', 'expiry_waste');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE alert_type AS ENUM ('stockout_risk', 'expiry_risk', 'overstock');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;
