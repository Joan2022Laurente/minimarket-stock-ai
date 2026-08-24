import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getAuthenticatedUser, validateRole } from "@/lib/utils/auth-helpers";
import { UpdateCategorySchema } from "@/lib/schemas/categories";
import { successResponse, handleApiError, errorResponse } from "@/lib/utils/api-response";

interface Params {
  params: Promise<{ id: string }>;
}

export async function GET(req: NextRequest, context: Params) {
  try {
    const { id } = await context.params;
    const { user, errorResponse: authErr } = await getAuthenticatedUser(req);
    if (authErr || !user) return authErr;

    const { data: c, error } = await supabaseAdmin
      .from("categories")
      .select("*")
      .eq("id", id)
      .eq("store_id", user.storeId)
      .single();

    if (error || !c) {
      return errorResponse("CATEGORY_NOT_FOUND", "La categoría no existe", 404);
    }

    return successResponse({
      id: c.id,
      storeId: c.store_id,
      name: c.name,
      description: c.description,
      createdAt: c.created_at,
      updatedAt: c.updated_at,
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
    const input = UpdateCategorySchema.parse(body);

    const { data: updated, error } = await supabaseAdmin
      .from("categories")
      .update({
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
      })
      .eq("id", id)
      .eq("store_id", user.storeId)
      .select()
      .single();

    if (error || !updated) {
      return errorResponse("CATEGORY_UPDATE_FAILED", "No se pudo actualizar la categoría", 400);
    }

    return successResponse({
      id: updated.id,
      storeId: updated.store_id,
      name: updated.name,
      description: updated.description,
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

    const { error } = await supabaseAdmin
      .from("categories")
      .delete()
      .eq("id", id)
      .eq("store_id", user.storeId);

    if (error) throw error;

    return successResponse({ message: "Categoría eliminada exitosamente" });
  } catch (error) {
    return handleApiError(error);
  }
}
