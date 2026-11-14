import { describe, expect, it } from "vitest";
import { amendedLines } from "./voice-order";
import { lineAmount, steppedQuantity } from "./units";
import type { Line, MenuItem } from "./parse-order";

const menu: MenuItem[] = [{ id: "c", name: "Chai", rate: 10, unit: "cup" }, { id: "t", name: "Tomato", rate: 40, unit: "kg" }];
const current: Line[] = menu.map((item) => ({ item, qty: 2 }));
const apply = (operations: unknown[]) => amendedLines({ operations, unclear: [] }, menu, current);
describe("conversational amendments", () => {
  it("adds more without replacing unrelated items", () => {
    const lines = apply([{ action: "add", id: "c", qty: 2, unit: "cup" }]);
    expect(lines.map((l) => l.qty)).toEqual([4, 2]);
    expect(lines.reduce((s, l) => s + lineAmount(l.qty, l.item.rate), 0)).toBe(120);
  });
  it("sets a weight using spoken grams", () => {
    expect(apply([{ action: "set", id: "t", qty: 500, unit: "g" }])[1]?.qty).toBe(0.5);
  });
  it("reduces a quantity", () => {
    expect(apply([{ action: "subtract", id: "c", qty: 1, unit: "cup" }])[0]?.qty).toBe(1);
  });
  it("removes only the named item", () => {
    expect(apply([{ action: "remove", id: "c", qty: 0, unit: "cup" }]).map((l) => l.item.id)).toEqual(["t"]);
  });
  it("supports removing the final item", () => {
    expect(apply(menu.map((m) => ({ action: "remove", id: m.id, qty: 0, unit: m.unit })))).toEqual([]);
  });
  it("rejects over-reductions", () => {
    expect(() => apply([{ action: "subtract", id: "c", qty: 3, unit: "cup" }])).toThrow();
  });
  it("rejects unknown items", () => {
    expect(() => apply([{ action: "add", id: "x", qty: 1, unit: "cup" }])).toThrow();
  });
  it("rejects incompatible units", () => {
    expect(() => apply([{ action: "set", id: "c", qty: 500, unit: "g" }])).toThrow();
  });
});
describe("touch steppers", () => {
  it("changes servings by one", () => { expect(steppedQuantity(2, "cup", 1)).toBe(3); expect(steppedQuantity(2, "cup", -1)).toBe(1); });
  it("changes kilograms by a quarter", () => { expect(steppedQuantity(0.5, "kg", 1)).toBe(0.75); });
  it("changes grams by fifty", () => { expect(steppedQuantity(250, "g", -1)).toBe(200); });
  it("changes litres by a quarter", () => { expect(steppedQuantity(0.5, "l", 1)).toBe(0.75); });
  it("changes millilitres by fifty", () => { expect(steppedQuantity(250, "ml", 1)).toBe(300); });
});