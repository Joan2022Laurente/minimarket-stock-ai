import { NextRequest } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { errorResponse } from "./api-response";
import type { UserProfile, UserRole } from "@/types";
import { env } from "@/config/env";

export interface AuthenticatedContext {
  user: UserProfile;
}

/**
 * Autentica la petición extrayendo la sesión del usuario y su perfil en BD
 */
export async function getAuthenticatedUser(
  req: NextRequest
): Promise<{ user: UserProfile | null; errorResponse?: ReturnType<typeof errorResponse> }> {
  // 1. Intentar obtener el token del header Authorization
  const authHeader = req.headers.get("Authorization");
  const token = authHeader?.startsWith("Bearer ") ? authHeader.substring(7) : null;

  if (token) {
    const { data: { user: authUser }, error: tokenErr } = await supabaseAdmin.auth.getUser(token);
    if (tokenErr || !authUser) {
      return {
        user: null,
        errorResponse: errorResponse("UNAUTHORIZED", "Token de acceso inválido o expirado", 401),
      };
    }

    // Consultar el perfil en user_profiles
    const { data: profile, error: profileErr } = await supabaseAdmin
      .from("user_profiles")
      .select("*")
      .eq("id", authUser.id)
      .eq("is_active", true)
      .single();

    if (profileErr || !profile) {
      return {
        user: null,
        errorResponse: errorResponse("FORBIDDEN", "Perfil de usuario no encontrado o inactivo", 403),
      };
    }

    return {
      user: {
        id: profile.id,
        storeId: profile.store_id,
        email: authUser.email || "",
        fullName: profile.full_name,
        role: profile.role,
        isActive: profile.is_active,
        createdAt: profile.created_at,
        updatedAt: profile.updated_at,
      },
    };
  }

  // 2. Intentar mediante cookies con createServerSupabaseClient
  const supabase = await createServerSupabaseClient();
  const { data: { user: authUser } } = await supabase.auth.getUser();

  if (authUser) {
    const { data: profile } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("id", authUser.id)
      .eq("is_active", true)
      .single();

    if (profile) {
      return {
        user: {
          id: profile.id,
          storeId: profile.store_id,
          email: authUser.email || "",
          fullName: profile.full_name,
          role: profile.role,
          isActive: profile.is_active,
          createdAt: profile.created_at,
          updatedAt: profile.updated_at,
        },
      };
    }
  }

  // 3. Fallback de desarrollo para pruebas rápidas de endpoints si se configura bypass explícito
  if (env.NODE_ENV === "development" && req.headers.get("x-mock-role")) {
    const mockRole = req.headers.get("x-mock-role") as UserRole;
    return {
      user: {
        id: "00000000-0000-0000-0000-000000000099",
        storeId: env.DEFAULT_STORE_ID,
        email: `${mockRole}@elbuenvecino.local`,
        fullName: mockRole === "owner" ? "Don Ramón (Dueño)" : "Carlos Cajero",
        role: mockRole === "owner" ? "owner" : "cashier",
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    };
  }

  return {
    user: null,
    errorResponse: errorResponse("UNAUTHORIZED", "Se requiere autenticación para acceder a este recurso", 401),
  };
}

/**
 * Valida que el usuario tenga alguno de los roles requeridos
 */
export function validateRole(
  user: UserProfile,
  allowedRoles: UserRole[]
): { allowed: boolean; errorResponse?: ReturnType<typeof errorResponse> } {
  if (!allowedRoles.includes(user.role)) {
    return {
      allowed: false,
      errorResponse: errorResponse(
        "FORBIDDEN",
        `Acceso denegado: se requiere rol [${allowedRoles.join(", ")}] y el usuario tiene [${user.role}]`,
        403
      ),
    };
  }

  return { allowed: true };
}
