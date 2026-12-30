import { it, expect } from "vitest";
import { empty, initial, schema, type Project } from "./data";
import { counts, layout } from "./engine";
import { fromSequence } from "./free";
import { upgradeSaved } from "./upgradeSaved";
const step = (id: string) => ({ id, dir: 1 as const });
const old: Project = {
  ...empty("Digital 132", "Antiga"),
  angle: 30,
  steps: initial.projects[0].steps.map((s) =>
    s.id === "30352" ? step("20509") : s,
  ),
  boxes: { "30353": 1 },
  stock: { 30357: 1, 30355: 1, 30354: 1, 30369: 1 },
};
const run = (p: Project) =>
  upgradeSaved(schema.parse({ ...initial, projects: [p] })).projects[0];
it("upgrades all projects including packs and preserves layouts and stock", () => {
  const digital = { ...old, free: fromSequence(old.line, old.steps, 30) };
  const analog = { ...empty("Evolution", "Analógica"), steps: old.steps };
  const data = {
    ...initial,
    active: 1,
    projects: [
      digital,
      analog,
      { ...old, line: "Digital 124", boxes: undefined },
    ],
  };
  const result = upgradeSaved(data);
  expect(result.active).toBe(1);
  expect(result.projects[1]).toEqual(analog);
  expect(result.projects[2].steps[0].id).toBe("30352");
  const p = result.projects[0];
  expect(counts(p.steps)).toMatchObject({
    30352: 1,
    30360: 1,
    30357: 1,
    30355: 1,
    30353: 1,
    30354: 1,
    30369: 1,
  });
  expect(p.free).toEqual(digital.free);
  expect(p.stock).toEqual(old.stock);
  expect(p.boxes).toEqual(old.boxes);
  const before = layout(old.line, old.steps, 30);
  const after = layout(p.line, p.steps, p.angle);
  expect(after.closed).toBe(true);
  expect([after.one, after.two]).toEqual([before.one, before.two]);
  expect(
    upgradeSaved(schema.parse(JSON.parse(JSON.stringify(result)))),
  ).toEqual(result);
});
it("preserves circles without straights and pieces with accessories", () => {
  const circle = {
    ...old,
    steps: Array.from({ length: 6 }, () => step("20571")),
  };
  expect(run(circle).steps).toEqual(circle.steps);
  const protectedStep = { ...step("20509"), attachments: ["20560"] };
  const p = run({
    ...old,
    steps: [
      protectedStep,
      { ...step("20509"), elevated: true },
      step("20509"),
      step("20509"),
    ],
  });
  expect(p.steps[0]).toEqual(protectedStep);
  expect(p.steps[1].elevated).toBe(true);
  expect(p.steps[2].id).toBe("30352");
});
it("replaces three connected third straights stored out of order without joining isolated sections", () => {
  const steps = [step("20611"), step("20571"), step("20611"), step("20611")];
  const free = [0, 1000, 230, 115].map((x, i) => ({
    x,
    y: 0,
    a: 0,
    next: [3, null, null, 2][i],
  }));
  const p = run({ ...empty("Digital 124", "Livre"), steps, free });
  expect(p.steps.map((s) => s.id)).toEqual(["30352", "20571"]);
  expect(p.free).toEqual([{ ...free[0], next: null }, free[1]]);
});
it("extends only the open exit and retains existing accessories", () => {
  const steps = [step("20571")];
  const p = run({ ...old, steps, free: fromSequence(old.line, steps, 30) });
  expect(p.free?.map((n) => n.next)).toEqual([1, 2, null]);
  expect(p.steps.map((s) => s.id)).toEqual(["20571", "30352", "30360"]);
  expect(
    run({
      ...old,
      steps: [{ ...step("30352"), attachments: ["30355"] }, step("30360")],
    }).steps[0].attachments,
  ).toEqual(["30355", "30369"]);
});
