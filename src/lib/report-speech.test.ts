import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { reportUtterance, selectReportVoice, useReportSpeech } from "./report-speech";

function voice(name: string, lang: string): SpeechSynthesisVoice {
  return { name, lang, default: false, localService: false, voiceURI: name };
}

function mockSpeech(initialVoices: SpeechSynthesisVoice[] = []) {
  const events = new EventTarget();
  const synth = {
    getVoices: vi.fn(() => initialVoices),
    speak: vi.fn(),
    cancel: vi.fn(),
    addEventListener: events.addEventListener.bind(events),
    removeEventListener: events.removeEventListener.bind(events),
  };
  vi.stubGlobal("speechSynthesis", synth);
  vi.stubGlobal("SpeechSynthesisUtterance", class {
    voice: SpeechSynthesisVoice | null = null;
    lang = "";
    rate = 1;
    volume = 0;
    pitch = 0;
    constructor(public text: string) {}
  });
  return { synth, events };
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("report announcement", () => {
  const hindi = voice("Google हिन्दी", "hi-IN");
  const indianEnglish = voice("Google Indian English", "en-IN");
  const ukFemale = voice("Google UK English Female", "en-GB");
  const systemHindi = voice("System Hindi", "hi-IN");

  it("uses the first Hindi or Indian English voice in the device list", () => {
    expect(selectReportVoice([ukFemale, systemHindi, indianEnglish, hindi])).toBe(systemHindi);
    expect(selectReportVoice([ukFemale, indianEnglish, hindi])).toBe(indianEnglish);
  });
  it("recognizes underscore locale names for Indian voices", () => {
    const local = voice("Indian English", "en_IN");
    expect(selectReportVoice([ukFemale, local])).toBe(local);
  });
  it("uses the first system voice when no Indian voice exists", () => {
    const system = voice("System English", "en-US");
    expect(selectReportVoice([system, ukFemale])).toBe(system);
  });
  it("leaves voice selection to the browser when the list is empty", () => {
    expect(selectReportVoice([])).toBeUndefined();
  });
  it("speaks in the chosen voice's own language", () => {
    mockSpeech();
    expect(reportUtterance(2, 95, [ukFemale]).lang).toBe("en-GB");
    expect(reportUtterance(2, 95, [ukFemale, hindi]).lang).toBe("hi-IN");
    expect(reportUtterance(2, 95, []).lang).toBe("hi-IN");
  });
  it("uses rate 0.85", () => {
    mockSpeech();
    expect(reportUtterance(2, 95, [hindi]).rate).toBe(0.85);
  });
  it("uses pitch 1.0", () => {
    mockSpeech();
    expect(reportUtterance(2, 95, [hindi]).pitch).toBe(1.0);
  });
  it("announces dynamic daily totals when stock is above five", () => {
    mockSpeech();
    expect(reportUtterance(2, 95, [hindi], [{ id: "1", name: "Chai", remaining: 6 }]).text)
      .toBe("Aaj total 2 orders. Earning 95 rupees.");
  });
  it("announces dynamic balances for every item at five or below", () => {
    mockSpeech();
    expect(reportUtterance(3, 120.5, [hindi], [
      { id: "1", name: "Chai", remaining: 5 },
      { id: "2", name: "Samosa", remaining: 0 },
      { id: "3", name: "Vada Pav", remaining: 6 },
    ]).text).toBe("Aaj ke total 3 orders. Earning 120.5 rupees. Warning: Chai ka balance stock 5 hai. Please restock. Warning: Samosa ka balance stock 0 hai. Please restock.");
  });
  it("uses maximum volume 1.0", () => {
    mockSpeech();
    expect(reportUtterance(2, 95, []).volume).toBe(1.0);
  });
  it("waits for dynamically loaded voices and announces only once", () => {
    vi.useFakeTimers();
    const { synth, events } = mockSpeech();
    const { result, unmount } = renderHook(useReportSpeech);
    act(() => result.current(2, 95));
    expect(synth.speak).not.toHaveBeenCalled();
    synth.getVoices.mockReturnValue([hindi]);
    act(() => events.dispatchEvent(new Event("voiceschanged")));
    act(() => vi.runAllTimers());
    expect(synth.speak).toHaveBeenCalledTimes(1);
    expect(synth.speak.mock.calls[0]?.[0].voice).toBe(hindi);
    unmount();
  });
  it("speaks immediately without an alert when only a system Indian voice exists", () => {
    vi.useFakeTimers();
    const { synth } = mockSpeech([systemHindi]);
    const alert = vi.spyOn(window, "alert").mockImplementation(() => {});
    const { result, unmount } = renderHook(useReportSpeech);
    act(() => result.current(2, 95));
    act(() => vi.advanceTimersByTime(1000));
    expect(synth.speak).toHaveBeenCalledTimes(1);
    expect(synth.speak.mock.calls[0]?.[0].voice).toBe(systemHindi);
    expect(alert).not.toHaveBeenCalled();
    unmount();
    alert.mockRestore();
  });
  it("speaks with the browser default after the bounded wait if voices never load", () => {
    vi.useFakeTimers();
    const { synth } = mockSpeech();
    const alert = vi.spyOn(window, "alert").mockImplementation(() => {});
    const { result, unmount } = renderHook(useReportSpeech);
    act(() => result.current(2, 95));
    act(() => vi.advanceTimersByTime(1000));
    expect(synth.speak).toHaveBeenCalledTimes(1);
    expect(synth.speak.mock.calls[0]?.[0].voice).toBeNull();
    expect(alert).not.toHaveBeenCalled();
    unmount();
    alert.mockRestore();
  });
  it("stays silent without an alert or an error when the voice fails", () => {
    const { synth } = mockSpeech([systemHindi]);
    synth.speak.mockImplementation(() => { throw new Error("speech failed"); });
    synth.cancel.mockImplementation(() => { throw new Error("cancel failed"); });
    const alert = vi.spyOn(window, "alert").mockImplementation(() => {});
    const { result, unmount } = renderHook(useReportSpeech);
    expect(() => act(() => result.current(2, 95))).not.toThrow();
    expect(alert).not.toHaveBeenCalled();
    unmount();
    alert.mockRestore();
  });
  it("cleans up pending announcements on unmount", () => {
    vi.useFakeTimers();
    const { synth, events } = mockSpeech();
    const { result, unmount } = renderHook(useReportSpeech);
    act(() => result.current(2, 95));
    unmount();
    synth.getVoices.mockReturnValue([hindi]);
    act(() => events.dispatchEvent(new Event("voiceschanged")));
    act(() => vi.runAllTimers());
    expect(synth.speak).not.toHaveBeenCalled();
  });
});