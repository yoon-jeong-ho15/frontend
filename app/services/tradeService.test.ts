import { beforeEach, describe, expect, it, vi } from "vitest";

const { fetchMock } = vi.hoisted(() => ({ fetchMock: vi.fn<typeof fetch>() }));
vi.mock("~/lib/supabase", async () => {
  const { createClient } = await import("@supabase/supabase-js");
  return {
    supabase: createClient("https://test.supabase.co", "test-key", {
      global: { fetch: fetchMock },
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    }),
  };
});

import { fetchDailyTotalAmounts } from "./tradeService";
import { fetchCompanyList } from "./companyService";

beforeEach(() => fetchMock.mockReset());
const response = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status });

describe("trade service", () => {
  it("reads per-date totals from the RPC and converts numeric strings", async () => {
    fetchMock.mockResolvedValueOnce(
      response({ "20261029": "9980", "20261028": -20, "20261027": null }),
    );
    await expect(fetchDailyTotalAmounts()).resolves.toEqual({
      "20261029": 9980,
      "20261028": -20,
      "20261027": 0,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const url = new URL(String(fetchMock.mock.calls[0][0]));
    expect(url.pathname).toBe("/rest/v1/rpc/get_daily_total_amounts");
  });

  it("rejects a failed request instead of presenting incomplete totals", async () => {
    fetchMock.mockResolvedValueOnce(
      response({ message: "database unavailable" }, 400),
    );
    await expect(fetchDailyTotalAmounts()).rejects.toThrow(
      "database unavailable",
    );
  });

  it("rejects invalid amounts instead of returning NaN", async () => {
    fetchMock.mockResolvedValueOnce(response({ "20261029": "invalid" }));
    await expect(fetchDailyTotalAmounts()).rejects.toThrow(
      "일별 거래 금액이 올바르지 않습니다.",
    );
  });
});

describe("company list requests", () => {
  it("shares concurrent requests and reloads after completion", async () => {
    fetchMock.mockImplementation(async () =>
      response([{ id: "005930", name: "삼성전자" }]),
    );
    const first = fetchCompanyList();
    const second = fetchCompanyList();
    expect(first).toBe(second);
    await Promise.all([first, second]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await fetchCompanyList();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("does not cache a failed request", async () => {
    fetchMock
      .mockResolvedValueOnce(response({ message: "failed" }, 400))
      .mockResolvedValueOnce(response([]));
    await expect(fetchCompanyList()).rejects.toThrow("failed");
    await expect(fetchCompanyList()).resolves.toEqual([]);
  });
});
