const SALES_KEY = "awaazpay.sales";
export type Sale = { day: string; orderNo: number; total: number };

export const dayKey = (d = new Date()) => d.toLocaleDateString("en-CA");

function readSales(): Sale[] {
  try {
    const v = JSON.parse(localStorage.getItem(SALES_KEY) ?? "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

/** Pure: a re-paid (amended) order replaces its earlier entry; older days are dropped. */
export function addSale(sales: Sale[], sale: Sale): Sale[] {
  return [...sales.filter((x) => x.day === sale.day && x.orderNo !== sale.orderNo), sale];
}

export function summarize(sales: Sale[], day: string) {
  const today = sales.filter((x) => x.day === day);
  return { orders: today.length, revenue: today.reduce((a, x) => a + x.total, 0) };
}

export function recordSale(orderNo: number, total: number) {
  try {
    localStorage.setItem(SALES_KEY, JSON.stringify(addSale(readSales(), { day: dayKey(), orderNo, total })));
  } catch {
    // Storage may be disabled; the report will just be empty.
  }
}

export const todayReport = () => summarize(readSales(), dayKey());

/** Resume numbering after hydration so fresh orders cannot overwrite saved paid orders. */
export const lastPaidOrderNumber = () => readSales()
  .filter((sale) => sale.day === dayKey())
  .reduce((last, sale) => Math.max(last, sale.orderNo), 0);
