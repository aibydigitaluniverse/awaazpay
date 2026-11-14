import { describe, expect, it } from "vitest";
import { interpretedLines } from "./voice-order";
import { lineAmount } from "./units";
const menu = [{ id: "t", name: "Tomato", rate: 40, unit: "kg" as const }, { id: "c", name: "Chai", rate: 10, unit: "cup" as const }];
describe("interpreted multilingual orders", () => {
  it("keeps spoken gram quantities in the item's pricing unit", () => {
    const lines = interpretedLines({ items: [{ id: "t", qty: 250, unit: "g" }], unclear: [] }, menu);
    expect(lines[0]?.qty).toBe(0.25);
    expect(lineAmount(lines[0]?.qty ?? 0, 40)).toBe(10);
  });
  it("uses only menu items", () => {
    expect(() => interpretedLines({ items: [{ id: "unknown", qty: 2, unit: "cup" }], unclear: [] }, menu)).toThrow();
  });
  it("rejects incompatible measures", () => {
    expect(() => interpretedLines({ items: [{ id: "c", qty: 500, unit: "g" }], unclear: [] }, menu)).toThrow();
  });
  it("rejects missing or nonpositive quantities", () => {
    expect(() => interpretedLines({ items: [{ id: "c", qty: 0, unit: "cup" }], unclear: [] }, menu)).toThrow();
    expect(() => interpretedLines({ items: [{ id: "c", unit: "cup" }], unclear: [] }, menu)).toThrow();
  });
  it("combines repeated menu items", () => {
    expect(interpretedLines({ items: [{ id: "c", qty: 2, unit: "cup" }, { id: "c", qty: 3, unit: "cup" }], unclear: [] }, menu)[0]?.qty).toBe(5);
  });
});