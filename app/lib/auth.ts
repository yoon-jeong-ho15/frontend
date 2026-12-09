import { useSyncExternalStore } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "~/lib/supabase";

export interface AuthState {
  /** False until the browser has read any saved session (always false on the server). */
  ready: boolean;
  user: User | null;
}

let state: AuthState = { ready: false, user: null };
const listeners = new Set<() => void>();
let started = false;

function setState(next: AuthState) {
  if (next.ready === state.ready && next.user?.id === state.user?.id && next.user?.email === state.user?.email) return;
  state = next;
  listeners.forEach((listener) => listener());
}

function start() {
  if (started || typeof window === "undefined") return;
  started = true;
  // Fires INITIAL_SESSION once the saved session (or a magic link / OAuth return) is read.
  supabase.auth.onAuthStateChange((_event, session) => {
    setState({ ready: true, user: session?.user ?? null });
  });
}

function subscribe(listener: () => void) {
  start();
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const serverState: AuthState = { ready: false, user: null };

/** Call listener with the current state now and on every change. Browser only. */
export function watchAuth(listener: (state: AuthState) => void) {
  const notify = () => listener(state);
  const stop = subscribe(notify);
  notify();
  return stop;
}

export function useAuth(): AuthState {
  return useSyncExternalStore(subscribe, () => state, () => serverState);
}

/** Where a sign-in link or Google should send the person back to: the page they were on. */
function returnUrl() {
  return `${window.location.origin}${window.location.pathname}${window.location.search}`;
}

export async function signInWithEmail(email: string) {
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: returnUrl(), shouldCreateUser: true },
  });
  if (error) throw error;
}

export async function signInWithGoogle() {
  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: returnUrl() },
  });
  if (error) throw error;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}
