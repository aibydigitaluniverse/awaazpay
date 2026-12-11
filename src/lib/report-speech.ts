import { useEffect, useRef } from "react";
import { formatMoney } from "./units";
import { lowStockItems, type ItemStock } from "./stock";

const normalizedLanguage = (voice: SpeechSynthesisVoice) => voice.lang.toLowerCase().replaceAll("_", "-");

const INDIAN_LANGUAGES = ["hi-in", "en-in"];

/** The first Hindi or Indian English voice in the device's list, otherwise the device's first voice. */
export function selectReportVoice(voices: SpeechSynthesisVoice[]) {
  return voices.find((voice) => INDIAN_LANGUAGES.includes(normalizedLanguage(voice))) ?? voices[0];
}

export function reportUtterance(orders: number, revenue: number, voices: SpeechSynthesisVoice[], stock: ItemStock[] = []) {
  const low = lowStockItems(stock);
  const summary = `${low.length ? "Aaj ke total" : "Aaj total"} ${orders} orders. Earning ${formatMoney(revenue)} rupees.`;
  const text = low.length
    ? `${summary} ${low.map((item) => `Warning: ${item.name} ka balance stock ${item.remaining} hai. Please restock.`).join(" ")}`
    : summary;
  const utterance = new SpeechSynthesisUtterance(
    text,
  );
  const voice = selectReportVoice(voices);
  if (voice) utterance.voice = voice;
  // Match the voice's own language so a non-Indian fallback reads "rupees" and "earning" normally.
  utterance.lang = voice ? voice.lang.replaceAll("_", "-") : "hi-IN";
  utterance.rate = 0.85;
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
    try {
      synth.cancel();
    } catch {
      // Nothing to do.
    }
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
      // Speech is best effort: a failing voice stays silent and the on-screen totals remain.
      try {
        const utterance = reportUtterance(orders, revenue, synth.getVoices(), stock);
        utterance.onerror = () => {};
        synth.speak(utterance);
      } catch {
        // Nothing to do.
      }
    };
    const onVoicesChanged = () => {
      if (selectReportVoice(synth.getVoices())) announce();
    };
    cleanup.current = () => {
      spoken = true;
      detach();
      synth.cancel();
    };
    if (selectReportVoice(synth.getVoices())) {
      announce();
    } else {
      synth.addEventListener("voiceschanged", onVoicesChanged);
      // Bound voice loading; an empty list still speaks with the browser's default voice.
      timeout = setTimeout(announce, 1000);
    }
  };
}