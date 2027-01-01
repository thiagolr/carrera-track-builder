import {
  measuredStraight,
  edgeSide,
  kitItems,
  fourPairs,
  type FourBend,
  family,
  pitExtensionCount,
  unitsPerStep,
  type Profile,
  type Part,
} from "./catalog";
export type Step = {
  spanMM?: number;
  heightMM?: number;
  cable?: "20584" | "20585";
  support?: string;
  fourStart?: boolean;
  fourSpan?: number;
  fourBends?: FourBend[];
  guardrail?: "left" | "right" | "both";
  id: string;
  dir: number;
  elevated?: boolean;
  divert?: boolean;
  attachments?: string[];
  socketOrder?: number[];
};
export type Stock = Record<string, number>;
export type Pose = { x: number; y: number; a: number };
export const rad = Math.PI / 180;
export const origin = { x: 0, y: 0, a: 0 };
export const hairpinLead = (345 * 3) / 4;
// The two leads occupy the first and last quarter of the parameter range.
// Estimated apex spacing from the #20613 package photo (see README).
export function hairpinOffset(t: number, offset: number) {
  const u = Math.min(1, 4 * t, 4 * (1 - t));
  return offset * (1 - (1 - 9 / 25) * u * u * (3 - 2 * u));
}
export function point(start: Pose, p: Part, d: number, t = 1, offset = 0) {
  if (p.fourPath) {
    let { x, y, a } = start,
      remaining = t * p.l;
    for (const { l, r } of p.fourPath) {
      const run = Math.min(l, remaining);
      if (r) {
        const end = a + run / r;
        x += r * (Math.sin(end) - Math.sin(a));
        y += r * (Math.cos(a) - Math.cos(end));
        a = end;
      } else {
        x += run * Math.cos(a);
        y += run * Math.sin(a);
      }
      remaining -= run;
      if (remaining <= 0) break;
    }
    return { x: x - offset * Math.sin(a), y: y + offset * Math.cos(a), a };
  }
  const split = p.l && p.r ? 0.5 : 1;
  const straight = Math.min(t / split, 1);
  const arc = p.hairpin
    ? Math.max(0, Math.min(1, 2 * t - 0.5))
    : split === 1
      ? t
      : Math.max(0, 2 * t - 1);
  const run = p.hairpin
    ? hairpinLead * Math.min(1, 4 * t, 4 * (1 - t))
    : p.l * straight;
  const a = start.a + p.angle * d * rad * arc;
  const r = p.r * d;
  return {
    x:
      start.x +
      run * Math.cos(start.a) +
      r * (Math.sin(a) - Math.sin(start.a)) -
      offset * Math.sin(a),
    y:
      start.y +
      run * Math.sin(start.a) +
      r * (Math.cos(start.a) - Math.cos(a)) +
      offset * Math.cos(a),
    a,
  };
}
export function fits(a: Pose, b: Pose) {
  return (
    Math.hypot(a.x - b.x, a.y - b.y) < 0.01 && Math.cos(a.a - b.a) > 1 - 1e-10
  );
}
// Signed radii describe the midline between the two adjacent roadbeds.
function fourPath(step: Step) {
  const straight = { l: 345, r: 0 };
  const path = [straight, straight];
  for (let i = 0; i <= (step.fourSpan ?? 1); i++) {
    if (i) path.push(straight);
    for (const bend of step.fourBends ?? []) {
      if (bend.after !== i) continue;
      const radius = fourPairs[bend.pair].radius;
      path.push({ l: radius * 30 * rad, r: radius * bend.dir });
    }
  }
  return [...path, straight, straight];
}
export function fourSamples(p: Part, smooth = false) {
  const ts = [0];
  let distance = 0;
  for (const seg of p.fourPath!) {
    const n = seg.r ? 10 : smooth ? 8 : 1;
    for (let k = 1; k <= n; k++) ts.push((distance + (seg.l * k) / n) / p.l);
    distance += seg.l;
  }
  return ts;
}
// Nominal shoulder envelope over the entry and exit of the paired assembly.
export function transitionBorder(p: Part, t: number) {
  return Math.min(t, 1 - t) * p.l < 690 - 1e-6 ? 100 : 0;
}
export function fourWidth(p: Part, t: number, w: number) {
  return (w / 2) * (1 + Math.min(1, (Math.min(t, 1 - t) * p.l) / 345));
}
// A placed #30350 represents the paired assembly. Keep the individual
// inventory entries separate so neither kit can be placed on its own.
export function assemblyPart(base: Part, step: Step): Part {
  if (base.id === "30350" && base.group === "Inventário") {
    const path = step.fourBends?.length ? fourPath(step) : undefined;
    return {
      ...base,
      name: "Four-lane expansion",
      fourPath: path,
      startOffset: step.fourStart
        ? 862.5 +
          (path
            ?.slice(
              2,
              path.findIndex((seg, i) => i >= 2 && !seg.r),
            )
            .reduce((n, seg) => n + seg.l, 0) ?? 0)
        : undefined,
      l: path
        ? path.reduce((sum, seg) => sum + seg.l, 0)
        : (4 + (step.fourSpan ?? 1)) * 345,
      exit: "four",
      source: "https://www.carreraslots.com/slot-car/30350.html",
    };
  }
  if (base.requiresMeasurement && step.spanMM)
    return measuredStraight(base, step.spanMM);
  if (base.id === "ponte-30130" && step.spanMM)
    return {
      ...base,
      l: step.spanMM,
      measuredSpan: step.spanMM,
      bridge: true,
      tag: "30130",
      group: "Especiais",
    };
  if (base.id === "30344" && step.attachments?.includes("30342"))
    return { ...base, l: 690 };
  const extra = pitExtensionCount(step.attachments);
  return extra ? { ...base, l: base.l + 345 * extra } : base;
}
export function counts(steps: Step[], _line?: string) {
  const result: Stock = {};
  for (const s of steps) {
    for (const id of [s.id, ...(s.attachments ?? [])]) {
      const kit = kitItems(id);
      if (kit) {
        for (const [key, n] of Object.entries(kit))
          result[key] = (result[key] ?? 0) + n;
        continue;
      }
      if (id === "30358") result["30359"] = (result["30359"] ?? 0) + 1;
      result[id] = (result[id] || 0) + unitsPerStep(id);
    }
    if (s.id === "30350") {
      result["30351"] = (result["30351"] || 0) + 1;
      for (const bend of s.fourBends ?? [])
        for (const curve of fourPairs[bend.pair].parts)
          result[curve.id] = (result[curve.id] || 0) + 30 / curve.angle;
      if (s.fourStart) {
        for (const id of ["30352", "30370"]) result[id] = (result[id] ?? 0) + 1;
      }
      const rows = (s.fourSpan ?? 1) - Number(!!s.fourStart);
      if (rows > 0) result["20509"] = (result["20509"] ?? 0) + 2 * rows;
    }
    const extra = pitExtensionCount(s.attachments);
    if (extra) result["20509"] = (result["20509"] || 0) + extra;
  }
  return result;
}
// The #30373 product photo shows one straight slot. At the throat
// the slot spacing measures about 11/44 of the spacing at the ends.
export function chicaneInset(t: number, gap: number) {
  const u = Math.min(1, 3 * t, 3 * (1 - t));
  return gap * 0.75 * u * u * (3 - 2 * u);
}
// Cache the deflected path. Only one lane bends on #30373.
const fixedLengths = new WeakMap<Part, { gap: number; distance: number }>();
export function lengths(p: Part, d: number, gap: number) {
  if (p.fourPath) {
    const turn = point(origin, p, d).a;
    return [p.l + (turn * gap) / 2, p.l - (turn * gap) / 2];
  }
  if (p.hairpin) {
    // Simpson integration of the cubic approach, followed by an exact arc.
    const delta = gap / 2 - hairpinOffset(0.5, gap / 2);
    let sum = 0;
    for (let i = 0; i <= 64; i++) {
      const t = i / 64;
      sum +=
        (i === 0 || i === 64 ? 1 : i % 2 ? 4 : 2) *
        Math.hypot(hairpinLead, 6 * delta * t * (1 - t));
    }
    return [-1, 1].map(
      (side) =>
        (2 * sum) / (3 * 64) +
        Math.PI * (p.r - d * side * hairpinOffset(0.5, gap / 2)),
    );
  }
  if (p.fixed) {
    const cached = fixedLengths.get(p);
    const distance =
      cached?.gap === gap
        ? cached.distance
        : estimate(p, d, gap, p.fixed === "chicane" && d > 0 ? 1 : 0);
    if (cached?.gap !== gap) fixedLengths.set(p, { gap, distance });
    if (p.fixed === "chicane") return d > 0 ? [p.l, distance] : [distance, p.l];
    return [distance, distance];
  }
  return [-1, 1].map((i) => p.l + (p.r - (i * d * gap) / 2) * p.angle * rad);
}
export function eligible(p: Part, lane: number) {
  return (
    p.exit === "four" ||
    p.exit === "both" ||
    p.exit === (lane === 0 ? "right" : "left") ||
    (p.exit === "pit" && lane === 0)
  );
}
// Schematic path shared by the SVG and distance integration. Smoothstep
// keeps the tangent parallel to the slot at both ends of each transition.
export function branch(p: Part, d: number, gap: number, lane: number, n = 128) {
  const smooth = (v: number) => v * v * (3 - 2 * v);
  const samples = p.fourPath
    ? fourSamples(p, true)
    : Array.from({ length: n + 1 }, (_, k) => k / n);
  return samples.map((t) => {
    let o = (lane - 0.5) * gap * (1 - 2 * smooth(t));
    // Approximate throat / entry spacing from the #26956 box diagram (18/34).
    if (p.fixed === "chicane")
      o =
        (lane - 0.5) * gap -
        (lane === (d > 0 ? 1 : 0) ? d * chicaneInset(t, gap) : 0);
    if (p.fixed === "narrow")
      o =
        (lane - 0.5) *
        gap *
        (1 - (1 - 18 / 34) * smooth(2 * Math.min(t, 1 - t)));
    if (p.exit === "four")
      o =
        (lane - 0.5) *
        gap *
        (1 + 2 * smooth(Math.min(1, (p.l / 690) * Math.min(t, 1 - t))));
    if (p.exit === "pit")
      o =
        -gap *
        (0.5 + smooth(Math.min(1, (t * p.l) / 345, ((1 - t) * p.l) / 345)));
    return point(origin, p, d, t, o);
  });
}
function estimate(p: Part, d: number, gap: number, lane: number): number {
  if (p.fourPath) {
    // Integrate only the two schematic transitions. The circular center is exact.
    const transitions = estimate(
      { ...p, fourPath: undefined, l: 1380 },
      d,
      gap,
      lane,
    );
    return (
      transitions + p.l - 1380 - (lane - 0.5) * 3 * gap * point(origin, p, d).a
    );
  }
  let last = 0;
  for (let n = 32; n <= 4096; n *= 2) {
    const pts = branch(p, d, gap, lane, n);
    const distance = pts
      .slice(1)
      .reduce(
        (total, v, i) => total + Math.hypot(v.x - pts[i].x, v.y - pts[i].y),
        0,
      );
    if (Math.abs(distance - last) < 0.001) return distance;
    last = distance;
  }
  return last;
}
export function replaceSpan(steps: Step[], index: number, p: Part) {
  if (!p.group || !p.l || index < 0) return 0;
  if (p.l % 345) return 0;
  const ids = Array(p.l / 345).fill("20509");
  if (p.turn) ids.push("20571");
  return ids.every(
    (id, k) =>
      steps[index + k]?.id === id &&
      !steps[index + k].attachments?.length &&
      !steps[index + k].support &&
      !steps[index + k].heightMM &&
      !steps[index + k].cable &&
      (!p.turn || !k || steps[index + k].dir === p.turn),
  )
    ? ids.length
    : 0;
}
// Convex strips, one per 3 degrees. Edge contact alone is allowed.
type Poly = Pose[];
export function overlap(a: Poly, b: Poly) {
  for (const poly of [a, b])
    for (let i = 0; i < 4; i++) {
      const u = poly[i],
        v = poly[(i + 1) % 4];
      const project = (p: Pose) =>
        (p.x - u.x) * (v.y - u.y) - (p.y - u.y) * (v.x - u.x);
      if (
        Math.max(...a.map(project)) <= Math.min(...b.map(project)) + 1e-5 ||
        Math.max(...b.map(project)) <= Math.min(...a.map(project)) + 1e-5
      )
        return false;
    }
  return true;
}
function box(ps: Pose[]) {
  const xs = ps.map((p) => p.x),
    ys = ps.map((p) => p.y);
  return {
    left: Math.min(...xs),
    right: Math.max(...xs),
    top: Math.min(...ys),
    bottom: Math.max(...ys),
  };
}
export function layout(
  line: string,
  steps: Step[],
  angle = 0,
  profile?: Profile,
  poses?: (Pose & { next?: number | null })[],
) {
  const { parts, w, gap } = family(line, profile);
  const lanes = [0, 1];
  const estimated = [false, false];
  let end = { ...origin, a: angle * rad },
    one = 0,
    two = 0;
  const start = end,
    collisions = new Set<number>();
  const pieces = steps.map(({ id, dir, divert, attachments = [] }, i) => {
    const base = parts.find((p) => p.id === id)!;
    const p = assemblyPart(base, steps[i]);
    const at = poses?.[i] ?? end;
    end = point(at, p, dir);
    const direct = lengths(p, dir, gap);
    const height = steps[i].heightMM ?? 0;
    const next = poses
      ? poses[i]?.next
      : i + 1 < steps.length
        ? i + 1
        : fits(start, end)
          ? 0
          : null;
    const exitHeight = next == null ? height : (steps[next].heightMM ?? 0);
    const rise = exitHeight - height;
    if (rise) estimated.fill(true);
    const [a, b] = lanes.map((lane, j) => {
      if (p.hairpin || p.banked || p.bridge) estimated[j] = true;
      if (p.fixed) {
        estimated[j] = true;
        if (p.fixed === "cross") lanes[j] = 1 - lane;
        return direct[lane];
      }
      if (!divert || !eligible(p, lane)) return direct[lane];
      estimated[j] = true;
      if (p.exit !== "pit" && p.exit !== "four") lanes[j] = 1 - lane;
      return estimate(p, dir, gap, lane);
    });
    one += Math.hypot(a, rise);
    two += Math.hypot(b, rise);
    const n = Math.max(
      1,
      p.fixed === "chicane"
        ? 36
        : p.bridge
          ? 4
          : p.exit === "four"
            ? p.l / 345
            : Math.ceil(p.angle / 3) * (p.turn || p.hairpin ? 2 : 1),
    );
    const sides = attachments.map((id) =>
      edgeSide(
        parts.find((a) => a.id === id)!,
        dir,
      ),
    );
    const fractions = p.fourPath
      ? fourSamples(p)
      : Array.from({ length: n + 1 }, (_, k) => k / n);
    if (p.angle) {
      const startDeg = (at.a / rad) % 360;
      for (
        let i = Math.floor(startDeg / 90) - 2;
        i <= Math.floor(startDeg / 90) + 2;
        i++
      ) {
        const u = (90 * i - startDeg) / (dir * p.angle);
        if (u > 0 && u < 1)
          fractions.push(p.hairpin ? 0.25 + u / 2 : p.l ? (1 + u) / 2 : u);
      }
    }
    const flared = attachments.includes("20603");
    if (flared) fractions.push((690 - 0.001) / p.l, 1 - (690 - 0.001) / p.l);
    const edges = [
      ...new Set(fractions.map((t) => Math.round(t * 1e12) / 1e12)),
    ]
      .sort((a, b) => a - b)
      .map((t) =>
        [
          (p.exit === "four"
            ? -fourWidth(p, t, w) - (flared ? transitionBorder(p, t) : 0)
            : p.exit === "pit"
              ? -w
              : -w / 2) - (sides.includes(-1) ? 100 : 0),
          (p.exit === "four"
            ? fourWidth(p, t, w) + (flared ? transitionBorder(p, t) : 0)
            : w / 2) + (sides.includes(1) ? 100 : 0),
        ].map((o) =>
          point(
            at,
            p,
            dir,
            t,
            p.fixed === "chicane" &&
              Math.sign(o) === dir &&
              !sides.includes(dir)
              ? o - dir * chicaneInset(t, gap)
              : p.hairpin
                ? o + Math.sign(o) * 100
                : o,
          ),
        ),
      );
    const strips = edges.slice(1).map(([a, b], k) => [...edges[k], b, a]);
    if (p.fourPath) {
      const bounds = strips.map(box);
      if (
        strips.some((s, j) =>
          strips.some(
            (v, k) =>
              k > j + 1 &&
              bounds[j].left < bounds[k].right &&
              bounds[k].left < bounds[j].right &&
              bounds[j].top < bounds[k].bottom &&
              bounds[k].top < bounds[j].bottom &&
              overlap(s, v),
          ),
        )
      )
        collisions.add(i);
    }
    return {
      at,
      p,
      dir,
      i,
      attachments,
      divert,
      strips,
      height,
      exitHeight,
      ...box(edges.flat()),
    };
  });
  for (const a of pieces)
    for (const b of pieces) {
      if (
        a.i >= b.i ||
        a.left >= b.right ||
        a.right <= b.left ||
        a.top >= b.bottom ||
        a.bottom <= b.top
      )
        continue;
      const measured = a.height || b.height || a.exitHeight || b.exitHeight;
      const separate = measured
        ? Math.max(a.height, a.exitHeight) < Math.min(b.height, b.exitHeight) ||
          Math.max(b.height, b.exitHeight) < Math.min(a.height, a.exitHeight)
        : !!steps[a.i].elevated !== !!steps[b.i].elevated;
      if (separate && !a.p.bridge && !b.p.bridge) continue;
      // Only the middle two sections have clearance in the projected bridge.
      if (
        a.strips.some((s, j) =>
          b.strips.some(
            (t, k) =>
              (!separate ||
                (a.p.bridge && (j === 0 || j === 3)) ||
                (b.p.bridge && (k === 0 || k === 3))) &&
              overlap(s, t),
          ),
        )
      ) {
        collisions.add(a.i);
        collisions.add(b.i);
      }
    }
  const bounds = box([
    poses?.[0] ?? origin,
    ...pieces.flatMap((p) => [
      { x: p.left, y: p.top, a: 0 },
      { x: p.right, y: p.bottom, a: 0 },
    ]),
  ]);
  const joined = steps.length > 0 && fits(start, end);
  return {
    pieces,
    start,
    end,
    one,
    two,
    collisions,
    joined,
    lanes,
    estimated,
    closed: joined && !collisions.size,
    width: bounds.right - bounds.left,
    height: bounds.bottom - bounds.top,
    ...bounds,
  };
}
export function circuit(
  line: string,
  x = 2,
  y = 0,
  bend = 1,
  reverse = 1,
  curve?: string,
  profile?: Profile,
) {
  const { parts } = family(line, profile);
  const c = parts.find((p) => (curve ? p.id === curve : p.angle > 0))!;
  const repeat = (n: number, id = parts[0].id, dir = 1) =>
    Array.from({ length: n }, () => ({ id, dir: dir * reverse }));
  const side = [
    ...repeat(x),
    ...(bend ? [...repeat(1, c.id, -1), ...repeat(1, c.id), ...repeat(x)] : []),
    ...repeat(90 % c.angle ? 0 : 90 / c.angle, c.id),
    ...repeat(y),
    ...repeat(90 % c.angle ? 180 / c.angle : 90 / c.angle, c.id),
  ];
  return [...side, ...side];
}
export { generate } from "./planner";
