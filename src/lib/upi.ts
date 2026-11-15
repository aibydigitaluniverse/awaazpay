export const UPI_STORAGE_KEY = "billbolo.upiId";

export function paymentUri(upiId: string, vendor: string, total: number, orderNo: number): string | null {
  if (!upiId.trim()) return null;
  return `upi://pay?pa=${encodeURIComponent(upiId.trim())}&pn=${encodeURIComponent(vendor)}&am=${total.toFixed(2)}&cu=INR&tn=${encodeURIComponent("Order " + orderNo)}`;
}