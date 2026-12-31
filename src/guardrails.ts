import { edgeSide, type Part } from "./catalog";
import { hairpinLead, rad, type Step, type Stock } from "./engine";

export function railOffset(p: Part, w: number, dir: number, addons: Part[], side: number) {
  const wide = p.hairpin || addons.some(a => a.edge && edgeSide(a, dir) === side);
  return side * ((p.exit === "pit" ? w : w / 2) + (wide ? 100 : 0));
}

export function protectOuterCurves(steps: Step[], parts: Part[], w: number, stock: Stock) {
  if (!stock["85220"] && !(stock["85509"] && stock["85219"])) return steps;
  const curves = new Set(parts.filter(p => p.r && p.angle).map(p => p.id));
  const protectedSteps = steps.map((s): Step => curves.has(s.id)
    ? { ...s, guardrail: s.dir > 0 ? "left" : "right" }
    : s);
  const full = measureRails(protectedSteps, parts, w, stock, true);
  if (!full.supported) return steps;
  if (!full.missingMM && !full.missingSupports) return protectedSteps;

  // Fit whole pieces in track order. A shorter curve may still fit after a skip.
  const result = steps.slice();
  for (const [i, candidate] of protectedSteps.entries()) {
    if (candidate === steps[i]) continue;
    result[i] = candidate;
    const plan = measureRails(result, parts, w, stock, true);
    if (plan.missingMM || plan.missingSupports) result[i] = steps[i];
  }
  return result;
}

export type RailFitting = { side: number; fraction: number; kind: "cap" | "join" | "support" };

type Links = { next: number | null }[];
export type RailExtension = { side: number; from: number; to: number };

export function railPlan(steps: Step[], parts: Part[], w: number, stock: Stock,
  joined: boolean, free?: Links) {
  const base = measureRails(steps, parts, w, stock, joined, free);
  if (!base.mm || base.mm >= base.available || base.missingSupports) return base;
  // Preserve full-piece rails before spending the remaining stock on overhangs.
  for (const distance of [100, 75, 50, 25]) {
    const plan = measureRails(steps, parts, w, stock, joined, free, distance);
    if (!plan.missingMM && !plan.missingSupports && plan.missingFittings <= base.missingFittings)
      return plan;
  }
  return base;
}

function measureRails(steps: Step[], parts: Part[], w: number, stock: Stock,
  joined: boolean, free?: Links, extension = 0) {
  const catalog = new Map(parts.map(p => [p.id, p]));
  const extensions = steps.map((): RailExtension[] => []);
  const links = steps.map((_, i) => free ? free[i].next : i + 1 < steps.length ? i + 1 : joined ? 0 : null);
  const incoming = new Map<number, number>();
  links.forEach((j, i) => { if (j !== null) incoming.set(j, i); });
  const supported = catalog.has("85509") && catalog.has("85219");
  const kits = supported ? stock["85220"] ?? 0 : 0;
  function supply(id: string, perKit: number) {
    return { needed: 0, installed: 0, available: supported ? kits * perKit + (stock[id] ?? 0) : 0 };
  }
  const caps = supply("terminal-85219", 12);
  const joins = supply("conector-85219", 6);
  const fittings = steps.map((): RailFitting[] => []);
  const holders = kits * 24 + (supported ? stock["85219"] ?? 0 : 0);
  function place(index: number, side: number, fraction: number, kind: "cap" | "join") {
    const item = kind === "cap" ? caps : joins;
    item.needed++;
    if (item.installed >= item.available) return;
    item.installed++;
    fittings[index].push({ side, fraction, kind });
  }
  // Cut kit strips first, then rolls. Only splices inside a run need a join.
  let boundary = kits ? 3000 : 20000;
  let mm = 0, supports = 0;
  const runs: { ids: number[]; length: number; qty: number }[] = [];
  for (const side of [-1, 1]) {
    const offsets = steps.map(s => {
      if (s.guardrail !== "both" && s.guardrail !== (side < 0 ? "left" : "right")) return null;
      const addons = parts.filter(a => s.attachments?.includes(a.id));
      return railOffset(catalog.get(s.id)!, w, s.dir, addons, side);
    });
    const tails = new Map<number, { before: number; after: number }>();
    if (extension) steps.forEach((s, i) => {
      const p = catalog.get(s.id)!;
      if (offsets[i] !== null || p.r || !p.l || p.exit) return;
      const offset = railOffset(p, w, s.dir, parts.filter(a => s.attachments?.includes(a.id)), side);
      const meets = (j: number | null | undefined) =>
        j != null && offsets[j] === offset && !!catalog.get(steps[j].id)?.r;
      const before = meets(incoming.get(i)) ? Math.min(extension, p.l) : 0;
      const after = meets(links[i]) ? Math.min(extension, p.l) : 0;
      if (before + after >= p.l) {
        offsets[i] = offset;
        extensions[i].push({ side, from: 0, to: 1 });
      } else if (before || after) {
        tails.set(i, { before, after });
      }
    });
    const previous = new Map<number, number>();
    const next = steps.map((_, i) => {
      const j = links[i];
      if (j === null || offsets[i] === null || offsets[i] !== offsets[j]) return null;
      previous.set(j, i);
      return j;
    });
    const seen = new Set<number>();
    function measure(start: number) {
      if (offsets[start] === null || seen.has(start)) return;
      let length = 0;
      const ids: number[] = [];
      const lengths: number[] = [];
      for (let i: number | null = start; i !== null && !seen.has(i); i = next[i]) {
        seen.add(i);
        ids.push(i);
        const s = steps[i], p = catalog.get(s.id)!;
        const span = (p.hairpin ? 2 * hairpinLead : p.l) +
          (p.r - offsets[i]! * s.dir) * Math.abs(p.angle) * rad;
        lengths.push(span);
        length += span;
      }
      const last = ids[ids.length - 1];
      if (next[last] === start) place(start, side, 0, "join");
      else {
        const prev = incoming.get(start), following = links[last];
        if (prev !== undefined) {
          const span = tails.get(prev)?.after;
          if (span) {
            ids.unshift(prev);
            lengths.unshift(span);
            length += span;
            extensions[prev].push({ side, from: 1 - span / catalog.get(steps[prev].id)!.l, to: 1 });
          }
        }
        if (following !== null) {
          const span = tails.get(following)?.before;
          if (span) {
            ids.push(following);
            lengths.push(span);
            length += span;
            extensions[following].push({ side, from: 0, to: span / catalog.get(steps[following].id)!.l });
          }
        }
        place(ids[0], side, tails.has(ids[0]) ? 1 - lengths[0] / catalog.get(steps[ids[0]].id)!.l : 0, "cap");
        const end = ids[ids.length - 1];
        place(end, side, tails.has(end) ? lengths[lengths.length - 1] / catalog.get(steps[end].id)!.l : 1, "cap");
      }
      function fraction(i: number, distance: number) {
        const id = ids[i];
        if (!tails.has(id)) return distance / lengths[i];
        const size = catalog.get(steps[id].id)!.l;
        return (distance + (i === 0 ? size - lengths[i] : 0)) / size;
      }
      let cursor = mm;
      ids.forEach((id, i) => {
        const end = cursor + lengths[i];
        while (supported && boundary <= end + 1e-7) {
          if (boundary < mm + length - 1e-7)
            place(id, side, Math.min(1, fraction(i, boundary - cursor)), "join");
          boundary += boundary < kits * 3000 ? 3000 : 20000;
        }
        cursor = end;
      });
      const qty = Math.max(2, Math.ceil(length / 125));
      // Space the available supports along the entire run, including curved edges.
      const installed = Math.max(0, Math.min(qty, holders - supports));
      let piece = 0, startMM = 0;
      for (let i = 0; i < installed; i++) {
        const distance = length * (i + 0.5) / installed;
        while (piece < ids.length - 1 && distance >= startMM + lengths[piece]) {
          startMM += lengths[piece++];
        }
        fittings[ids[piece]].push({
          side, kind: "support", fraction: fraction(piece, distance - startMM),
        });
      }
      runs.push({ids, length, qty});
      mm += length;
      supports += qty;
    }
    // Start with open runs, then visit closed loops.
    steps.forEach((_, i) => { if (!previous.has(i)) measure(i); });
    steps.forEach((_, i) => measure(i));
  }
  const available = kits * 3000 + (supported ? stock["85509"] ?? 0 : 0) * 20000;
  const missingMM = Math.max(0, mm - available);
  const missingSupports = Math.max(0, supports - holders);
  const used: Stock = {};
  if (supported && mm) {
    const opened = Math.min(kits, Math.max(Math.ceil(mm / 3000), Math.ceil(supports / 24),
      Math.ceil(caps.installed / 12), Math.ceil(joins.installed / 6)));
    if (caps.installed > opened * 12) used["terminal-85219"] = caps.installed - opened * 12;
    if (joins.installed > opened * 6) used["conector-85219"] = joins.installed - opened * 6;
    if (opened) used["85220"] = opened;
    if (mm > opened * 3000) used["85509"] = Math.ceil((mm - opened * 3000) / 20000);
    if (supports > opened * 24) used["85219"] = supports - opened * 24;
  }
  const short = new Set<number>();
  let length = 0, count = 0;
  for (const run of runs) {
    length += run.length;
    count += run.qty;
    if (supported && (length > available || count > holders))
      run.ids.forEach(i => short.add(i));
  }
  const missingFittings = supported ? caps.needed - caps.installed + joins.needed - joins.installed : 0;
  return { mm, supports, available, holders, missingMM, missingSupports, supported, used, short, fittings, caps, joins, missingFittings, extensions };
}
