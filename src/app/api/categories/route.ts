import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getAuthenticatedUser, validateRole } from "@/lib/utils/auth-helpers";
import { CategoryQuerySchema, CreateCategorySchema } from "@/lib/schemas/categories";
import { successResponse, handleApiError } from "@/lib/utils/api-response";

export async function GET(req: NextRequest) {
  try {
    const { user, errorResponse: authErr } = await getAuthenticatedUser(req);
    if (authErr || !user) return authErr;

    const url = new URL(req.url);
    const queryParams = Object.fromEntries(url.searchParams.entries());
    const { page, limit, name, sortBy, sortOrder } = CategoryQuerySchema.parse(queryParams);
    const offset = (page - 1) * limit;

    let query = supabaseAdmin
      .from("categories")
      .select("*", { count: "exact" })
      .eq("store_id", user.storeId);

    if (name) {
      query = query.ilike("name", `%${name}%`);
    }

    const sortColumn = sortBy || "name";
    query = query.order(sortColumn, { ascending: sortOrder === "asc" });
    query = query.range(offset, offset + limit - 1);

    const { data, count, error } = await query;
    if (error) throw error;

    const formattedData = (data || []).map((c: any) => ({
      id: c.id,
      storeId: c.store_id,
      name: c.name,
      description: c.description,
      createdAt: c.created_at,
      updatedAt: c.updated_at,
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

export async function POST(req: NextRequest) {
  try {
    const { user, errorResponse: authErr } = await getAuthenticatedUser(req);
    if (authErr || !user) return authErr;

    const { allowed, errorResponse: roleErr } = validateRole(user, ["owner"]);
    if (!allowed || roleErr) return roleErr;

    const body = await req.json();
    const input = CreateCategorySchema.parse(body);

    const { data: newCategory, error } = await supabaseAdmin
      .from("categories")
      .insert({
        store_id: user.storeId,
        name: input.name,
        description: input.description || null,
      })
      .select()
      .single();

    if (error) throw error;

    return successResponse(
      {
        id: newCategory.id,
        storeId: newCategory.store_id,
        name: newCategory.name,
        description: newCategory.description,
        createdAt: newCategory.created_at,
        updatedAt: newCategory.updated_at,
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
