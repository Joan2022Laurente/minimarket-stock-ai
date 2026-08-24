-- Migration: 20240101000011_seed_initial_data.sql
-- Description: Seed baseline store, categories, suppliers and realistic starter products for 'El Buen Vecino'

-- 1. Insert Default Store (Fixed UUID for deterministic dev/staging environments)
INSERT INTO public.stores (id, name, address, phone, is_active)
VALUES (
    '00000000-0000-0000-0000-000000000001',
    'Minimarket El Buen Vecino',
    'Av. Los Cipreses 450, Lima',
    '+51 987654321',
    TRUE
)
ON CONFLICT (id) DO NOTHING;

-- 2. Insert Categories
INSERT INTO public.categories (id, store_id, name, description)
VALUES 
    ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', 'Lácteos y Huevos', 'Leche fresca, quesos, mantequilla, yogur y huevos de mesa'),
    ('10000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001', 'Panadería', 'Pan del día, panes de molde, tostadas y bollería artesanal'),
    ('10000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000001', 'Abarrotes y Granos', 'Arroz, azúcar, fideos, aceites, legumbres y conservas'),
    ('10000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000001', 'Bebidas y Aguas', 'Gaseosas, jugos, aguas minerales y bebidas energizantes'),
    ('10000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000001', 'Limpieza del Hogar', 'Detergentes, lejía, jabones y papel higiénico'),
    ('10000000-0000-0000-0000-000000000006', '00000000-0000-0000-0000-000000000001', 'Snacks y Dulces', 'Galletas, chocolates, piqueos y golosinas')
ON CONFLICT (id) DO NOTHING;

-- 3. Insert Suppliers
INSERT INTO public.suppliers (id, store_id, name, contact_name, phone, email, address, is_active)
VALUES
    ('20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', 'Distribuidora Láctea Gloria S.A.', 'Carlos Mendoza', '+51 912345678', 'ventas@gloria-dist.pe', 'Av. Industrial 120, Lima', TRUE),
    ('20000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001', 'Panificadora San José', 'María Rojas', '+51 923456789', 'pedidos@sanjosepan.pe', 'Jr. Las Flores 304, Lima', TRUE),
    ('20000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000001', 'Distribuidora Alicorp Mayorista', 'Roberto Silva', '+51 934567890', 'contacto@alicorp-dist.pe', 'Av. Argentina 4000, Callao', TRUE),
    ('20000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000001', 'Embotelladora Lindley & Bebidas', 'Ana Vargas', '+51 945678901', 'atencion@lindley-dist.pe', 'Av. Colonial 1500, Lima', TRUE)
ON CONFLICT (id) DO NOTHING;

-- 4. Insert Seed Products
INSERT INTO public.products (
    id, store_id, sku, name, description, category_id, supplier_id, unit, price, cost_price, stock_quantity, min_stock_threshold, is_perishable, expiry_date, is_active
) VALUES
    -- Alta rotación y perecibles (leche, pan, huevos)
    ('30000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', 'SKU-LEC-001', 'Leche Evaporada Gloria Azul 400g', 'Lata clásica de leche evaporada entera', '10000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 'unit', 4.50, 3.60, 4.000, 15.000, TRUE, '2026-11-30', TRUE),
    ('30000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001', 'SKU-PAN-001', 'Pan Francés del Día (Bolsa x 10)', 'Pan crujiente horneado en la mañana', '10000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000002', 'pack', 3.00, 2.00, 2.000, 10.000, TRUE, '2026-08-26', TRUE),
    ('30000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000001', 'SKU-HUE-001', 'Huevos Pardos de Mesa x Kg', 'Huevos frescos de granja', '10000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 'kg', 8.50, 6.80, 18.500, 8.000, TRUE, '2026-09-15', TRUE),
    ('30000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000001', 'SKU-YOG-001', 'Yogur Fresa Gloria 1L', 'Yogur bebible sabor fresa con probióticos', '10000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 'liter', 6.80, 5.20, 7.000, 6.000, TRUE, '2026-09-08', TRUE),
    
    -- Abarrotes básicos
    ('30000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000001', 'SKU-ARR-001', 'Arroz Extra Costeño 1kg', 'Arroz seleccionado grano largo superior', '10000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000003', 'kg', 4.80, 3.90, 45.000, 12.000, FALSE, NULL, TRUE),
    ('30000000-0000-0000-0000-000000000006', '00000000-0000-0000-0000-000000000001', 'SKU-ACE-001', 'Aceite Vegetal Primor Premium 900ml', 'Aceite 100% puro de soya y girasol', '10000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000003', 'unit', 9.20, 7.50, 22.000, 8.000, FALSE, NULL, TRUE),
    ('30000000-0000-0000-0000-000000000007', '00000000-0000-0000-0000-000000000001', 'SKU-AZU-001', 'Azúcar Rubia Cartavio 1kg', 'Azúcar doméstica de caña', '10000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000003', 'kg', 4.20, 3.40, 30.000, 10.000, FALSE, NULL, TRUE),
    ('30000000-0000-0000-0000-000000000008', '00000000-0000-0000-0000-000000000001', 'SKU-FID-001', 'Fideos Spaghetti Don Vittorio 500g', 'Pasta de sémola de trigo duro', '10000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000003', 'unit', 3.20, 2.40, 35.000, 10.000, FALSE, NULL, TRUE),

    -- Bebidas
    ('30000000-0000-0000-0000-000000000009', '00000000-0000-0000-0000-000000000001', 'SKU-GAS-001', 'Inca Kola No Retornable 1.5L', 'Gaseosa sabor nacional dorada', '10000000-0000-0000-0000-000000000004', '20000000-0000-0000-0000-000000000004', 'unit', 6.50, 5.00, 18.000, 8.000, FALSE, '2027-01-10', TRUE),
    ('30000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-000000000001', 'SKU-AGU-001', 'Agua Mineral San Mateo Sin Gas 600ml', 'Agua mineral manantial', '10000000-0000-0000-0000-000000000004', '20000000-0000-0000-0000-000000000004', 'unit', 2.20, 1.40, 40.000, 12.000, FALSE, '2027-06-30', TRUE)
ON CONFLICT (id) DO NOTHING;
