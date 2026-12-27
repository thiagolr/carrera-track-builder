import { layout, point, fits, type Step, type Pose } from "./engine";
import { family, type Profile, type Part } from "./catalog";
export type Placement = Pose & { next: number | null };
export type Board = {
  line: string;
  profile?: Profile;
  steps: Step[];
  free: Placement[];
};
export function fromSequence(
  line: string,
  steps: Step[],
  angle: number,
  profile?: Profile,
): Placement[] {
  const t = layout(line, steps, angle, profile);
  return t.pieces.map(({ at }, i) => ({
    x: at.x,
    y: at.y,
    a: at.a,
    next: i + 1 < steps.length ? i + 1 : t.joined ? 0 : null,
  }));
}
export function groups(nodes: Placement[]) {
  const incoming = new Set(nodes.map((n) => n.next));
  const seen = new Set<number>(),
    result: number[][] = [];
  function walk(i: number | null) {
    const group: number[] = [];
    while (i !== null && !seen.has(i)) {
      seen.add(i);
      group.push(i);
      i = nodes[i].next;
    }
    if (group.length) result.push(group);
  }
  nodes.forEach((_, i) => {
    if (!incoming.has(i)) walk(i);
  });
  nodes.forEach((_, i) => walk(i));
  return result;
}
export function freeLayout(b: Board, selected: number) {
  const { line, profile, steps, free } = b;
  const all = layout(line, steps, 0, profile, free);
  const sections = groups(free).map((ids) => {
    const result = layout(
      line,
      ids.map((i) => steps[i]),
      0,
      profile,
    );
    const joined = free[ids.at(-1)!].next === ids[0] && result.joined;
    return {
      ...result,
      canClose: result.joined,
      joined,
      closed: joined && !ids.some((i) => all.collisions.has(i)),
      ids,
    };
  });
  const active = sections.find((s) => s.ids.includes(selected)) ?? sections[0];
  const joined = sections.length === 1 && active.joined;
  return {
    ...all,
    sections,
    active,
    joined,
    closed: joined && !all.collisions.size,
    start: free[active?.ids[0]] ?? all.start,
    one: active?.one ?? 0,
    two: active?.two ?? 0,
    estimated: active?.estimated ?? all.estimated,
    lanes: active?.lanes ?? all.lanes,
  };
}
function geometry(b: Board) {
  const parts = family(b.line, b.profile).parts;
  return b.steps.map((s) => {
    const p = parts.find((a) => a.id === s.id)!;
    return s.attachments?.includes("30341") ? { ...p, l: p.l + 345 } : p;
  });
}
export function validBoard(b: Board) {
  if (b.free.length !== b.steps.length) return false;
  const parts = geometry(b),
    taken = new Set<number>();
  return b.free.every((n, i) => {
    if (n.next === null) return true;
    const target = b.free[n.next];
    if (!target || n.next === i || taken.has(n.next)) return false;
    taken.add(n.next);
    return fits(point(n, parts[i], b.steps[i].dir), target);
  });
}
export function split(nodes: Placement[], index: number, afterOnly = false) {
  return nodes.map((n, i) =>
    i === index || (!afterOnly && n.next === index) ? { ...n, next: null } : n,
  );
}
export function remove(nodes: Placement[], index: number) {
  return split(nodes, index)
    .filter((_, i) => i !== index)
    .map((n) => ({
      ...n,
      next: n.next !== null && n.next > index ? n.next - 1 : n.next,
    }));
}
export function rigid(
  nodes: Placement[],
  ids: number[],
  pivot: Pose,
  to: Pose,
) {
  const moving = new Set(ids),
    delta = to.a - pivot.a,
    c = Math.cos(delta),
    s = Math.sin(delta);
  return nodes.map((n, i) => {
    if (!moving.has(i)) return n;
    const x = n.x - pivot.x,
      y = n.y - pivot.y;
    return {
      ...n,
      x: to.x + x * c - y * s,
      y: to.y + x * s + y * c,
      a: n.a + delta,
    };
  });
}
export function midpoint(at: Pose, p: Part, dir: number) {
  return point(at, p, dir, 0.5);
}
export function ports(b: Board) {
  const incoming = new Set(b.free.map((n) => n.next)),
    parts = geometry(b);
  return b.free.flatMap((n, i) => [
    ...(!incoming.has(i) ? [{ at: n as Pose, i, out: false }] : []),
    ...(n.next === null
      ? [{ at: point(n, parts[i], b.steps[i].dir), i, out: true }]
      : []),
  ]);
}
// Only directed output-to-input joins are valid. A second join must
// already fit the same rigid transformation within the closing tolerance.
export function snap(b: Board, ids: number[], radius: number) {
  const moving = new Set(ids),
    open = ports(b),
    fixed = open.filter((q) => !moving.has(q.i));
  const candidates = open
    .filter((q) => moving.has(q.i))
    .flatMap((q) =>
      fixed
        .filter((f) => q.out !== f.out)
        .map((f) => ({
          q,
          f,
          d: Math.hypot(q.at.x - f.at.x, q.at.y - f.at.y),
        })),
    )
    .filter((c) => c.d <= radius)
    .sort((a, b) => a.d - b.d);
  const marks: Pose[] = [];
  let free = b.free;
  if (candidates.length) {
    const { q, f } = candidates[0];
    free = rigid(free, ids, q.at, f.at);
    const adjusted = ports({ ...b, free });
    const taken = new Set<(typeof fixed)[number]>();
    for (const v of adjusted.filter((v) => moving.has(v.i))) {
      const match = fixed.find(
        (u) => u.out !== v.out && !taken.has(u) && fits(u.at, v.at),
      );
      if (!match) continue;
      taken.add(match);
      const [out, input] = v.out ? [v, match] : [match, v];
      free[out.i] = { ...free[out.i], next: input.i };
      marks.push(v.at);
    }
  }
  return { free, marks };
}
