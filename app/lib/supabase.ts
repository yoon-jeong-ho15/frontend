import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn("Supabase URL or Publishable Key is missing from environment variables.");
}

// A placeholder keeps imports (tests, Storybook) from throwing; requests to it simply fail.
export const supabase = createClient(supabaseUrl || "http://localhost:54321", supabaseAnonKey || "missing-key");
