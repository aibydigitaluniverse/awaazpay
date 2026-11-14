import { z } from "zod";
import { UNITS, convertQuantity } from "./units";
import type { Line, MenuItem } from "./parse-order";

export const voiceMenuSchema = z.array(z.object({
  id: z.string().min(1).max(100), name: z.string().min(1).max(100),
  rate: z.number().positive().finite(), unit: z.enum(UNITS).default("unit"),
})).min(1).max(100);
export const interpretedOrderSchema = z.object({
  items: z.array(z.object({ id: z.string(), qty: z.number().positive().finite(), unit: z.enum(UNITS) })).max(100),
  unclear: z.array(z.string().max(300)).max(30),
});
export const currentOrderSchema = z.array(z.object({ id: z.string(), qty: z.number().positive().finite(), unit: z.enum(UNITS) })).max(100);
export const amendmentSchema = z.object({
  operations: z.array(z.object({
    action: z.enum(["add", "set", "subtract", "remove"]), id: z.string(),
    qty: z.number().nonnegative().finite(), unit: z.enum(UNITS),
  })).max(100),
  unclear: z.array(z.string().max(300)).max(30),
});
export function amendedLines(value: unknown, menu: MenuItem[], current: Line[]): Line[] {
  const result = amendmentSchema.parse(value);
  const lines = new Map(current.map((line) => [line.item.id, { ...line }]));
  for (const op of result.operations) {
    const existing = lines.get(op.id);
    const item = existing?.item ?? menu.find((m) => m.id === op.id);
    if (!item) throw new Error("Item is not in your menu.");
    if (op.action === "remove") {
      if (!existing) throw new Error("Item is not in this order.");
      lines.delete(op.id); continue;
    }
    if (op.qty <= 0) throw new Error("Quantity must be positive.");
    const amount = convertQuantity(op.qty, op.unit, item.unit ?? "unit");
    if (op.action === "subtract" && (!existing || amount > existing.qty)) throw new Error("Cannot reduce more than the current quantity.");
    const qty = op.action === "set" ? amount : (existing?.qty ?? 0) + (op.action === "subtract" ? -amount : amount);
    if (!Number.isFinite(qty)) throw new Error("Please check the quantity.");
    if (qty === 0) lines.delete(op.id);
    else lines.set(op.id, { item, qty: Number(qty.toFixed(6)) });
  }
  return [...lines.values()];
}
export function interpretedLines(value: unknown, menu: MenuItem[]): Line[] {
  const order = interpretedOrderSchema.parse(value);
  const totals = new Map<string, Line>();
  for (const entry of order.items) {
    const item = menu.find((m) => m.id === entry.id);
    if (!item) throw new Error("An item is not in your menu. Please check the order.");
    const qty = convertQuantity(entry.qty, entry.unit, item.unit ?? "unit");
    const sum = (totals.get(item.id)?.qty ?? 0) + qty;
    if (!Number.isFinite(sum)) throw new Error("Please check the quantity.");
    totals.set(item.id, { item, qty: sum });
  }
  return [...totals.values()];
}
export const LANGUAGES = [
  ["auto", "Auto · mixed languages"], ["hi", "हिन्दी · Hindi"], ["en", "English"],
  ["mr", "मराठी · Marathi"], ["gu", "ગુજરાતી · Gujarati"], ["ta", "தமிழ் · Tamil"],
  ["te", "తెలుగు · Telugu"], ["kn", "ಕನ್ನಡ · Kannada"], ["ml", "മലയാളം · Malayalam"],
  ["bn", "বাংলা · Bengali"], ["pa", "ਪੰਜਾਬੀ · Punjabi"], ["or", "ଓଡ଼ିଆ · Odia"],
  ["ur", "اردو · Urdu"], ["as", "অসমীয়া · Assamese"],
] as const;