import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getAuthenticatedUser, validateRole } from "@/lib/utils/auth-helpers";
import { UpdateSupplierSchema } from "@/lib/schemas/suppliers";
import { successResponse, handleApiError, errorResponse } from "@/lib/utils/api-response";

interface Params {
  params: Promise<{ id: string }>;
}

export async function GET(req: NextRequest, context: Params) {
  try {
    const { id } = await context.params;
    const { user, errorResponse: authErr } = await getAuthenticatedUser(req);
    if (authErr || !user) return authErr;

    const { data: s, error } = await supabaseAdmin
      .from("suppliers")
      .select("*")
      .eq("id", id)
      .eq("store_id", user.storeId)
      .single();

    if (error || !s) {
      return errorResponse("SUPPLIER_NOT_FOUND", "El proveedor no existe", 404);
    }

    return successResponse({
      id: s.id,
      storeId: s.store_id,
      name: s.name,
      contactName: s.contact_name,
      phone: s.phone,
      email: s.email,
      address: s.address,
      isActive: s.is_active,
      createdAt: s.created_at,
      updatedAt: s.updated_at,
    });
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
    const input = UpdateSupplierSchema.parse(body);

    const updatePayload: Record<string, any> = {};
    if (input.name !== undefined) updatePayload.name = input.name;
    if (input.contactName !== undefined) updatePayload.contact_name = input.contactName;
    if (input.phone !== undefined) updatePayload.phone = input.phone;
    if (input.email !== undefined) updatePayload.email = input.email;
    if (input.address !== undefined) updatePayload.address = input.address;
    if (input.isActive !== undefined) updatePayload.is_active = input.isActive;

    const { data: updated, error } = await supabaseAdmin
      .from("suppliers")
      .update(updatePayload)
      .eq("id", id)
      .eq("store_id", user.storeId)
      .select()
      .single();

    if (error || !updated) {
      return errorResponse("SUPPLIER_UPDATE_FAILED", "No se pudo actualizar el proveedor", 400);
    }

    return successResponse({
      id: updated.id,
      storeId: updated.store_id,
      name: updated.name,
      contactName: updated.contact_name,
      phone: updated.phone,
      email: updated.email,
      address: updated.address,
      isActive: updated.is_active,
      createdAt: updated.created_at,
      updatedAt: updated.updated_at,
    });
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
      .from("suppliers")
      .update({ is_active: false })
      .eq("id", id)
      .eq("store_id", user.storeId)
      .select("id, name, is_active")
      .single();

    if (error || !data) {
      return errorResponse("SUPPLIER_NOT_FOUND", "El proveedor no existe o ya fue desactivado", 404);
    }

    return successResponse({
      message: `Proveedor '${data.name}' desactivado exitosamente (soft delete)`,
      supplierId: data.id,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
