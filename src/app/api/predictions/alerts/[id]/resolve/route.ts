import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getAuthenticatedUser, validateRole } from "@/lib/utils/auth-helpers";
import { ResolveAlertSchema } from "@/lib/schemas/predictions";
import { successResponse, handleApiError, errorResponse } from "@/lib/utils/api-response";

interface Params {
  params: Promise<{ id: string }>;
}

export async function PATCH(req: NextRequest, context: Params) {
  try {
    const { id } = await context.params;
    const { user, errorResponse: authErr } = await getAuthenticatedUser(req);
    if (authErr || !user) return authErr;

    const { allowed, errorResponse: roleErr } = validateRole(user, ["owner"]);
    if (!allowed || roleErr) return roleErr;

    const body = await req.json().catch(() => ({}));
    const input = ResolveAlertSchema.parse(body);

    const now = new Date().toISOString();

    const { data: updatedAlert, error } = await supabaseAdmin
      .from("prediction_alerts")
      .update({
        is_resolved: true,
        resolved_at: now,
        resolved_by: user.id,
        ...(input.resolutionNotes ? { recommended_action: `[Resuelto: ${input.resolutionNotes}]` } : {}),
      })
      .eq("id", id)
      .eq("store_id", user.storeId)
      .select(`
        id, store_id, product_id, alert_type, estimated_stockout_date, days_until_stockout,
        confidence_score, ai_reasoning, recommended_action, is_resolved, resolved_at, resolved_by, generated_at
      `)
      .single();

    if (error || !updatedAlert) {
      return errorResponse("ALERT_NOT_FOUND", "La alerta no existe o no se pudo resolver", 404);
    }

    return successResponse({
      id: updatedAlert.id,
      storeId: updatedAlert.store_id,
      productId: updatedAlert.product_id,
      alertType: updatedAlert.alert_type,
      isResolved: updatedAlert.is_resolved,
      resolvedAt: updatedAlert.resolved_at,
      resolvedBy: updatedAlert.resolved_by,
      message: "Alerta marcada como resuelta exitosamente",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
