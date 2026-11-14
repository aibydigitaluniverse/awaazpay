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