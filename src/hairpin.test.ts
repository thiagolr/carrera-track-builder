import { it, expect } from "vitest";
import { hairpinAvailable, family } from "./catalog";
import { counts, layout, hairpinLead, origin, point } from "./engine";
import { empty, initial, schema } from "./data";
import { inventory } from "./boxes";
import { fromSequence, freeLayout, validBoard } from "./free";
const step = { id: "20613", dir: 1 as const };
it.each(["Digital 132", "Digital 124", "Evolution"])(
  "reserves all 17 parts and restores the kit for %s",
  (line) => {
    const steps = [step, step];
    const project = {
      ...empty(line, "Hairpin"),
      steps,
      boxes: { 20613: 2 },
      free: fromSequence(line, steps, 27),
    };
    const saved = schema.parse({ ...initial, projects: [project] }).projects[0];
    const stock = inventory(saved);
    expect(counts(steps)).toEqual(stock);
    expect(Object.values(counts([step])).reduce((a, b) => a + b, 0)).toBe(17);
    const left = (n: number) =>
      hairpinAvailable(
        (id) => stock[id] - (counts(steps.slice(0, n))[id] || 0),
      );
    expect([left(0), left(1), left(2)]).toEqual([2, 1, 0]);
    expect(hairpinAvailable((id) => (id === "20598" ? 3 : stock[id]))).toBe(0);
    expect(validBoard(project)).toBe(true);
    expect(freeLayout(project, 0).closed).toBe(true);
  },
);
it("preserves both slots and swaps lengths on reversal", () => {
  const line = "Digital 132";
  const right = layout(line, [step]),
    left = layout(line, [{ ...step, dir: -1 }], 43);
  expect(right.end.x).toBeCloseTo(0);
  expect(right.end.y).toBeCloseTo(594);
  expect(right.end.a).toBeCloseTo(Math.PI);
  expect(right.width).toBeCloseTo(hairpinLead + 297 + 199);
  expect(right.height).toBeCloseTo(992);
  expect(right.one).toBeGreaterThan(right.two);
  expect(right.one).toBeCloseTo(left.two);
  expect(right.two).toBeCloseTo(left.one);
  expect(right.estimated).toEqual([true, true]);
  expect(right.lanes).toEqual([0, 1]);
  const p = family(line).parts.find((x) => x.hairpin)!;
  expect(point(origin, p, 1, 0.5).x).toBeCloseTo(hairpinLead + 297);
  expect(layout(line, [step, step, step]).collisions.size).toBeGreaterThan(0);
});
