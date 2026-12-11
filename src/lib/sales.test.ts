import { afterEach, describe, expect, it, vi } from "vitest";
import { addSale, lastPaidOrderNumber, recordSale, summarize, todayReport } from "./sales";

afterEach(() => {
  localStorage.clear();
  vi.useRealTimers();
});

describe("today's report", () => {
  it("reads saved daily orders and revenue after module reload", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 11, 12));
    recordSale(1, 35);
    recordSale(2, 60);
    vi.resetModules();
    const restored = await import("./sales");
    expect(restored.todayReport()).toEqual({ orders: 2, revenue: 95 });
  });
  it("continues numbering after refresh without replacing earlier sales", () => {
    recordSale(1, 35);
    recordSale(lastPaidOrderNumber() + 1, 60);
    expect(todayReport()).toEqual({ orders: 2, revenue: 95 });
  });
  it("starts daily totals from zero on the next local day", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 11, 12));
    recordSale(1, 95);
    vi.setSystemTime(new Date(2026, 11, 12, 12));
    expect(todayReport()).toEqual({ orders: 0, revenue: 0 });
  });
  it("counts paid orders and revenue for today only, without double-counting re-paid orders", () => {
    let s = addSale([], { day: "2026-12-05", orderNo: 9, total: 100 });
    s = addSale(s, { day: "2026-12-06", orderNo: 1, total: 30 });
    s = addSale(s, { day: "2026-12-06", orderNo: 2, total: 20 });
    s = addSale(s, { day: "2026-12-06", orderNo: 1, total: 45 });
    expect(summarize(s, "2026-12-06")).toEqual({ orders: 2, revenue: 65 });
  });
});
