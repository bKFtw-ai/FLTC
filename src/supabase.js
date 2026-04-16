import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || "https://drtktxsilxvxroiuvwuy.supabase.co";
const supabaseAnonKey =
  import.meta.env.VITE_SUPABASE_ANON_KEY || "sb_publishable_pYdHUvVP9IfNaU4ZWEnBYQ_StwNF4BA";

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
