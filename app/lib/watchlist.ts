/**
 * Watchlist store. Signed out, it lives in this browser's localStorage (as before).
 * Signed in, the account's rows in watchlist_items are the source of truth; the browser's
 * list is merged into the account once per account per browser, and every change is
 * mirrored back to localStorage so the list stays visible after signing out.
 */
import { supabase } from "~/lib/supabase";
import { watchAuth, type AuthState } from "~/lib/auth";

const STORAGE_KEY = "nps-watchlist";
const MERGED_KEY = "nps-watchlist-merged";

export interface WatchlistState {
  ids: string[];
  /** Signed-in user whose account list is shown, or null for the browser list. */
  userId: string | null;
  /** True while the account list is loading after sign-in. */
  syncing: boolean;
  error: string | null;
}

/** Account list first, then browser-only ids that still need to be added to the account. */
export function mergeWatchlist(remote: string[], local: string[]) {
  const toInsert = local.filter((id, index) => !remote.includes(id) && local.indexOf(id) === index);
  return { ids: [...remote, ...toInsert], toInsert };
}

export function toggleId(ids: string[], id: string) {
  return ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id];
}

function readLocal(): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

function writeLocal(ids: string[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  } catch {
    /* Keep the selection for this session. */
  }
}

function mergedUsers(): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(MERGED_KEY) || "[]");
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

function markMerged(userId: string) {
  try {
    localStorage.setItem(MERGED_KEY, JSON.stringify([...new Set([...mergedUsers(), userId])]));
  } catch {
    /* Worst case the browser list is offered to the account again next time. */
  }
}

let state: WatchlistState = { ids: [], userId: null, syncing: false, error: null };
const listeners = new Set<() => void>();
let started = false;
let generation = 0;

function setState(patch: Partial<WatchlistState>) {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
}

async function loadAccount(userId: string) {
  const current = ++generation;
  setState({ userId, syncing: true, error: null });
  try {
    const { data, error } = await supabase
      .from("watchlist_items")
      .select("company_id")
      .order("created_at", { ascending: true });
    if (error) throw error;
    const remote = (data ?? []).map((row) => String(row.company_id));
    let ids = remote;
    if (!mergedUsers().includes(userId)) {
      const merged = mergeWatchlist(remote, readLocal());
      if (merged.toInsert.length) {
        const { error: insertError } = await supabase
          .from("watchlist_items")
          .upsert(merged.toInsert.map((company_id) => ({ company_id })), {
            onConflict: "user_id,company_id",
            ignoreDuplicates: true,
          });
        if (insertError) throw insertError;
      }
      ids = merged.ids;
      markMerged(userId);
    }
    // First sign-in turns the daily email on; later changes come from the account page.
    await supabase
      .from("alert_settings")
      .upsert({ email_enabled: true }, { onConflict: "user_id", ignoreDuplicates: true });
    if (current !== generation) return;
    writeLocal(ids);
    setState({ ids, syncing: false });
  } catch (error) {
    if (current !== generation) return;
    console.error(error);
    setState({ syncing: false, error: "관심 종목을 계정에서 불러오지 못했어요." });
  }
}

let authUser: string | null | undefined;

function onAuth(auth: AuthState) {
  if (!auth.ready) return;
  const userId = auth.user?.id ?? null;
  if (userId === authUser) return; // Token refreshes repeat the same user.
  authUser = userId;
  if (userId) {
    void loadAccount(userId);
  } else {
    generation++;
    setState({ ids: readLocal(), userId: null, syncing: false, error: null });
  }
}

function start() {
  if (started || typeof window === "undefined") return;
  started = true;
  state = { ...state, ids: readLocal() };
  window.addEventListener("storage", (event) => {
    if (state.userId) return;
    if (event.key === STORAGE_KEY || !event.key) setState({ ids: readLocal() });
  });
  watchAuth(onAuth);
}

export function subscribeWatchlist(listener: () => void) {
  start();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getWatchlist() {
  return state;
}

export async function toggleWatchlist(id: string) {
  const previous = state.ids;
  const adding = !previous.includes(id);
  const next = toggleId(previous, id);
  writeLocal(next);
  setState({ ids: next, error: null });
  if (!state.userId) return;
  const query = adding
    ? supabase.from("watchlist_items").upsert({ company_id: id }, { onConflict: "user_id,company_id", ignoreDuplicates: true })
    : supabase.from("watchlist_items").delete().eq("company_id", id);
  const { error } = await query;
  if (error) {
    console.error(error);
    writeLocal(previous);
    setState({ ids: previous, error: "관심 종목을 저장하지 못했어요. 잠시 후 다시 시도해주세요." });
  }
}
