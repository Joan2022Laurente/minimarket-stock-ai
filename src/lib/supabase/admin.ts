import { createClient } from "@supabase/supabase-js";
import { env } from "@/config/env";

/**
 * Cliente Supabase Administrativo con Service Role Key.
 * Usar EXCLUSIVAMENTE en backend para operaciones del sistema o validaciones no expuestas al cliente.
 */
export const supabaseAdmin = createClient(
  env.NEXT_PUBLIC_SUPABASE_URL,
  env.SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
);
