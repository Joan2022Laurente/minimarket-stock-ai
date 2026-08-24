import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getAuthenticatedUser, validateRole } from "@/lib/utils/auth-helpers";
import { SupplierQuerySchema, CreateSupplierSchema } from "@/lib/schemas/suppliers";
import { successResponse, handleApiError } from "@/lib/utils/api-response";

export async function GET(req: NextRequest) {
  try {
    const { user, errorResponse: authErr } = await getAuthenticatedUser(req);
    if (authErr || !user) return authErr;

    const url = new URL(req.url);
    const queryParams = Object.fromEntries(url.searchParams.entries());
    const { page, limit, isActive, search, sortBy, sortOrder } = SupplierQuerySchema.parse(queryParams);
    const offset = (page - 1) * limit;

    let query = supabaseAdmin
      .from("suppliers")
      .select("*", { count: "exact" })
      .eq("store_id", user.storeId);

    if (isActive !== undefined) {
      query = query.eq("is_active", isActive);
    } else {
      query = query.eq("is_active", true);
    }

    if (search) {
      query = query.or(`name.ilike.%${search}%,contact_name.ilike.%${search}%`);
    }

    const sortColumn = sortBy || "name";
    query = query.order(sortColumn, { ascending: sortOrder === "asc" });
    query = query.range(offset, offset + limit - 1);

    const { data, count, error } = await query;
    if (error) throw error;

    const formattedData = (data || []).map((s: any) => ({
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
    const input = CreateSupplierSchema.parse(body);

    const { data: newSupplier, error } = await supabaseAdmin
      .from("suppliers")
      .insert({
        store_id: user.storeId,
        name: input.name,
        contact_name: input.contactName || null,
        phone: input.phone || null,
        email: input.email || null,
        address: input.address || null,
        is_active: input.isActive ?? true,
      })
      .select()
      .single();

    if (error) throw error;

    return successResponse(
      {
        id: newSupplier.id,
        storeId: newSupplier.store_id,
        name: newSupplier.name,
        contactName: newSupplier.contact_name,
        phone: newSupplier.phone,
        email: newSupplier.email,
        address: newSupplier.address,
        isActive: newSupplier.is_active,
        createdAt: newSupplier.created_at,
        updatedAt: newSupplier.updated_at,
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
