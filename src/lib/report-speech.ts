import { useEffect, useRef } from "react";
import { formatMoney } from "./units";
import { lowStockItems, type ItemStock } from "./stock";

const normalizedLanguage = (voice: SpeechSynthesisVoice) => voice.lang.toLowerCase().replaceAll("_", "-");

/** Prefer Google Hindi, then device Hindi, before Indian English fallbacks. */
export function selectReportVoice(voices: SpeechSynthesisVoice[]) {
  const google = voices.filter((voice) => /google/i.test(voice.name));
  const indianVoice = (language: string, list: SpeechSynthesisVoice[]) =>
    list.find((voice) => normalizedLanguage(voice) === language);
  return (
    indianVoice("hi-in", google) ??
    indianVoice("hi-in", voices) ??
    indianVoice("en-in", google) ??
    indianVoice("en-in", voices) ??
    google.find((voice) => normalizedLanguage(voice).startsWith("en") && /female/i.test(voice.name)) ??
    google.find((voice) => normalizedLanguage(voice).startsWith("en"))
  );
}

export function reportUtterance(orders: number, revenue: number, voices: SpeechSynthesisVoice[], stock: ItemStock[] = []) {
  const low = lowStockItems(stock);
  const summary = `Aaj aapne ${orders} orders liye. Total collection ${formatMoney(revenue)} rupaye hua.`;
  const text = low.length
    ? `${summary} ${low.map((item) => `Dhyan dein, ${item.name} ka stock sirf ${item.remaining} bacha hai, naya order karein.`).join(" ")}`
    : summary;
  const utterance = new SpeechSynthesisUtterance(
    text,
  );
  const voice = selectReportVoice(voices);
  if (voice) utterance.voice = voice;
  utterance.lang = "hi-IN";
  utterance.rate = 0.8;
  utterance.volume = 1.0;
  utterance.pitch = 1;
  return utterance;
}

export function useReportSpeech() {
  const cleanup = useRef<(() => void) | null>(null);
  useEffect(() => () => cleanup.current?.(), []);

  return (orders: number, revenue: number, stock: ItemStock[] = []) => {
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
      synth.speak(reportUtterance(orders, revenue, synth.getVoices(), stock));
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