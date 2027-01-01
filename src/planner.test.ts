import { series, traces, smoothTraces } from "./famous";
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
it.each(["Digital 132", "Evolution"])(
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
  for (const line of ["Evolution"]) {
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
it.each(["30341", "30368"])("sizes the pit lane when #%s is required", (id) => {
  const stock = { 30352: 1, 30356: 1, [id]: 1, 20509: 4, 20571: 6 };
  const plans = solve({
    stock,
    limit: true,
    style: "flat",
    required: [id],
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
  const stock = { 20571: 12, 20509: 3, 30352: 1, 85509: 1, 85219: 48 };
  const opts = {
    stock,
    limit: true,
    style: "eight" as const,
    width: 1800,
    depth: 1400,
  };
  const [plan] = solve(opts);
  const turns = plan.steps.filter((s) => s.id === "20571");
  expect(turns).toHaveLength(12);
  expect(new Set(turns.map((s) => s.guardrail))).toEqual(
    new Set(["left", "right"]),
  );
  for (const s of plan.steps)
    expect(s.guardrail).toBe(
      s.id === "20571" ? (s.dir === 1 ? "left" : "right") : undefined,
    );
  const [partial] = solve({ ...opts, stock: { ...stock, 85219: 4 } });
  expect(partial.steps.filter((s) => s.guardrail)).toHaveLength(1);
  const [none] = solve({ ...opts, stock: { ...stock, 85509: 0 } });
  expect(none.steps.some((s) => s.guardrail)).toBe(false);
});

it("generates closed mixed four-lane sections in each style", () => {
  for (const style of ["flat", "technical", "eight"] as const) {
    const plans = solve({ style, fourLanes: true, fourRows: 3 });

    expect(plans.length).toBeGreaterThan(0);
    for (const plan of plans) {
      expect(plan.style).toBe(style);
      const expansion = plan.steps.find((s) => s.fourBends);
      expect(expansion?.fourSpan).toBe(3);
      expect(expansion?.fourBends?.length).toBeGreaterThan(0);
      expect(layout(base.line, plan.steps, plan.angle).closed).toBe(true);
    }
  }
});

it("reserves the paired kits and their physical curves before filling the return leg", () => {
  const stock = {
    "30350": 1,
    "30351": 1,
    "20509": 2,
    "20577": 6,
    "20572": 8,
    "20571": 2,
    "30352": 1,
  };
  const opts: Partial<Options> = {
    fourLanes: true,
    style: "flat",
    fourRows: 1,
    limit: true,
    stock,
    required: ["20577", "20509"],
    width: 3200,
    depth: 1500,
  };
  const plans = solve(opts);
  expect(plans.length).toBeGreaterThan(0);
  for (const plan of plans) {
    expect(counts(plan.steps)).toEqual(stock);
    expect(plan.width).toBeLessThanOrEqual(3200);
    expect(plan.depth).toBeLessThanOrEqual(1500);
  }
  expect(solve(opts)).toEqual(plans);
  for (const id of ["30350", "30351", "20509", "20577", "20572"])
    expect(solve({ ...opts, stock: { ...stock, [id]: 0 } })).toEqual([]);
  expect(solve({ ...opts, width: 800 })).toEqual([]);
  expect(solve({ ...opts, fourRows: 2 })).toEqual([]);
});
it("keeps four-lane generation opt-in and limited to supported digital families", () => {
  expect(solve({ line: "Evolution", fourLanes: true })).toEqual([]);
  expect(
    solve({
      line: "Digital 124",
      fourLanes: true,
      style: "technical",
      digital: true,
    }).length,
  ).toBeGreaterThan(0);
  expect(solve({}).every((p) => !p.steps.some((s) => s.fourBends))).toBe(true);
});

it("closes multiple separate four-lane sections in all styles", () => {
  for (const style of ["flat", "technical", "eight"] as const) {
    for (const fourSections of [2, 3, 5, 10]) {
      const opts = { style, fourLanes: true, fourRows: 1, fourSections };
      const plans = solve(opts);
      expect(plans.length, style + fourSections).toBeGreaterThan(0);
      for (const p of plans) {
        const sections = p.steps.filter((s) => s.fourBends?.length);
        expect(sections).toHaveLength(fourSections);
        expect(sections.every((s) => s.fourSpan === 1)).toBe(true);
        expect(counts(p.steps)).toMatchObject({
          "30350": fourSections,
          "30351": fourSections,
        });
        expect(layout(base.line, p.steps, p.angle).closed).toBe(true);
      }
    }
  }
}, 15000);
it("requires stock for every requested section and never silently reduces the count", () => {
  const stock = {
    "30350": 2,
    "30351": 2,
    "20509": 5,
    "20577": 12,
    "20572": 12,
    "30352": 1,
  };
  const opts: Partial<Options> = {
    style: "flat",
    fourLanes: true,
    fourRows: 1,
    fourSections: 2,
    limit: true,
    stock,
  };
  const plans = solve(opts);
  expect(plans.length).toBeGreaterThan(0);
  expect(solve(opts)).toEqual(plans);
  for (const p of plans) expect(counts(p.steps)).toEqual(stock);
  for (const id of ["30350", "30351", "20509", "20577", "20572"] as const)
    expect(
      solve({ ...opts, stock: { ...stock, [id]: stock[id] - 1 } }),
    ).toEqual([]);
  for (const fourSections of [0, -1, 1.5, 11])
    expect(solve({ ...opts, limit: false, fourSections })).toEqual([]);
  expect(solve({ ...opts, width: 400, depth: 400 })).toEqual([]);
});

it("varies both straight counts and actual bend patterns within each suggestion", () => {
  for (const style of ["flat", "technical", "eight"] as const) {
    for (const fourSections of [2, 3, 4, 5, 6, 7, 8, 9, 10]) {
      const opts = {
        style,
        fourLanes: true,
        varyFour: true,
        fourRows: 4,
        fourSections,
      };
      const plans = solve(opts);
      expect(plans.length, style + fourSections).toBeGreaterThan(0);
      for (const p of plans) {
        const sections = p.steps.filter((s) => s.fourBends);
        expect(sections).toHaveLength(fourSections);
        expect(new Set(sections.map((s) => s.fourSpan)).size).toBeGreaterThan(
          1,
        );
        expect(sections.every((s) => s.fourSpan! <= 4)).toBe(true);
        expect(
          new Set(
            sections.map((s) =>
              s.fourBends!.map((b) => b.dir * (b.pair + 1)).join(","),
            ),
          ).size,
        ).toBeGreaterThan(1);
      }
      const track = layout(base.line, plans[0].steps, plans[0].angle);
      expect(track.closed).toBe(true);
      expect(
        new Set(
          track.pieces
            .filter((p) => p.p.fourPath)
            .map((p) => Math.round(p.p.l)),
        ).size,
      ).toBeGreaterThan(1);
    }
  }
}, 20000);
it("varies sections deterministically with a limited collection and rejects impossible limits", () => {
  const stock = {
    "30350": 2,
    "30351": 2,
    "30352": 1,
    "20509": 8,
    "20577": 2,
    "20572": 4,
    "20573": 2,
    "20571": 6,
  };
  const options: Partial<Options> = {
    fourLanes: true,
    fourSections: 2,
    fourRows: 2,
    varyFour: true,
    stock,
    limit: true,
    style: "technical",
  };
  const plans = solve(options);
  expect(plans.length).toBeGreaterThan(0);
  expect(solve(options)).toEqual(plans);
  for (const p of plans) expect(counts(p.steps)).toEqual(stock);
  expect(solve({ ...options, fourRows: 1 })).toEqual([]);
  expect(solve({ ...options, stock: { ...stock, "20509": 5 } })).toEqual([]);
  expect(solve({ ...options, width: 500, depth: 500 })).toEqual([]);
  expect(solve({ ...options, stock: { ...stock, "30351": 1 } })).toEqual([]);
});

it("closes every famous circuit and respects constraints", () => {
  expect(Object.keys(traces)).toHaveLength(69);
  expect(Object.keys(smoothTraces)).toHaveLength(72);
  expect(Object.values(series).map((g) => Object.keys(g).length)).toEqual([
    23, 53, 4,
  ]);
  for (const group of Object.values(series))
    for (const [name, profile] of Object.entries(group)) {
      const circuit = { name, profile };
      const plans = solve({ circuit });
      if (Object.hasOwn(smoothTraces, name)) {
        expect.soft(plans[0]?.mapped, name).toBe(true);
        expect.soft(plans[0]?.smooth, name).toBe(true);
        expect.soft(plans.length, name).toBe(smoothTraces[name].length);
        if (name === "Suzuka")
          expect(plans[0].steps.some((s) => s.elevated)).toBe(true);
      }
      expect.soft(plans.length, name).toBeGreaterThan(0);
      for (const p of plans)
        expect(layout(base.line, p.steps, p.angle).closed).toBe(true);
      expect(solve({ circuit, limit: true })).toEqual([]);
      expect(solve({ circuit, width: 100 })).toEqual([]);
    }
});

it("keeps the Nürburgring variants distinct and rejects unrelated compact substitutes", () => {
  const profiles = series["Gran Turismo 7"];
  const ring = (name: string) => ({ name, profile: profiles[name] });
  const nord = ring("Nürburgring Nordschleife"),
    tourist = ring("Nürburgring Nordschleife Tourist"),
    combined = ring("Nürburgring 24h");
  const [a, b, c] = [nord, tourist, combined].map(
    (circuit) => solve({ circuit })[0],
  );
  expect(a.one).toBeCloseTo(b.one, 4);
  expect(a.angle).not.toBe(b.angle);
  expect(c.signature).not.toBe(a.signature);
  for (const circuit of [nord, tourist, combined]) {
    expect(
      solve({
        circuit,
        limit: true,
        stock: { "30352": 1, "20509": 25, "20571": 20 },
      }),
    ).toEqual([]);
  }
});
it("prefers the closest supplied map fit and rechecks table bounds", () => {
  const name = "Trial Mountain",
    circuit = { name, profile: series["Gran Turismo 7"][name] };
  const plans = solve({ circuit });
  const best = plans[0];
  expect(best.mapError).toBeLessThan(0.04);
  expect(plans.every((p) => p.mapError! >= best.mapError!)).toBe(true);
  const compact = plans.at(-1)!;
  const limited = solve({
    circuit,
    width: compact.width,
    depth: compact.depth,
  });
  expect(limited[0].mapped).toBe(true);
  expect(
    limited.every(
      (p) => p.width <= compact.width + 1e-6 && p.depth <= compact.depth + 1e-6,
    ),
  ).toBe(true);
});

it("keeps the Autumn Ring crossing separated on each fitted route", () => {
  const name = "Autumn Ring",
    circuit = { name, profile: series["Gran Turismo 7"][name] };
  const plans = solve({ circuit });
  expect(plans).toHaveLength(smoothTraces[name].length);
  for (const plan of plans) {
    expect(plan.style).toBe("eight");
    expect(plan.mapped).toBe(true);
    expect(
      layout(
        base.line,
        plan.steps.map((s) => ({ ...s, elevated: false })),
        plan.angle,
      ).collisions.size,
    ).toBeGreaterThan(0);
  }
});

it("uses catalog radii and fractional straights without immediate counterturns", () => {
  const ids = new Set<string>();
  const profiles = Object.assign({}, ...Object.values(series));
  for (const name of Object.keys(smoothTraces)) {
    const profile = profiles[name];
    const plans = solve({ circuit: { name, profile } });
    for (const plan of plans) {
      let dir = 0,
        span = Infinity;
      for (const { p, dir: side } of layout(base.line, plan.steps, plan.angle)
        .pieces) {
        ids.add(p.id);
        if (p.angle) {
          if (dir && dir !== side)
            expect(span, name).toBeGreaterThanOrEqual(172.5);
          dir = side;
          span = 0;
        } else span += p.l;
      }
    }
  }
  expect([...ids]).toEqual(
    expect.arrayContaining([
      "20571",
      "20577",
      "20572",
      "20573",
      "20578",
      "20611",
      "20612",
    ]),
  );
}, 15000);

it("rebuilds a fitted circuit using only its exact inventory", () => {
  const name = "Deep Forest",
    circuit = { name, profile: series["Gran Turismo 7"][name] };
  const first = solve({ circuit })[0],
    stock = counts(first.steps);
  const rebuilt = solve({ circuit, stock, limit: true });
  expect(rebuilt.some((p) => p.signature === first.signature)).toBe(true);
  for (const p of rebuilt)
    for (const [id, n] of Object.entries(counts(p.steps)))
      expect(n).toBeLessThanOrEqual(stock[id] ?? 0);
});

it("keeps the Senna S and the sweeping Curva do Sol in each Interlagos fit", () => {
  const name = "Interlagos",
    circuit = { name, profile: series["Gran Turismo 7"][name] };
  const plans = solve({ circuit });
  expect(plans).toHaveLength(7);
  for (const plan of plans) {
    const turns: number[] = [];
    let straight = 0;
    for (const { p, dir } of layout(base.line, plan.steps, plan.angle).pieces) {
      if (!p.angle) {
        straight += p.l;
        if (turns.length === 3 && straight >= 345) break;
        continue;
      }
      straight = 0;
      if (Math.sign(turns.at(-1) ?? 0) !== dir) turns.push(0);
      turns[turns.length - 1] += dir * p.angle;
    }
    expect(turns).toEqual([-120, 75, -105]);
  }
});
