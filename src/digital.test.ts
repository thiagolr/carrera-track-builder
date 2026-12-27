import { it, expect } from "vitest";
import { family } from "./catalog";
import { initial, schema, digitalDemo } from "./data";
import { layout, generate, counts, replaceSpan, type Step } from "./engine";
const line = "Digital 132";
const { parts } = family(line);
const moduleFor = (id: string) => parts.find((a) => a.id === id)!;
const run = (...steps: Step[]) => layout(line, steps);
it("preserva compatibilidade com o backup original e valida os conectores digitais", () => {
  const demo = digitalDemo();
  const copy = { ...initial, projects: [demo, ...initial.projects] };
  expect(schema.parse(JSON.parse(JSON.stringify(copy)))).toEqual(copy);
  expect(run(...demo.steps).closed).toBe(true);
  demo.steps[0].attachments = ["30341"];
  expect(schema.safeParse(copy).success).toBe(false);
});
it("mantém a identidade dos trilhos na curva após a troca", () => {
  const swap = { id: "30347", dir: 1, divert: true };
  const straight = run({ ...swap, divert: false });
  expect(straight.one).toBe(690);
  const r = run(swap, { id: "20571", dir: 1 });
  expect(r.lanes).toEqual([1, 0]);
  expect(r.two - r.one).toBeCloseTo((99 * Math.PI) / 3);
  expect(run(swap, swap).lanes).toEqual([0, 1]);
  expect(run(swap).one).toBeGreaterThan(Math.hypot(690, 99));
});
it.each(["30343", "30345", "30362", "30363", "30364", "30365"])(
  "respeita o sentido da troca %s",
  (id) => {
    const a = moduleFor(id),
      dir = a.turn ?? 1;
    const result = run({ id, dir, divert: true });
    const to = a.exit === "right" ? 1 : 0;
    expect(result.lanes).toEqual([to, to]);
    expect(result.estimated[to]).toBe(false);
    const equivalent = run(
      { id: "20509", dir: 1 },
      { id: a.turn ? "20571" : "20509", dir },
    );
    expect(result.end.x).toBeCloseTo(equivalent.end.x);
    expect(result.end.y).toBeCloseTo(equivalent.end.y);
    expect(result.end.a).toBeCloseTo(equivalent.end.a);
  },
);
it("contabiliza pit lane, extensão, adaptador incluído e borda sem duplicar a rota", () => {
  const pit = { id: "30356", dir: 1, divert: true };
  const r = run(pit);
  expect(r.two).toBe(1035);
  expect(r.one).toBeGreaterThan(1035);
  expect(r.one).toBeLessThan(1100);
  expect(r.lanes).toEqual([0, 1]);
  const ext = { ...pit, attachments: ["30341", "20602"] };
  expect(run(ext).one - r.one).toBeCloseTo(345);
  expect(run(ext).height - r.height).toBeCloseTo(100);
  expect(counts([ext])).toEqual({
    "30356": 1,
    "30341": 1,
    "20509": 1,
    "20602": 1,
    "reta-20602": 1,
    "saida-20602": 1,
    "terminal-20602": 2,
  });
});
it("não apaga acessórios na substituição de um trecho", () => {
  const base = [
    { id: "20509", dir: 1 },
    { id: "20509", dir: 1, attachments: ["20560"] },
  ];
  expect(replaceSpan(base, 0, moduleFor("30347"))).toBe(0);
  expect(run(...base).height).toBe(298);
});
it("gera módulos digitais apenas dentro do estoque disponível", () => {
  const stock = { "20571": 6, "20509": 1, "30352": 1, "30347": 1, "30356": 1 };
  const steps = generate(
    line,
    stock,
    true,
    48,
    Infinity,
    Infinity,
    undefined,
    true,
  )!;
  expect(run(...steps).closed).toBe(true);
  expect(steps.some((s) => moduleFor(s.id).exit)).toBe(true);
  for (const [id, n] of Object.entries(counts(steps)))
    expect(n).toBeLessThanOrEqual(stock[id as keyof typeof stock] || 0);
  expect(
    generate(line, {}, true, 1, Infinity, Infinity, undefined, true),
  ).toBeNull();
});

it.each(["Digital 132", "Digital 124", "Evolution", "Exclusiv"])(
  "encaixa as peças do kit 26956 em %s sem mudar o fechamento",
  (line) => {
    const cross = { id: "20517", dir: 1 };
    const narrow = { id: "20516", dir: 1 };
    const straight = { id: "20509", dir: 1 };
    const bend = Array(3).fill({ id: "20571", dir: 1 });
    expect(replaceSpan([straight], 0, moduleFor(cross.id))).toBe(1);
    expect(replaceSpan([straight, straight], 0, moduleFor(narrow.id))).toBe(2);
    expect(replaceSpan([straight], 0, moduleFor(narrow.id))).toBe(0);
    const steps = [cross, cross, ...bend, narrow, ...bend];
    const project = { ...initial.projects[0], line, steps };
    const saved = schema.parse({ ...initial, projects: [project] }).projects[0];
    const circuit = layout(line, saved.steps, 37);
    expect(circuit.closed).toBe(true);
    expect(circuit.lanes).toEqual([0, 1]);
    expect(counts(saved.steps)).toEqual({ 20517: 2, 20516: 2, 20571: 6 });
    const single = layout(line, [cross, ...bend]);
    expect(single.lanes).toEqual([1, 0]);
    expect(single.two - single.one).toBeCloseTo(99 * Math.PI);
    for (const [step, length] of [
      [cross, 345],
      [narrow, 690],
    ] as const) {
      const t = layout(line, [step]);
      expect(t.width).toBe(length);
      expect(t.height).toBe(198);
      expect(t.one).toBeGreaterThan(length);
      expect(t.one).toBe(t.two);
      expect(t.estimated).toEqual([true, true]);
      expect(layout(line, [step], 55).one).toBeCloseTo(t.one);
    }
  },
);
