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

  it("prioritizes Google Hindi ahead of Indian English and system voices", () => {
    expect(selectReportVoice([systemHindi, indianEnglish, ukFemale, hindi])).toBe(hindi);
  });
  it("prioritizes Google Indian English ahead of other Google English", () => {
    expect(selectReportVoice([ukFemale, indianEnglish])).toBe(indianEnglish);
  });
  it("prefers device Hindi to non-Indian Google voices", () => {
    expect(selectReportVoice([systemHindi, ukFemale])).toBe(systemHindi);
  });
  it("recognizes underscore locale names and falls back to device Indian voices", () => {
    const local = voice("Natural English", "en_IN");
    expect(selectReportVoice([local])).toBe(local);
  });
  it("always uses exact hi-IN even with an English fallback voice", () => {
    mockSpeech();
    expect(reportUtterance(2, 95, [ukFemale]).lang).toBe("hi-IN");
  });
  it("uses rate 0.8", () => {
    mockSpeech();
    expect(reportUtterance(2, 95, []).rate).toBe(0.8);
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
  it("falls back to the system voice when voices never load", () => {
    vi.useFakeTimers();
    const { synth } = mockSpeech();
    const { result, unmount } = renderHook(useReportSpeech);
    act(() => result.current(2, 95));
    act(() => vi.advanceTimersByTime(1000));
    expect(synth.speak).toHaveBeenCalledTimes(1);
    expect(synth.speak.mock.calls[0]?.[0].voice).toBeNull();
    unmount();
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