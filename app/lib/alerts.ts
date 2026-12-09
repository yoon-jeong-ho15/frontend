import { supabase } from "~/lib/supabase";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUnsubscribeToken(value: string | null): value is string {
  return Boolean(value && UUID.test(value));
}

export async function fetchEmailEnabled(): Promise<boolean> {
  const { data, error } = await supabase.from("alert_settings").select("email_enabled").maybeSingle();
  if (error) throw error;
  return data?.email_enabled ?? false;
}

export async function setEmailEnabled(enabled: boolean) {
  const { error } = await supabase
    .from("alert_settings")
    .upsert({ email_enabled: enabled, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
  if (error) throw error;
}

/** True when the token matched a subscription (now off), false for an unknown token. */
export async function unsubscribe(token: string): Promise<boolean> {
  const { data, error } = await supabase.rpc("unsubscribe_watchlist_alerts", { p_token: token });
  if (error) throw error;
  return data === true;
}
