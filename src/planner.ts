import { siteBounds, sceneConflicts, hardwareUsage } from "./installation";
import { traces, smoothTraces, type Circuit } from "./famous";
import { protectOuterCurves, railPlan } from "./guardrails";
import { finishShoulders } from "./shoulders";
import { equipment, validAttachments } from "./equipment";
import {
  family,
  alternativeAccessory,
  compatibleControl,
  projectParts,
  type WirelessMeasurements,
  pitExtensionCount,
  mountsOn,
  fourPairs,
  hairpinItems,
  availableUnits,
  kitItems,
  kitAvailable,
  unitsPerStep,
  type Part,
  type Profile,
} from "./catalog";
import { layout, counts, point, type Stock, type Step } from "./engine";
export type Style = "any" | "flat" | "technical" | "eight";
export const maxFourSections = 10;

export type Options = {
  site?: Parameters<typeof hardwareUsage>[0];
  legacy?: boolean;
  bridgeMM?: number;
  wirelessMM?: WirelessMeasurements;
  circuit?: Circuit;
  line: string;
  profile?: Profile;
  stock: Stock;
  limit: boolean;
  maximize?: boolean;
  seed: number;
  style: Style;
  width?: number;
  depth?: number;
  target?: number;
  digital?: boolean;
  fourStart?: boolean;
  fourLanes?: boolean;
  fourRows?: number;
  fourSections?: number;
  varyFour?: boolean;
  rotate?: boolean;
  required?: string[];
};
export function selectableParts(parts: Part[], stock: Stock) {
  return parts.filter(
    (p) => (p.r || p.l || p.mount) && availableUnits(p, stock) > 0,
  );
}
export type Plan = {
  steps: Step[];
  angle: number;
  style: Style;
  width: number;
  depth: number;
  one: number;
  two: number;
  signature: string;
  smooth?: boolean;
  mapped?: boolean;
  mapError?: number;
};
type Segment = {
  expansion?: Step;
  hairpin?: boolean;
  angle: number;
  radius?: number;
  length?: number;
  mapAngle?: number;
  bridge?: boolean;
  smooth?: boolean;
  mapped?: boolean;
  mapError?: number;
};
const straight = (length: number, bridge = false): Segment => ({
  length,
  angle: 0,
  bridge,
});
const arc = (angle: number, radius?: number): Segment => ({ angle, radius });
const repeat = (s: Segment[], n: number) =>
  Array.from({ length: n }, () => s).flat();
function rng(seed: number) {
  let v = seed >>> 0;
  return () => (v = (Math.imul(v, 1664525) + 1013904223) >>> 0) / 4294967296;
}
function order<T>(list: T[], rand: () => number) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
// Both loops turn through 360 degrees. Each added straight has an equal
// opposite run, so the crossing stays aligned as either lobe grows.
function eight(
  r: number,
  d: number,
  bend: number,
  x: number,
  y: number,
): Segment[] {
  return [
    straight(x, true),
    arc(d * bend, r),
    straight(y),
    arc(d * (180 - bend), r),
    straight(x),
    arc(d * 180, r),
    arc(-d * (180 - bend), r),
    straight(y),
    arc(-d * (180 + bend), r),
  ];
}
// Match the segment's length or angle with real parts and undo choices
// when later segments would exceed the available stock.
function assemble(
  path: Segment[],
  curves: Part[],
  lines: Part[],
  o: Options,
  random: () => number,
  kit: ReturnType<typeof equipment>,
  required: Set<string>,
  attachments: Part[],
) {
  const result: Step[] = [],
    used: Stock = {};
  if (o.fourStart) {
    const index = path.findIndex(
      (s) => s.expansion && s.expansion.fourSpan !== 0,
    );
    if (index < 0) return null;
    path = path.map((s, i) =>
      i === index
        ? { ...s, expansion: { ...s.expansion!, fourStart: true } }
        : s,
    );
  }
  // Reserve the entire expansion before backtracking over ordinary pieces.
  const reserved = counts(
    path.flatMap((s) => (s.expansion ? [s.expansion] : [])),
  );
  if (
    o.limit &&
    Object.entries(reserved).some(([id, n]) => n > (o.stock[id] ?? 0))
  )
    return null;
  Object.assign(used, reserved);
  let budget = o.maximize || path[0]?.mapped ? 650 : 200;
  const pitLength = 345 * pitExtensionCount(attachments.map((a) => a.id));
  const paired = o.line === "Evolution";
  const bridge = path.some((s) => s.bridge);
  const hasExit = lines.some((p) => p.exit);
  const priority = (p: Part) => (p.fixed ? (o.limit ? 1 : 0) : p.group ? 2 : 0);
  // Keep the shuffled order among standard and fixed straights in free mode.
  const rankLength = (p: Part) => (!o.limit && p.fixed ? 345 : p.l);
  const bankIds = new Set(curves.filter((p) => p.banked).map((p) => p.id));
  const choices = path.map((s, i) => {
    if (s.expansion) return [];
    const next = path[i + 1];
    const pool = s.angle
      ? curves.filter(
          (c) => !!s.hairpin === !!c.hairpin && (!s.radius || s.radius === c.r),
        )
      : lines.filter(
          (c) =>
            (c.bridge ? !!s.bridge : !s.bridge || !c.group) &&
            (!c.turn ||
              (next &&
                !next.hairpin &&
                Math.sign(next.angle) === c.turn &&
                (!next.radius || next.radius === c.r) &&
                Math.abs(next.angle) >= c.angle)),
        );
    const list = order(pool, random);
    if (o.maximize) {
      // Prefer more physical pieces per degree or millimetre.
      const span = (p: Part) => (p.l || p.angle) / unitsPerStep(p.id);
      list.sort((a, b) => span(a) - span(b) || priority(b) - priority(a));
    } else if (!s.angle)
      list.sort(
        (a, b) => priority(b) - priority(a) || rankLength(b) - rankLength(a),
      );
    else if (random() < 0.7) list.sort((a, b) => b.angle - a.angle);
    if (path[0]?.smooth && !o.maximize) {
      // Prefer the longest equivalent pieces and keep ordinary straights
      // unless a special part is required or needed to satisfy stock.
      if (s.angle) list.sort((a, b) => b.angle - a.angle);
      else
        list.sort((a, b) => Number(!!a.fixed) - Number(!!b.fixed) || b.l - a.l);
    }
    // Unrequested lane swaps can unbalance the two lobes of a mapped crossing.
    if (bridge && path[0]?.mapped && !s.angle && !o.limit)
      list.sort(
        (a, b) => Number(a.fixed === "cross") - Number(b.fixed === "cross"),
      );
    const rank = (p: Part) => kit.required.indexOf(p.id) + 1 || 3;
    if (!s.angle) list.sort((a, b) => rank(a) - rank(b));
    return list;
  });
  for (const id of required) {
    if (id === "30350" && path.some((p) => p.expansion)) continue;
    if (!used[id] && !choices.some((list) => list.some((p) => p.id === id)))
      return null;
  }
  function visit(
    i: number,
    remaining: number,
    hasModule: boolean,
    side = 1,
    turn = 0,
  ): boolean {
    if (--budget < 0 || result.length > 250) return false;
    if (i === path.length)
      return (
        kit.required.every((id) => used[id]) &&
        [...required].every((id) => used[id]) &&
        (!o.digital || hasModule) &&
        (!paired || side === 1) &&
        (!bridge || Math.abs(turn) < 1e-7)
      );
    const s = path[i];
    if (s.expansion) {
      result.push({ ...s.expansion });
      const degrees = s.expansion.fourBends!.reduce(
        (sum, b) => sum + 30 * b.dir,
        0,
      );
      if (
        visit(
          i + 1,
          Math.abs(path[i + 1]?.angle || path[i + 1]?.length || 0),
          hasModule,
          side,
          turn + side * degrees,
        )
      )
        return true;
      result.pop();
      return false;
    }
    if (remaining < 1e-7)
      return visit(
        i + 1,
        Math.abs(path[i + 1]?.angle || path[i + 1]?.length || 0),
        hasModule,
        side,
        turn,
      );
    const list = choices[i];
    const needed = (c: Part) =>
      required.has(c.id) && !used[c.id] && !kit.required.includes(c.id);
    const candidates =
      required.size && list.some(needed)
        ? [
            ...list.filter((c) => kit.required.includes(c.id) || needed(c)),
            ...list.filter((c) => !kit.required.includes(c.id) && !needed(c)),
          ]
        : list;
    for (const c of candidates) {
      if (
        c.id === "30344" &&
        attachments.some((p) => p.id === "30342") &&
        result.at(-1)?.id !== "20509"
      )
        continue;
      // Keep each banked bend at a single radius and inclination.
      if (s.angle && remaining < Math.abs(s.angle) - 1e-7) {
        const previous = result.at(-1)?.id;
        if ((c.banked || bankIds.has(previous ?? "")) && previous !== c.id)
          continue;
      }
      if (
        c.banked &&
        (Math.abs(s.angle) % c.angle ||
          !path[(i + path.length - 1) % path.length].length ||
          !path[(i + 1) % path.length].length)
      )
        continue;
      const amount =
        c.id === "30356" && used[c.id] ? c.l - pitLength : c.l || c.angle;
      if (c.turn && Math.abs(remaining - amount) > 1e-7) continue;
      if (kit.required.includes(c.id) && used[c.id]) continue;
      if (
        amount > remaining + 1e-7 ||
        ((o.limit || c.hairpin) &&
          (used[c.id] || 0) >= availableUnits(c, o.stock))
      )
        continue;
      used[c.id] = (used[c.id] || 0) + 1;
      const dir = c.turn ?? (s.angle < 0 ? -1 : 1);
      result.push({
        id: c.id,
        ...(c.measuredSpan ? { spanMM: c.measuredSpan } : {}),
        dir,
        ...(s.bridge || c.bridge ? { elevated: true } : {}),
      });
      const moduleUsed =
        hasModule ||
        !!c.exit ||
        (!!c.group &&
          !c.fixed &&
          !c.bridge &&
          !hasExit &&
          !kit.required.includes(c.id));
      // On an eight, opposite turns must still balance after lane swaps.
      const nextSide = c.fixed === "cross" ? -side : side;
      const nextTurn = turn + side * dir * c.angle;
      if (
        c.turn
          ? visit(
              i + 1,
              Math.abs(path[i + 1].angle) - c.angle,
              moduleUsed,
              nextSide,
              nextTurn,
            )
          : visit(i, remaining - amount, moduleUsed, nextSide, nextTurn)
      )
        return true;
      result.pop();
      used[c.id]--;
      if (budget <= 0) return false;
    }
    return false;
  }
  if (!visit(0, Math.abs(path[0].angle || path[0].length || 0), false))
    return null;
  const steps = kit.attach(result);
  for (const part of attachments) {
    if (steps.some((s) => s.attachments?.includes(part.id))) continue;
    const host = steps.find(
      (s) =>
        mountsOn(
          part,
          s.fourStart && part.mount === "30352" ? "30352" : s.id,
          s.elevated,
        ) &&
        (s.id === part.mount || (s.fourStart && part.mount === "30352")) &&
        validAttachments(s.id, [...(s.attachments ?? []), part.id]) &&
        !s.attachments?.includes(alternativeAccessory(part.id) ?? ""),
    );
    if (!host) return null;
    if (!host.attachments?.includes(part.id))
      host.attachments = [...(host.attachments ?? []), part.id];
  }
  return steps;
}
// Both leads cancel in a half-turn. The sockets coincide with an R1
// semicircle, but its footprint is different, so validate every variant.
function* withHairpins(
  paths: Generator<Segment[]>,
  hairpin: Part | undefined,
  capacity: number,
) {
  for (const path of paths) {
    if (hairpin && capacity) {
      const slots = path.flatMap((s, i) =>
        Math.abs(s.angle) >= hairpin.angle &&
        (!s.radius || s.radius === hairpin.r)
          ? [i]
          : [],
      );
      for (let n = Math.min(capacity, slots.length); n > 0; n--) {
        for (
          let start = 0;
          start <= (n === slots.length ? 0 : slots.length - 1);
          start++
        ) {
          const selected = new Set(
            Array.from(
              { length: n },
              (_, j) => slots[(start + j) % slots.length],
            ),
          );
          yield path.flatMap((s, i) => {
            if (!selected.has(i)) return [s];
            const angle = Math.sign(s.angle) * hairpin.angle;
            const bend: Segment = { angle, radius: hairpin.r, hairpin: true };
            return angle === s.angle
              ? [bend]
              : [bend, arc(s.angle - angle, s.radius)];
          });
        }
      }
    }
    yield path;
  }
}
function fourHeadings(count: number, random: () => number) {
  const headings: number[] = [];
  if (12 % count === 0) {
    for (let j = 0; j < count; j++) headings.push((j * 12) / count);
  } else {
    if (count % 2) headings.push(0, 4, 8);
    for (const j of order([0, 1, 2, 3, 4, 5], random)) {
      if (headings.length === count) break;
      if (!headings.includes(j) && !headings.includes(j + 6))
        headings.push(j, j + 6);
    }
    headings.sort((a, b) => a - b);
  }

  return headings;
}

// Vary the center pieces while keeping a matching displacement on the
// return leg. A shorter expansion can borrow ordinary straights outside
// its transitions without adding any parallel stock to the center.
function* variedFourTemplates(
  o: Options,
  standard: number,
  pairs: number[],
  radii: number[],
  random: () => number,
): Generator<Segment[]> {
  const count = o.fourSections!;
  const limit = o.fourRows ?? 8;
  if (!Number.isInteger(limit) || limit < 2 || limit > 123) return;
  const available = o.limit
    ? Math.floor(((o.stock["20509"] ?? 0) + (o.fourStart ? 2 : 0)) / 2)
    : Infinity;
  if (available < count + 1) return;
  const pick = <T>(list: T[]) => list[Math.floor(random() * list.length)];
  const attempts = Math.max(42, Math.floor(180 / count));
  for (let i = 0; i < attempts; i++) {
    const dir = random() < 0.5 ? -1 : 1;
    const compact = i < 12;
    const pool = order(pairs, random);
    const maxRows = compact ? 2 : Math.min(limit, available - count + 1);
    const rows = Array.from({ length: count }, (_, j) =>
      compact ? (j === 0 ? 2 : 1) : 1 + Math.floor(random() * maxRows),
    );
    if (rows.every((n) => n === rows[0])) rows[0] = rows[0] === 1 ? 2 : 1;
    if (rows.reduce((sum, n) => sum + n, 0) > available) continue;
    const section = (
      j: number,
      after: number,
      turns: number[],
      bands: number[],
    ): Segment => ({
      angle: 0,
      expansion: {
        id: "30350",
        dir: 1,
        fourSpan: rows[j],
        fourBends: turns.map((sign, k) => ({
          dir: sign,
          pair: bands[k],
          after,
        })),
      },
    });
    if ((o.style === "flat" || o.style === "any") && pool.length > 1) {
      const headings = fourHeadings(count, random);
      const turn = 12 % count === 0 ? 12 / count : 1;
      const radius = pick(radii);
      const [a, b] = pool;
      // Equal 180-degree displacements from A-B-A and B-A-B 60-degree arcs.
      // For thirds, repeat a six-bend sequence on opposite sides. Otherwise
      // use one radius per balanced set of headings (a pair or a triple).
      const bands = (h: number, j: number) => {
        if (count === 2) return j ? [b, b, a, a, b, b] : [a, a, b, b, a, a];
        if (count === 3)
          return Array.from({ length: 4 }, (_, k) => ((h + k) % 6 < 3 ? a : b));
        const group = count % 2 && h % 4 === 0 ? 0 : headings.indexOf(h % 6);
        return Array(turn).fill(pool[group % pool.length]);
      };
      const span = Math.max(...rows);
      yield headings.flatMap((h, j) => {
        const remaining = (headings[j + 1] ?? headings[0] + 12) - h - turn;
        return [
          straight(standard * (1 + span - rows[j])),
          section(j, rows[j], Array(turn).fill(dir), bands(h, j)),
          ...(remaining ? [arc(remaining * 30 * dir, radius)] : []),
        ];
      });
    }
    if (o.style === "flat") continue;
    const out: Segment[] = [],
      back: Segment[] = [];
    const radius = compact ? radii[i % radii.length] : pick(radii);
    for (let j = 0; j < count; j++) {
      const first = j % 2 === 0 ? out : back,
        second = j % 2 === 0 ? back : out;
      const before = compact ? 0 : Math.floor(random() * (rows[j] + 1));
      // A matched pair can use reversed radius order: the end pose of
      // opposite, equal-angle arcs depends only on the sum of the radii.
      if (j + 1 < count && pool.length > 1 && i % 2 === 0) {
        const k = compact ? 1 : pick([1, 2, 3]);
        const sign = compact ? -dir : pick([1, -1]);
        const turns = [...Array(k).fill(sign), ...Array(k).fill(-sign)];
        const bands = [...Array(k).fill(pool[0]), ...Array(k).fill(pool[1])];
        const span = Math.max(rows[j], rows[j + 1]) + 1;
        first.push(
          straight((span - rows[j]) * standard),
          section(j, rows[j], turns, bands),
        );
        second.push(
          straight((span - rows[j + 1]) * standard),
          section(j + 1, rows[j + 1], turns, bands.reverse()),
        );
        j++;
        continue;
      }
      // An independent S has a two-lane equivalent on the opposite leg.
      const pair = pool[j % pool.length];
      const [inner, outer] = fourPairs[pair].parts;
      const sign = compact ? -dir : pick([-1, 1]);
      const k = j < 2 ? 1 + j : pick([1, 2, 3]);
      const turns = [...Array(k).fill(sign), ...Array(k).fill(-sign)];
      first.push(section(j, before, turns, Array(2 * k).fill(pair)));
      second.push(
        straight((2 + before) * standard),
        arc(sign * 30 * k, inner.r),
        arc(-sign * 30 * k, outer.r),
        straight((2 + rows[j] - before) * standard),
      );
    }
    if (o.style === "technical" || o.style === "any")
      yield [...out, arc(180 * dir, radius), ...back, arc(180 * dir, radius)];
    if (o.style === "eight" || o.style === "any") {
      const path = eight(
        radius,
        dir,
        pick([60, 90, 120]),
        standard * pick([2, 3, 4, 5, 6]),
        standard,
      );
      path.splice(7, 1, ...back);
      path.splice(2, 1, ...out);
      yield path;
    }
  }
}

// A U-turn of radius (R + r)/2 has the same endpoints as three
// consecutive 60-degree bends of radii r, R, r. Opposing equal-angle
// bends also depend only on the sum of the radii. This lets one pair of
// kits close against ordinary two-lane curves on the return leg.
function* fourLaneTemplates(
  o: Options,
  curves: Part[],
  standard: number,
  random: () => number,
): Generator<Segment[]> {
  const radii = [...new Set(curves.filter((c) => !c.hairpin).map((c) => c.r))];
  const pick = <T>(a: T[]) => a[Math.floor(random() * a.length)];
  const pairs = fourPairs
    .map((_, i) => i)
    .filter((i) => fourPairs[i].parts.every((p) => radii.includes(p.r)));
  if (!pairs.length) return;
  const diagonal = Math.hypot(o.width ?? Infinity, o.depth ?? Infinity);
  const count = o.fourSections ?? 1;
  if (o.varyFour && count > 1) {
    yield* variedFourTemplates(o, standard, pairs, radii, random);
    return;
  }
  const rowsLimit = o.limit
    ? Math.min(
        123,
        Math.floor(
          ((o.stock["20509"] ?? 0) + (o.fourStart ? 2 : 0)) / (2 * count),
        ),
      )
    : 123;
  if (
    !rowsLimit ||
    (o.fourRows !== undefined &&
      (!Number.isInteger(o.fourRows) ||
        o.fourRows < 1 ||
        o.fourRows > rowsLimit))
  )
    return;
  for (
    let i = 0;
    i < (count === 1 ? 108 : Math.max(30, Math.ceil(120 / count)));
    i++
  ) {
    const pair = pairs[i % pairs.length];
    const [first, second] = fourPairs[pair].parts;
    const [r, R] = random() < 0.5 ? [first.r, second.r] : [second.r, first.r];
    const dir = random() < 0.5 ? -1 : 1;
    const rows =
      o.fourRows ??
      (i < 12
        ? 1
        : 1 +
          Math.floor(
            random() * Math.min(rowsLimit, o.maximize ? rowsLimit : 8),
          ));
    // The longer straight leg includes one transition and at least half the rows.
    if ((2 + Math.ceil(rows / 2)) * standard > diagonal + 1e-7) continue;
    const expansion = (after: number, turns: number[]): Segment => ({
      angle: 0,
      expansion: {
        id: "30350",
        dir: 1,
        fourSpan: rows,
        fourBends: turns.map((dir) => ({ after, pair, dir })),
      },
    });
    const gap = count === 1 ? 0 : standard * (i < 12 ? 1 : pick([1, 2, 3]));
    if (count > 1 && (o.style === "flat" || o.style === "any")) {
      // Closed sets of headings cancel equal displacements. For irregular
      // polygons, use opposite pairs plus a 120-degree triple for odd counts.
      const headings = fourHeadings(count, random);
      const turn = 12 % count === 0 ? 12 / count : 1;
      const section = expansion(Math.ceil(rows / 2), Array(turn).fill(dir));
      yield headings.flatMap((heading, j) => {
        const remaining =
          (headings[j + 1] ?? headings[0] + 12) - heading - turn;
        return [
          straight(gap),
          section,
          ...(remaining ? [arc(remaining * 30 * dir, r)] : []),
        ];
      });
    }
    if (count === 1 && (o.style === "flat" || o.style === "any")) {
      const after = Math.ceil(rows / 2);
      const extra = i < 12 ? (rows % 2 ? 0 : 1) : Math.floor(random() * 6);
      yield [
        straight(extra * standard),
        expansion(after, Array(6).fill(dir)),
        straight((extra + 2 * after - rows) * standard),
        arc(dir * 60, r),
        arc(dir * 60, R),
        arc(dir * 60, r),
      ];
    }
    const after = i < 12 ? 0 : Math.floor(random() * (rows + 1));
    const k = i < 12 ? 1 : pick([1, 2, 3]);
    const sign = i < 12 ? -dir : pick([dir, -dir]);
    const s = expansion(after, [
      ...Array(k).fill(sign),
      ...Array(k).fill(-sign),
    ]);
    const counterpart = [
      straight((2 + after) * standard),
      arc(sign * 30 * k, r),
      arc(-sign * 30 * k, R),
      straight((2 + rows - after) * standard),
    ];
    // Mirror each extra S on the other leg. With odd counts only the
    // unpaired section needs a conventional two-lane counterpart.
    const paired = repeat([straight(gap), s], Math.floor(count / 2));
    const outbound =
      count % 2 ? [...paired, ...(gap ? [straight(gap)] : []), s] : paired;
    const inbound =
      count % 2
        ? [...paired, ...(gap ? [straight(gap)] : []), ...counterpart]
        : paired;
    const radius =
      i < 12 ? radii[Math.floor(i / pairs.length) % radii.length] : pick(radii);
    if (o.style === "technical" || o.style === "any") {
      yield [
        ...outbound,
        arc(180 * dir, radius),
        ...inbound,
        arc(180 * dir, radius),
      ];
    }
    if (o.style === "eight" || o.style === "any") {
      const path = eight(
        radius,
        dir,
        pick([60, 90, 120]),
        standard * (1 + Math.floor(random() * 6)),
        standard,
      );
      // Replace the two opposite non-bridge legs. Keep the crossing straight.
      path.splice(7, 1, ...inbound);
      path.splice(2, 1, ...outbound);
      yield path;
    }
  }
}
// Positive turns are clockwise in the editor. Lowercase codes turn left.
// Resolve dimensions from the selected catalog, including in limited mode
// where the assembler can still substitute equivalent pieces.
const traceParts: Record<string, string> = {
  S: "20509",
  T: "20611",
  Q: "20612",
  A: "20571",
  B: "20577",
  C: "20572",
  D: "20573",
  E: "20578",
};
function fittedSegments(code: string, parts: Part[], bridge: boolean) {
  const path: Segment[] = [];
  for (const token of code) {
    const key = token.toUpperCase();
    const part = parts.find((p) => p.id === traceParts[key]);
    if (!part) return [];
    const previous = path.at(-1);
    if (part.l) {
      if (previous?.length) previous.length += part.l;
      else path.push(straight(part.l, bridge && !path.length));
    } else {
      const angle = part.angle * (token === key ? 1 : -1);
      if (previous?.radius === part.r && previous.angle * angle > 0)
        previous.angle += angle;
      else path.push(arc(angle, part.r));
    }
  }
  return path;
}
function* templates(
  o: Options,
  curves: Part[],
  lines: Part[],
  standard: number,
  random: () => number,
) {
  const lengths = lines.map((p) => p.l);
  const radii = [...new Set(curves.map((c) => c.r))];
  const pick = <T>(a: T[]) => a[Math.floor(random() * a.length)];
  if (o.circuit) {
    const { name, profile } = o.circuit;
    const bridge = name === "Suzuka" || name === "Autumn Ring";
    if (standard === 345 && !o.profile) {
      const { parts } = family(o.line);
      for (const trace of smoothTraces[name] ?? []) {
        const path = fittedSegments(trace.code, parts, bridge);
        if (!path.length) continue;
        Object.assign(path[0], {
          mapped: true,
          smooth: true,
          mapAngle: trace.angle,
          mapError: trace.error,
        });
        yield path;
      }
    }
    // Compact legacy fits use standard straights and R1 60-degree turns.
    // Group runs so the assembler can substitute equivalent catalog pieces.
    if (standard === 345 && Object.hasOwn(traces, name)) {
      for (const trace of traces[name]) {
        const code = typeof trace === "string" ? trace : trace.code;
        // Do not bring back alternating R1 bends on small tables.
        if (/LR|RL/.test(code)) continue;
        const runs = code.match(/S+|L+|R+/g)!;
        const path = runs.map((run, i) =>
          run[0] === "S"
            ? straight(run.length * standard, bridge && i === 0)
            : arc((run[0] === "L" ? -60 : 60) * run.length, 297),
        );
        path[0].mapped = true;
        if (typeof trace !== "string") {
          path[0].mapAngle = trace.angle;
          path[0].mapError = trace.error;
        }
        yield path;
      }
    }
    // Map-only circuits must not fall back to an unrelated schematic loop.
    if (!profile) return;
    const [x, y, z, triangle, bend, offset] = profile;
    for (const r of radii)
      for (const scale of [1, 2, 3]) {
        const unit = standard * scale;
        if (bridge) {
          yield eight(r, 1, 90, x * unit, y * unit);
          continue;
        }
        // Opposing S-bends cancel even when placed at different points on each leg.
        const path: Segment[] = [];
        for (let i = 0; i < 6; i++) {
          const span = [x, y, z][i % 3] + (i % 2 ? 0 : triangle);
          if (bend && i % 3 === 0) {
            const before = i === 0 ? offset : x - offset;
            path.push(
              straight(before * unit),
              arc(bend, r),
              arc(-bend, r),
              straight((span - before) * unit),
            );
          } else path.push(straight(span * unit));
          path.push(arc(60, r));
        }
        yield path;
      }
    return;
  }
  const flat = o.style === "flat" || o.style === "any";
  const bridges = o.style === "eight" || o.style === "any";
  const technical = o.style === "technical" || o.style === "any";
  const runs = [
    ...new Set([
      0,
      ...lengths,
      standard,
      2 * standard,
      3 * standard,
      4 * standard,
      5 * standard,
      6 * standard,
    ]),
  ];
  const d = () => (random() < 0.5 ? -1 : 1);
  if (o.maximize && flat) {
    // Try equal opposite runs, including mixed fractional lengths and long tables.
    const spans = new Set<number>();
    let combined = 0;
    for (const p of lines.filter((p) => !p.turn).sort((a, b) => a.l - b.l)) {
      const pairs = Math.min(
        125,
        Math.floor(o.stock[p.id] / (2 * unitsPerStep(p.id))),
      );
      for (let n = 1; n <= pairs; n++) {
        spans.add(n * p.l);
        combined += p.l;
        spans.add(combined);
      }
    }
    for (const x of spans)
      for (const r of radii) yield repeat([straight(x), arc(180, r)], 2);
  }
  if (bridges)
    for (const span of lines.filter((p) => p.bridge).map((p) => p.l))
      for (const r of radii)
        for (const a of [90, 60, 120])
          for (const y of [standard, 2 * standard, 4 * standard])
            yield eight(r, d(), a, span, y);
  // A few compact candidates keep small collections and small tables useful.
  for (const r of radii) {
    if (flat)
      for (const x of runs.slice(0, 7))
        yield repeat([straight(x), arc(180 * d(), r)], 2);
    if (bridges)
      for (const a of [120, 90, 60])
        for (const x of [standard, 2 * standard]) yield eight(r, d(), a, x, x);
  }

  // A six-sided circuit closes with three opposite pairs plus an optional
  // equilateral triangle. Unequal leg lengths break half-turn symmetry.
  if (flat)
    for (const r of radii) {
      const pieces = curves.filter((c) => c.r === r);
      if (!pieces.some((c) => 60 % c.angle === 0)) continue;
      for (let i = 0; i < 42; i++) {
        const size = () => Math.floor(random() * 4) * standard;
        const pairs = [size(), size(), size()];
        const triangle =
          i % 3 === 0 ? 0 : pick([standard, standard * 2, ...lengths]);
        const dir = d();
        const path: Segment[] = [];
        for (let j = 0; j < 6; j++)
          path.push(
            straight(pairs[j % 3] + (j % 2 ? 0 : triangle)),
            arc(60 * dir, r),
          );
        yield path;
      }
    }
  // Give even small collections a compact pair of S-bends before
  // trying wider and less regular technical layouts.
  if (technical)
    for (const c of curves)
      for (const x of [0, standard, 2 * standard]) {
        const sign = d(),
          k = c.angle * sign;
        yield repeat(
          [
            straight(x),
            arc(-k, c.r),
            arc(k, c.r),
            straight(x),
            arc(180 * sign, c.r),
          ],
          2,
        );
      }
  for (let i = 0; i < 360; i++) {
    const dir = d(),
      r = pick(radii),
      base = pick(curves.filter((c) => c.r === r)).angle;
    const length = () =>
      random() < 0.6
        ? pick(runs)
        : standard *
          (1 +
            Math.floor(
              random() *
                Math.min(18, Math.max(6, (o.target || 0) / (2 * standard))),
            ));
    if (bridges && (o.style === "eight" || i % 4 === 0)) {
      const bend = base * (1 + Math.floor(random() * (180 / base - 1)));
      yield eight(r, dir, bend, length() || standard, length() || standard);
      continue;
    }
    if (flat && (o.style === "flat" || i % 3 === 0)) {
      const count = pick([2, 2, 2, 3, 4, 6]),
        total = 360 / count;
      const first = base * Math.floor((random() * total) / base);
      yield repeat(
        [
          straight(length()),
          arc(first * dir, r),
          straight(length()),
          arc((total - first) * dir, random() < 0.55 ? r : undefined),
        ],
        count,
      );
      continue;
    }
    if (!technical) continue;
    // Any half-turn followed by a rotated copy closes. Random counter-turns
    // and independently sized gaps create chicanes and asymmetric bends.
    const half: Segment[] = [straight(length())];
    const kink = base * (random() < 0.22 ? 2 : 1);
    const first = pick([0, 0, base, 2 * base]);
    if (first) half.push(arc(first * dir, r), straight(length()));
    half.push(
      arc(-dir * kink, r),
      straight(random() < 0.55 ? 0 : length()),
      arc(dir * kink, r),
      straight(length()),
    );
    const remaining = 180 - first;
    if (remaining > 0) {
      const extra = remaining > base && random() < 0.5 ? base : 0;
      half.push(arc(dir * (remaining - extra), random() < 0.6 ? r : undefined));
      if (extra) half.push(straight(length()), arc(dir * extra, r));
    }
    yield repeat(half, 2);
  }
}
// All eight templates start with the elevated run on the positive X axis.
// Require a transverse centerline crossing, not just overlapping lane edges.
function crosses(t: ReturnType<typeof layout>, steps: Step[]) {
  const span = t.pieces
    .filter((p) => steps[p.i].elevated)
    .reduce((n, p) => n + p.p.l, 0);
  return t.pieces.some(({ i, at, p, dir }) => {
    if (steps[i].elevated) return false;
    const n = Math.max(1, p.angle * (p.turn ? 2 : 1));
    let a = at;
    for (let j = 1; j <= n; j++) {
      const b = point(at, p, dir, j / n);
      if (a.y * b.y <= 0 && Math.abs(b.y - a.y) > 1e-6) {
        const x = a.x - (a.y * (b.x - a.x)) / (b.y - a.y);
        if (x > 1e-5 && x < span - 1e-5) return true;
      }
      a = b;
    }
    return false;
  });
}
// Try the entire set first. On tight tables, retry individual mounts
// so an optional shoulder never invalidates an otherwise usable plan.
function* addCurveShoulders(
  o: Options,
  parts: Part[],
  steps: Step[],
  consumed: Stock,
  angle: number,
  base: ReturnType<typeof layout>,
): Generator<null, ReturnType<typeof layout>> {
  const options = parts.filter(
    (a) =>
      a.group === "Bordas" &&
      (a.edge || a.id === "20603") &&
      (o.stock[a.id] ?? 0) > (consumed[a.id] ?? 0),
  );
  if (!options.length) return base;
  const candidates = base.pieces.flatMap(({ p, i, attachments }) =>
    p.r || p.bridge || p.exit === "four" || p.fixed === "chicane"
      ? options
          .filter((a) => a.mount === p.id && !attachments.includes(a.id))
          .map((a) => ({ i, id: a.id }))
      : [],
  );
  if (!candidates.length) return base;
  const original = steps.slice();
  const reserved: Stock = {};
  const remaining = (key: string) =>
    Math.max(
      0,
      (o.stock[key] ?? 0) - (consumed[key] ?? 0) - (reserved[key] ?? 0),
    );
  function canFit(id: string) {
    const kit = kitItems(id);
    return kit
      ? kitAvailable(kit, remaining) > 0
      : remaining(id) >= unitsPerStep(id);
  }
  function reserve(id: string) {
    for (const [key, n] of Object.entries(
      kitItems(id) ?? { [id]: unitsPerStep(id) },
    ))
      reserved[key] = (reserved[key] ?? 0) + n;
  }
  function attach(i: number, id: string) {
    steps[i] = {
      ...steps[i],
      attachments: [...(steps[i].attachments ?? []), id],
    };
  }
  function validate() {
    const t = layout(o.line, steps, angle, o.profile);
    const b = siteBounds(t, o.site?.scene);
    return t.closed &&
      !sceneConflicts(t, o.site?.scene).size &&
      b.width <= (o.width ?? Infinity) + 1e-7 &&
      b.height <= (o.depth ?? Infinity) + 1e-7
      ? t
      : null;
  }
  for (const { i, id } of candidates) {
    if (canFit(id)) {
      attach(i, id);
      reserve(id);
    }
  }
  const full = validate();
  if (full) return full;
  steps.splice(0, steps.length, ...original);
  for (const id of Object.keys(reserved)) delete reserved[id];
  let result = base;
  for (const { i, id } of candidates) {
    if (!canFit(id)) continue;
    yield null;
    const previous = steps[i];
    attach(i, id);
    const test = validate();
    if (!test) steps[i] = previous;
    else {
      result = test;
      reserve(id);
    }
  }
  return result;
}

function* validated(o: Options): Generator<Plan | null> {
  if (o.required?.includes("30370"))
    o = { ...o, fourStart: true, fourLanes: true };
  if (
    o.fourStart &&
    (!o.fourLanes || o.legacy || (o.limit && !o.stock["30370"]))
  )
    return;
  const count = o.fourSections ?? 1;
  if (
    o.fourLanes &&
    (!["Digital 132", "Digital 124"].includes(o.line) ||
      o.profile ||
      !Number.isInteger(count) ||
      count < 1 ||
      count > maxFourSections ||
      (o.limit &&
        ((o.stock["30350"] ?? 0) < count || (o.stock["30351"] ?? 0) < count)))
  )
    return;
  const random = rng(o.seed),
    { parts: raw, w } = family(o.line, o.profile);
  const parts = projectParts(raw, o).filter((p) =>
    compatibleControl(p.id, o.legacy),
  );
  const available = (p: Part) => availableUnits(p, o.stock);
  const selected = new Set(o.required);
  const requested = selectableParts(parts, o.stock).filter((p) =>
    selected.has(p.id),
  );
  if (requested.length !== selected.size) return;
  function requirements(items: Part[]) {
    return {
      required: new Set(items.map((p) => p.mount ?? p.id)),
      attachments: items.filter((p) => p.mount),
    };
  }
  const normal = requirements(requested);
  const bundled = requirements(
    requested.filter((p) => !p.mount || !Object.hasOwn(hairpinItems, p.id)),
  );
  const usable = parts.filter(
    (p) => (!p.hairpin && !o.limit) || available(p) > 0,
  );
  const curves = usable.filter(
    (p) =>
      p.r &&
      !p.turn &&
      (!p.banked || normal.required.has(p.id) || available(p) > 0),
  );
  const kit = equipment(parts, o.stock, o.legacy);
  if (o.limit && kit.control && !o.stock[kit.central]) return;
  const extraPitLength = 345 * pitExtensionCount(o.required);
  const lines = usable
    .filter(
      (p) =>
        p.id !== "30370" &&
        p.l &&
        (normal.required.has(p.id) ||
          kit.required.includes(p.id) ||
          (p.fixed && (p.fixed !== "chicane" || available(p) > 0)) ||
          !p.group ||
          (p.bridge ? available(p) > 0 : !p.fixed && o.digital)),
    )
    .map((p) =>
      p.id === "30344" && selected.has("30342")
        ? { ...p, l: 690 }
        : p.id === "30356" && extraPitLength
          ? { ...p, l: p.l + extraPitLength }
          : p,
    );
  const W = o.width ?? Infinity,
    H = o.depth ?? Infinity;
  if (
    !curves.length ||
    Math.min(W, H) < w ||
    (o.digital &&
      !lines.some(
        (p) => p.group && !p.fixed && !p.bridge && !kit.required.includes(p.id),
      ))
  )
    return;
  const maxRun = lines.reduce((a, p) => a + p.l * available(p), 0);
  const totalAngle = usable
    .filter((p) => p.r && (!p.turn || o.digital || normal.required.has(p.id)))
    .reduce((a, p) => a + p.angle * available(p), 0);
  const seen = new Set<string>();
  const hairpin = curves.find((c) => c.hairpin);
  const paths = o.fourLanes
    ? fourLaneTemplates(o, curves, parts[0].l, random)
    : templates(o, curves, lines, parts[0].l, random);
  for (const path of withHairpins(
    paths,
    hairpin,
    hairpin ? available(hairpin) : 0,
  )) {
    yield null;
    const bridge = path.some((p) => p.bridge);
    const run = path.reduce((v, p) => v + (p.length || 0), 0);
    if (
      o.limit &&
      (run > maxRun + 1e-6 ||
        path.reduce((v, p) => v + Math.abs(p.angle), 0) > totalAngle)
    )
      continue;
    if (path.some((p) => (p.length || 0) > Math.hypot(W, H))) continue;
    const { required, attachments } = path.some((s) => s.hairpin)
      ? bundled
      : normal;
    const steps = assemble(
      path,
      curves,
      lines,
      o,
      random,
      kit,
      required,
      attachments,
    );
    if (!steps) continue;
    if (o.fourLanes && o.varyFour && count > 1) {
      const mixed = steps.filter((s) => s.fourBends);
      const patterns = new Set(
        mixed.map((s) =>
          s.fourBends!.map((b) => b.dir * (b.pair + 1)).join(","),
        ),
      );
      if (patterns.size < 2 || new Set(mixed.map((s) => s.fourSpan)).size < 2)
        continue;
    }
    const consumed = {
      ...counts(steps, o.line),
      ...hardwareUsage(o.site ?? {}, steps, true, undefined, o.stock),
    };
    if (requested.some((p) => !consumed[p.id])) continue;
    const signature = steps
      .map(
        (s) =>
          s.id +
          (s.fourBends ? JSON.stringify([s.fourSpan, s.fourBends]) : "") +
          (s.dir < 0 ? "-" : "+") +
          (s.elevated ? "*" : ""),
      )
      .join(".");
    if (seen.has(signature)) continue;
    seen.add(signature);
    if (
      o.limit &&
      Object.entries(consumed).some(([id, n]) => n > (o.stock[id] || 0))
    )
      continue;
    const style = bridge
      ? "eight"
      : new Set(
            steps.flatMap(
              (s) =>
                s.fourBends?.map((b) => b.dir) ??
                (curves.some((c) => c.id === s.id) ? [s.dir] : []),
            ),
          ).size > 1
        ? "technical"
        : "flat";
    const angles =
      o.rotate === false
        ? [0]
        : [0, 90, 30, 60, 45, 120, 150, 135, 15, 75, 105, 165];
    const orientation = path[0]?.mapAngle;
    if (o.rotate !== false && orientation !== undefined)
      angles.unshift(orientation);
    const check = layout(o.line, steps, 0, o.profile);
    if (!check.closed) continue;
    if (bridge) {
      const flat = layout(
        o.line,
        steps.map((s) => ({ ...s, elevated: false })),
        0,
        o.profile,
      );
      if (!flat.collisions.size || !crosses(check, steps)) continue;
    }
    for (const angle of angles) {
      if (angle) {
        const sin = Math.sin((angle * Math.PI) / 180),
          cos = Math.cos((angle * Math.PI) / 180);
        let minX = Infinity,
          minY = Infinity,
          maxX = -Infinity,
          maxY = -Infinity;
        for (const p of check.pieces)
          for (const strip of p.strips)
            for (const v of strip) {
              const x = v.x * cos - v.y * sin,
                y = v.x * sin + v.y * cos;
              minX = Math.min(minX, x);
              maxX = Math.max(maxX, x);
              minY = Math.min(minY, y);
              maxY = Math.max(maxY, y);
            }
        if (maxX - minX > W + 1e-7 || maxY - minY > H + 1e-7) continue;
      }
      const t = angle ? layout(o.line, steps, angle, o.profile) : check;
      const b = siteBounds(t, o.site?.scene);
      if (
        !t.closed ||
        b.width > W + 1e-7 ||
        b.height > H + 1e-7 ||
        sceneConflicts(t, o.site?.scene).size
      )
        continue;
      const fitted = yield* addCurveShoulders(
        o,
        parts,
        steps,
        consumed,
        angle,
        t,
      );
      yield {
        steps: protectOuterCurves(steps, parts, w, o.stock),
        angle,
        width: siteBounds(fitted, o.site?.scene).width,
        depth: siteBounds(fitted, o.site?.scene).height,
        one: t.one,
        two: t.two,
        style,
        signature,
        smooth: path[0]?.smooth,
        mapped: path[0]?.mapped,
        mapError: path[0]?.mapError,
      };
      break;
    }
  }
}
export function* search(o: Options): Generator<void, Plan[]> {
  const rand = rng(o.seed ^ 0xa51d);
  const results: { plan: Plan; score: number; pieces: number }[] = [];
  // Keep the normal candidates too, since shorter pieces may block a later fit.
  const passes = o.maximize
    ? [
        { ...o, limit: true, maximize: false },
        { ...o, limit: true },
      ]
    : [o];
  const seen = new Set<string>();
  for (const pass of passes) {
    for (const plan of validated(pass)) {
      yield;
      if (!plan || seen.has(plan.signature)) continue;
      seen.add(plan.signature);
      const length = (plan.one + plan.two) / 2;
      const score = o.target
        ? -Math.abs(o.target - length)
        : Math.log(length) * (pass.limit ? 0.65 : 0.18) + rand() * 1.5;
      const { parts, w } = family(o.line, o.profile);
      const pieces = o.maximize
        ? Object.values({
            ...finishShoulders(plan.steps, parts, o.stock, true).used,
            ...railPlan(plan.steps, parts, w, o.stock, true).used,
            ...hardwareUsage(
              o.site ?? {},
              plan.steps,
              true,
              undefined,
              o.stock,
            ),
          }).reduce((sum, n) => sum + n, 0)
        : 0;
      results.push({ plan, score, pieces });
    }
  }
  // Use the compact interpretation only if no map fit meets the constraints.
  const hasSmooth = results.some((r) => r.plan.smooth);
  const hasMap = results.some((r) => r.plan.mapped);
  return results
    .filter((r) => (hasSmooth ? r.plan.smooth : !hasMap || r.plan.mapped))
    .sort(
      (a, b) =>
        b.pieces - a.pieces ||
        (hasMap && !o.target
          ? (a.plan.mapError ?? 0) - (b.plan.mapError ?? 0) ||
            b.plan.one + b.plan.two - a.plan.one - a.plan.two
          : b.score - a.score),
    )
    .map((r) => r.plan);
}
export function generate(
  line: string,
  stock: Stock,
  limit: boolean,
  seed: number,
  maxW = Infinity,
  maxH = Infinity,
  profile?: Profile,
  digital = false,
) {
  const iterator = validated({
    line,
    stock,
    limit,
    seed,
    width: maxW,
    depth: maxH,
    profile,
    digital,
    style: "any",
    rotate: false,
  });
  const pool: Step[][] = [];
  for (const p of iterator) {
    if (p) pool.push(p.steps);
    if (pool.length === 24) break;
  }
  return pool[Math.floor(rng(seed ^ 0x9e3779b9)() * pool.length)] ?? null;
}
