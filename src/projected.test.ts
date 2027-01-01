import { it, expect } from "vitest";
import { family, lines, availableUnits } from "./catalog";
import { layout, counts, replaceSpan } from "./engine";
import { search, type Options } from "./planner";
import { schema, empty, initial } from "./data";
import { moveStart } from "./equipment";
import { finishShoulders } from "./shoulders";

function solve(o: Partial<Options>) {
  const g = search({
    line: "Evolution",
    style: "flat",
    seed: 41,
    stock: {},
    limit: true,
    ...o,
  });
  for (;;) {
    const n = g.next();
    if (n.done) return n.value;
  }
}
it.each(lines)(
  "generates complete banked turns with matched borders on %s",
  (line) => {
    const stock = {
      20575: 12,
      20594: 12,
      20565: 12,
      20599: 4,
      20598: 4,
      20509: 12,
      30352: 1,
    };
    const plans = solve({ line, stock, required: ["20575", "20594"] });
    expect(plans.length).toBeGreaterThan(0);
    for (const { steps, angle } of plans) {
      const t = layout(line, steps, angle);
      expect(t.closed).toBe(true);
      expect(t.estimated).toEqual([true, true]);
      const { used } = finishShoulders(steps, family(line).parts, stock, true);
      expect(used).toMatchObject({
        20575: 12,
        20594: 12,
        20565: 12,
        20599: 4,
        20598: 4,
      });
    }
  },
);
it.each(lines)("generates a raised crossing with #20587 on %s", (line) => {
  const stock = {
    20587: 4,
    20597: 4,
    20509: 24,
    20571: 24,
    20577: 24,
    30352: 1,
  };
  const bridge = family(line).parts.find((p) => p.id === "20587")!;
  expect(availableUnits(bridge, { 20587: 3 })).toBe(0);
  expect(availableUnits(bridge, stock)).toBe(1);
  const plans = solve({
    line,
    style: "eight",
    stock,
    required: ["20587", "20597"],
  });
  expect(plans.length).toBeGreaterThan(0);
  for (const { steps, angle } of plans) {
    expect(steps.find((s) => s.id === "20587")?.elevated).toBe(true);
    expect(layout(line, steps, angle).closed).toBe(true);
    expect(counts(steps, line)).toMatchObject({
      20587: stock[20587],
      20597: 4,
    });
  }
});
it.each(["Digital 132", "Digital 124"])(
  "fits both timing tracks on %s",
  (line) => {
    const stock = {
      30352: 1,
      30370: 1,
      30371: 1,
      30350: 1,
      30351: 1,
      20577: 6,
      20572: 8,
      20571: 2,
    };
    const plans = solve({
      line,
      stock,
      fourRows: 1,
      required: ["30370", "30371"],
    });
    expect(plans.length).toBeGreaterThan(0);
    for (const p of plans) {
      expect(counts(p.steps)).toEqual(stock);
      expect(p.steps.filter((s) => s.fourStart).map((s) => s.id)).toEqual([
        "30350",
      ]);
      expect(layout(line, p.steps, 0).closed).toBe(true);
    }
    expect(
      solve({
        line,
        stock: { ...stock, 30370: 0 },
        fourLanes: true,
        fourStart: true,
      }),
    ).toEqual([]);
    expect(
      solve({
        line,
        stock,
        legacy: true,
        fourLanes: true,
        fourStart: true,
        limit: false,
      }),
    ).toEqual([]);
  },
);
it.each(["20574", "20575", "20576", "20579"])(
  "projects banked arc %s onto its nominal catalog radius",
  (id) => {
    const p = family("Evolution").parts.find((a) => a.id === id)!;
    const ring = Array.from({ length: 360 / p.angle }, () => ({ id, dir: 1 }));
    const t = layout("Evolution", ring, 23);
    expect(t.closed).toBe(true);
    expect(t.one).toBeCloseTo((p.r + 49.5) * 2 * Math.PI);
    expect(t.two).toBeCloseTo((p.r - 49.5) * 2 * Math.PI);
  },
);
it("checks overpass ramps and complete sets", () => {
  const p = family("Evolution").parts.find((a) => a.bridge)!;
  expect(availableUnits(p, { 20587: 3 })).toBe(0);
  expect(replaceSpan(Array(4).fill({ id: "20509", dir: 1 }), 0, p)).toBe(4);
  const crossing = (x: number) =>
    layout(
      "Evolution",
      [
        { id: "20587", dir: 1, elevated: true },
        { id: "20509", dir: 1 },
      ],
      0,
      undefined,
      [
        { x: 0, y: 0, a: 0 },
        { x, y: -170, a: Math.PI / 2 },
      ],
    );
  expect(crossing(690).collisions.size).toBe(0);
  expect(crossing(170).collisions.size).toBe(2);
});
it("preserves chicane lane identity, mirrors the selected side and counts all shoulders", () => {
  const line = "Digital 132";
  const run = (dir: number) => layout(line, [{ id: "30373", dir }]);
  expect(run(1).one).toBe(1035);
  expect(run(1).two).toBeGreaterThan(1035);
  expect(run(-1).one).toBeCloseTo(run(1).two);
  expect(run(-1).lanes).toEqual([0, 1]);
  const stock = {
    30373: 1,
    20571: 6,
    20509: 5,
    30352: 1,
    20604: 3,
    20598: 2,
    30358: 1,
    30359: 1,
    10122: 1,
  };
  const plans = solve({
    line,
    stock,
    required: ["30373", "20604", "30358", "10122"],
  });
  expect(plans.length).toBeGreaterThan(0);
  for (const { steps } of plans)
    expect(counts(steps)).toMatchObject({
      30373: 1,
      20604: 3,
      20598: 2,
      30358: 1,
      30359: 1,
      10122: 1,
    });
  const partial = solve({
    line,
    stock: { ...stock, 20604: 2 },
    required: ["30373"],
  });
  expect(partial.length).toBeGreaterThan(0);
  for (const p of partial) expect(counts(p.steps)["20604"]).toBeUndefined();
});
it("validates equipment hosts and saves loose accessory stock", () => {
  const project = {
    ...empty("Digital 124", "Track"),
    stock: { 85201: 8 },
    steps: [{ id: "30370", dir: 1, attachments: ["30358"] }],
  };
  expect(schema.parse({ ...initial, projects: [project] }).projects[0]).toEqual(
    project,
  );
  expect(
    schema.safeParse({
      ...initial,
      projects: [
        {
          ...project,
          steps: [{ id: "30371", dir: 1, attachments: ["30358"] }],
        },
      ],
    }).success,
  ).toBe(false);
  const plans = solve({
    stock: { 20518: 1, 61671: 1, 20509: 5, 20571: 6 },
    required: ["61671"],
  });
  expect(plans.length).toBeGreaterThan(0);
  expect(counts(plans[0].steps)).toMatchObject({ 20518: 1, 61671: 1 });
});

it("reserves narrow connectors at banked-to-flat shoulder transitions", () => {
  const steps = [
    { id: "20509", dir: -1, attachments: ["20560"] },
    { id: "20575", dir: 1, attachments: ["20594"] },
    { id: "20509", dir: -1, attachments: ["20560"] },
  ];
  const parts = family("Evolution").parts;
  expect(finishShoulders(steps, parts, { 20600: 4 }, false).used["20600"]).toBe(
    2,
  );
  expect(finishShoulders(steps, parts, { 20600: 1 }, false).used["20600"]).toBe(
    1,
  );
});
it("plans wireless Evolution track and counts the matching controller", () => {
  const stock = {
    10118: 1,
    10119: 1,
    "start-10118": 1,
    "controller-10118": 2,
    20509: 5,
    20571: 6,
  };
  const plans = solve({
    stock,
    required: ["controller-10118", "10119", "start-10118"],
  });
  expect(plans.length).toBeGreaterThan(0);
  expect(counts(plans[0].steps)).toMatchObject({
    10118: 1,
    10119: 1,
    "start-10118": 1,
    "controller-10118": 1,
  });
});

it("places the Evolution lap counter only over a level standard straight", () => {
  const plans = solve({
    stock: { 71590: 1, 20509: 4, 20571: 6 },
    required: ["71590"],
  });
  expect(plans.length).toBeGreaterThan(0);
  for (const { steps } of plans) {
    const host = steps.find((s) => s.attachments?.includes("71590"));
    expect(host?.id).toBe("20509");
    expect(host?.elevated).toBeFalsy();
  }
  const project = {
    ...empty("Evolution", "Counter"),
    steps: [{ id: "20509", dir: 1, elevated: true, attachments: ["71590"] }],
  };
  expect(schema.safeParse({ ...initial, projects: [project] }).success).toBe(
    false,
  );
});

it("moves the start and lap counter without changing track length", () => {
  const parts = family("Digital 132").parts;
  const steps = [
    { id: "30352", dir: 1, attachments: ["30355"] },
    { id: "30350", dir: 1, fourSpan: 1 },
  ];
  const moved = moveStart(steps, 1, parts)!;
  expect(counts(moved)).toEqual({
    30350: 1,
    30351: 1,
    30352: 1,
    30370: 1,
    30355: 1,
    20509: 1,
  });
  expect(moved[1].attachments).toEqual(["30355"]);
  expect(layout("Digital 132", moved, 0).one).toEqual(
    layout("Digital 132", steps, 0).one,
  );
  expect(
    schema.parse({
      ...initial,
      projects: [{ ...initial.projects[0], steps: moved }],
    }).projects[0].steps[1].fourStart,
  ).toBe(true);
  expect(counts(moveStart(moved, 0, parts)!)).toEqual(counts(steps));
});
