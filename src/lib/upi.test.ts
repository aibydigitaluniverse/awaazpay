import { describe, expect, it } from "vitest";
import { paymentUri } from "./upi";

describe("Vendor UPI payment", () => {
  it("does not generate a payment URI without a vendor UPI ID", () => {
    expect(paymentUri("", "BoliBill Stall", 10, 1)).toBeNull();
    expect(paymentUri("   ", "BoliBill Stall", 10, 1)).toBeNull();
  });

  it("uses the vendor's saved ID and the current bill amount", () => {
    const uri = paymentUri("9876543210@ybl", "BoliBill Stall", 35, 7);
    expect(uri).toBe("upi://pay?pa=9876543210%40ybl&pn=BoliBill%20Stall&am=35.00&cu=INR&tn=Order%207");
    expect(paymentUri("name@okicici", "BoliBill Stall", 45, 7)).toContain("pa=name%40okicici&pn=BoliBill%20Stall&am=45.00");
  });
});