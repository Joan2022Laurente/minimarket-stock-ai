import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getAuthenticatedUser } from "@/lib/utils/auth-helpers";
import { LowStockQuerySchema } from "@/lib/schemas/products";
import { successResponse, handleApiError } from "@/lib/utils/api-response";

export async function GET(req: NextRequest) {
  try {
    const { user, errorResponse: authErr } = await getAuthenticatedUser(req);
    if (authErr || !user) return authErr;

    const url = new URL(req.url);
    const queryParams = Object.fromEntries(url.searchParams.entries());
    const { limit, categoryId } = LowStockQuerySchema.parse(queryParams);

    const isOwner = user.role === "owner";

    // Query usando raw SQL / RPC o comparación de columnas para traer productos en riesgo de quiebre
    let query = supabaseAdmin
      .from("products")
      .select(`
        id, store_id, sku, name, description, category_id, supplier_id, unit, price, ${isOwner ? "cost_price," : ""} stock_quantity, min_stock_threshold, is_perishable, expiry_date, is_active, created_at, updated_at,
        category:categories(id, name),
        supplier:suppliers(id, name)
      `)
      .eq("store_id", user.storeId)
      .eq("is_active", true);

    if (categoryId) {
      query = query.eq("category_id", categoryId);
    }

    const { data: allActive, error } = await query;
    if (error) throw error;

    // Filtrar aquellos donde stock_quantity <= min_stock_threshold
    const lowStockProducts = (allActive || [])
      .filter((p: any) => Number(p.stock_quantity) <= Number(p.min_stock_threshold))
      .slice(0, limit)
      .map((p: any) => ({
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

    return successResponse(lowStockProducts, {
      pagination: {
        total: lowStockProducts.length,
        page: 1,
        limit,
        totalPages: 1,
        hasMore: false,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
