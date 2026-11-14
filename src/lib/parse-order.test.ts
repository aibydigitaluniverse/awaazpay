import { describe, it, expect } from "vitest";
import { parseOrder } from "./parse-order";
import { compatibleUnits, convertQuantity, lineAmount } from "./units";
const menu = [{ id: "1", name: "Chai", rate: 10 }, { id: "2", name: "Samosa", rate: 15 }];
describe("parseOrder", () => {
  it("parses quantities for menu items", () => {
    const r = parseOrder("5 cup chai and 2 plate samosa", menu);
    expect(r.map((l) => [l.item.name, l.qty])).toEqual([["Chai", 5], ["Samosa", 2]]);
    expect(r.reduce((s, l) => s + l.qty * l.item.rate, 0)).toBe(80);
  });
  it("handles word numbers", () => {
    expect(parseOrder("three chai", menu)[0]?.qty).toBe(3);
  });
  it("converts grams to kilograms for vegetables", () => {
    const result = parseOrder("250 gms tomato", [{ id: "t", name: "Tomato", rate: 40, unit: "kg" }]);
    expect(result[0]?.qty).toBe(0.25);
    expect(lineAmount(result[0]?.qty ?? 0, 40)).toBe(10);
  });
  it("converts kilograms for gram-priced items", () => {
    expect(parseOrder("0.5 kg rice", [{ id: "r", name: "Rice", rate: 0.06, unit: "g" }])[0]?.qty).toBe(500);
    expect(lineAmount(500, 0.06)).toBe(30);
  });
  it("supports fractional weights and combines repeated items", () => {
    expect(parseOrder("half kg tomato and 250g tomato", [{ id: "t", name: "Tomato", rate: 40, unit: "kg" }])[0]?.qty).toBe(0.75);
  });
  it.each(["pcs", "plate", "unit", "glass", "cup", "bowl", "packet"] as const)("bills by %s", (unit) => {
    const result = parseOrder(`3 ${unit} snack`, [{ id: "s", name: "Snack", rate: 15, unit }]);
    expect(result[0]?.qty).toBe(3);
    expect(lineAmount(result[0]?.qty ?? 0, 15)).toBe(45);
  });
  it("converts millilitres to litres", () => {
    expect(parseOrder("500 ml milk", [{ id: "m", name: "Milk", rate: 60, unit: "l" }])[0]?.qty).toBe(0.5);
    expect(lineAmount(0.5, 60)).toBe(30);
  });
  it("rejects incompatible units rather than overcharging", () => {
    expect(() => parseOrder("500 gms chai", [{ id: "c", name: "Chai", rate: 10, unit: "cup" }])).toThrow();
    expect(compatibleUnits("kg")).toEqual(["g", "kg"]);
    expect(convertQuantity(250, "g", "kg")).toBe(0.25);
  });
  it("rounds line amounts to paise", () => {
    expect(lineAmount(0.333, 10)).toBe(3.33);
  });
  it("rejects zero quantities", () => {
    expect(() => parseOrder("0 kg tomato", [{ id: "t", name: "Tomato", rate: 40, unit: "kg" }])).toThrow();
  });
});
