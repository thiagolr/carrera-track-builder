import { inventory, unpackDigitalDuo, addDigitalDuo } from "./boxes";
import { expect, it } from "vitest";
import {
  family,
  projectParts,
  lines,
  withMeasuredBridge,
  bottleneckSet,
} from "./catalog";
import { layout, counts } from "./engine";
import { empty, schema } from "./data";
import { search, type Options } from "./planner";
import {
  hardwareUsage,
  sceneConflicts,
  siteBounds,
  cables,
  usageGroup,
  groups,
} from "./installation";
const line = "Digital 132";
const step = (id: string) => ({ id, dir: 1 as const });
function solve(options: Partial<Options>) {
  const g = search({
    line,
    stock: {},
    seed: 41,
    limit: false,
    style: "flat",
    ...options,
  });
  for (;;) {
    const r = g.next();
    if (r.done) return r.value;
  }
}
it("assigns usage groups by family", () => {
  for (const l of lines) {
    const parts = family(l).parts;
    expect(
      parts
        .filter((a) => usageGroup(a) === groups[3])
        .map((a) => a.id)
        .sort(),
    ).toEqual([]);
    expect(
      parts
        .filter((a) => usageGroup(a) === "Medida necessária")
        .map((a) => a.id)
        .sort(),
    ).toEqual(l === "Evolution" ? ["10102", "end-10118"] : []);
    expect(
      parts.filter((a) => usageGroup(a) === "Conjuntos").map((a) => a.id),
    ).toEqual(l === "Evolution" ? [] : ["10102"]);
    expect(parts.every((a) => groups.includes(usageGroup(a)))).toBe(true);
  }
});
it("extends the legacy control with its adjacent counter", () => {
  const steps = [{ ...step("30344"), attachments: ["30342"] }];
  expect(layout(line, steps).end.x).toBe(690);
  const project = { ...empty(line, "Legacy"), steps };
  const read = (legacy: boolean) =>
    schema.safeParse({
      version: 1,
      active: 0,
      projects: [{ ...project, legacy }],
    }).success;
  expect(read(false)).toBe(false);
  expect(read(true)).toBe(true);
  const plans = solve({
    legacy: true,
    stock: { 30342: 1, 30344: 1, 20509: 8, 20571: 6 },
    limit: true,
    required: ["30342"],
  });
  expect(plans.length).toBeGreaterThan(0);
  for (const p of plans) {
    expect(layout(line, p.steps).closed).toBe(true);
    expect(counts(p.steps)).toMatchObject({ "30344": 1, "30342": 1 });
  }
});
it("counts paired transition borders and preserves the pit length", () => {
  expect(counts([{ ...step("30350"), attachments: ["20603"] }])).toMatchObject(
    bottleneckSet,
  );
  const pit = step("30356");
  expect(layout(line, [{ ...pit, attachments: ["30361"] }]).end).toEqual(
    layout(line, [pit]).end,
  );
});
it("uses a nominal bridge and restores the user span", () => {
  const id = "ponte-30130";
  expect(layout(line, [step(id)]).end.x).toBe(1035);
  expect(
    withMeasuredBridge(family(line).parts, 725).find((a) => a.id === id)?.l,
  ).toBe(725);
  const p = {
    ...empty(line, "Measured"),
    bridgeMM: 725,
    steps: [{ ...step(id), spanMM: 725 }],
  };
  const data = { version: 1, active: 0, projects: [p] };
  expect(layout(line, schema.parse(data).projects[0].steps).end.x).toBe(725);
  p.bridgeMM = 720;
  expect(schema.safeParse(data).success).toBe(false);
});
it("estimates inclines and measures cable reach and hardware", () => {
  const steps = [
    step("30352"),
    {
      ...step("20509"),
      heightMM: 60,
      cable: "20584" as const,
      support: "short-85201" as const,
    },
  ];
  const track = layout(line, steps);
  expect(track.one).toBeCloseTo(Math.hypot(345, 60) + 345);
  expect(cables(track, steps)[0]).toMatchObject({ ok: true, length: 345 });
  expect(
    hardwareUsage(
      {
        fittings: { "85204": 2, "85209": 1 },
        bindings: [{ car: "Test", controller: "10111", battery: true }],
      },
      steps,
      false,
    ),
  ).toMatchObject({
    "20584": 1,
    "foot-85201": 1,
    "85204": 2,
    "85209": 2,
    "bateria-10109": 1,
  });
});
it("includes occupied scenery in bounds and rejects blocked layouts", () => {
  const scene = [{ id: "21143" as const, x: 0, y: 0, angle: 90, people: 0 }];
  const track = layout(line, [step("30352")]);
  expect(siteBounds(track, scene).height).toBe(400);
  expect(sceneConflicts(track, scene).has(0)).toBe(true);
  expect(
    solve({
      site: { scene },
      limit: true,
      stock: { 30352: 1, 20571: 6, 20509: 3, 21143: 1 },
    }),
  ).toHaveLength(0);
});

it("reserves the full shoulder kit in a mixed section", () => {
  const plans = solve({
    fourLanes: true,
    fourRows: 1,
    required: ["20603"],
    stock: bottleneckSet,
  });
  expect(plans.length).toBeGreaterThan(0);
  for (const p of plans) expect(counts(p.steps)).toMatchObject(bottleneckSet);
});
it("uses measured bridges where the opposite straight can be matched", () => {
  const id = "ponte-30130";
  const plans = solve({
    bridgeMM: 1380,
    style: "eight",
    stock: { [id]: 1 },
    required: [id],
  });
  expect(plans.length).toBeGreaterThan(0);
  for (const p of plans)
    expect(p.steps.find((s) => s.id === id)?.spanMM).toBe(1380);
});

it.each(["Digital 132", "Digital 124"])(
  "plans nominal two-piece bridges and spacers for %s",
  (line) => {
    const bridge = "ponte-30130";
    const plans = solve({
      line,
      style: "eight",
      stock: { [bridge]: 1 },
      required: [bridge],
    });
    expect(plans.length).toBeGreaterThan(0);
    for (const p of plans)
      expect(layout(line, p.steps, p.angle).closed).toBe(true);
    for (const id of ["borda-10109", "ajuste-30021"]) {
      const plans = solve({ line, stock: { [id]: 1 }, required: [id] });
      expect(
        plans[0].steps.find((s) => s.id === "30360")?.attachments,
      ).toContain(id);
    }
  },
);
it("keeps alternative transformer choices separate", () => {
  const project = {
    ...empty("Evolution", "Analog"),
    steps: [{ ...step("20518"), attachments: ["26715"] }],
  };
  const input = { version: 1, active: 0, projects: [project] };
  expect(schema.safeParse(input).success).toBe(true);
  project.steps[0].attachments.push("26716");
  expect(schema.safeParse(input).success).toBe(false);
});

it("unpacks only confirmed loose Duo records and preserves custom sets", () => {
  const p = {
    ...empty(line, "Duo"),
    stock: { "10102": 2 },
    customBoxes: [
      { name: "WIRELESS+ Digital Duo #10102", q: 1, items: { "20509": 1 } },
    ],
  };
  const next = { ...p, ...unpackDigitalDuo(p) };
  expect(inventory(next)).toMatchObject({
    "10102": 1,
    "10111": 2,
    "10113": 1,
    "30360": 1,
    "20509": 1,
  });
  const last = { ...next, ...unpackDigitalDuo(next) };
  expect(last.customBoxes).toHaveLength(2);
  expect(inventory(last)["10112"]).toBe(2);
  expect(unpackDigitalDuo(last)).toBeUndefined();
  expect(p.stock["10102"]).toBe(2);
  expect(
    schema.safeParse({ version: 1, active: 0, projects: [last] }).success,
  ).toBe(true);
});

it.each(["10102", "end-10118"] as const)(
  "requires verified Evolution dimensions for %s",
  (id) => {
    const line = "Evolution",
      stock = { [id]: 1, 20509: 3, 20571: 6 };
    const base = empty(line, "Test");
    const wirelessMM = { [id]: 345 };
    const steps = [{ ...step(id), spanMM: 345 }];
    const project = { ...base, stock, steps, wirelessMM };
    const data = { version: 1, active: 0, projects: [project] };
    expect(schema.safeParse(data).success).toBe(true);
    expect(
      schema.safeParse({
        ...data,
        projects: [{ ...project, wirelessMM: { [id]: 350 } }],
      }).success,
    ).toBe(false);
    expect(
      schema.safeParse({
        ...data,
        projects: [{ ...project, line: "Digital 132" }],
      }).success,
    ).toBe(false);
    expect(layout(line, steps).one).toBe(345);
    expect(
      projectParts(family(line).parts, project).find((a) => a.id === id)?.l,
    ).toBe(345);
    const opts = { line, stock, required: [id], limit: true };
    expect(solve(opts)).toHaveLength(0);
    const plans = solve({ ...opts, wirelessMM });
    expect(plans.length).toBeGreaterThan(0);
    for (const p of plans) {
      expect(p.steps.find((s) => s.id === id)?.spanMM).toBe(345);
      expect(layout(line, p.steps, p.angle).closed).toBe(true);
    }
  },
);
it.each(["Digital 132", "Digital 124"])(
  "adds the Duo directly to %s without consuming loose units",
  (line) => {
    const p = { ...empty(line, "Pack"), stock: { "10102": 1 } };
    const saved = { ...p, ...addDigitalDuo(p) };
    expect(inventory(saved)).toMatchObject({
      "10102": 1,
      "10111": 2,
      "10113": 1,
      "30360": 1,
    });
    expect(addDigitalDuo(empty("Evolution", "Test"))).toBeUndefined();
    expect(
      solve({
        line,
        stock: inventory(saved),
        required: ["10112", "10113", "borda-10109"],
      }).length,
    ).toBeGreaterThan(0);
  },
);
