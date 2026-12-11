import logoAsset from "@/assets/awaazpay-logo.png.asset.json";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Settings, CheckCircle2, Trash2, Plus, Minus, X, RotateCcw, Volume2 } from "lucide-react";
import { type Line, type MenuItem } from "@/lib/parse-order";
import { VoiceOrder } from "@/components/voice-order";
import { nextOrderNumber, billAfterAdd } from "@/lib/order-session";
import { Button } from "@/components/ui/button";
import { UpiSettings } from "@/components/upi-settings";
import { lastPaidOrderNumber, recordSale, todayReport } from "@/lib/sales";
import { useReportSpeech } from "@/lib/report-speech";
import { remainingStock, type ItemStock } from "@/lib/stock";
import { paymentUri, UPI_STORAGE_KEY } from "@/lib/upi";
import {
  UNITS,
  UNIT_LABELS,
  compatibleUnits,
  convertQuantity,
  formatQuantity,
  formatMoney,
  lineAmount,
  quantityStep,
  steppedQuantity,
  type Unit,
} from "@/lib/units";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "AwaazPay — Voice POS for street vendors" },
      { name: "description", content: "Speak the order, get the bill and a UPI QR instantly." },
      { property: "og:title", content: "AwaazPay — Voice POS" },
      {
        property: "og:description",
        content: "Voice-first billing and UPI QR for food, drinks and produce by weight or serving.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: App,
});

const VENDOR = "AwaazPay Stall";

function App() {
  const announceReport = useReportSpeech();
  const [upiId, setUpiId] = useState("");
  useEffect(() => {
    setOrderNo(lastPaidOrderNumber());
    try {
      setUpiId(localStorage.getItem(UPI_STORAGE_KEY) ?? "");
    } catch {
      // Storage may be disabled; keep payment QR hidden until settings can be saved.
    }
  }, []);
  const [menu, setMenu] = useState<MenuItem[]>([
    { id: "1", name: "Chai", rate: 10, unit: "cup", startingStock: 50 },
    { id: "2", name: "Samosa", rate: 15, unit: "plate", startingStock: 20 },
    { id: "3", name: "Vada Pav", rate: 20, unit: "pcs" },
  ]);
  const [view, setView] = useState<"pos" | "menu">("pos");
  const [transcript, setTranscript] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [closedLines, setClosedLines] = useState<Line[]>([]);
  const [orderNo, setOrderNo] = useState(0);
  const [paid, setPaid] = useState(false);
  const [active, setActive] = useState(false);
  const [paymentFlash, setPaymentFlash] = useState(false);

  const total = lines.reduce((s, l) => s + lineAmount(l.qty, l.item.rate), 0);
  const stock = remainingStock(menu, closedLines, lines);

  function markPaid() {
    setPaid(true);
    setPaymentFlash(true);
    recordSale(orderNo, total);
    if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) return;
    // Speech is best effort: the PAID screen already confirms the payment, so a failing voice stays silent.
    try {
      const u = new SpeechSynthesisUtterance(`Order number ${orderNo} paid. ${total} rupees received.`);
      u.lang = "en-IN";
      u.rate = 0.95;
      u.volume = 1;
      const v = speechSynthesis.getVoices().find((x) => x.lang === "en-IN");
      if (v) u.voice = v;
      u.onerror = () => {};
      speechSynthesis.cancel();
      speechSynthesis.speak(u);
    } catch {
      // Nothing to do.
    }
  }

  function speakReport() {
    const { orders, revenue } = todayReport();
    announceReport(orders, revenue, stock);
  }

  function newOrder() {
    setClosedLines((previous) => [...previous, ...lines]);
    setLines([]);
    setTranscript("");
    setPaid(false);
    setActive(false);
  }

  function applyOrder(parsed: Line[], text: string) {
    // The reviewed draft or key tap already is the complete bill: replace it, never add it on top.
    if (!active) {
      setOrderNo((n) => nextOrderNumber(n, false, parsed.length > 0));
      if (parsed.length) setActive(true);
    }
    setLines(parsed.map((l) => ({ ...l })));
    setTranscript(text);
  }

  const upi = paymentUri(upiId, VENDOR, total, orderNo);

  return (
    <div className="min-h-screen bg-background text-foreground">
      {paymentFlash && (
        <div
          aria-hidden="true"
          className="payment-flash pointer-events-none fixed inset-0 z-50 bg-payment-flash"
          onAnimationEnd={() => setPaymentFlash(false)}
        />
      )}
      <header className="flex items-center justify-between border-b-4 border-foreground bg-primary px-4 py-4 text-primary-foreground sm:px-5">
        <h1 className="m-0">
          <img src={logoAsset.url} alt="AwaazPay" className="h-14 w-auto rounded-xl border-4 border-foreground bg-card px-2 py-1 sm:h-16" />
        </h1>
        <div className="flex items-center gap-2">
        <UpiSettings upiId={upiId} onSave={setUpiId} />
        <Button
          onClick={() => setView(view === "pos" ? "menu" : "pos")}
          className="flex h-16 items-center gap-2 rounded-xl bg-primary-foreground/15 px-3 py-3 text-lg font-black sm:px-4"
        >
          {view === "pos" ? (
            <>
              <Settings className="size-6" /> Menu
            </>
          ) : (
            <>
              <X className="size-6" /> Done
            </>
          )}
        </Button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl p-3 sm:p-4 md:p-6">
        {view === "menu" ? (
          <MenuEditor menu={menu} setMenu={setMenu} stock={stock} />
        ) : (
          <div className="grid gap-6 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
            <section className={`min-w-0 space-y-5 ${active ? "order-2 md:order-1" : ""}`}>
              {!paid && (
                <>
                  {active && <h2 className="text-2xl font-black">Amend Order #{orderNo}</h2>}
                  <VoiceOrder
                    key={JSON.stringify([lines, paid, orderNo, active])}
                    menu={[...menu.filter((m) => !lines.some((l) => l.item.id === m.id)), ...lines.map((l) => l.item)]}
                    current={lines}
                    orderLabel={active ? `Order #${orderNo}` : undefined}
                    onConfirm={applyOrder}
                  />
                  <QuickAdd
                    menu={menu}
                    stock={stock}
                    onAdd={(item, qty) => applyOrder(billAfterAdd(lines, item, qty), transcript)}
                  />
                </>
              )}
            </section>

            <section
              aria-label="Bill"
              className={`min-w-0 rounded-3xl border-4 border-foreground p-2 sm:p-5 ${paid ? "flex min-h-[680px] flex-col bg-paid-surface" : "bg-card"} ${active ? "order-1 md:order-2" : ""}`}
            >
              {paid ? (
                <div role="status" aria-live="polite" className="flex flex-1 flex-col items-center justify-center gap-5 py-8 text-center">
                  <CheckCircle2 aria-hidden="true" className="size-48 shrink-0 text-payment-flash sm:size-56" strokeWidth={3} />
                  <p className="text-5xl font-black">PAID</p>
                  <h2 className="text-3xl font-black">Order #{orderNo}</h2>
                  <p className="w-full break-all text-6xl font-black tabular-nums" aria-label={`Total amount ₹${formatMoney(total)}`}>₹{formatMoney(total)}</p>
                  <div className="mt-4 flex w-full flex-col gap-4">
                    <Button variant="secondary" onClick={newOrder} className="h-16 text-lg font-black">
                      <RotateCcw /> New order
                    </Button>
                    <Button variant="outline" onClick={speakReport} className="h-16 text-lg font-black">
                      <Volume2 /> Speak Report
                    </Button>
                    <Button variant="outline" onClick={() => setPaid(false)} className="h-auto min-h-16 whitespace-normal text-lg font-black">
                      <RotateCcw /> Amend order #{orderNo}
                    </Button>
                  </div>
                </div>
              ) : <>
              {active && (
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-3xl font-black">Order #{orderNo}</h2>
                  <div className="flex flex-wrap gap-2">
                  <Button variant="secondary" onClick={newOrder} className="h-16 text-lg font-black">
                    <RotateCcw /> New order
                  </Button>
                  <Button variant="outline" onClick={speakReport} className="h-16 text-lg font-black">
                    <Volume2 /> Speak Report
                  </Button>
                  </div>
                </div>
              )}
              {!upi && (
                <p role="status" className="mb-4 rounded-lg border-2 border-border bg-muted p-3 font-bold">
                  Please set your UPI ID in Settings to generate a QR code.
                </p>
              )}
              {!lines.length ? (
                <div className="flex min-h-64 items-center justify-center text-center text-xl text-muted-foreground">
                  {active ? `Order #${orderNo} is empty.` : "No active order."}
                </div>
              ) : (
                <div className="space-y-4">
                  <ul className="divide-y-2 divide-border">
                    {lines.map((l) => (
                      <li key={l.item.id} className="space-y-4 p-4">
                        <div className="flex items-start justify-between gap-3 text-xl">
                          <span className="min-w-0 break-words font-black">{l.item.name}</span>
                          <span className="shrink-0 text-2xl font-black tabular-nums">₹{formatMoney(lineAmount(l.qty, l.item.rate))}</span>
                        </div>
                        <p className="font-bold text-muted-foreground">
                          ₹{formatMoney(l.item.rate)} / {UNIT_LABELS[l.item.unit ?? "unit"]}
                        </p>
                        <div className="flex flex-col items-end gap-3">
                          <QuantityControl
                            item={l.item}
                            qty={l.qty}
                            disabled={paid}
                            onChange={(qty) =>
                              setLines((ls) => ls.map((line) => (line.item.id === l.item.id ? { ...line, qty } : line)))
                            }
                          />
                          <Button
                            variant="ghost"
                            size="icon"
                            disabled={paid}
                            aria-label={`Remove ${l.item.name}`}
                            onClick={() => setLines((ls) => ls.filter((line) => line.item.id !== l.item.id))}
                          >
                            <Trash2 className="text-destructive" />
                          </Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                  {transcript && <p className="rounded-lg bg-muted p-3 text-muted-foreground">{transcript}</p>}
                  <div className="space-y-2 rounded-xl bg-primary p-4 text-primary-foreground">
                    <span className="text-2xl font-bold">TOTAL</span>
                    <p className="break-all text-6xl font-black tabular-nums" aria-label={`Total amount ₹${formatMoney(total)}`}>₹{formatMoney(total)}</p>
                  </div>
                    <div className="flex flex-col items-center gap-4">
                      {upi && <>
                        <div className="shrink-0 rounded-lg border-4 border-foreground bg-card p-1" aria-label="UPI payment QR code">
                          <QRCodeSVG value={upi} size={250} level="M" marginSize={4} />
                        </div>
                        <p className="text-center text-base font-bold text-muted-foreground">
                          Scan to pay <span className="font-black text-foreground">₹{formatMoney(total)}</span> via any UPI app
                        </p>
                      </>}
                      <Button
                        variant="outline"
                        onClick={markPaid}
                        className="h-auto w-full whitespace-normal rounded-xl border-2 border-muted-foreground/60 bg-transparent p-3 text-base font-bold text-muted-foreground shadow-none"
                      >
                        Vendor: Mark as Paid (Test)
                      </Button>
                    </div>
                </div>
              )}
              </>}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}

function QuantityControl({
  item,
  qty,
  onChange,
  disabled = false,
}: {
  item: MenuItem;
  qty: number;
  onChange: (qty: number) => void;
  disabled?: boolean;
}) {
  const pricingUnit = item.unit ?? "unit";
  const [unit, setUnit] = useState<Unit>(pricingUnit);
  const activeUnit = compatibleUnits(pricingUnit).includes(unit) ? unit : pricingUnit;
  const displayed = formatQuantity(convertQuantity(qty, pricingUnit, activeUnit));
  const [draft, setDraft] = useState<string | null>(null);
  const invalid = draft !== null && (!(Number(draft) > 0) || !Number.isFinite(Number(draft)));
  const displayQty = convertQuantity(qty, pricingUnit, activeUnit);
  const step = (direction: 1 | -1) => {
    setDraft(null);
    onChange(convertQuantity(steppedQuantity(displayQty, activeUnit, direction), activeUnit, pricingUnit));
  };
  return (
    <div className="w-full min-w-0 flex-1">
      <div className="grid grid-cols-[4rem_minmax(0,1fr)_4rem] gap-2">
        <Button
          variant="secondary"
          size="icon"
          className="size-16 border-4 border-foreground bg-destructive text-destructive-foreground hover:bg-destructive [&_svg]:size-8"
          aria-label={`Decrease ${item.name}`}
          title={`Decrease by ${quantityStep(activeUnit)} ${UNIT_LABELS[activeUnit]}`}
          disabled={disabled || steppedQuantity(displayQty, activeUnit, -1) <= 0}
          onClick={() => step(-1)}
        >
          <Minus strokeWidth={3} />
        </Button>
        <input
          type="number"
          min="0.000001"
          step="any"
          inputMode="decimal"
          aria-label={`Quantity for ${item.name}`}
          disabled={disabled}
          value={draft ?? displayed}
          onChange={(e) => {
            const value = e.target.value;
            setDraft(value);
            const n = Number(value);
            if (n > 0 && Number.isFinite(n)) onChange(convertQuantity(n, activeUnit, pricingUnit));
          }}
          onBlur={() => setDraft(null)}
          aria-invalid={invalid}
          className="h-16 w-full min-w-0 rounded-lg border-2 border-foreground bg-background px-2 text-center text-xl font-black tabular-nums disabled:opacity-60"
        />
        <Button
          variant="secondary"
          size="icon"
          className="size-16 border-4 border-foreground bg-success text-success-foreground hover:bg-success [&_svg]:size-8"
          aria-label={`Increase ${item.name}`}
          title={`Increase by ${quantityStep(activeUnit)} ${UNIT_LABELS[activeUnit]}`}
          disabled={disabled}
          onClick={() => step(1)}
        >
          <Plus strokeWidth={3} />
        </Button>
        <select
          aria-label={`Quantity unit for ${item.name}`}
          disabled={disabled}
          value={activeUnit}
          onChange={(e) => {
            setUnit(e.target.value as Unit);
            setDraft(null);
          }}
          className="col-span-3 h-16 w-full rounded-lg border-2 border-foreground bg-background px-2 text-lg font-bold disabled:opacity-60"
        >
          {compatibleUnits(pricingUnit).map((u) => (
            <option key={u} value={u}>
              {UNIT_LABELS[u]}
            </option>
          ))}
        </select>
      </div>
      {invalid && (
        <p role="alert" className="text-sm text-destructive">
          Enter a quantity greater than zero.
        </p>
      )}
    </div>
  );
}

function QuickAdd({ menu, onAdd, stock }: { menu: MenuItem[]; onAdd: (m: MenuItem, qty: number) => void; stock: ItemStock[] }) {
  return (
    <div className="space-y-3">
      <h2 className="text-xl font-black">Quick add — tap a key</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {menu.map((item) => (
          <QuickAddKey key={item.id} item={item} onAdd={onAdd} remaining={stock.find((entry) => entry.id === item.id)?.remaining} />
        ))}
      </div>
    </div>
  );
}

function QuickAddKey({ item, onAdd, remaining }: { item: MenuItem; onAdd: (m: MenuItem, qty: number) => void; remaining: number | undefined }) {
  return (
    <Button
      aria-label={`Add ${item.name}`}
      onClick={() => onAdd(item, 1)}
      className="flex h-auto min-h-32 w-full flex-col items-start justify-between gap-1 rounded-2xl bg-card text-foreground p-4 text-left whitespace-normal shadow-[0_6px_0_0_var(--foreground)] active:translate-y-1 active:shadow-none [&_svg]:size-8"
    >
      <span className="flex w-full items-start justify-between gap-1 text-xl font-black leading-tight">
        <span className="min-w-0 break-words">{item.name}</span>
        <Plus strokeWidth={3} className="shrink-0 text-primary" />
      </span>
      <span className="text-2xl font-black tabular-nums">₹{formatMoney(item.rate)}</span>
      <span className="text-sm font-bold text-muted-foreground">per {UNIT_LABELS[item.unit ?? "unit"]}</span>
      {remaining !== undefined && <span className={`text-sm font-black ${remaining <= 5 ? "text-destructive" : "text-muted-foreground"}`}>Stock: {formatQuantity(remaining)} {UNIT_LABELS[item.unit ?? "unit"]}</span>}
    </Button>
  );
}

function UnitSelect({ value, onChange, label }: { value: Unit; onChange: (unit: Unit) => void; label: string }) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value as Unit)}
      className="h-16 max-w-full rounded-lg border-2 border-foreground bg-background px-3 text-lg font-bold"
    >
      {UNITS.map((u) => (
        <option key={u} value={u}>
          {UNIT_LABELS[u]}
        </option>
      ))}
    </select>
  );
}

function MenuEditor({ menu, setMenu, stock }: { menu: MenuItem[]; setMenu: (f: (m: MenuItem[]) => MenuItem[]) => void; stock: ItemStock[] }) {
  const [name, setName] = useState("");
  const [rate, setRate] = useState("");
  const [unit, setUnit] = useState<Unit>("pcs");
  const [startingStock, setStartingStock] = useState("");
  const [error, setError] = useState("");
  const add = () => {
    const r = Number(rate);
    if (!name.trim() || !(r > 0) || !Number.isFinite(r)) {
      setError("Enter an item name and a price greater than zero.");
      return;
    }
    const count = Number(startingStock);
    if (startingStock !== "" && (!Number.isFinite(count) || count < 0)) {
      setError("Starting stock must be zero or greater.");
      return;
    }
    setMenu((m) => [...m, { id: String(Date.now()), name: name.trim(), rate: r, unit, ...(startingStock !== "" ? { startingStock: count } : {}) }]);
    setName("");
    setRate("");
    setStartingStock("");
    setError("");
  };
  return (
    <div className="mx-auto max-w-xl space-y-5 p-2">
      <h2 className="text-3xl font-black">Menu & Rates</h2>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
        className="space-y-3"
      >
        <label className="block font-bold">
          Item name
          <input
            aria-label="Item name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Tomato"
            className="mt-1 h-16 w-full rounded-lg border-2 border-foreground bg-background px-3 text-xl font-bold"
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="min-w-0 font-bold">
            Price (₹)
            <input
              type="number"
              min="0.01"
              step="0.01"
              aria-label="Item price"
              value={rate}
              onChange={(e) => setRate(e.target.value)}
              placeholder="₹"
              inputMode="decimal"
              className="mt-1 h-16 w-full rounded-lg border-2 border-foreground bg-background px-3 text-xl font-black tabular-nums"
            />
          </label>
          <label className="flex min-w-0 flex-col gap-1 font-bold">
            Price per
            <UnitSelect value={unit} onChange={setUnit} label="Item pricing unit" />
          </label>
        </div>
        <label className="block font-bold">
          Starting stock ({UNIT_LABELS[unit]})
          <input type="number" min="0" step="any" inputMode="decimal" aria-label="Item starting stock" value={startingStock} onChange={(e) => setStartingStock(e.target.value)} placeholder="Not tracked" className="mt-1 h-16 w-full rounded-lg border-2 border-foreground bg-background px-3 text-xl font-bold" />
        </label>
        {error && (
          <p role="alert" className="text-destructive">
            {error}
          </p>
        )}
        <Button type="submit" className="h-16 w-full text-lg font-black">
          <Plus /> Add item
        </Button>
      </form>
      <ul className="divide-y-2 divide-border">
        {menu.map((m) => (
          <li key={m.id} className="space-y-2 py-4">
            <div className="flex items-center justify-between gap-2">
              <span className="min-w-0 break-words text-xl font-black">{m.name}</span>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setMenu((x) => x.filter((i) => i.id !== m.id))}
                aria-label={`Delete ${m.name}`}
              >
                <Trash2 className="text-destructive" />
              </Button>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xl font-black">₹</span>
              <input
                type="number"
                min="0.01"
                step="0.01"
                inputMode="decimal"
                aria-label={`Price for ${m.name}`}
                defaultValue={m.rate}
                onBlur={(e) => {
                  const rate = Number(e.target.value);
                  if (rate > 0 && Number.isFinite(rate))
                    setMenu((items) => items.map((item) => (item.id === m.id ? { ...item, rate } : item)));
                  else e.target.value = String(m.rate);
                }}
                className="h-16 w-24 min-w-0 flex-1 rounded-lg border-2 border-foreground bg-background px-3 text-xl font-black tabular-nums"
              />
              <span className="font-bold">per</span>
              <UnitSelect
                value={m.unit ?? "unit"}
                label={`Pricing unit for ${m.name}`}
                onChange={(unit) =>
                  setMenu((items) => items.map((item) => (item.id === m.id ? { ...item, unit } : item)))
                }
              />
            </div>
            <label className="block font-bold">
              Starting stock ({UNIT_LABELS[m.unit ?? "unit"]})
              <input type="number" min="0" step="any" inputMode="decimal" aria-label={`Starting stock for ${m.name}`} defaultValue={m.startingStock ?? ""} placeholder="Not tracked" onBlur={(e) => {
                const value = e.target.value;
                const startingStock = Number(value);
                if (value === "") {
                  setMenu((items) => items.map((item) => {
                    if (item.id !== m.id) return item;
                    const { startingStock: omitted, ...rest } = item;
                    return rest;
                  }));
                } else if (Number.isFinite(startingStock) && startingStock >= 0) {
                  setMenu((items) => items.map((item) => item.id === m.id ? { ...item, startingStock } : item));
                } else e.target.value = String(m.startingStock ?? "");
              }} className="mt-1 h-16 w-full rounded-lg border-2 border-foreground bg-background px-3 text-xl font-bold" />
            </label>
            {stock.find((entry) => entry.id === m.id) && <p className="font-bold">Remaining stock: {formatQuantity(stock.find((entry) => entry.id === m.id)?.remaining ?? 0)} {UNIT_LABELS[m.unit ?? "unit"]}</p>}
          </li>
        ))}
      </ul>
    </div>
  );
}
