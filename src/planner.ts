import { protectOuterCurves, railPlan } from "./guardrails";
import { finishShoulders } from "./shoulders";
import { equipment } from "./equipment";
import {
  family,
  hairpinItems,
  availableUnits,
  unitsPerStep,
  type Part,
  type Profile,
} from "./catalog";
import { layout, counts, point, type Stock, type Step } from "./engine";
export type Style = "any" | "flat" | "technical" | "eight";
export type Options = {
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
};
type Segment = {
  hairpin?: boolean;
  angle: number;
  radius?: number;
  length?: number;
  bridge?: boolean;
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
  let budget = o.maximize ? 650 : 200;
  const paired = o.line === "Evolution" || o.line === "Exclusiv";
  const bridge = path.some((s) => s.bridge);
  const hasExit = lines.some((p) => p.exit);
  const priority = (p: Part) => (p.fixed ? (o.limit ? 1 : 0) : p.group ? 2 : 0);
  // Keep the shuffled order among standard and fixed straights in free mode.
  const rankLength = (p: Part) => (!o.limit && p.fixed ? 345 : p.l);
  const choices = path.map((s, i) => {
    const next = path[i + 1];
    const pool = s.angle
      ? curves.filter(
          (c) => !!s.hairpin === !!c.hairpin && (!s.radius || s.radius === c.r),
        )
      : lines.filter(
          (c) =>
            (!s.bridge || !c.group) &&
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
    const rank = (p: Part) => kit.required.indexOf(p.id) + 1 || 3;
    if (!s.angle) list.sort((a, b) => rank(a) - rank(b));
    return list;
  });
  for (const id of required) {
    if (!choices.some((list) => list.some((p) => p.id === id))) return null;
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
      const amount =
        c.id === "30356" &&
        used[c.id] &&
        attachments.some((a) => a.id === "30341")
          ? c.l - 345
          : c.l || c.angle;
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
        dir,
        ...(s.bridge ? { elevated: true } : {}),
      });
      const moduleUsed =
        hasModule ||
        !!c.exit ||
        (!!c.group && !c.fixed && !hasExit && !kit.required.includes(c.id));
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
    const host = steps.find((s) => s.id === part.mount);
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
      a.edge &&
      (o.stock[a.id] ?? 0) > (consumed[a.id] ?? 0),
  );
  if (!options.length) return base;
  const candidates = base.pieces.flatMap(({ p, i, attachments }) =>
    p.r
      ? options
          .filter((a) => a.mount === p.id && !attachments.includes(a.id))
          .map((a) => ({ i, id: a.id }))
      : [],
  );
  if (!candidates.length) return base;
  const original = steps.slice();
  const remaining = (id: string) => (o.stock[id] ?? 0) - (consumed[id] ?? 0);
  const available = new Map(options.map((a) => [a.id, remaining(a.id)]));
  function attach(i: number, id: string) {
    steps[i] = {
      ...steps[i],
      attachments: [...(steps[i].attachments ?? []), id],
    };
  }
  function validate() {
    const t = layout(o.line, steps, angle, o.profile);
    return t.closed &&
      t.width <= (o.width ?? Infinity) + 1e-7 &&
      t.height <= (o.depth ?? Infinity) + 1e-7
      ? t
      : null;
  }
  for (const { i, id } of candidates) {
    const n = available.get(id)!;
    if (n > 0) {
      attach(i, id);
      available.set(id, n - 1);
    }
  }
  const full = validate();
  if (full) return full;
  steps.splice(0, steps.length, ...original);
  for (const a of options) available.set(a.id, remaining(a.id));
  let result = base;
  for (const { i, id } of candidates) {
    const n = available.get(id)!;
    if (!n) continue;
    yield null;
    const previous = steps[i];
    attach(i, id);
    const test = validate();
    if (!test) steps[i] = previous;
    else {
      result = test;
      available.set(id, n - 1);
    }
  }
  return result;
}

function* validated(o: Options): Generator<Plan | null> {
  const random = rng(o.seed),
    { parts, w } = family(o.line, o.profile);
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
  const curves = usable.filter((p) => p.r && !p.turn);
  const kit = equipment(parts, o.stock);
  if (o.limit && kit.control && !o.stock["30352"]) return;
  const lines = usable
    .filter(
      (p) =>
        p.l &&
        (normal.required.has(p.id) ||
          kit.required.includes(p.id) ||
          p.fixed ||
          !p.group ||
          o.digital),
    )
    .map((p) =>
      p.id === "30356" && selected.has("30341") ? { ...p, l: p.l + 345 } : p,
    );
  const W = o.width ?? Infinity,
    H = o.depth ?? Infinity;
  if (
    !curves.length ||
    Math.min(W, H) < w ||
    (o.digital &&
      !lines.some((p) => p.group && !p.fixed && !kit.required.includes(p.id)))
  )
    return;
  const maxRun = lines.reduce((a, p) => a + p.l * available(p), 0);
  const totalAngle = usable
    .filter((p) => p.r && (!p.turn || o.digital || normal.required.has(p.id)))
    .reduce((a, p) => a + p.angle * available(p), 0);
  const seen = new Set<string>();
  const hairpin = curves.find((c) => c.hairpin);
  const paths = templates(o, curves, lines, parts[0].l, random);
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
    const consumed = counts(steps);
    if (requested.some((p) => !consumed[p.id])) continue;
    const signature = steps
      .map((s) => s.id + (s.dir < 0 ? "-" : "+") + (s.elevated ? "*" : ""))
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
            steps
              .filter((s) => curves.some((c) => c.id === s.id))
              .map((s) => s.dir),
          ).size > 1
        ? "technical"
        : "flat";
    const angles =
      o.rotate === false
        ? [0]
        : [0, 90, 30, 60, 45, 120, 150, 135, 15, 75, 105, 165];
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
      if (!t.closed || t.width > W + 1e-7 || t.height > H + 1e-7) continue;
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
        width: fitted.width,
        depth: fitted.height,
        one: t.one,
        two: t.two,
        style,
        signature,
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
        ? Object.values(
            {
              ...finishShoulders(plan.steps, parts, o.stock, true).used,
              ...railPlan(plan.steps, parts, w, o.stock, true).used,
            },
          ).reduce((sum, n) => sum + n, 0)
        : 0;
      results.push({ plan, score, pieces });
    }
  }
  return results
    .sort((a, b) => b.pieces - a.pieces || b.score - a.score)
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
