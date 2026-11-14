// An empty bill can still belong to an active order. Only New ends that session.
export function nextOrderNumber(orderNo: number, active: boolean, hasItems: boolean): number {
  return !active && hasItems ? orderNo + 1 : orderNo;
}