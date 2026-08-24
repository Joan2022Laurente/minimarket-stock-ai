import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getAuthenticatedUser, validateRole } from "@/lib/utils/auth-helpers";
import { ProductQuerySchema, CreateProductSchema } from "@/lib/schemas/products";
import { successResponse, handleApiError, errorResponse } from "@/lib/utils/api-response";

export async function GET(req: NextRequest) {
  try {
    const { user, errorResponse: authErr } = await getAuthenticatedUser(req);
    if (authErr || !user) return authErr;

    const url = new URL(req.url);
    const queryParams = Object.fromEntries(url.searchParams.entries());
    const filters = ProductQuerySchema.parse(queryParams);

    const { page, limit, search, categoryId, supplierId, isPerishable, isActive, belowThreshold, sortBy, sortOrder } = filters;
    const offset = (page - 1) * limit;

    // Si es cajero, no devolvemos cost_price (respetando seguridad financiera)
    const isOwner = user.role === "owner";
    const selectFields = isOwner
      ? `*, category:categories(id, name), supplier:suppliers(id, name)`
      : `id, store_id, sku, name, description, category_id, supplier_id, unit, price, stock_quantity, min_stock_threshold, is_perishable, expiry_date, is_active, created_at, updated_at, category:categories(id, name), supplier:suppliers(id, name)`;

    let query = supabaseAdmin
      .from("products")
      .select(selectFields, { count: "exact" })
      .eq("store_id", user.storeId);

    if (isActive !== undefined) {
      query = query.eq("is_active", isActive);
    } else {
      query = query.eq("is_active", true);
    }

    if (search) {
      query = query.or(`name.ilike.%${search}%,sku.ilike.%${search}%`);
    }

    if (categoryId) {
      query = query.eq("category_id", categoryId);
    }

    if (supplierId) {
      query = query.eq("supplier_id", supplierId);
    }

    if (isPerishable !== undefined) {
      query = query.eq("is_perishable", isPerishable);
    }

    if (belowThreshold) {
      // Filtrar productos donde stock_quantity <= min_stock_threshold
      // En Supabase/PostgREST usamos filtro por columna o rpc
      query = query.lte("stock_quantity", "min_stock_threshold");
    }

    const sortColumn = sortBy || "created_at";
    query = query.order(sortColumn, { ascending: sortOrder === "asc" });
    query = query.range(offset, offset + limit - 1);

    const { data, count, error } = await query;
    if (error) throw error;

    const formattedData = (data || []).map((p: any) => ({
      id: p.id,
      storeId: p.store_id,
      sku: p.sku,
      name: p.name,
      description: p.description,
      categoryId: p.category_id,
      category: p.category ? { id: p.category.id, name: p.category.name } : null,
      supplierId: p.supplier_id,
      supplier: p.supplier ? { id: p.supplier.id, name: p.supplier.name } : null,
      unit: p.unit,
      price: Number(p.price),
      ...(isOwner ? { costPrice: p.cost_price ? Number(p.cost_price) : null } : {}),
      stockQuantity: Number(p.stock_quantity),
      minStockThreshold: Number(p.min_stock_threshold),
      isPerishable: p.is_perishable,
      expiryDate: p.expiry_date,
      isActive: p.is_active,
      createdAt: p.created_at,
      updatedAt: p.updated_at,
    }));

    const total = count || 0;
    const totalPages = Math.ceil(total / limit);

    return successResponse(formattedData, {
      pagination: {
        total,
        page,
        limit,
        totalPages,
        hasMore: page < totalPages,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const { user, errorResponse: authErr } = await getAuthenticatedUser(req);
    if (authErr || !user) return authErr;

    // Solo el dueño puede crear productos
    const { allowed, errorResponse: roleErr } = validateRole(user, ["owner"]);
    if (!allowed || roleErr) return roleErr;

    const body = await req.json();
    const input = CreateProductSchema.parse(body);

    // Insertar producto
    const { data: newProduct, error } = await supabaseAdmin
      .from("products")
      .insert({
        store_id: user.storeId,
        sku: input.sku,
        name: input.name,
        description: input.description || null,
        category_id: input.categoryId || null,
        supplier_id: input.supplierId || null,
        unit: input.unit,
        price: input.price,
        cost_price: input.costPrice || null,
        stock_quantity: input.initialStock,
        min_stock_threshold: input.minStockThreshold,
        is_perishable: input.isPerishable,
        expiry_date: input.expiryDate || null,
        is_active: input.isActive ?? true,
      })
      .select(`*, category:categories(id, name), supplier:suppliers(id, name)`)
      .single();

    if (error) throw error;

    // Si tiene stock inicial > 0, registrar movimiento de entrada en auditoría
    if (input.initialStock > 0) {
      await supabaseAdmin.from("inventory_movements").insert({
        store_id: user.storeId,
        product_id: newProduct.id,
        movement_type: "restock",
        quantity_change: input.initialStock,
        stock_before: 0,
        stock_after: input.initialStock,
        performed_by: user.id,
        notes: "Stock inicial registrado al dar de alta el producto",
      });
    }

    const formattedProduct = {
      id: newProduct.id,
      storeId: newProduct.store_id,
      sku: newProduct.sku,
      name: newProduct.name,
      description: newProduct.description,
      categoryId: newProduct.category_id,
      category: newProduct.category,
      supplierId: newProduct.supplier_id,
      supplier: newProduct.supplier,
      unit: newProduct.unit,
      price: Number(newProduct.price),
      costPrice: newProduct.cost_price ? Number(newProduct.cost_price) : null,
      stockQuantity: Number(newProduct.stock_quantity),
      minStockThreshold: Number(newProduct.min_stock_threshold),
      isPerishable: newProduct.is_perishable,
      expiryDate: newProduct.expiry_date,
      isActive: newProduct.is_active,
      createdAt: newProduct.created_at,
      updatedAt: newProduct.updated_at,
    };

    return successResponse(formattedProduct, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
