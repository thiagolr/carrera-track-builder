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
it("builds a figure eight with twelve 60° turns and four straights and validates the crossing", () => {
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
it("uses packs and fractional straights while respecting area, stock and seed", () => {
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
it("returns multiple shapes sorted by average length", () => {
  const plans = solve({ target: 8500 });
  expect(new Set(plans.map((p) => p.style)).size).toBe(3);
  const errors = plans.map((p) => Math.abs((p.one + p.two) / 2 - 8500));
  expect(errors[0]).toEqual(Math.min(...errors));
});
it("rejects flat substitutes for figure eights and layouts beyond table bounds", () => {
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
  "selects only elevated figure eights for %s",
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
it("combines 30° and 60° turns of equal radius", () => {
  const stock = { "20571": 10, "20577": 4, "20509": 3, "30352": 1 };
  const plans = solve({ style: "eight", stock, limit: true });
  expect(plans.length).toBeGreaterThan(0);
  expect(counts(plans[0].steps)).toEqual(stock);
});
it("searches incrementally and supports early termination", () => {
  const it = search(base);
  expect(it.next().done).toBe(false);
  it.return([]);
  expect(it.next().done).toBe(true);
});

it("uses crossings and chicanes from pack 26956 without requiring digital modules", () => {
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
it("skips the loose half and uses one digital crossing", () => {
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

it("maximizes pieces on the table even with a short target lap and free mode initially enabled", () => {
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

it("counts both halves when ranking by piece count and breaks ties by target lap length", () => {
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
  "requires a control unit and connects accessories for %s",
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
it.each([1, 2])(
  "generates layouts with %i hairpin kits and counts physical parts",
  (n) => {
    const stock = inventory({
      ...empty(base.line, "Teste"),
      boxes: { 20613: n },
      stock: { 30352: 1, 20509: 1, ...(n === 1 ? { 20571: 3 } : {}) },
    });
    const options = { stock, limit: true, style: "flat" as const };
    const plans = solve(options);
    expect(plans.length).toBeGreaterThan(0);
    expect(solve(options)[0]).toEqual(plans[0]);
    for (const plan of plans) {
      expect(plan.steps.filter((s) => s.id === "20613")).toHaveLength(n);
      expect(counts(plan.steps)).toEqual(stock);
      expect(layout(base.line, plan.steps, plan.angle).closed).toBe(true);
    }
    expect(
      solve({ ...options, width: 3000, depth: 900, rotate: false }),
    ).toEqual([]);
  },
);
it("limits hairpins to complete kits even with unrestricted stock", () => {
  const stock = inventory({
    ...empty(base.line, "Teste"),
    boxes: { 20613: 2 },
  });
  for (const ends of [3, 7]) {
    const plans = solve({ style: "flat", stock: { ...stock, 20598: ends } });
    expect(plans.length).toBeGreaterThan(0);
    expect(
      Math.max(
        ...plans.map((p) => p.steps.filter((s) => s.id === "20613").length),
      ),
    ).toBe(Math.floor(ends / 4));
  }
});
it("maximizes parts with hairpins while retaining standard turn options", () => {
  const stock = inventory({
    ...empty("Evolution", "Teste"),
    boxes: { 20613: 2 },
    stock: { 20571: 6 },
  });
  const plans = solve({
    line: "Evolution",
    style: "flat",
    stock,
    maximize: true,
  });
  expect(plans[0].steps.filter((s) => s.id === "20613")).toHaveLength(2);
  expect(plans.some((p) => p.steps.every((s) => s.id !== "20613"))).toBe(true);
});
it.each([true, false])(
  "requires a hairpin and a straight in every layout (stock limit %s)",
  (limit) => {
    const stock = inventory({
      ...empty(base.line, "Teste"),
      boxes: { 20613: 1 },
      stock: { 30352: 1, 20509: 5, 20571: 9 },
    });
    const opts = {
      stock,
      limit,
      required: ["20613", "20509"],
      style: "flat" as const,
    };
    const plans = solve(opts);
    expect(plans.length).toBeGreaterThan(0);
    for (const p of plans) {
      expect(p.steps.filter((s) => s.id === "20613")).toHaveLength(1);
      expect(counts(p.steps)["20509"]).toBeGreaterThan(0);
      expect(layout(base.line, p.steps, p.angle).closed).toBe(true);
    }
    expect(solve({ ...opts, stock: { ...stock, 20598: 3 } })).toEqual([]);
    expect(solve({ ...opts, required: ["desconhecida"] })).toEqual([]);
  },
);
it("includes required accessories and their mounts", () => {
  const stock = { 30352: 1, 20509: 5, 20571: 6, 20561: 1, 30353: 1, 30360: 1 };
  const opts = {
    stock,
    limit: true,
    required: ["20561", "30353"],
    style: "flat" as const,
  };
  const plans = solve(opts);
  expect(plans.length).toBeGreaterThan(0);
  for (const p of plans) {
    expect(
      p.steps.some((s) => s.id === "20571" && s.attachments?.includes("20561")),
    ).toBe(true);
    expect(
      p.steps.some((s) => s.id === "30360" && s.attachments?.includes("30353")),
    ).toBe(true);
  }
  expect(solve({ ...opts, stock: { ...stock, 30360: 0 } })).toEqual([]);
});
it("searches for the requested module even when additional modules are disabled", () => {
  const plans = solve({
    limit: true,
    stock: { 30352: 1, 30347: 1, 20509: 8, 20571: 6 },
    required: ["30347"],
    maximize: true,
  });
  expect(plans.length).toBeGreaterThan(0);
  expect(plans.every((p) => counts(p.steps)["30347"] === 1)).toBe(true);
});
it("accepts a required border included in the hairpin kit", () => {
  const stock = inventory({
    ...empty(base.line, "Teste"),
    boxes: { 20613: 2 },
    stock: { 30352: 1, 20509: 1 },
  });
  const plans = solve({
    stock,
    limit: true,
    required: ["20613", "20561"],
    style: "flat",
  });
  expect(plans.length).toBeGreaterThan(0);
  for (const p of plans) expect(counts(p.steps)).toEqual(stock);
});
it("sizes the pit lane when the extension is required", () => {
  const stock = { 30352: 1, 30356: 1, 30341: 1, 20509: 4, 20571: 6 };
  const plans = solve({
    stock,
    limit: true,
    style: "flat",
    required: ["30341"],
  });
  expect(plans.length).toBeGreaterThan(0);
  for (const p of plans) expect(counts(p.steps)).toEqual(stock);
});
it.each([true, false])(
  "automatically fits owned curve shoulders with limit %s",
  (limit) => {
    const stock = {
      30352: 1,
      20509: 5,
      20571: 6,
      20561: 3,
      20551: 2,
      20598: 1,
    };
    const plans = solve({ stock, limit, style: "flat", required: ["20571"] });
    expect(plans.length).toBeGreaterThan(0);
    for (const plan of plans) {
      const used = counts(plan.steps);
      expect(used["20561"] ?? 0).toBeLessThanOrEqual(3);
      expect(used["20551"] ?? 0).toBeLessThanOrEqual(2);
      const t = layout(base.line, plan.steps, plan.angle);
      expect(t.closed).toBe(true);
      expect(t.width).toBeCloseTo(plan.width);
      expect(t.height).toBeCloseTo(plan.depth);
    }
    expect(
      plans.some(
        (p) => counts(p.steps)["20561"] === 3 && counts(p.steps)["20551"] === 2,
      ),
    ).toBe(true);
  },
);
it("keeps inner shoulders when outer shoulders exceed the table", () => {
  const stock = { 30352: 1, 20509: 1, 20571: 6, 20561: 6, 20551: 6 };
  const plans = solve({
    stock,
    limit: true,
    style: "flat",
    width: 1138,
    depth: 793,
    rotate: false,
  });
  expect(plans.length).toBeGreaterThan(0);
  for (const p of plans) {
    expect(counts(p.steps)["20551"]).toBe(6);
    expect(counts(p.steps)["20561"]).toBeUndefined();
  }
});

it("protects both turn directions on generated eights within stock", () => {
  const stock = {20571:12, 20509:3, 30352:1, 85509:1, 85219:48};
  const opts = { stock, limit:true, style:"eight" as const, width:1800, depth:1400 };
  const [plan] = solve(opts);
  const turns = plan.steps.filter(s => s.id === "20571");
  expect(turns).toHaveLength(12);
  expect(new Set(turns.map(s => s.guardrail))).toEqual(new Set(["left","right"]));
  for (const s of plan.steps)
    expect(s.guardrail).toBe(s.id === "20571" ? (s.dir === 1 ? "left" : "right") : undefined);
  const [partial] = solve({...opts,stock:{...stock,85219:4}});
  expect(partial.steps.filter(s => s.guardrail)).toHaveLength(1);
  const [none] = solve({...opts,stock:{...stock,85509:0}});
  expect(none.steps.some(s => s.guardrail)).toBe(false);
});
