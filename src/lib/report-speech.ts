import { useEffect, useRef } from "react";
import { formatMoney } from "./units";
import { lowStockItems, type ItemStock } from "./stock";

const normalizedLanguage = (voice: SpeechSynthesisVoice) => voice.lang.toLowerCase().replaceAll("_", "-");

/** Only Google voices are eligible; prefer Hindi and Indian English. */
export function selectReportVoice(voices: SpeechSynthesisVoice[]) {
  const google = voices.filter((voice) => /google/i.test(voice.name));
  const indianVoice = (language: string, list: SpeechSynthesisVoice[]) =>
    list.find((voice) => normalizedLanguage(voice) === language);
  return (
    indianVoice("hi-in", google) ??
    indianVoice("en-in", google) ??
    google.find((voice) => normalizedLanguage(voice).startsWith("en") && /female/i.test(voice.name)) ??
    google.find((voice) => normalizedLanguage(voice).startsWith("en")) ??
    google[0]
  );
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
  utterance.lang = "hi-IN";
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
      const voices = synth.getVoices();
      if (!selectReportVoice(voices)) {
        window.alert("Speak Report needs a Google voice, but none is available on this device. Enable a Google speech voice or try a device with Google voices.");
        return;
      }
      synth.speak(reportUtterance(orders, revenue, voices, stock));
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
      // Bound voice loading; warn instead of silently using a non-Google voice.
      timeout = setTimeout(announce, 1000);
    }
  };
}