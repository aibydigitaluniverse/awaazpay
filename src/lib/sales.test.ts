import { describe, expect, it } from "vitest";
import { addSale, summarize } from "./sales";

describe("today's report", () => {
  it("counts paid orders and revenue for today only, without double-counting re-paid orders", () => {
    let s = addSale([], { day: "2026-12-05", orderNo: 9, total: 100 });
    s = addSale(s, { day: "2026-12-06", orderNo: 1, total: 30 });
    s = addSale(s, { day: "2026-12-06", orderNo: 2, total: 20 });
    s = addSale(s, { day: "2026-12-06", orderNo: 1, total: 45 });
    expect(summarize(s, "2026-12-06")).toEqual({ orders: 2, revenue: 65 });
  });
});
