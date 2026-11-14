import { describe, expect, it } from "vitest";
import { billAfterAdd, nextOrderNumber } from "./order-session";
import type { Line, MenuItem } from "./parse-order";

const chai: MenuItem = { id: "1", name: "Chai", rate: 10, unit: "cup" };
const samosa: MenuItem = { id: "2", name: "Samosa", rate: 15, unit: "plate" };

describe("order identity", () => {
  it("keeps amendments on the same order", () => {
    expect(nextOrderNumber(7, true, true)).toBe(7);
  });
  it("keeps the order after removing and readding its final item", () => {
    expect(nextOrderNumber(7, true, false)).toBe(7);
    expect(nextOrderNumber(7, true, true)).toBe(7);
  });
  it("allocates the next number only for a new session with items", () => {
    expect(nextOrderNumber(7, false, true)).toBe(8);
    expect(nextOrderNumber(7, false, false)).toBe(7);
  });
});

describe("item key taps", () => {
  it("adds one cup per tap instead of doubling the bill", () => {
    const once = billAfterAdd([], chai, 1);
    const twice = billAfterAdd(once, chai, 1);
    expect(twice.map((l) => l.qty)).toEqual([2]);
    expect(twice.reduce((sum, l) => sum + l.qty * l.item.rate, 0)).toBe(20);
  });
  it("keeps other items and leaves the previous bill untouched", () => {
    const start: Line[] = [{ item: chai, qty: 3 }, { item: samosa, qty: 1 }];
    const next = billAfterAdd(start, chai, 1);
    expect(next.map((l) => [l.item.id, l.qty])).toEqual([["1", 4], ["2", 1]]);
    expect(start.map((l) => l.qty)).toEqual([3, 1]);
  });
});