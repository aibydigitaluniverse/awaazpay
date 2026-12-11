import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Mic, Square, LoaderCircle, Check, RotateCcw } from "lucide-react";
import { Button } from "./ui/button";
import { cn } from "@/lib/utils";
import { recognizeOrder } from "@/lib/voice-order.functions";
import { transcribeSarvam, sarvamStatus, MISSING_KEY_MESSAGE } from "@/lib/sarvam.functions";
import { LANGUAGES } from "@/lib/voice-order";
import type { Line, MenuItem } from "@/lib/parse-order";
import { formatMoney, formatQuantity, lineAmount, UNIT_LABELS } from "@/lib/units";

type State = "idle" | "starting" | "recording" | "transcribing" | "processing" | "review";
export function VoiceOrder({ menu, current = [], orderLabel, onConfirm }: { menu: MenuItem[]; current?: Line[]; orderLabel?: string | undefined; onConfirm: (lines: Line[], transcript: string) => void }) {
  const recognize = useServerFn(recognizeOrder);
  const transcribe = useServerFn(transcribeSarvam);
  const checkSarvam = useServerFn(sarvamStatus);
  const [voiceReady, setVoiceReady] = useState(true);
  const [state, setState] = useState<State>("idle");
  const [language, setLanguage] = useState("auto");
  const [seconds, setSeconds] = useState(0);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [draft, setDraft] = useState<Line[]>([]);
  const [draftReady, setDraftReady] = useState(false);
  const [unclear, setUnclear] = useState<string[]>([]);
  const recorder = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const mounted = useRef(true);
  const starting = useRef(false);
  useEffect(() => { mounted.current = true; return () => {
    mounted.current = false;
    if (recorder.current) { recorder.current.onstop = null; if (recorder.current.state !== "inactive") recorder.current.stop(); }
    stream.current?.getTracks().forEach((t) => t.stop());
  }; }, []);
  useEffect(() => { checkSarvam().then((r) => { if (mounted.current) setVoiceReady(r.configured); }).catch(() => {}); }, [checkSarvam]);
  useEffect(() => {
    if (state !== "recording") return;
    const timer = setInterval(() => setSeconds((n) => n + 1), 1000);
    return () => clearInterval(timer);
  }, [state]);
  useEffect(() => { if (seconds >= 45 && recorder.current?.state === "recording") recorder.current.stop(); }, [seconds]);

  async function interpret(audio?: Blob) {
    setState(audio ? "transcribing" : "processing"); setError(""); setDraft([]); setDraftReady(false); setUnclear([]);
    try {
      let transcript = text;
      if (audio) {
        const recording = new FormData();
        recording.set("file", audio, audio.type.includes("ogg") ? "order.ogg" : "order.webm");
        transcript = await transcribe({ data: recording });
        if (!mounted.current) return;
        setText(transcript); setState("processing");
      }
      const form = new FormData();
      form.set("menu", JSON.stringify(menu)); form.set("language", language);
      form.set("current", JSON.stringify(current.map((l) => ({ id: l.item.id, qty: l.qty, unit: l.item.unit ?? "unit" }))));
      form.set("text", transcript);
      const result = await recognize({ data: form });
      if (!mounted.current) return;
      setText(result.transcript); setDraft(result.lines); setUnclear(result.unclear);
      setDraftReady(!result.error); setError(result.error);
      setState("review");
    } catch (e) {
      if (mounted.current && e instanceof Error && e.message === MISSING_KEY_MESSAGE) { setVoiceReady(false); setError(""); setState("idle"); return; }
      if (mounted.current) { setError("Didn't catch that. Tap to try again, or type the order."); setState("review"); }
    }
  }
  async function start() {
    if (starting.current) return;
    if (recorder.current?.state === "recording") { recorder.current.stop(); return; }
    setError(""); setState("starting"); starting.current = true;
    try {
      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") throw new Error("unsupported");
      try { window.speechSynthesis?.cancel(); } catch { /* a speech failure must not block recording */ }
      const media = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      if (!mounted.current) { media.getTracks().forEach((t) => t.stop()); return; }
      stream.current = media;
      const mime = ["audio/webm;codecs=opus", "audio/ogg;codecs=opus", "audio/webm", "audio/ogg"].find((t) => MediaRecorder.isTypeSupported(t));
      if (!mime) throw new Error("unsupported");
      const rec = new MediaRecorder(media, { mimeType: mime });
      recorder.current = rec;
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      rec.onstop = () => {
        media.getTracks().forEach((t) => t.stop()); recorder.current = null;
        const audio = new Blob(chunks, { type: rec.mimeType });
        if (!mounted.current) return;
        if (audio.size < 100) { setState("idle"); setError("No audio recorded. Please try again."); return; }
        void interpret(audio);
      };
      rec.onerror = () => { rec.onstop = null; if (rec.state !== "inactive") rec.stop(); media.getTracks().forEach((t) => t.stop()); setState("idle"); setError("Recording interrupted. Please try again."); };
       rec.start(); setSeconds(0); setText(""); setDraft([]); setDraftReady(false); setUnclear([]); setState("recording");
    } catch (e) {
      stream.current?.getTracks().forEach((t) => t.stop());
      if (mounted.current) {
        const name = e instanceof Error ? e.name : "";
        setError(name === "NotAllowedError" ? "Microphone blocked. Allow microphone access in your browser and try again." : name === "NotFoundError" ? "No microphone found. Connect a microphone or type the order." : "Microphone unavailable. Check microphone access or type the order.");
        setState("idle");
      }
    } finally { starting.current = false; }
  }
  const busy = state === "starting" || state === "transcribing" || state === "processing";
  const recording = state === "recording";
  const processing = state === "transcribing" || state === "processing";
  return (
    <div className="flex flex-col items-center gap-4 rounded-3xl border-4 border-foreground bg-card p-5">
      {processing && (
        <div role="status" aria-live="polite" aria-label="Processing order" className="fixed inset-0 z-40 flex flex-col items-center justify-center gap-8 bg-background/95 p-6 text-foreground">
          <div className="motion-safe:animate-pulse">
            <LoaderCircle aria-hidden="true" className="size-40 text-primary motion-safe:animate-spin sm:size-48" strokeWidth={3} />
          </div>
          <p className="text-center text-3xl font-black sm:text-5xl">PROCESSING...</p>
        </div>
      )}
      <label className="w-full font-bold">Spoken language
        <select value={language} disabled={busy || recording} onChange={(e) => setLanguage(e.target.value)} className="mt-1 h-16 w-full rounded-lg border-2 border-foreground bg-background px-2 text-lg font-bold">
          {LANGUAGES.map(([code, label]) => <option key={code} value={code}>{label}</option>)}
        </select>
      </label>
      {!voiceReady && <p role="alert" className="w-full rounded-lg border-4 border-foreground bg-saffron/20 p-3 text-lg font-bold">{MISSING_KEY_MESSAGE}</p>}
      <Button variant="default" onClick={start} disabled={busy || !menu.length || !voiceReady} aria-label={recording ? "Stop recording" : "Start recording"} aria-pressed={recording}
        className={cn("flex min-h-56 w-full flex-col items-center justify-center gap-3 rounded-3xl p-5 text-3xl font-black tracking-wide shadow-[0_8px_0_0_var(--foreground)] active:translate-y-1 sm:min-h-64 [&_svg]:size-24",
          recording ? "listening-flash bg-destructive text-destructive-foreground ring-4 ring-destructive/40 hover:bg-destructive" : "bg-saffron text-saffron-foreground hover:bg-saffron")}>
        {busy ? <LoaderCircle className="motion-safe:animate-spin" /> : recording ? <Square fill="currentColor" /> : <Mic />}
        {busy ? "PROCESSING…" : recording ? "LISTENING..." : "TAP TO SPEAK"}
      </Button>
      <div role="status" aria-live="polite" className="text-center">
        <p className="text-2xl font-black">{state === "starting" ? "Opening microphone…" : state === "transcribing" ? "Processing audio..." : state === "processing" ? "Understanding order…" : recording ? "Tap the big button to stop" : state === "review" ? "Check order" : "Tap to speak the order"}</p>
        {recording && <p className="text-xl font-black tabular-nums">{seconds}s · Stop recording</p>}
      </div>
      {error && <p role="alert" className="w-full rounded-lg bg-destructive/10 p-3 font-bold text-destructive">{error}</p>}
      {!recording && !busy && <div className="w-full space-y-3">
        <textarea aria-label="Order words" value={text} onChange={(e) => { setText(e.target.value); setDraft([]); setDraftReady(false); setUnclear([]); }} rows={2} placeholder={orderLabel ? `Changes to ${orderLabel}` : "Order words"} className="w-full resize-y rounded-lg border-2 border-foreground bg-background p-3 text-lg" />
        <Button variant="secondary" onClick={() => void interpret()} disabled={!text.trim() || !menu.length} className="h-16 w-full text-lg font-black"><Check /> Check words</Button>
      </div>}
      {unclear.length > 0 && <ul role="alert" className="w-full space-y-1 rounded-lg bg-destructive/10 p-3 text-destructive">{unclear.map((warning, i) => <li key={i}>{warning}</li>)}</ul>}
      {draftReady && <div className="w-full space-y-3 border-t-2 border-border pt-3">
        {!draft.length && <p className="text-lg font-bold">Remove all items from this order?</p>}
        <ul className="divide-y divide-border">{draft.map((l) => <li key={l.item.id} className="flex justify-between gap-3 py-2 text-lg font-bold"><span>{formatQuantity(l.qty)} {UNIT_LABELS[l.item.unit ?? "unit"]} × <span className="font-black">{l.item.name}</span></span><span className="shrink-0 font-black tabular-nums">₹{formatMoney(lineAmount(l.qty, l.item.rate))}</span></li>)}</ul>
        <p className="flex justify-between text-xl font-black tabular-nums"><span>TOTAL</span><span>₹{formatMoney(draft.reduce((sum, l) => sum + lineAmount(l.qty, l.item.rate), 0))}</span></p>
        <Button disabled={unclear.length > 0} onClick={() => { onConfirm(draft, text); setDraft([]); setDraftReady(false); setText(""); setState("idle"); }} className="h-auto min-h-16 w-full whitespace-normal text-xl font-black"><Check /> {orderLabel ? `Update ${orderLabel}` : "Confirm order"}</Button>
      </div>}
      {state === "review" && <Button variant="ghost" onClick={start} className="h-16 text-lg font-black"><RotateCcw /> Record again</Button>}
    </div>
  );
}