import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { UpiSettings } from "./upi-settings";
import { UPI_STORAGE_KEY } from "@/lib/upi";

beforeEach(() => localStorage.clear());
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe("UPI settings persistence", () => {
  it("stores the entered vendor ID only after Save", () => {
    const onSave = vi.fn();
    render(<UpiSettings upiId="" onSave={onSave} />);
    fireEvent.click(screen.getByRole("button", { name: "Settings" }));
    fireEvent.change(screen.getByLabelText("Your UPI ID (e.g., 9876543210@ybl or name@okicici)"), { target: { value: "name@okicici" } });
    expect(localStorage.getItem(UPI_STORAGE_KEY)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(localStorage.getItem(UPI_STORAGE_KEY)).toBe("name@okicici");
    expect(onSave).toHaveBeenCalledWith("name@okicici");
  });

  it("does not apply unsaved changes when the dialog is closed", () => {
    const onSave = vi.fn();
    localStorage.setItem(UPI_STORAGE_KEY, "9876543210@ybl");
    render(<UpiSettings upiId="9876543210@ybl" onSave={onSave} />);
    fireEvent.click(screen.getByRole("button", { name: "Settings" }));
    fireEvent.change(screen.getByLabelText("Your UPI ID (e.g., 9876543210@ybl or name@okicici)"), { target: { value: "changed@ybl" } });
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(localStorage.getItem(UPI_STORAGE_KEY)).toBe("9876543210@ybl");
    expect(onSave).not.toHaveBeenCalled();
  });
});