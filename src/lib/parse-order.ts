export type MenuItem = { id: string; name: string; rate: number };
export type Line = { item: MenuItem; qty: number };

const NUM: Record<string, number> = {
  one: 1, ek: 1, a: 1, an: 1, two: 2, do: 2, three: 3, teen: 3, four: 4, char: 4, chaar: 4,
  five: 5, paanch: 5, panch: 5, six: 6, chhe: 6, seven: 7, saat: 7, eight: 8, aath: 8,
  nine: 9, nau: 9, ten: 10, das: 10,
};

export function parseOrder(text: string, menu: MenuItem[]): Line[] {
  const words = text.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter(Boolean);
  const totals = new Map<string, Line>();
  let pending: number | null = null;
  for (let i = 0; i < words.length; i++) {
    const w = words[i]!;
    if (/^\d+$/.test(w)) { pending = parseInt(w, 10); continue; }
    if (w in NUM && !menu.some((m) => m.name.toLowerCase() === w)) { pending = NUM[w]!; continue; }
    const item = menu.find((m) => {
      const n = m.name.toLowerCase().split(/\s+/);
      return n.every((part, k) => (words[i + k] ?? "").startsWith(part.replace(/s$/, "")));
    });
    if (item) {
      const qty = pending ?? 1;
      const prev = totals.get(item.id);
      totals.set(item.id, { item, qty: (prev?.qty ?? 0) + qty });
      pending = null;
      i += item.name.split(/\s+/).length - 1;
    }
  }
  return [...totals.values()];
}
