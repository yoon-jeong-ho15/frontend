import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const auth = vi.hoisted(() => ({ signInWithGoogle: vi.fn(async () => {}) }));
vi.mock("~/lib/auth", async (original) => ({ ...(await original<typeof import("~/lib/auth")>()), ...auth }));

const { LoginDialog } = await import("./LoginDialog");

let root: Root;
let container: HTMLDivElement;
beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  auth.signInWithGoogle.mockReset();
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

const googleButton = () => [...container.querySelectorAll("button")].find((b) => b.textContent?.includes("Google"))!;

it("offers Google as the only way to sign in", async () => {
  await act(async () => root.render(<LoginDialog onClose={() => {}} />));
  expect(container.querySelector("input")).toBeNull();
  expect(container.querySelector("form")).toBeNull();
  await act(async () => googleButton().click());
  expect(auth.signInWithGoogle).toHaveBeenCalledOnce();
});

it("lets the person retry when Google sign-in cannot start", async () => {
  auth.signInWithGoogle.mockRejectedValueOnce(new Error("offline"));
  await act(async () => root.render(<LoginDialog onClose={() => {}} />));
  await act(async () => googleButton().click());
  expect(container.querySelector('[role="alert"]')?.textContent).toContain("Google 로그인을 시작하지 못했어요");
  expect(googleButton().disabled).toBe(false);
});
