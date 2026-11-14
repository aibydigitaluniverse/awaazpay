import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Mic, Settings, CheckCircle2, Trash2, Plus, X, RotateCcw } from "lucide-react";
import { parseOrder, type Line, type MenuItem } from "@/lib/parse-order";
import { Button } from "@/components/ui/button";
import { UNITS, UNIT_LABELS, compatibleUnits, convertQuantity, formatQuantity, formatMoney, lineAmount, type Unit } from "@/lib/units";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "BoliBill — Voice POS for street vendors" },
      { name: "description", content: "Speak the order, get the bill and a UPI QR instantly." },
      { property: "og:title", content: "BoliBill — Voice POS" },
      { property: "og:description", content: "Voice-first billing and UPI QR for food, drinks and produce by weight or serving." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: App,
});

const UPI_ID = "bolibill@upi";
const VENDOR = "BoliBill Stall";

function App() {
  const [menu, setMenu] = useState<MenuItem[]>([
    { id: "1", name: "Chai", rate: 10, unit: "cup" },
    { id: "2", name: "Samosa", rate: 15, unit: "plate" },
    { id: "3", name: "Vada Pav", rate: 20, unit: "pcs" },
  ]);
  const [view, setView] = useState<"pos" | "menu">("pos");
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [error, setError] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [orderNo, setOrderNo] = useState(0);
  const [paid, setPaid] = useState(false);
  const recRef = useRef<any>(null);

  const total = lines.reduce((s, l) => s + lineAmount(l.qty, l.item.rate), 0);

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
      const text = String(e.results[0][0].transcript);
      setTranscript(text);
      try {
        const parsed = parseOrder(text, menu);
        if (!parsed.length) { setError("Didn't catch that, tap to try again"); return; }
        setLines(parsed); setPaid(false); setOrderNo((n) => n + 1);
      } catch (error) {
        setError(error instanceof Error ? error.message : "Didn't catch that, tap to try again");
      }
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
        <h1 className="text-3xl font-black">Boli<span className="text-accent">Bill</span></h1>
        <Button onClick={() => setView(view === "pos" ? "menu" : "pos")} className="flex h-auto items-center gap-2 rounded-xl bg-primary-foreground/15 px-4 py-3 text-lg font-bold">
          {view === "pos" ? <><Settings className="size-6" /> Menu</> : <><X className="size-6" /> Done</>}
        </Button>
      </header>

      <main className="mx-auto max-w-5xl p-4 md:p-6">
        {view === "menu" ? <MenuEditor menu={menu} setMenu={setMenu} /> : (
          <div className="grid gap-6 md:grid-cols-2">
            <section className="space-y-5">
              <div className="flex flex-col items-center gap-4 rounded-3xl border-4 border-foreground bg-card p-6">
                <Button onClick={listen} disabled={listening} aria-label="Speak order"
                  className={`flex size-44 [&_svg]:size-24 items-center justify-center rounded-full bg-accent text-accent-foreground shadow-[0_8px_0_0_var(--foreground)] transition active:translate-y-2 active:shadow-none ${listening ? "animate-pulse ring-8 ring-accent/40" : ""}`}>
                  <Mic className="size-24" strokeWidth={2.5} />
                </Button>
                <p className="text-2xl font-black">{listening ? "Listening…" : "Tap & speak order"}</p>
                <p className="text-center text-muted-foreground">e.g. "5 cup chai and 2 plate samosa"</p>
                {transcript && <p className="w-full rounded-xl bg-muted p-3 text-center text-lg italic">"{transcript}"</p>}
                {error && <Button onClick={listen} className="h-auto w-full whitespace-normal rounded-xl bg-destructive p-4 text-xl font-bold text-destructive-foreground">{error}</Button>}
              </div>
              <QuickAdd menu={menu} onAdd={(item, qty) => {
                if (!lines.length || paid) { setOrderNo((n) => n + 1); setPaid(false); }
                setLines((ls) => {
                  const base = paid ? [] : ls;
                  const ex = base.find((l) => l.item.id === item.id);
                  return ex ? base.map((l) => l === ex ? { ...l, qty: l.qty + qty } : l) : [...base, { item, qty }];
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
                    <Button variant="secondary" onClick={newOrder} className="flex items-center gap-1 rounded-lg bg-muted text-foreground px-3 py-2 font-bold"><RotateCcw className="size-5" /> New</Button>
                  </div>
                  <ul className="divide-y-2 divide-border">
                    {lines.map((l) => (
                      <li key={l.item.id} className="space-y-2 py-3">
                        <div className="flex items-start justify-between gap-3 text-xl">
                          <span className="min-w-0 break-words font-bold">{l.item.name}</span>
                          <span className="shrink-0 tabular-nums">₹{formatMoney(lineAmount(l.qty, l.item.rate))}</span>
                        </div>
                        <p className="text-muted-foreground">₹{formatMoney(l.item.rate)} / {UNIT_LABELS[l.item.unit ?? "unit"]}</p>
                        <div className="flex items-center gap-2">
                          <QuantityControl item={l.item} qty={l.qty} disabled={paid} onChange={(qty) => setLines((ls) => ls.map((line) => line.item.id === l.item.id ? { ...line, qty } : line))} />
                          <Button variant="ghost" size="icon" disabled={paid} aria-label={`Remove ${l.item.name}`} onClick={() => setLines((ls) => ls.filter((line) => line.item.id !== l.item.id))}><Trash2 className="text-destructive" /></Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                  <div className="flex items-center justify-between rounded-xl bg-primary p-4 text-primary-foreground">
                    <span className="text-2xl font-bold">TOTAL</span>
                    <span className="text-4xl font-black tabular-nums">₹{formatMoney(total)}</span>
                  </div>
                  {paid ? (
                    <div className="flex flex-col items-center gap-2 rounded-2xl bg-success p-6 text-success-foreground">
                      <CheckCircle2 className="size-28" strokeWidth={2.5} />
                      <p className="text-4xl font-black">PAID</p>
                      <p className="text-lg">Order #{orderNo} · ₹{formatMoney(total)}</p>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-4">
                      <div className="rounded-2xl bg-card p-4"><QRCodeSVG value={upi} size={220} level="M" /></div>
                      <p className="text-center text-sm text-muted-foreground">Scan to pay ₹{formatMoney(total)} via any UPI app</p>
                      <Button onClick={markPaid} className="h-auto w-full whitespace-normal rounded-2xl bg-success p-5 text-xl font-black text-success-foreground shadow-[0_6px_0_0_var(--foreground)] active:translate-y-1 active:shadow-none">
                        Simulate Payment Received
                      </Button>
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

function QuantityControl({ item, qty, onChange, disabled = false }: { item: MenuItem; qty: number; onChange: (qty: number) => void; disabled?: boolean }) {
  const pricingUnit = item.unit ?? "unit";
  const [unit, setUnit] = useState<Unit>(pricingUnit);
  const activeUnit = compatibleUnits(pricingUnit).includes(unit) ? unit : pricingUnit;
  const displayed = formatQuantity(convertQuantity(qty, pricingUnit, activeUnit));
  const [draft, setDraft] = useState<string | null>(null);
  const invalid = draft !== null && (!(Number(draft) > 0) || !Number.isFinite(Number(draft)));
  return (
    <div className="min-w-0 flex-1">
      <div className="flex gap-2">
        <input type="number" min="0.000001" step="any" inputMode="decimal" aria-label={`Quantity for ${item.name}`} disabled={disabled} value={draft ?? displayed}
          onChange={(e) => { const value = e.target.value; setDraft(value); const n = Number(value); if (n > 0 && Number.isFinite(n)) onChange(convertQuantity(n, activeUnit, pricingUnit)); }}
          onBlur={() => setDraft(null)} aria-invalid={invalid} className="h-12 w-24 min-w-0 flex-1 rounded-lg border-2 border-foreground bg-background px-3 text-xl tabular-nums disabled:opacity-60" />
        <select aria-label={`Quantity unit for ${item.name}`} disabled={disabled} value={activeUnit} onChange={(e) => { setUnit(e.target.value as Unit); setDraft(null); }} className="h-12 rounded-lg border-2 border-foreground bg-background px-2 text-lg disabled:opacity-60">
          {compatibleUnits(pricingUnit).map((u) => <option key={u} value={u}>{UNIT_LABELS[u]}</option>)}
        </select>
      </div>
      {invalid && <p role="alert" className="text-sm text-destructive">Enter a quantity greater than zero.</p>}
    </div>
  );
}

function QuickAdd({ menu, onAdd }: { menu: MenuItem[]; onAdd: (m: MenuItem, qty: number) => void }) {
  const [selectedId, setSelectedId] = useState("");
  const [qty, setQty] = useState(1);
  const selected = menu.find((m) => m.id === selectedId);
  return (
    <div className="space-y-3">
      <p className="font-bold text-muted-foreground">Items</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {menu.map((m) => (
          <Button key={m.id} onClick={() => { setSelectedId(m.id); setQty(1); }} variant="secondary" className={`h-auto min-h-24 flex-col items-start whitespace-normal rounded-2xl border-4 p-3 text-left active:scale-95 ${selectedId === m.id ? "border-primary" : "border-foreground"}`}>
            <span className="break-words text-lg font-black">{m.name}</span><span>₹{formatMoney(m.rate)} / {UNIT_LABELS[m.unit ?? "unit"]}</span>
          </Button>
        ))}
      </div>
      {selected && <div className="space-y-3 border-t-2 border-border pt-3">
        <p className="text-xl font-bold">{selected.name}</p>
        <div className="flex flex-wrap items-start gap-2">
          <QuantityControl key={selected.id + (selected.unit ?? "unit")} item={selected} qty={qty} onChange={setQty} />
          <Button onClick={() => onAdd(selected, qty)} className="h-12 px-5 text-lg font-bold"><Plus /> Add</Button>
        </div>
        <p className="font-bold">₹{formatMoney(lineAmount(qty, selected.rate))}</p>
      </div>}
    </div>
  );
}

function UnitSelect({ value, onChange, label }: { value: Unit; onChange: (unit: Unit) => void; label: string }) {
  return <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value as Unit)} className="h-12 max-w-full rounded-lg border-2 border-foreground bg-background px-3 text-lg">
    {UNITS.map((u) => <option key={u} value={u}>{UNIT_LABELS[u]}</option>)}
  </select>;
}

function MenuEditor({ menu, setMenu }: { menu: MenuItem[]; setMenu: (f: (m: MenuItem[]) => MenuItem[]) => void }) {
  const [name, setName] = useState("");
  const [rate, setRate] = useState("");
  const [unit, setUnit] = useState<Unit>("pcs");
  const [error, setError] = useState("");
  const add = () => {
    const r = Number(rate);
    if (!name.trim() || !(r > 0) || !Number.isFinite(r)) { setError("Enter an item name and a price greater than zero."); return; }
    setMenu((m) => [...m, { id: String(Date.now()), name: name.trim(), rate: r, unit }]);
    setName(""); setRate(""); setError("");
  };
  return (
    <div className="mx-auto max-w-xl space-y-5 p-2">
      <h2 className="text-3xl font-black">Menu & Rates</h2>
      <form onSubmit={(e) => { e.preventDefault(); add(); }} className="space-y-3">
        <label className="block font-bold">Item name
          <input aria-label="Item name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Tomato" className="mt-1 h-12 w-full rounded-lg border-2 border-foreground bg-background px-3 text-xl" />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="min-w-0 font-bold">Price (₹)
            <input type="number" min="0.01" step="0.01" aria-label="Item price" value={rate} onChange={(e) => setRate(e.target.value)} placeholder="₹" inputMode="decimal" className="mt-1 h-12 w-full rounded-lg border-2 border-foreground bg-background px-3 text-xl" />
          </label>
          <label className="flex min-w-0 flex-col gap-1 font-bold">Price per
            <UnitSelect value={unit} onChange={setUnit} label="Item pricing unit" />
          </label>
        </div>
        {error && <p role="alert" className="text-destructive">{error}</p>}
        <Button type="submit" className="h-12 w-full text-lg font-bold"><Plus /> Add item</Button>
      </form>
      <ul className="divide-y-2 divide-border">
        {menu.map((m) => (
          <li key={m.id} className="space-y-2 py-4">
            <div className="flex items-center justify-between gap-2">
              <span className="min-w-0 break-words text-xl font-bold">{m.name}</span>
              <Button variant="ghost" size="icon" onClick={() => setMenu((x) => x.filter((i) => i.id !== m.id))} aria-label={`Delete ${m.name}`}><Trash2 className="text-destructive" /></Button>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xl font-bold">₹</span>
              <input type="number" min="0.01" step="0.01" inputMode="decimal" aria-label={`Price for ${m.name}`} defaultValue={m.rate} onBlur={(e) => { const rate = Number(e.target.value); if (rate > 0 && Number.isFinite(rate)) setMenu((items) => items.map((item) => item.id === m.id ? { ...item, rate } : item)); else e.target.value = String(m.rate); }} className="h-12 w-24 min-w-0 flex-1 rounded-lg border-2 border-foreground bg-background px-3 text-xl" />
              <span className="font-bold">per</span>
              <UnitSelect value={m.unit ?? "unit"} label={`Pricing unit for ${m.name}`} onChange={(unit) => setMenu((items) => items.map((item) => item.id === m.id ? { ...item, unit } : item))} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
