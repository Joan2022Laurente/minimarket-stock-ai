import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { LoginRequestSchema } from "@/lib/schemas/auth";
import { successResponse, handleApiError, errorResponse } from "@/lib/utils/api-response";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const validatedData = LoginRequestSchema.parse(body);

    // Autenticar con Supabase Auth
    const { data: authData, error: authError } = await supabaseAdmin.auth.signInWithPassword({
      email: validatedData.email,
      password: validatedData.password,
    });

    if (authError || !authData.user || !authData.session) {
      return errorResponse("INVALID_CREDENTIALS", "Credenciales de acceso incorrectas", 401);
    }

    // Obtener perfil en base de datos
    const { data: profile, error: profileErr } = await supabaseAdmin
      .from("user_profiles")
      .select("*")
      .eq("id", authData.user.id)
      .single();

    if (profileErr || !profile || !profile.is_active) {
      return errorResponse("ACCOUNT_DISABLED", "La cuenta de usuario no está activa", 403);
    }

    const sessionResponse = {
      user: {
        id: profile.id,
        storeId: profile.store_id,
        email: authData.user.email || "",
        fullName: profile.full_name,
        role: profile.role,
        isActive: profile.is_active,
        createdAt: profile.created_at,
        updatedAt: profile.updated_at,
      },
      accessToken: authData.session.access_token,
      refreshToken: authData.session.refresh_token,
      expiresAt: authData.session.expires_at || Math.floor(Date.now() / 1000) + 3600,
    };

    return successResponse(sessionResponse, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
