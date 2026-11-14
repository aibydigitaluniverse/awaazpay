export const UNITS = ["g", "kg", "pcs", "plate", "unit", "glass", "cup", "ml", "l", "bowl", "packet"] as const;
export type Unit = (typeof UNITS)[number];
export const UNIT_LABELS: Record<Unit, string> = {
  g: "gms", kg: "kgs", pcs: "pcs", plate: "plate", unit: "unit",
  glass: "glass", cup: "cup", ml: "ml", l: "litre", bowl: "bowl", packet: "packet",
};
const SCALE: Partial<Record<Unit, number>> = { g: 1, kg: 1000, ml: 1, l: 1000 };
export function compatibleUnits(unit: Unit): Unit[] {
  if (unit === "g" || unit === "kg") return ["g", "kg"];
  if (unit === "ml" || unit === "l") return ["ml", "l"];
  return [unit];
}
export function convertQuantity(qty: number, from: Unit, to: Unit): number {
  if (!compatibleUnits(to).includes(from)) throw new Error(`Cannot use ${UNIT_LABELS[from]} for an item priced per ${UNIT_LABELS[to]}.`);
  return qty * (SCALE[from] ?? 1) / (SCALE[to] ?? 1);
}
export function formatQuantity(qty: number): string {
  return Number(qty.toFixed(6)).toString();
}
export function quantityStep(unit: Unit): number {
  return unit === "g" || unit === "ml" ? 50 : unit === "kg" || unit === "l" ? 0.25 : 1;
}
export function steppedQuantity(qty: number, unit: Unit, direction: 1 | -1): number {
  return Number((qty + direction * quantityStep(unit)).toFixed(6));
}
export function lineAmount(qty: number, rate: number): number {
  return Math.round((qty * rate + Number.EPSILON) * 100) / 100;
}
export function formatMoney(amount: number): string {
  return amount.toLocaleString("en-IN", { maximumFractionDigits: 2 });
}
export const UNIT_ALIASES: Record<string, Unit> = {
  g: "g", gm: "g", gms: "g", gram: "g", grams: "g",
  kg: "kg", kgs: "kg", kilo: "kg", kilos: "kg", kilogram: "kg", kilograms: "kg",
  pc: "pcs", pcs: "pcs", piece: "pcs", pieces: "pcs", plate: "plate", plates: "plate",
  unit: "unit", units: "unit", glass: "glass", glasses: "glass", cup: "cup", cups: "cup",
  ml: "ml", millilitre: "ml", millilitres: "ml", milliliter: "ml", milliliters: "ml",
  l: "l", litre: "l", litres: "l", liter: "l", liters: "l",
  bowl: "bowl", bowls: "bowl", packet: "packet", packets: "packet",
};