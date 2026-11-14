import { describe, it, expect } from "vitest";
import { parseOrder } from "./parse-order";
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
});
