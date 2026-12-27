import {
  edgeSide,
  pitShoulders,
  family,
  unitsPerStep,
  type Profile,
  type Part,
} from "./catalog";
export type Step = {
  id: string;
  dir: number;
  elevated?: boolean;
  divert?: boolean;
  attachments?: string[];
};
export type Stock = Record<string, number>;
export type Pose = { x: number; y: number; a: number };
export const rad = Math.PI / 180;
export const origin = { x: 0, y: 0, a: 0 };
export function point(start: Pose, p: Part, d: number, t = 1, offset = 0) {
  const split = p.l && p.r ? 0.5 : 1;
  const straight = Math.min(t / split, 1);
  const arc = split === 1 ? t : Math.max(0, 2 * t - 1);
  const a = start.a + p.angle * d * rad * arc;
  const r = p.r * d;
  return {
    x:
      start.x +
      p.l * straight * Math.cos(start.a) +
      r * (Math.sin(a) - Math.sin(start.a)) -
      offset * Math.sin(a),
    y:
      start.y +
      p.l * straight * Math.sin(start.a) +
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
export function counts(steps: Step[]) {
  const result: Stock = {};
  for (const s of steps) {
    for (const id of [s.id, ...(s.attachments ?? [])]) {
      if (id === "20602") {
        for (const [piece, qty] of Object.entries(pitShoulders))
          result[piece] = (result[piece] || 0) + qty;
      } else result[id] = (result[id] || 0) + unitsPerStep(id);
    }
    if (s.attachments?.includes("30341"))
      result["20509"] = (result["20509"] || 0) + 1;
  }
  return result;
}
// Fixed paths are symmetric. Reuse the integration across search candidates.
const fixedLengths = new WeakMap<Part, { gap: number; distance: number }>();
export function lengths(p: Part, d: number, gap: number) {
  if (p.fixed) {
    const cached = fixedLengths.get(p);
    const distance =
      cached?.gap === gap ? cached.distance : estimate(p, d, gap, 0);
    if (cached?.gap !== gap) fixedLengths.set(p, { gap, distance });
    return [distance, distance];
  }
  return [-1, 1].map((i) => p.l + (p.r - (i * d * gap) / 2) * p.angle * rad);
}
export function eligible(p: Part, lane: number) {
  return (
    p.exit === "both" ||
    p.exit === (lane === 0 ? "right" : "left") ||
    (p.exit === "pit" && lane === 0)
  );
}
// Schematic path shared by the SVG and distance integration. Smoothstep
// keeps the tangent parallel to the slot at both ends of each transition.
export function branch(p: Part, d: number, gap: number, lane: number, n = 128) {
  const smooth = (v: number) => v * v * (3 - 2 * v);
  return Array.from({ length: n + 1 }, (_, k) => {
    const t = k / n;
    let o = (lane - 0.5) * gap * (1 - 2 * smooth(t));
    // Approximate throat / entry spacing from the #26956 box diagram (18/34).
    if (p.fixed === "narrow")
      o =
        (lane - 0.5) *
        gap *
        (1 - (1 - 18 / 34) * smooth(2 * Math.min(t, 1 - t)));
    if (p.exit === "pit")
      o =
        -gap *
        (0.5 + smooth(Math.min(1, (t * p.l) / 345, ((1 - t) * p.l) / 345)));
    return point(origin, p, d, t, o);
  });
}
function estimate(p: Part, d: number, gap: number, lane: number) {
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
  const ids = Array(p.l / 345).fill("20509");
  if (p.turn) ids.push("20571");
  return ids.every(
    (id, k) =>
      steps[index + k]?.id === id &&
      !steps[index + k].attachments?.length &&
      (!p.turn || !k || steps[index + k].dir === p.turn),
  )
    ? ids.length
    : 0;
}
// Convex strips, one per 3 degrees. Edge contact alone is allowed.
type Poly = Pose[];
function overlap(a: Poly, b: Poly) {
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
  poses?: Pose[],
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
    const p = attachments.includes("30341")
      ? { ...base, l: base.l + 345 }
      : base;
    const at = poses?.[i] ?? end;
    end = point(at, p, dir);
    const direct = lengths(p, dir, gap);
    const [a, b] = lanes.map((lane, j) => {
      if (p.fixed) {
        estimated[j] = true;
        if (p.fixed === "cross") lanes[j] = 1 - lane;
        return direct[lane];
      }
      if (!divert || !eligible(p, lane)) return direct[lane];
      estimated[j] = true;
      if (p.exit !== "pit") lanes[j] = 1 - lane;
      return estimate(p, dir, gap, lane);
    });
    one += a;
    two += b;
    const n = Math.max(1, Math.ceil(p.angle / 3) * (p.turn ? 2 : 1));
    const sides = attachments.map((id) =>
      edgeSide(
        parts.find((a) => a.id === id)!,
        dir,
      ),
    );
    const fractions = Array.from({ length: n + 1 }, (_, k) => k / n);
    if (p.angle) {
      const startDeg = (at.a / rad) % 360;
      for (
        let i = Math.floor(startDeg / 90) - 1;
        i <= Math.floor(startDeg / 90) + 1;
        i++
      ) {
        const u = (90 * i - startDeg) / (dir * p.angle);
        if (u > 0 && u < 1) fractions.push(p.l ? (1 + u) / 2 : u);
      }
    }
    const edges = [
      ...new Set(fractions.map((t) => Math.round(t * 1e12) / 1e12)),
    ]
      .sort((a, b) => a - b)
      .map((t) =>
        [
          (p.exit === "pit" ? -w : -w / 2) - (sides.includes(-1) ? 100 : 0),
          w / 2 + (sides.includes(1) ? 100 : 0),
        ].map((o) => point(at, p, dir, t, o)),
      );
    const strips = edges.slice(1).map(([a, b], k) => [...edges[k], b, a]);
    return { at, p, dir, i, attachments, divert, strips, ...box(edges.flat()) };
  });
  for (const a of pieces)
    for (const b of pieces) {
      if (
        a.i >= b.i ||
        !!steps[a.i].elevated !== !!steps[b.i].elevated ||
        a.left >= b.right ||
        a.right <= b.left ||
        a.top >= b.bottom ||
        a.bottom <= b.top
      )
        continue;
      if (a.strips.some((s) => b.strips.some((t) => overlap(s, t)))) {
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
