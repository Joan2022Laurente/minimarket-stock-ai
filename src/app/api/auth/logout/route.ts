import { NextRequest } from "next/server";
import { getAuthenticatedUser } from "@/lib/utils/auth-helpers";
import { successResponse, handleApiError } from "@/lib/utils/api-response";
import { supabaseAdmin } from "@/lib/supabase/admin";

export async function POST(req: NextRequest) {
  try {
    const { user, errorResponse: authErr } = await getAuthenticatedUser(req);
    if (authErr || !user) {
      return authErr || successResponse({ message: "Sesión cerrada correctamente" });
    }

    const authHeader = req.headers.get("Authorization");
    const token = authHeader?.startsWith("Bearer ") ? authHeader.substring(7) : null;
    
    if (token) {
      await supabaseAdmin.auth.admin.signOut(token);
    }

    return successResponse({ message: "Sesión cerrada correctamente" });
  } catch (error) {
    return handleApiError(error);
  }
}
