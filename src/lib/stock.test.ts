import { describe, expect, it } from "vitest";
import type { MenuItem } from "./parse-order";
import { lowStockItems, remainingStock } from "./stock";

const chai: MenuItem = { id: "1", name: "Chai", rate: 10, unit: "cup", startingStock: 50 };
const samosa: MenuItem = { id: "2", name: "Samosa", rate: 15, unit: "plate", startingStock: 20 };

describe("confirmed stock", () => {
  it("deducts quantities from Chai 50 and Samosa 20 on confirmation", () => {
    expect(remainingStock([chai, samosa], [], [{ item: chai, qty: 2 }, { item: samosa, qty: 15 }])).toEqual([
      { id: "1", name: "Chai", remaining: 48 }, { id: "2", name: "Samosa", remaining: 5 },
    ]);
  });
  it("replaces amendments instead of deducting the same order twice", () => {
    expect(remainingStock([chai], [], [{ item: chai, qty: 3 }])[0]?.remaining).toBe(47);
    expect(remainingStock([chai], [], [{ item: chai, qty: 1 }])[0]?.remaining).toBe(49);
    expect(remainingStock([chai], [], [])[0]?.remaining).toBe(50);
  });
  it("retains confirmed consumption when a new order starts", () => {
    expect(remainingStock([chai], [{ item: chai, qty: 3 }], [{ item: chai, qty: 2 }])[0]?.remaining).toBe(45);
  });
  it("includes five, below five, and zero in warnings but excludes above five", () => {
    const stock = [0, 4, 5, 6].map((remaining) => ({ id: String(remaining), name: "Chai", remaining }));
    expect(lowStockItems(stock).map((item) => item.remaining)).toEqual([0, 4, 5]);
  });
  it("does not warn about items with no starting stock", () => {
    expect(remainingStock([{ id: "3", name: "Vada Pav", rate: 20 }], [], [])).toEqual([]);
  });
  it("converts confirmed quantities to the stock pricing unit", () => {
    const flour: MenuItem = { id: "4", name: "Flour", rate: 40, unit: "kg", startingStock: 10 };
    expect(remainingStock([flour], [{ item: { ...flour, unit: "g" }, qty: 500 }], [])[0]?.remaining).toBe(9.5);
  });
});