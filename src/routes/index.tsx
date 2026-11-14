import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Mic, Settings, CheckCircle2, Trash2, Plus, X, RotateCcw } from "lucide-react";
import { parseOrder, type Line, type MenuItem } from "@/lib/parse-order";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "BoliBill — Voice POS for street vendors" },
      { name: "description", content: "Speak the order, get the bill and a UPI QR instantly." },
      { property: "og:title", content: "BoliBill — Voice POS" },
      { property: "og:description", content: "Voice-first billing and UPI QR for chai stalls and street food." },
    ],
  }),
  component: App,
});

const UPI_ID = "bolibill@upi";
const VENDOR = "BoliBill Stall";

function App() {
  const [menu, setMenu] = useState<MenuItem[]>([
    { id: "1", name: "Chai", rate: 10 },
    { id: "2", name: "Samosa", rate: 15 },
    { id: "3", name: "Vada Pav", rate: 20 },
  ]);
  const [view, setView] = useState<"pos" | "menu">("pos");
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [error, setError] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [orderNo, setOrderNo] = useState(0);
  const [paid, setPaid] = useState(false);
  const recRef = useRef<any>(null);

  const total = lines.reduce((s, l) => s + l.qty * l.item.rate, 0);

  useEffect(() => () => recRef.current?.abort?.(), []);

  function listen() {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { setError("Voice not supported in this browser. Try Chrome."); return; }
    setError(""); setTranscript("");
    const rec = new SR();
    rec.lang = "en-IN"; rec.interimResults = false; rec.maxAlternatives = 1;
    let got = false;
    rec.onresult = (e: any) => {
      got = true;
      const text = e.results[0][0].transcript as string;
      setTranscript(text);
      const parsed = parseOrder(text, menu);
      if (!parsed.length) { setError("Didn't catch that, tap to try again"); return; }
      setLines(parsed); setPaid(false); setOrderNo((n) => n + 1);
    };
    rec.onerror = () => setError("Didn't catch that, tap to try again");
    rec.onend = () => { setListening(false); if (!got) setError((e) => e || "Didn't catch that, tap to try again"); };
    recRef.current = rec;
    setListening(true);
    rec.start();
  }

  function markPaid() {
    setPaid(true);
    const u = new SpeechSynthesisUtterance(`Order number ${orderNo} paid. ${total} rupees received.`);
    u.lang = "en-IN"; u.rate = 0.95; u.volume = 1;
    const v = speechSynthesis.getVoices().find((x) => x.lang === "en-IN");
    if (v) u.voice = v;
    speechSynthesis.cancel(); speechSynthesis.speak(u);
  }

  function newOrder() { setLines([]); setTranscript(""); setPaid(false); setError(""); }

  const upi = `upi://pay?pa=${UPI_ID}&pn=${encodeURIComponent(VENDOR)}&am=${total.toFixed(2)}&cu=INR&tn=${encodeURIComponent("Order " + orderNo)}`;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="flex items-center justify-between bg-primary px-5 py-4 text-primary-foreground">
        <h1 className="text-3xl font-black tracking-tight">Boli<span className="text-accent">Bill</span></h1>
        <button onClick={() => setView(view === "pos" ? "menu" : "pos")} className="flex items-center gap-2 rounded-xl bg-primary-foreground/15 px-4 py-3 text-lg font-bold">
          {view === "pos" ? <><Settings className="size-6" /> Menu</> : <><X className="size-6" /> Done</>}
        </button>
      </header>

      <main className="mx-auto max-w-5xl p-4 md:p-6">
        {view === "menu" ? <MenuEditor menu={menu} setMenu={setMenu} /> : (
          <div className="grid gap-6 md:grid-cols-2">
            <section className="space-y-5">
              <div className="flex flex-col items-center gap-4 rounded-3xl border-4 border-foreground bg-card p-6">
                <button onClick={listen} disabled={listening} aria-label="Speak order"
                  className={`flex size-44 items-center justify-center rounded-full bg-accent text-accent-foreground shadow-[0_8px_0_0_var(--foreground)] transition active:translate-y-2 active:shadow-none ${listening ? "animate-pulse ring-8 ring-accent/40" : ""}`}>
                  <Mic className="size-24" strokeWidth={2.5} />
                </button>
                <p className="text-2xl font-black">{listening ? "Listening…" : "Tap & speak order"}</p>
                <p className="text-center text-muted-foreground">e.g. "5 cup chai and 2 plate samosa"</p>
                {transcript && <p className="w-full rounded-xl bg-muted p-3 text-center text-lg italic">"{transcript}"</p>}
                {error && <button onClick={listen} className="w-full rounded-xl bg-destructive p-4 text-xl font-bold text-destructive-foreground">{error}</button>}
              </div>
              <QuickAdd menu={menu} onAdd={(item) => {
                if (!lines.length || paid) { setOrderNo((n) => n + 1); setPaid(false); }
                setLines((ls) => {
                  const base = paid ? [] : ls;
                  const ex = base.find((l) => l.item.id === item.id);
                  return ex ? base.map((l) => l === ex ? { ...l, qty: l.qty + 1 } : l) : [...base, { item, qty: 1 }];
                });
              }} />
            </section>

            <section className="rounded-3xl border-4 border-foreground bg-card p-5">
              {!lines.length ? (
                <div className="flex h-full min-h-64 items-center justify-center text-center text-xl text-muted-foreground">No active order.<br />Speak to start one.</div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-3xl font-black">Order #{orderNo}</h2>
                    <button onClick={newOrder} className="flex items-center gap-1 rounded-lg bg-muted px-3 py-2 font-bold"><RotateCcw className="size-5" /> New</button>
                  </div>
                  <ul className="divide-y-2 divide-border">
                    {lines.map((l) => (
                      <li key={l.item.id} className="flex items-center justify-between py-2 text-xl">
                        <span className="font-bold">{l.qty} × {l.item.name}</span>
                        <span className="tabular-nums">₹{l.qty * l.item.rate}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="flex items-center justify-between rounded-xl bg-primary p-4 text-primary-foreground">
                    <span className="text-2xl font-bold">TOTAL</span>
                    <span className="text-4xl font-black tabular-nums">₹{total}</span>
                  </div>
                  {paid ? (
                    <div className="flex flex-col items-center gap-2 rounded-2xl bg-success p-6 text-success-foreground">
                      <CheckCircle2 className="size-28" strokeWidth={2.5} />
                      <p className="text-4xl font-black">PAID</p>
                      <p className="text-lg">Order #{orderNo} · ₹{total}</p>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-4">
                      <div className="rounded-2xl bg-white p-4"><QRCodeSVG value={upi} size={220} level="M" /></div>
                      <p className="text-center text-sm text-muted-foreground">Scan to pay ₹{total} via any UPI app</p>
                      <button onClick={markPaid} className="w-full rounded-2xl bg-success p-5 text-xl font-black text-success-foreground shadow-[0_6px_0_0_var(--foreground)] active:translate-y-1 active:shadow-none">
                        Simulate Payment Received
                      </button>
                    </div>
                  )}
                </div>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}

function QuickAdd({ menu, onAdd }: { menu: MenuItem[]; onAdd: (m: MenuItem) => void }) {
  return (
    <div>
      <p className="mb-2 font-bold text-muted-foreground">Or tap to add:</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {menu.map((m) => (
          <button key={m.id} onClick={() => onAdd(m)} className="rounded-2xl border-4 border-foreground bg-secondary p-3 text-left text-secondary-foreground active:scale-95">
            <div className="text-lg font-black">{m.name}</div><div>₹{m.rate}</div>
          </button>
        ))}
      </div>
    </div>
  );
}

function MenuEditor({ menu, setMenu }: { menu: MenuItem[]; setMenu: (f: (m: MenuItem[]) => MenuItem[]) => void }) {
  const [name, setName] = useState(""); const [rate, setRate] = useState("");
  const add = () => {
    const r = Number(rate);
    if (!name.trim() || !(r > 0)) return;
    setMenu((m) => [...m, { id: String(Date.now()), name: name.trim(), rate: r }]);
    setName(""); setRate("");
  };
  return (
    <div className="mx-auto max-w-xl space-y-4 rounded-3xl border-4 border-foreground bg-card p-5">
      <h2 className="text-3xl font-black">Menu & Rates</h2>
      <div className="flex gap-2">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Item (e.g. Chai)" className="min-w-0 flex-1 rounded-xl border-4 border-foreground bg-background p-3 text-xl" />
        <input value={rate} onChange={(e) => setRate(e.target.value)} placeholder="₹" inputMode="numeric" className="w-24 rounded-xl border-4 border-foreground bg-background p-3 text-xl" />
        <button onClick={add} aria-label="Add item" className="rounded-xl bg-accent px-4 text-accent-foreground"><Plus className="size-7" /></button>
      </div>
      <ul className="divide-y-2 divide-border">
        {menu.map((m) => (
          <li key={m.id} className="flex items-center justify-between py-3 text-xl">
            <span className="font-bold">{m.name}</span>
            <span className="flex items-center gap-4">₹{m.rate}
              <button onClick={() => setMenu((x) => x.filter((i) => i.id !== m.id))} aria-label={`Delete ${m.name}`} className="text-destructive"><Trash2 className="size-6" /></button>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
