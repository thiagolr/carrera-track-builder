import { edgeSide, type Part } from "./catalog";
import { counts, type Step, type Stock } from "./engine";

export const stripeLength = 42;
export type Stripes = Record<
  number,
  { offset: number; length: number; dash: number }
>;
export type ShoulderEnd = { side: number; at: "start" | "end" };

export function finishShoulders(
  steps: Step[],
  parts: Part[],
  stock: Stock,
  joined: boolean,
  free?: { next: number | null }[],
) {
  const used = counts(steps);
  const ends = steps.map((): ShoulderEnd[] => []);
  const reserved = used["20598"] ?? 0;
  let available = Math.max(0, (stock["20598"] ?? 0) - reserved);
  const catalog = new Map(parts.map((p) => [p.id, p]));
  const next = steps.map((_, i) =>
    free ? free[i].next : i + 1 < steps.length ? i + 1 : joined ? 0 : null,
  );
  const previous = steps.map((): number | null => null);
  next.forEach((j, i) => {
    if (j !== null) previous[j] = i;
  });
  const sides = steps.map((s) =>
    (s.attachments ?? []).flatMap((id) => {
      const a = catalog.get(id);
      return a?.edge && a.group === "Bordas" ? [edgeSide(a, s.dir)] : [];
    }),
  );
  const stripes = steps.map((): Stripes => ({}));
  function stripeRun(start: number, side: number) {
    const run: number[] = [];
    let i: number | null = start;
    let distance = 0;
    while (i !== null && sides[i].includes(side) && !stripes[i][side]) {
      const host = catalog.get(steps[i].id)!;
      // The stripe center is 36 mm beyond the center of a 100 mm shoulder.
      const radius = host.r - steps[i].dir * side * (198 / 2 + 50 + 36);
      const length = host.l + (radius * host.angle * Math.PI) / 180;
      stripes[i][side] = { offset: distance, length, dash: stripeLength };
      distance += length;
      run.push(i);
      i = next[i];
    }
    // Fit whole red/white pairs around a closed ring without a visible seam.
    if (i === start && run.length) {
      const pairs = Math.max(1, Math.round(distance / (2 * stripeLength)));
      for (const j of run) stripes[j][side].dash = distance / (2 * pairs);
    }
  }
  let needed = 0;
  function place(i: number, side: number, at: ShoulderEnd["at"]) {
    // Carrera #20561 specifies the approach and exit straights.
    const neighbor = at === "start" ? previous[i] : next[i];
    if (neighbor === null) return;
    const host = catalog.get(steps[neighbor].id);
    if (!host?.l || host.r || host.turn || host.exit === "pit") return;
    needed++;
    if (!available) return;
    available--;
    ends[i].push({ side, at });
    used["20598"] = (used["20598"] ?? 0) + 1;
  }
  // Follow physical sides through S bends, including any straight extensions.
  sides.forEach((row, i) => {
    for (const side of row) {
      const before = previous[i];
      if (before !== null && sides[before].includes(side)) continue;
      stripeRun(i, side);
      let last = i,
        hasCurve = false;
      for (let n = 0; n < steps.length; n++) {
        if (catalog.get(steps[last].id)?.r) hasCurve = true;
        const j = next[last];
        if (j === null || !sides[j].includes(side)) break;
        last = j;
      }
      if (hasCurve) {
        place(i, side, "start");
        place(last, side, "end");
      }
    }
  });
  sides.forEach((row, i) =>
    row.forEach((side) => {
      if (!stripes[i][side]) stripeRun(i, side);
    }),
  );
  return {
    used,
    ends,
    stripes,
    needed,
    installed: (used["20598"] ?? 0) - reserved,
  };
}
