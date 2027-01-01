import { inventory } from "./boxes";
import { family } from "./catalog";
import { schema, type Project, type Data } from "./data";
import { layout } from "./engine";
import { equipment } from "./equipment";
import { ports } from "./free";

function fitModule(p: Project, id: string): Project {
  const { steps, free, line, profile, angle } = p;
  if (steps.some((s) => s.id === id || (id === "30352" && s.fourStart)))
    return p;
  // Follow actual links in free mode, where array order need not match the track.
  for (const [code, size] of [
    ["20509", 1],
    ["20611", 3],
    ["20612", 4],
  ] as const) {
    for (const [i, first] of steps.entries()) {
      if (first.id !== code || first.elevated) continue;
      const span = new Set<number>();
      let cursor: number | null = i;
      while (cursor !== null && span.size < size && !span.has(cursor)) {
        const s = steps[cursor];
        if (
          !s ||
          s.id !== code ||
          s.elevated ||
          s.support ||
          s.heightMM ||
          s.cable ||
          s.attachments?.length
        )
          break;
        span.add(cursor);
        cursor = free ? free[cursor].next : cursor + 1;
      }
      if (span.size !== size) continue;
      span.delete(i);
      const keep = steps.map((_, k) => k).filter((k) => !span.has(k));
      const nodes =
        free &&
        keep.map((k) => {
          const next = k === i ? cursor : free[k].next;
          return {
            ...free[k],
            next: next === null ? null : keep.indexOf(next),
          };
        });
      return {
        ...p,
        steps: keep.map((k) => (k === i ? { ...first, id } : steps[k])),
        free: nodes,
      };
    }
  }
  if (steps.length >= 250) return p;
  const track = layout(line, steps, angle, profile, free);
  if (!free && track.joined) return p;
  const ends = free
    ? ports({ ...p, free }).filter((q) => q.out)
    : [{ i: steps.length - 1, at: track.end }];
  for (const { i, at } of ends) {
    if (steps[i].elevated) continue;
    const nodes = free && [
      ...free.map((n, k) => (k === i ? { ...n, next: steps.length } : n)),
      { ...at, next: null },
    ];
    const extended: Project["steps"] = [...steps, { id, dir: 1 }];
    if (
      !layout(line, extended, angle, profile, nodes).collisions.has(
        steps.length,
      )
    )
      return { ...p, steps: extended, free: nodes };
  }
  return p;
}

function upgrade(p: Project): Project {
  if (!p.steps.length || p.equipmentUpdated) return p;
  const kit = equipment(
    family(p.line, p.profile).parts,
    inventory(p),
    p.legacy,
  );
  if (!kit.control) return p;
  const fitted = kit.required.reduce(fitModule, p);
  return {
    ...fitted,
    equipmentUpdated: true,
    steps: kit.attach(fitted.steps) as Project["steps"],
  };
}

export function upgradeSaved(data: Data): Data {
  const projects = data.projects.map((original) => {
    try {
      const updated = upgrade(original);
      if (updated === original) return original;
      const result = schema.safeParse({
        version: 1,
        active: 0,
        projects: [updated],
      });
      return result.success ? result.data.projects[0] : original;
    } catch {
      // A failed conversion must never replace a valid library with the demo.
      return original;
    }
  });
  return { ...data, projects };
}
