import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getAuthenticatedUser } from "@/lib/utils/auth-helpers";
import { AlertQuerySchema } from "@/lib/schemas/predictions";
import { successResponse, handleApiError } from "@/lib/utils/api-response";

export async function GET(req: NextRequest) {
  try {
    const { user, errorResponse: authErr } = await getAuthenticatedUser(req);
    if (authErr || !user) return authErr;

    const url = new URL(req.url);
    const queryParams = Object.fromEntries(url.searchParams.entries());
    const { page, limit, isResolved, alertType, productId, sortBy, sortOrder } =
      AlertQuerySchema.parse(queryParams);
    const offset = (page - 1) * limit;

    let query = supabaseAdmin
      .from("prediction_alerts")
      .select(`
        id, store_id, product_id, alert_type, estimated_stockout_date, days_until_stockout,
        confidence_score, ai_reasoning, recommended_action, is_resolved, resolved_at, resolved_by, generated_at,
        product:products(id, sku, name, unit, price, stock_quantity, min_stock_threshold),
        resolver:user_profiles(id, full_name, role)
      `, { count: "exact" })
      .eq("store_id", user.storeId);

    if (isResolved !== undefined) {
      query = query.eq("is_resolved", isResolved);
    }

    if (alertType) {
      query = query.eq("alert_type", alertType);
    }

    if (productId) {
      query = query.eq("product_id", productId);
    }

    const sortColumn = sortBy || "generated_at";
    query = query.order(sortColumn, { ascending: sortOrder === "asc" });
    query = query.range(offset, offset + limit - 1);

    const { data, count, error } = await query;
    if (error) throw error;

    const formattedData = (data || []).map((a: any) => ({
      id: a.id,
      storeId: a.store_id,
      productId: a.product_id,
      product: a.product ? {
        id: a.product.id,
        sku: a.product.sku,
        name: a.product.name,
        unit: a.product.unit,
        price: Number(a.product.price),
        stockQuantity: Number(a.product.stock_quantity),
        minStockThreshold: Number(a.product.min_stock_threshold),
      } : undefined,
      alertType: a.alert_type,
      estimatedStockoutDate: a.estimated_stockout_date,
      daysUntilStockout: a.days_until_stockout,
      confidenceScore: Number(a.confidence_score),
      aiReasoning: a.ai_reasoning,
      recommendedAction: a.recommended_action,
      isResolved: a.is_resolved,
      resolvedAt: a.resolved_at,
      resolvedBy: a.resolved_by,
      resolver: a.resolver ? { id: a.resolver.id, fullName: a.resolver.full_name, role: a.resolver.role } : null,
      generatedAt: a.generated_at,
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
