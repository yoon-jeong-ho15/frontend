import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  result: (() => Promise.resolve(null)) as () => Promise<unknown>,
}));
vi.mock("~/services/companyPageService", () => ({
  fetchCompanyPage: () => state.result(),
}));

vi.mock("~/lib/supabase", () => ({ supabase: {} }));

import { loader } from "./company-detail";

const run = () =>
  loader({
    params: { id: "005930" },
    request: new Request("http://localhost/company/005930"),
  } as never);

type Thrown = {
  init?: { status?: number; headers?: Record<string, string> };
  data?: unknown;
};

async function thrown(promise: Promise<unknown>): Promise<Thrown> {
  try {
    await promise;
  } catch (e) {
    return e as Thrown;
  }
  throw new Error("loader did not throw");
}

describe("company-detail loader errors", () => {
  beforeEach(() => {
    state.result = () => Promise.resolve(null);
  });

  it("turns an RPC failure into a no-store 500", async () => {
    state.result = () => Promise.reject(new Error("rpc down"));
    const err = await thrown(run());
    expect(err.init?.status).toBe(500);
    expect(err.init?.headers?.["Cache-Control"]).toBe("no-store");
    expect(err.data).toBe("rpc down");
  });

  it("keeps the unknown-company 404 no-store", async () => {
    const err = await thrown(run());
    expect(err.init?.status).toBe(404);
    expect(err.init?.headers?.["Cache-Control"]).toBe("no-store");
  });
});
