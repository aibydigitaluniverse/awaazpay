import type { Line, MenuItem } from "./parse-order";

// An empty bill can still belong to an active order. Only New ends that session.
export function nextOrderNumber(orderNo: number, active: boolean, hasItems: boolean): number {
  return !active && hasItems ? orderNo + 1 : orderNo;
}

// Tapping an item key adds its quantity to the bill and returns the whole resulting bill.
export function billAfterAdd(current: Line[], item: MenuItem, qty: number): Line[] {
  const existing = current.find((l) => l.item.id === item.id);
  return existing
    ? current.map((l) => (l.item.id === item.id ? { ...l, qty: l.qty + qty } : l))
    : [...current, { item, qty }];
}