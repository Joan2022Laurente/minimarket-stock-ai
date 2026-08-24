import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getAuthenticatedUser, validateRole } from "@/lib/utils/auth-helpers";
import { MovementQuerySchema } from "@/lib/schemas/inventory";
import { successResponse, handleApiError } from "@/lib/utils/api-response";

export async function GET(req: NextRequest) {
  try {
    const { user, errorResponse: authErr } = await getAuthenticatedUser(req);
    if (authErr || !user) return authErr;

    // Solo el dueño puede ver el registro de auditoría completo de movimientos
    const { allowed, errorResponse: roleErr } = validateRole(user, ["owner"]);
    if (!allowed || roleErr) return roleErr;

    const url = new URL(req.url);
    const queryParams = Object.fromEntries(url.searchParams.entries());
    const { page, limit, productId, movementType, performedBy, dateFrom, dateTo, sortBy, sortOrder } =
      MovementQuerySchema.parse(queryParams);
    const offset = (page - 1) * limit;

    let query = supabaseAdmin
      .from("inventory_movements")
      .select(`
        id, store_id, product_id, movement_type, quantity_change, stock_before, stock_after, reference_id, performed_by, notes, created_at,
        product:products(id, sku, name, unit),
        performer:user_profiles(id, full_name, role)
      `, { count: "exact" })
      .eq("store_id", user.storeId);

    if (productId) {
      query = query.eq("product_id", productId);
    }

    if (movementType) {
      query = query.eq("movement_type", movementType);
    }

    if (performedBy) {
      query = query.eq("performed_by", performedBy);
    }

    if (dateFrom) {
      query = query.gte("created_at", dateFrom);
    }

    if (dateTo) {
      query = query.lte("created_at", dateTo);
    }

    const sortColumn = sortBy || "created_at";
    query = query.order(sortColumn, { ascending: sortOrder === "asc" });
    query = query.range(offset, offset + limit - 1);

    const { data, count, error } = await query;
    if (error) throw error;

    const formattedData = (data || []).map((m: any) => ({
      id: m.id,
      storeId: m.store_id,
      productId: m.product_id,
      product: m.product ? { id: m.product.id, sku: m.product.sku, name: m.product.name, unit: m.product.unit } : undefined,
      movementType: m.movement_type,
      quantityChange: Number(m.quantity_change),
      stockBefore: Number(m.stock_before),
      stockAfter: Number(m.stock_after),
      referenceId: m.reference_id,
      performedBy: m.performed_by,
      performer: m.performer ? { id: m.performer.id, fullName: m.performer.full_name, role: m.performer.role } : undefined,
      notes: m.notes,
      createdAt: m.created_at,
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
