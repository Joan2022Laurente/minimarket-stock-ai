import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getAuthenticatedUser, validateRole } from "@/lib/utils/auth-helpers";
import { UpdateProductSchema } from "@/lib/schemas/products";
import { successResponse, handleApiError, errorResponse } from "@/lib/utils/api-response";

interface Params {
  params: Promise<{ id: string }>;
}

export async function GET(req: NextRequest, context: Params) {
  try {
    const { id } = await context.params;
    const { user, errorResponse: authErr } = await getAuthenticatedUser(req);
    if (authErr || !user) return authErr;

    const isOwner = user.role === "owner";

    const { data: rawProduct, error } = await supabaseAdmin
      .from("products")
      .select(`*, category:categories(id, name), supplier:suppliers(id, name)`)
      .eq("id", id)
      .eq("store_id", user.storeId)
      .single();

    if (error || !rawProduct) {
      return errorResponse("PRODUCT_NOT_FOUND", "El producto solicitado no existe", 404);
    }

    const p: any = rawProduct;
    const formattedProduct = {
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
    };

    return successResponse(formattedProduct);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: NextRequest, context: Params) {
  try {
    const { id } = await context.params;
    const { user, errorResponse: authErr } = await getAuthenticatedUser(req);
    if (authErr || !user) return authErr;

    const { allowed, errorResponse: roleErr } = validateRole(user, ["owner"]);
    if (!allowed || roleErr) return roleErr;

    const body = await req.json();
    const input = UpdateProductSchema.parse(body);

    const updatePayload: Record<string, any> = {};
    if (input.sku !== undefined) updatePayload.sku = input.sku;
    if (input.name !== undefined) updatePayload.name = input.name;
    if (input.description !== undefined) updatePayload.description = input.description;
    if (input.categoryId !== undefined) updatePayload.category_id = input.categoryId;
    if (input.supplierId !== undefined) updatePayload.supplier_id = input.supplierId;
    if (input.unit !== undefined) updatePayload.unit = input.unit;
    if (input.price !== undefined) updatePayload.price = input.price;
    if (input.costPrice !== undefined) updatePayload.cost_price = input.costPrice;
    if (input.minStockThreshold !== undefined) updatePayload.min_stock_threshold = input.minStockThreshold;
    if (input.isPerishable !== undefined) updatePayload.is_perishable = input.isPerishable;
    if (input.expiryDate !== undefined) updatePayload.expiry_date = input.expiryDate;
    if (input.isActive !== undefined) updatePayload.is_active = input.isActive;

    const { data: updatedProduct, error } = await supabaseAdmin
      .from("products")
      .update(updatePayload)
      .eq("id", id)
      .eq("store_id", user.storeId)
      .select(`*, category:categories(id, name), supplier:suppliers(id, name)`)
      .single();

    if (error || !updatedProduct) {
      return errorResponse("PRODUCT_UPDATE_FAILED", "No se pudo actualizar el producto", 400);
    }

    const p: any = updatedProduct;
    const formattedProduct = {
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
      costPrice: p.cost_price ? Number(p.cost_price) : null,
      stockQuantity: Number(p.stock_quantity),
      minStockThreshold: Number(p.min_stock_threshold),
      isPerishable: p.is_perishable,
      expiryDate: p.expiry_date,
      isActive: p.is_active,
      createdAt: p.created_at,
      updatedAt: p.updated_at,
    };

    return successResponse(formattedProduct);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(req: NextRequest, context: Params) {
  try {
    const { id } = await context.params;
    const { user, errorResponse: authErr } = await getAuthenticatedUser(req);
    if (authErr || !user) return authErr;

    const { allowed, errorResponse: roleErr } = validateRole(user, ["owner"]);
    if (!allowed || roleErr) return roleErr;

    // Soft delete: marcar is_active = false
    const { data, error } = await supabaseAdmin
      .from("products")
      .update({ is_active: false })
      .eq("id", id)
      .eq("store_id", user.storeId)
      .select("id, name, is_active")
      .single();

    if (error || !data) {
      return errorResponse("PRODUCT_NOT_FOUND", "El producto no existe o ya fue desactivado", 404);
    }

    return successResponse({
      message: `Producto '${data.name}' desactivado exitosamente (soft delete)`,
      productId: data.id,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
