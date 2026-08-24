import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getAuthenticatedUser } from "@/lib/utils/auth-helpers";
import { successResponse, handleApiError, errorResponse } from "@/lib/utils/api-response";

interface Params {
  params: Promise<{ id: string }>;
}

export async function GET(req: NextRequest, context: Params) {
  try {
    const { id } = await context.params;
    const { user, errorResponse: authErr } = await getAuthenticatedUser(req);
    if (authErr || !user) return authErr;

    // Obtener la venta
    const { data: rawSale, error } = await supabaseAdmin
      .from("sales")
      .select(`
        id, store_id, cashier_id, total_amount, payment_method, notes, created_at,
        cashier:user_profiles(id, full_name, role)
      `)
      .eq("id", id)
      .eq("store_id", user.storeId)
      .single();

    if (error || !rawSale) {
      return errorResponse("SALE_NOT_FOUND", "La venta no fue encontrada", 404);
    }

    const sale: any = rawSale;

    // Si es cajero, verificar que sea su propia venta
    if (user.role === "cashier" && sale.cashier_id !== user.id) {
      return errorResponse("FORBIDDEN", "No tienes permisos para consultar ventas de otros cajeros", 403);
    }

    // Obtener los items asociados
    const { data: items, error: itemsErr } = await supabaseAdmin
      .from("sale_items")
      .select(`
        id, sale_id, product_id, quantity, unit_price, subtotal,
        product:products(id, sku, name, unit)
      `)
      .eq("sale_id", id);

    if (itemsErr) throw itemsErr;

    const cashierObj = Array.isArray(sale.cashier) ? sale.cashier[0] : sale.cashier;

    const formattedSale = {
      id: sale.id,
      storeId: sale.store_id,
      cashierId: sale.cashier_id,
      cashier: cashierObj ? { id: cashierObj.id, fullName: cashierObj.full_name, role: cashierObj.role } : null,
      totalAmount: Number(sale.total_amount),
      paymentMethod: sale.payment_method,
      notes: sale.notes,
      items: (items || []).map((i: any) => ({
        id: i.id,
        saleId: i.sale_id,
        productId: i.product_id,
        product: i.product ? { id: i.product.id, sku: i.product.sku, name: i.product.name, unit: i.product.unit } : undefined,
        quantity: Number(i.quantity),
        unitPrice: Number(i.unit_price),
        subtotal: Number(i.subtotal),
      })),
      createdAt: sale.created_at,
    };

    return successResponse(formattedSale);
  } catch (error) {
    return handleApiError(error);
  }
}
