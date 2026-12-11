import type { Line, MenuItem } from "./parse-order";
import { compatibleUnits, convertQuantity } from "./units";

export type ItemStock = { id: string; name: string; remaining: number };

/** Confirmed current lines replace their earlier snapshot; closed orders remain consumed. */
export function remainingStock(menu: MenuItem[], closedLines: Line[], currentLines: Line[]): ItemStock[] {
  return menu.flatMap((item) => {
    if (item.startingStock === undefined) return [];
    const unit = item.unit ?? "unit";
    const used = [...closedLines, ...currentLines]
      .filter((line) => line.item.id === item.id)
      .reduce((sum, line) => {
        const from = line.item.unit ?? "unit";
        return sum + (compatibleUnits(unit).includes(from) ? convertQuantity(line.qty, from, unit) : line.qty);
      }, 0);
    return [{ id: item.id, name: item.name, remaining: Math.max(0, Number((item.startingStock - used).toFixed(6))) }];
  });
}

export const lowStockItems = (stock: ItemStock[]) => stock.filter((item) => item.remaining <= 5);