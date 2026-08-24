import { z } from "zod";

const EnvSchema = z.object({
  // Supabase
  NEXT_PUBLIC_SUPABASE_URL: z.string().url().default("https://erjnbkvxppaugiuihcbz.supabase.co"),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(10).default("eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVyam5ia3Z4cHBhdWdpdWloY2J6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODc1ODczNjAsImV4cCI6MjEwMzE2MzM2MH0.tn0PrpMypSSdAX30QB8sgxu-hykl89XGxJ-xlSUELzE"),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(10).default("eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVyam5ia3Z4cHBhdWdpdWloY2J6Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4NzU4NzM2MCwiZXhwIjoyMTAzMTYzMzYwfQ.SgUOb7ZDagEZfx-ZFOW6BUWRxAEBXBDY1X-Yb36N_Io"),
  
  // OpenRouter
  OPENROUTER_API_KEY: z.string().default("sk-or-v1-mock-key"),
  OPENROUTER_MODEL: z.string().default("meta-llama/llama-3.3-70b-instruct:free"),
  OPENROUTER_SITE_URL: z.string().default("http://localhost:3000"),
  OPENROUTER_SITE_NAME: z.string().default("El Buen Vecino Inventory"),
  
  // Defaults
  DEFAULT_STORE_ID: z.string().uuid().default("00000000-0000-0000-0000-000000000001"),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
});

// Resolve with fallbacks from process.env
const rawEnv = {
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.ANON_PUBLIC,
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SERVICE_ROLE,
  OPENROUTER_API_KEY: process.env.OPENROUTER_API_KEY,
  OPENROUTER_MODEL: process.env.OPENROUTER_MODEL,
  OPENROUTER_SITE_URL: process.env.OPENROUTER_SITE_URL,
  OPENROUTER_SITE_NAME: process.env.OPENROUTER_SITE_NAME,
  DEFAULT_STORE_ID: process.env.DEFAULT_STORE_ID,
  NODE_ENV: process.env.NODE_ENV,
};

export const env = EnvSchema.parse(rawEnv);
