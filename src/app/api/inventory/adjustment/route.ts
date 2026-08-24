import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getAuthenticatedUser, validateRole } from "@/lib/utils/auth-helpers";
import { AdjustmentInputSchema } from "@/lib/schemas/inventory";
import { successResponse, handleApiError, errorResponse } from "@/lib/utils/api-response";

export async function POST(req: NextRequest) {
  try {
    const { user, errorResponse: authErr } = await getAuthenticatedUser(req);
    if (authErr || !user) return authErr;

    const { allowed, errorResponse: roleErr } = validateRole(user, ["owner"]);
    if (!allowed || roleErr) return roleErr;

    const body = await req.json();
    const input = AdjustmentInputSchema.parse(body);

    // 1. Obtener producto actual
    const { data: product, error: prodErr } = await supabaseAdmin
      .from("products")
      .select("id, name, sku, stock_quantity")
      .eq("id", input.productId)
      .eq("store_id", user.storeId)
      .single();

    if (prodErr || !product) {
      return errorResponse("PRODUCT_NOT_FOUND", "El producto a ajustar no existe", 404);
    }

    const currentStock = Number(product.stock_quantity);
    const newStock = input.newStockQuantity;
    const diff = newStock - currentStock;

    if (diff === 0) {
      return errorResponse("NO_CHANGE", "La nueva cantidad es idéntica al stock actual", 400);
    }

    // 2. Actualizar stock del producto
    const { error: updateErr } = await supabaseAdmin
      .from("products")
      .update({
        stock_quantity: newStock,
        updated_at: new Date().toISOString(),
      })
      .eq("id", input.productId);

    if (updateErr) throw updateErr;

    // 3. Registrar movimiento de auditoría
    const { data: movement, error: movErr } = await supabaseAdmin
      .from("inventory_movements")
      .insert({
        store_id: user.storeId,
        product_id: input.productId,
        movement_type: input.movementType,
        quantity_change: diff,
        stock_before: currentStock,
        stock_after: newStock,
        performed_by: user.id,
        notes: `[Ajuste] ${input.reason}`,
      })
      .select()
      .single();

    if (movErr) throw movErr;

    return successResponse(
      {
        movementId: movement.id,
        productId: input.productId,
        productName: product.name,
        movementType: input.movementType,
        previousStock: currentStock,
        newStock: newStock,
        difference: diff,
        reason: input.reason,
        performedAt: movement.created_at,
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
