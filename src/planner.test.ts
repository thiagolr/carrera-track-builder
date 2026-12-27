import { it, expect } from "vitest";
import { search, type Options } from "./planner";
import { layout, counts } from "./engine";
import { inventory } from "./boxes";
import { empty } from "./data";
const base: Options = {
  line: "Digital 132",
  style: "any",
  stock: {},
  limit: false,
  seed: 41,
};
function solve(opts: Partial<Options>) {
  const s = search({ ...base, ...opts });
  while (true) {
    const a = s.next();
    if (a.done) return a.value;
  }
}
it("gera um 8 para 12 curvas de 60° com quatro retas e valida o cruzamento", () => {
  const stock = { "20571": 12, "20509": 3, "30352": 1 };
  const plans = solve({
    stock,
    limit: true,
    style: "eight",
    width: 1800,
    depth: 1400,
  });
  expect(plans.length).toBeGreaterThan(0);
  for (const p of plans) {
    expect(counts(p.steps)).toEqual(stock);
    expect(p.width).toBeLessThanOrEqual(1800);
    expect(p.depth).toBeLessThanOrEqual(1400);
    expect(layout(base.line, p.steps, p.angle).closed).toBe(true);
    expect(
      layout(
        base.line,
        p.steps.map((s) => ({ ...s, elevated: false })),
        p.angle,
      ).closed,
    ).toBe(false);
  }
});
it("usa caixas e retas fracionárias, respeita área, estoque e semente", () => {
  const p = { ...empty(base.line, "teste"), boxes: { "30012": 1 } };
  const stock = inventory(p);
  const opts = { stock, limit: true, width: 2500, depth: 1200 };
  const plans = solve(opts);
  expect(plans.length).toBeGreaterThan(1);
  expect(plans[0]).toEqual(solve(opts)[0]);
  for (const a of plans) {
    expect(a.width).toBeLessThanOrEqual(2500);
    expect(a.depth).toBeLessThanOrEqual(1200);
    for (const [id, n] of Object.entries(counts(a.steps)))
      expect(n).toBeLessThanOrEqual(stock[id] || 0);
  }
  const short = solve({
    limit: true,
    line: "Evolution",
    stock: { "20571": 6, "20611": 2 },
    target: 2100,
  });
  expect(counts(short[0].steps)["20611"]).toBe(2);
});
it("retorna vários formatos e ordena pelo comprimento médio", () => {
  const plans = solve({ target: 8500 });
  expect(new Set(plans.map((p) => p.style)).size).toBe(3);
  const errors = plans.map((p) => Math.abs((p.one + p.two) / 2 - 8500));
  expect(errors[0]).toEqual(Math.min(...errors));
});
it("não aceita pista plana em vez do oito nem extrapola a mesa", () => {
  expect(
    solve({
      style: "eight",
      limit: true,
      line: "Evolution",
      stock: { "20571": 6, "20509": 20 },
    }),
  ).toEqual([]);
  expect(solve({ width: 300, depth: 300 })).toEqual([]);
});
it.each(["Digital 132", "GO!!!"])(
  "seleciona apenas oitos com passagem elevada em %s",
  (line) => {
    const plans = solve({ line, style: "eight", seed: 34 });
    expect(plans.length).toBeGreaterThan(2);
    for (const plan of plans.slice(0, 8)) {
      expect(plan.style).toBe("eight");
      expect(plan.one).toBeCloseTo(plan.two);
      expect(plan.steps.some((s) => s.elevated)).toBe(true);
    }
  },
);
it("combina curvas de mesmo raio de 30 e 60 graus", () => {
  const stock = { "20571": 10, "20577": 4, "20509": 3, "30352": 1 };
  const plans = solve({ style: "eight", stock, limit: true });
  expect(plans.length).toBeGreaterThan(0);
  expect(counts(plans[0].steps)).toEqual(stock);
});
it("faz a busca em etapas e permite interromper a iteração", () => {
  const it = search(base);
  expect(it.next().done).toBe(false);
  it.return([]);
  expect(it.next().done).toBe(true);
});

it("usa cruzamentos e chicanes da caixa 26956 sem exigir módulos digitais", () => {
  const stock = inventory({
    ...empty(base.line, "Kit"),
    boxes: { "26956": 1 },
    stock: { "20571": 6, "20516": 1, "30352": 1, "20509": 1 },
  });
  const opts = { stock, limit: true, style: "flat" as const };
  const plans = solve(opts);
  expect(
    plans.some(({ steps }) => {
      const used = counts(steps);
      return used["20516"] === 2 && used["20517"] === 2;
    }),
  ).toBe(true);
  for (const p of plans) {
    const used = counts(p.steps);
    expect((used["20516"] || 0) % 2).toBe(0);
    for (const [id, q] of Object.entries(used))
      expect(q).toBeLessThanOrEqual(stock[id] || 0);
    const t = layout(base.line, p.steps, p.angle);
    expect(t.closed).toBe(true);
    expect(t.one).toBeCloseTo(p.one);
    expect(t.two).toBeCloseTo(p.two);
  }
  expect(solve({ ...opts, digital: true })).toEqual([]);
});
it("descarta a metade avulsa e usa um único cruzamento digital", () => {
  const stock = { "20571": 6, "20516": 1, "20517": 1, "20509": 1, "30352": 1 };
  const opts = { stock, limit: true, style: "flat" as const };
  const plans = solve(opts);
  expect(plans.some((p) => counts(p.steps)["20517"] === 1)).toBe(true);
  expect(plans.every((p) => !counts(p.steps)["20516"])).toBe(true);
  for (const line of ["Evolution", "Exclusiv"]) {
    const analog = solve({ ...opts, line, stock: { ...stock, "20517": 3 } });
    expect(analog.some((p) => counts(p.steps)["20517"] === 2)).toBe(true);
    expect(analog.every((p) => (counts(p.steps)["20517"] || 0) % 2 === 0)).toBe(
      true,
    );
  }
});

const physicalCount = (steps: Parameters<typeof counts>[0]) =>
  Object.values(counts(steps)).reduce((sum, n) => sum + n, 0);

it("maximiza peças dentro da mesa mesmo com volta ideal curta e modo livre inicial", () => {
  const opts = {
    line: "Evolution",
    stock: { "20571": 6, "20509": 2, "20611": 6 },
    maximize: true,
    limit: false,
    width: 1137,
    depth: 792,
    style: "flat" as const,
    target: 1800,
  };
  const plans = solve(opts);
  expect(counts(plans[0].steps)).toEqual({ 20571: 6, 20611: 6 });
  expect(plans).toEqual(solve(opts));
  expect(solve({ ...opts, width: 780 })).toEqual([]);
  expect(solve({ ...opts, stock: {} })).toEqual([]);
  for (const p of plans) {
    expect(p.width).toBeLessThanOrEqual(opts.width + 1e-7);
    expect(p.depth).toBeLessThanOrEqual(opts.depth + 1e-7);
    expect(layout(base.line, p.steps, p.angle).closed).toBe(true);
  }
});

it("ordena por peças físicas incluindo as duas metades e desempata pela volta ideal", () => {
  const stock = inventory({
    ...empty(base.line, "Kit"),
    boxes: { "26956": 1 },
    stock: { "20571": 8, "30352": 1, "20509": 1 },
  });
  const opts = { stock, limit: true, width: 2100, depth: 1500, target: 4200 };
  const normal = solve(opts);
  const plans = solve({ ...opts, maximize: true });
  const sizes = plans.map((p) => physicalCount(p.steps));
  expect(sizes[0]).toBeGreaterThanOrEqual(
    Math.max(...normal.map((p) => physicalCount(p.steps))),
  );
  expect(plans.some((p) => counts(p.steps)["20516"] === 2)).toBe(true);
  expect(new Set(plans.map((p) => p.signature)).size).toBe(plans.length);
  const errors = plans.map((p) => Math.abs((p.one + p.two) / 2 - opts.target));
  plans.forEach((p, i) => {
    for (const [id, n] of Object.entries(counts(p.steps)))
      expect(n).toBeLessThanOrEqual(stock[id] || 0);
    if (i) {
      expect(sizes[i]).toBeLessThanOrEqual(sizes[i - 1]);
      if (sizes[i] === sizes[i - 1])
        expect(errors[i]).toBeGreaterThanOrEqual(errors[i - 1]);
    }
  });
});

it.each(["Digital 132", "Digital 124"])(
  "exige a central e conecta os acessórios em %s",
  (line) => {
    const stock = {
      30352: 1,
      30360: 1,
      30354: 1,
      30357: 1,
      30353: 2,
      30355: 1,
      30369: 1,
      20571: 6,
    };
    expect(solve({ line, limit: true, stock: { 20571: 6, 20509: 2 } })).toEqual(
      [],
    );
    const plans = solve({ line, limit: true, stock });
    expect(plans.length).toBeGreaterThan(0);
    for (const p of plans)
      expect(counts(p.steps)).toEqual({ ...stock, 30353: 1 });
    const free = solve({ line, stock: { 30353: 1, 30355: 1 } });
    expect(free.length).toBeGreaterThan(0);
    for (const p of free) {
      const used = counts(p.steps);
      expect(used["30352"]).toBe(1);
      expect(used["30355"]).toBe(1);
      expect(used["30353"]).toBeUndefined();
    }
  },
);
