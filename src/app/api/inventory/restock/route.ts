import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getAuthenticatedUser, validateRole } from "@/lib/utils/auth-helpers";
import { RestockInputSchema } from "@/lib/schemas/inventory";
import { successResponse, handleApiError, errorResponse } from "@/lib/utils/api-response";

export async function POST(req: NextRequest) {
  try {
    const { user, errorResponse: authErr } = await getAuthenticatedUser(req);
    if (authErr || !user) return authErr;

    const { allowed, errorResponse: roleErr } = validateRole(user, ["owner"]);
    if (!allowed || roleErr) return roleErr;

    const body = await req.json();
    const input = RestockInputSchema.parse(body);

    // 1. Obtener producto actual
    const { data: product, error: prodErr } = await supabaseAdmin
      .from("products")
      .select("id, name, sku, stock_quantity, cost_price, is_perishable")
      .eq("id", input.productId)
      .eq("store_id", user.storeId)
      .single();

    if (prodErr || !product) {
      return errorResponse("PRODUCT_NOT_FOUND", "El producto a reabastecer no existe", 404);
    }

    const currentStock = Number(product.stock_quantity);
    const newStock = currentStock + input.quantity;

    // 2. Actualizar stock y opcionalmente costo / proveedor / fecha de caducidad
    const updateProductData: Record<string, any> = {
      stock_quantity: newStock,
      updated_at: new Date().toISOString(),
    };

    if (input.costPrice !== undefined) updateProductData.cost_price = input.costPrice;
    if (input.supplierId !== undefined) updateProductData.supplier_id = input.supplierId;
    if (input.expiryDate !== undefined) updateProductData.expiry_date = input.expiryDate;

    const { error: updateErr } = await supabaseAdmin
      .from("products")
      .update(updateProductData)
      .eq("id", input.productId);

    if (updateErr) throw updateErr;

    // 3. Registrar movimiento de auditoría
    const { data: movement, error: movErr } = await supabaseAdmin
      .from("inventory_movements")
      .insert({
        store_id: user.storeId,
        product_id: input.productId,
        movement_type: "restock",
        quantity_change: input.quantity,
        stock_before: currentStock,
        stock_after: newStock,
        performed_by: user.id,
        notes: input.notes || `Reabastecimiento de ${input.quantity} unidades`,
      })
      .select()
      .single();

    if (movErr) throw movErr;

    return successResponse(
      {
        movementId: movement.id,
        productId: input.productId,
        productName: product.name,
        quantityAdded: input.quantity,
        previousStock: currentStock,
        newStock: newStock,
        performedAt: movement.created_at,
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
