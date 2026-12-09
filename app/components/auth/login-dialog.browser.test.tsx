import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const auth = vi.hoisted(() => ({
  signInWithEmail: vi.fn(async (_email: string) => {}),
  signInWithGoogle: vi.fn(async () => {}),
}));
vi.mock("~/lib/auth", async (original) => ({ ...(await original<typeof import("~/lib/auth")>()), ...auth }));

const { LoginDialog } = await import("./LoginDialog");

let root: Root;
let container: HTMLDivElement;
beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  auth.signInWithEmail.mockClear();
  auth.signInWithGoogle.mockClear();
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

async function type(value: string) {
  const input = container.querySelector<HTMLInputElement>("#login-email")!;
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
  await act(async () => {
    setter.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}
const submit = () => act(async () => container.querySelector<HTMLFormElement>("form")!.requestSubmit());

it("rejects an invalid address without sending", async () => {
  await act(async () => root.render(<LoginDialog onClose={() => {}} />));
  await type("not-an-email");
  await submit();
  expect(auth.signInWithEmail).not.toHaveBeenCalled();
  expect(container.querySelector('[role="alert"]')?.textContent).toContain("이메일 주소를 확인");
});

it("sends a sign-in link and confirms where it went", async () => {
  await act(async () => root.render(<LoginDialog onClose={() => {}} />));
  await type("  me@example.com ");
  await submit();
  expect(auth.signInWithEmail).toHaveBeenCalledWith("me@example.com");
  expect(container.querySelector('[role="status"]')?.textContent).toContain("me@example.com로 로그인 링크를 보냈어요");
});

it("starts Google sign-in", async () => {
  await act(async () => root.render(<LoginDialog onClose={() => {}} />));
  const google = [...container.querySelectorAll("button")].find((b) => b.textContent?.includes("Google"))!;
  await act(async () => google.click());
  expect(auth.signInWithGoogle).toHaveBeenCalledOnce();
});
