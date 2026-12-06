import { useEffect, useRef } from "react";
import { formatMoney } from "./units";

const normalizedLanguage = (voice: SpeechSynthesisVoice) => voice.lang.toLowerCase().replaceAll("_", "-");

/** Prefer Google's Indian voices, then other Google English, then device Indian voices. */
export function selectReportVoice(voices: SpeechSynthesisVoice[]) {
  const google = voices.filter((voice) => /google/i.test(voice.name));
  const indianVoice = (language: string, list: SpeechSynthesisVoice[]) =>
    list.find((voice) => normalizedLanguage(voice) === language);
  return (
    indianVoice("hi-in", google) ??
    indianVoice("en-in", google) ??
    google.find((voice) => normalizedLanguage(voice).startsWith("en") && /female/i.test(voice.name)) ??
    google.find((voice) => normalizedLanguage(voice).startsWith("en")) ??
    indianVoice("hi-in", voices) ??
    indianVoice("en-in", voices)
  );
}

export function reportUtterance(orders: number, revenue: number, voices: SpeechSynthesisVoice[]) {
  const utterance = new SpeechSynthesisUtterance(
    `Aaj ka total ${orders} orders. Collection ${formatMoney(revenue)} rupaye.`,
  );
  const voice = selectReportVoice(voices);
  if (voice) utterance.voice = voice;
  utterance.lang = voice?.lang ?? "hi-IN";
  utterance.rate = 0.9;
  utterance.volume = 1.0;
  utterance.pitch = 1;
  return utterance;
}

export function useReportSpeech() {
  const cleanup = useRef<(() => void) | null>(null);
  useEffect(() => () => cleanup.current?.(), []);

  return (orders: number, revenue: number) => {
    if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) return;
    cleanup.current?.();
    const synth = window.speechSynthesis;
    synth.cancel();
    let spoken = false;
    let timeout: ReturnType<typeof setTimeout> | undefined;
    const detach = () => {
      synth.removeEventListener("voiceschanged", onVoicesChanged);
      if (timeout !== undefined) clearTimeout(timeout);
    };
    const announce = () => {
      if (spoken) return;
      spoken = true;
      detach();
      synth.speak(reportUtterance(orders, revenue, synth.getVoices()));
    };
    const onVoicesChanged = () => {
      if (synth.getVoices().length > 0) announce();
    };
    cleanup.current = () => {
      spoken = true;
      detach();
      synth.cancel();
    };
    if (synth.getVoices().length > 0) {
      announce();
    } else {
      synth.addEventListener("voiceschanged", onVoicesChanged);
      // Some browsers never emit voiceschanged; retain a bounded default-voice fallback.
      timeout = setTimeout(announce, 1000);
    }
  };
}