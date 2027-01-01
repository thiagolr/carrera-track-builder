import {
  assemblyPart,
  layout,
  point,
  fits,
  type Step,
  type Pose,
} from "./engine";
import { type FourBend, family, type Profile, type Part } from "./catalog";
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
    return assemblyPart(p, s);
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
export function remove(nodes: Placement[], removed: ReadonlySet<number>) {
  const indices = new Map<number, number>();
  const kept = nodes.filter((_, i) => {
    if (removed.has(i)) return false;
    indices.set(i, indices.size);
    return true;
  });
  return kept.map((node) => ({
    ...node,
    next: node.next === null ? null : (indices.get(node.next) ?? null),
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

// Offset one physical roadbed. A wider bend may need several smaller arcs.
export function parallelSection(b: Board, index: number, side: -1 | 1) {
  const { parts, w } = family(b.line, b.profile);
  const source = geometry(b)[index];
  const { dir, elevated, guardrail } = b.steps[index];
  if (guardrail === "both" || guardrail === (side === -1 ? "left" : "right"))
    return null;
  const offset = side * w;
  const target = parts.find((p) =>
    source.r
      ? !source.l &&
        !source.hairpin &&
        !p.l &&
        !p.hairpin &&
        !!p.banked === !!source.banked &&
        !p.exit &&
        p.r > 0 &&
        p.r === source.r - dir * offset &&
        p.angle > 0 &&
        source.angle % p.angle === 0
      : p.l === source.l &&
        !p.r &&
        p.category === "Retas" &&
        !p.fixed &&
        !p.exit &&
        !p.mount,
  );
  if (!target) return null;
  const count = source.r ? source.angle / target.angle : 1;
  const steps = [...b.steps];
  const free = [...b.free];
  let at = point(b.free[index], source, dir, 0, offset);
  const ids: number[] = [];
  for (let i = 0; i < count; i++) {
    ids.push(steps.length);
    steps.push({ id: target.id, dir, elevated });
    free.push({ ...at, next: i + 1 < count ? steps.length : null });
    at = point(at, target, dir);
  }
  const result = { ...b, steps, free };
  // Only join coincident ports at the same level.
  const open = ports(result);
  for (const end of open.filter((e) => ids.includes(e.i))) {
    const match = open.find(
      (e) =>
        !ids.includes(e.i) &&
        e.out !== end.out &&
        !!steps[e.i].elevated === !!elevated &&
        fits(e.at, end.at),
    );
    if (match) {
      const [out, input] = end.out ? [end, match] : [match, end];
      free[out.i] = { ...free[out.i], next: input.i };
    }
  }
  return result;
}

function replaceRoad(
  b: Board,
  step: Step,
  span: number[],
  extra: number[] = [],
) {
  const removed = new Set([...span.slice(1), ...extra]);
  const keep = b.steps.map((_, i) => i).filter((i) => !removed.has(i));
  const index = keep.indexOf(span[0]);
  const steps = keep.map((i) => (i === span[0] ? step : b.steps[i]));
  const free = keep.map((i) => {
    const next = b.free[i === span[0] ? span[span.length - 1] : i].next;
    return { ...b.free[i], next: next === null ? null : keep.indexOf(next) };
  });
  return { board: { ...b, steps, free }, index };
}

// Replace five connected standard straights, or extend an open output.
// Remap every explicit joint, including the closing joint of a loop.
export function expandRoad(b: Board, selected: number) {
  if (!["Digital 132", "Digital 124"].includes(b.line)) return null;
  const group = groups(b.free).find((ids) => ids.includes(selected));
  if (!group) return null;
  const elevated = b.steps[selected].elevated;
  const step: Step = { id: "30350", dir: 1, elevated };
  const plain = (i: number) => {
    const s = b.steps[i];
    return (
      s.id === "20509" &&
      !s.guardrail &&
      !s.support &&
      !s.heightMM &&
      !s.cable &&
      !s.attachments?.length &&
      !!s.elevated === !!elevated
    );
  };
  const replace = (span: number[], extra: number[] = []) =>
    replaceRoad(b, { ...step, fourSpan: span.length - 4 }, span, extra);
  // A detached parallel straight run can become the middle of the expansion.
  // Require two bare host straights before and after it for the paired kits.
  const sections = groups(b.free);
  const { w, parts } = family(b.line);
  const road = parts.find((p) => p.id === "20509")!;
  for (const extra of sections) {
    if (
      extra.length > 123 ||
      !extra.every(plain) ||
      b.free[extra.at(-1)!].next !== null
    )
      continue;
    for (const host of sections) {
      if (
        host === extra ||
        host.length < extra.length + 4 ||
        (!host.includes(selected) && !extra.includes(selected))
      )
        continue;
      const loop = b.free[host.at(-1)!].next === host[0];
      for (let k = 0; k < host.length; k++) {
        const span = (loop ? host.concat(host) : host).slice(
          k,
          k + extra.length + 4,
        );
        if (
          span.length !== extra.length + 4 ||
          !span.every(plain) ||
          (!span.includes(selected) && !extra.includes(selected))
        )
          continue;
        if (
          [-w, w].some((offset) =>
            extra.every((id, j) =>
              fits(b.free[id], point(b.free[span[j + 2]], road, 1, 0, offset)),
            ),
          )
        )
          return replace(span, extra);
      }
    }
  }
  const start = group.indexOf(selected);
  const closed = b.free[group.at(-1)!].next === group[0];
  for (let back = 0; back < 5; back++) {
    if (
      group.length < 5 ||
      (!closed && (start < back || start - back + 5 > group.length))
    )
      continue;
    const span = Array.from(
      { length: 5 },
      (_, i) => group[(start - back + i + group.length) % group.length],
    );
    if (span.every(plain)) return replace(span);
  }
  const outlet = ports(b).find((q) => q.i === selected && q.out);
  if (!outlet) return null;
  const index = b.steps.length;
  const free = [...b.free, { ...outlet.at, next: null }];
  free[selected] = { ...free[selected], next: index };
  return { board: { ...b, steps: [...b.steps, step], free }, index };
}

// Resize the center without changing either transition. Prefer replacing
// adjacent straights so a connected circuit keeps its existing footprint.
export function resizeExpansion(
  b: Board,
  index: number,
  rows: number,
  bends: FourBend[] = b.steps[index]?.fourBends ?? [],
) {
  const step = b.steps[index];
  if (
    step?.id !== "30350" ||
    !Number.isInteger(rows) ||
    rows < (bends.length && !step.fourStart ? 0 : 1) ||
    rows > 123 ||
    bends.length > 24 ||
    bends.some((v) => v.after > rows)
  )
    return null;
  const delta = rows - (step.fourSpan ?? 1);
  const updated = {
    ...step,
    fourSpan: rows,
    fourBends: bends.length ? bends : undefined,
  };
  const ids = groups(b.free).find((group) => group.includes(index))!;
  const pos = ids.indexOf(index);
  const closed = b.free[ids.at(-1)!].next === ids[0];
  const next = b.free[index].next;
  if (step.fourBends?.length || bends.length) {
    const base = family(b.line).parts.find((v) => v.id === step.id)!;
    const from = point(b.free[index], assemblyPart(base, step), step.dir);
    const to = point(b.free[index], assemblyPart(base, updated), step.dir);
    if (closed && !fits(from, to)) return null;
    const steps = [...b.steps];
    steps[index] = updated;
    const free = closed ? b.free : rigid(b.free, ids.slice(pos + 1), from, to);
    return { board: { ...b, steps, free }, index };
  }
  const road = family(b.line).parts.find((p) => p.id === "20509")!;
  const bare = (id: number) => {
    const s = b.steps[id];
    return (
      s?.id === "20509" &&
      !s.guardrail &&
      !s.support &&
      !s.heightMM &&
      !s.cable &&
      !s.attachments?.length &&
      !!s.elevated === !!step.elevated
    );
  };
  if (delta > 0) {
    const span = [index];
    for (const direction of [1, -1]) {
      for (let j = 1; j < ids.length && span.length <= delta; j++) {
        const k = pos + j * direction;
        const id = ids[closed ? (k + ids.length) % ids.length : k];
        if (!bare(id) || span.includes(id)) break;
        if (direction === 1) span.push(id);
        else span.unshift(id);
      }
    }
    if (span.length === delta + 1) return replaceRoad(b, updated, span);
    if (closed) return null;
  }
  const steps = [...b.steps],
    free = [...b.free];
  steps[index] = updated;
  if (delta < 0 && closed) {
    const size = -delta;
    const remap = (id: number | null) =>
      id === null || id <= index ? id : id + size;
    const fillers = Array.from({ length: size }, () => ({
      id: road.id,
      dir: 1,
      elevated: step.elevated,
    }));
    steps.splice(index + 1, 0, ...fillers);
    free.forEach(
      (node, i) =>
        (free[i] = {
          ...node,
          next: i === index ? index + 1 : remap(node.next),
        }),
    );
    free.splice(
      index + 1,
      0,
      ...fillers.map((_, j) => ({
        ...point(b.free[index], { ...road, l: road.l * (rows + 4 + j) }, 1),
        next: j + 1 === size ? remap(next) : index + 2 + j,
      })),
    );
  } else if (delta) {
    // Translate the downstream section as a rigid body on open tracks.
    const at = free[index];
    const moved = rigid(
      free,
      ids.slice(pos + 1),
      at,
      point(at, { ...road, l: road.l * delta }, 1),
    );
    return { board: { ...b, steps, free: moved }, index };
  }
  return { board: { ...b, steps, free }, index };
}
