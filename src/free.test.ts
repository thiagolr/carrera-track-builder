import { it, expect } from "vitest";
import {
  resizeExpansion,
  expandRoad,
  parallelSection,
  addMultistart,
  pairedStart,
  previewMultistart,
  freeLayout,
  fromSequence,
  groups,
  ports,
  remove,
  rigid,
  snap,
  split,
  validBoard,
  type Board,
} from "./free";
import { initial, digitalDemo, schema } from "./data";
import { layout, counts, circuit } from "./engine";
const line = "Digital 132";
function straight(n: number): Board {
  const steps = Array.from({ length: n }, () => ({ id: "20509", dir: 1 }));
  return { line, steps, free: fromSequence(line, steps, 0) };
}
it("rotates and snaps an entire section while preserving connections", () => {
  const b = straight(4);
  b.free = split(b.free, 1, true);
  b.free = rigid(b.free, [2, 3], b.free[2], { x: 699, y: 4, a: 1.3 });
  expect(freeLayout(b, 2).one).toBe(690);
  expect(snap(b, [2, 3], 5).marks).toHaveLength(0);
  const result = snap(b, [2, 3], 20);
  expect(result.marks).toHaveLength(1);
  b.free = result.free;
  expect(groups(b.free)).toEqual([[0, 1, 2, 3]]);
  expect(validBoard(b)).toBe(true);
  expect(b.free[3].x).toBeCloseTo(1035);
  expect(b.free[3].y).toBeCloseTo(0);
  expect(freeLayout(b, 0).two).toBe(1380);
});
it("joins both ends and leaves a misaligned gap open", () => {
  const b = straight(3);
  b.free = split(b.free, 1);
  expect(snap(b, [1], 26).marks).toHaveLength(2);
  b.free[2].x += 0.05;
  expect(snap(b, [1], 26).marks).toHaveLength(1);
});
it("preserves digital routes and connects the final piece", () => {
  const p = digitalDemo();
  const b = { ...p, free: fromSequence(line, p.steps, 47) };
  const original = layout(line, p.steps);
  b.free = split(b.free, 2);
  expect(freeLayout(b, 2).closed).toBe(false);
  b.free = snap(b, [2], 26).free;
  const result = freeLayout(b, 2);
  expect(result.closed).toBe(true);
  expect(ports(b)).toHaveLength(0);
  expect(result.lanes).toEqual(original.lanes);
  expect(result.one).toBeCloseTo(original.one);
  expect(result.two).toBeCloseTo(original.two);
});
it("rejects invalid backup links and retains legacy projects", () => {
  const data = structuredClone(initial),
    p = data.projects[0];
  expect(schema.parse(data)).toEqual(data);
  p.free = fromSequence(line, p.steps, 0);
  p.free = split(p.free, 1);
  expect(schema.parse(JSON.parse(JSON.stringify(data)))).toEqual(data);
  p.free[0].next = 550;
  expect(schema.safeParse(data).success).toBe(false);
  p.free[0].next = 2;
  expect(schema.safeParse(data).success).toBe(false);
  const b = straight(3);
  b.free[2] = { ...b.free[0] };
  expect(validBoard(b)).toBe(false);
});
it("reindexes after deletion and detects collisions between sections", () => {
  const b = straight(5);
  b.free = remove(b.free, new Set([1]));
  b.steps.splice(1, 1);
  expect(groups(b.free)).toEqual([[0], [1, 2, 3]]);
  expect(validBoard(b)).toBe(true);
  b.free[0].x = b.free[1].x;
  expect(freeLayout(b, 0).collisions.size).toBe(2);
});
it("measures in connection order even when pieces were created in reverse", () => {
  const b = straight(2);
  b.free = [
    { ...b.free[1], next: null },
    { ...b.free[0], next: null },
  ];
  b.free = snap(b, [1], 1).free;
  expect(groups(b.free)).toEqual([[1, 0]]);
  expect(freeLayout(b, 1).one).toBe(690);
});

it("joins parallel straights in reverse insertion order without changing the host", () => {
  const b = straight(2);
  const result = parallelSection(parallelSection(b, 1, -1)!, 0, -1)!;
  expect(groups(result.free)).toEqual([
    [0, 1],
    [3, 2],
  ]);
  expect(validBoard(result)).toBe(true);
  expect(b.steps).toHaveLength(2);
  expect(freeLayout(result, 2).collisions.size).toBe(0);
});
it("fits two outer R2 arcs beside a rotated elevated R1 bend", () => {
  const steps = [{ id: "20571", dir: -1, elevated: true }];
  const b = { line, steps, free: fromSequence(line, steps, 37) };
  expect(parallelSection(b, 0, -1)).toBeNull();
  const result = parallelSection(b, 0, 1)!;
  expect(result.steps.slice(1)).toEqual(
    Array(2).fill({ id: "20572", dir: -1, elevated: true }),
  );
  expect(validBoard(result)).toBe(true);
  expect(freeLayout(result, 1).collisions.size).toBe(0);
});

it("merges a parallel run into one paired expansion with no duplicate stock", () => {
  const b = parallelSection(parallelSection(straight(7), 2, -1)!, 3, -1)!;
  const result = expandRoad(b, 8)!.board;
  expect(groups(result.free)).toEqual([[0, 1]]);
  expect(validBoard(result)).toBe(true);
  expect(counts(result.steps)).toEqual({ "30350": 1, "30351": 1, "20509": 5 });
  const direct = freeLayout(result, 0);
  expect(direct.one).toBe(7 * 345);
  expect(direct.collisions.size).toBe(0);
  result.steps[0].divert = true;
  const outer = freeLayout(result, 0);
  expect(outer.one).toBeGreaterThan(direct.one);
  expect(outer.lanes).toEqual([0, 1]);
  expect(outer.estimated).toEqual([true, true]);
  const data = structuredClone(initial);
  Object.assign(data.projects[0], result);
  expect(
    schema.parse(JSON.parse(JSON.stringify(data))).projects[0].steps[0]
      .fourSpan,
  ).toBe(2);
});
it("retains a closed digital loop and rejects incompatible lines", () => {
  const steps = circuit(line, 6, 0, 0);
  const b = { line, steps, free: fromSequence(line, steps, 15) };
  const result = expandRoad(b, 1)!.board;
  expect(validBoard(result)).toBe(true);
  expect(freeLayout(result, 0).closed).toBe(true);
  expect(expandRoad({ ...b, line: "Evolution" }, 1)).toBeNull();
});
it("appends only at a free end when the selected span is insufficient", () => {
  const b = straight(3);
  expect(expandRoad(b, 0)).toBeNull();
  const result = expandRoad(b, 2)!.board;
  expect(validBoard(result)).toBe(true);
  expect(result.free[2].next).toBe(3);
  expect(freeLayout(result, 3).one).toBe(8 * 345);
});

it("grows and shrinks a four-lane center without breaking a rotated loop", () => {
  const steps = circuit(line, 9, 0, 0);
  const source = { line, steps, free: fromSequence(line, steps, 31) };
  const initial = expandRoad(source, 2)!;
  const long = resizeExpansion(initial.board, initial.index, 5)!;
  expect(validBoard(long.board)).toBe(true);
  expect(freeLayout(long.board, long.index).closed).toBe(true);
  expect(long.board.steps[long.index].fourSpan).toBe(5);
  expect(resizeExpansion(long.board, long.index, 6)).toBeNull();
  const short = resizeExpansion(long.board, long.index, 1)!;
  expect(validBoard(short.board)).toBe(true);
  expect(freeLayout(short.board, short.index).closed).toBe(true);
  expect(counts(short.board.steps)).toEqual(counts(initial.board.steps));
});
it("moves the tail on an open track and preserves the selected outer path", () => {
  const steps = [
    { id: "30350", dir: 1, divert: true },
    { id: "20571", dir: 1 },
  ];
  const source = { line, steps, free: fromSequence(line, steps, 90) };
  const long = resizeExpansion(source, 0, 10)!;
  expect(validBoard(long.board)).toBe(true);
  expect(long.board.free[1].y).toBeCloseTo(14 * 345);
  expect(counts(long.board.steps)["20509"]).toBe(20);
  expect(long.board.steps[0].divert).toBe(true);
  expect(validBoard(resizeExpansion(long.board, 0, 2)!.board)).toBe(true);
  for (const n of [0, 2.5, 124])
    expect(resizeExpansion(source, 0, n)).toBeNull();
});
it("routes both slot pairs through concentric bends and rotates the connected tail", () => {
  const steps = [
    { id: "30350", dir: 1 },
    { id: "20509", dir: 1 },
  ];
  const b = { line, steps, free: fromSequence(line, steps, 37) };
  const bends = Array(3).fill({ after: 1, pair: 0, dir: 1 });
  const curved = resizeExpansion(b, 0, 2, bends)!.board;
  expect(validBoard(curved)).toBe(true);
  expect(curved.free[1].a).toBeCloseTo((127 * Math.PI) / 180);
  const t = freeLayout(curved, 0);
  expect(t.collisions.size).toBe(0);
  expect(t.one).toBeCloseTo(7 * 345 + ((396 + 49.5) * Math.PI) / 2);
  expect(t.two).toBeCloseTo(7 * 345 + ((396 - 49.5) * Math.PI) / 2);
  expect(counts(curved.steps)).toMatchObject({
    "20577": 3,
    "20572": 3,
    "20509": 5,
  });
  curved.steps[0].divert = true;
  const outer = freeLayout(curved, 0);
  expect(outer.one - outer.two).toBeCloseTo((297 * Math.PI) / 2);
  const saved = structuredClone(initial);
  Object.assign(saved.projects[0], curved);
  expect(schema.parse(saved).projects[0].steps[0].fourBends).toEqual(bends);
  expect(validBoard(resizeExpansion(curved, 0, 1, [])!.board)).toBe(true);
});
it("supports a curved center with no straights and flags self intersections", () => {
  const b = expandRoad(straight(5), 2)!.board;
  const bend = { after: 0, pair: 2, dir: -1 };
  const c = resizeExpansion(b, 0, 0, [bend])!.board;
  expect(counts(c.steps)).toEqual({
    "30350": 1,
    "30351": 1,
    "20573": 1,
    "20578": 2,
  });
  expect(freeLayout(c, 0).one).toBeLessThan(freeLayout(c, 0).two);
  expect(
    freeLayout(
      resizeExpansion(b, 0, 0, Array(12).fill(bend))!.board,
      0,
    ).collisions.has(0),
  ).toBe(true);
  expect(resizeExpansion(b, 0, 0, [])).toBeNull();
});
it("keeps S bend routes balanced and preserves an existing closed circuit on rejection", () => {
  const bends = [
    { after: 0, pair: 1, dir: 1 },
    { after: 1, pair: 1, dir: -1 },
  ];
  const open = expandRoad(straight(5), 1)!;
  const s = resizeExpansion(open.board, 0, 1, bends)!.board;
  const track = freeLayout(s, 0);
  expect(track.one).toBeCloseTo(track.two);
  expect(track.end.a).toBeCloseTo(0);
  expect(track.collisions.size).toBe(0);
  const steps = circuit(line, 6, 0, 0);
  const loop = expandRoad(
    { line, steps, free: fromSequence(line, steps, 0) },
    1,
  )!;
  expect(resizeExpansion(loop.board, loop.index, 1, bends)).toBeNull();
  expect(freeLayout(loop.board, 0).closed).toBe(true);
  const bad = structuredClone(initial);
  Object.assign(bad.projects[0], s);
  Object.assign(bad.projects[0].steps[0].fourBends![0], { pair: 9 });
  expect(schema.safeParse(bad).success).toBe(false);
});

it.each([-1, 1] as const)(
  "aligns a manual start on side %i and preserves links across reload",
  (side) => {
    const b = straight(3);
    b.steps[1].id = "30352";
    b.free = fromSequence(line, b.steps, 43);
    const pair = addMultistart(b, 1, side)!;
    expect(pairedStart(pair)).toBe(true);
    expect(counts(pair.steps)).toEqual({ 20509: 2, 30352: 1, 30370: 1 });
    expect(addMultistart(pair, 1, side)).toBeNull();
    let road = b;
    for (const i of [0, 1, 2]) road = parallelSection(road, i, side)!;
    const converted = addMultistart(road, 1, side)!;
    expect(converted.free).toEqual(road.free);
    expect(converted.steps[4].id).toBe("30370");
    const saved = schema.parse({
      ...initial,
      projects: [{ ...initial.projects[0], ...converted }],
    }).projects[0];
    expect(pairedStart({ ...saved, free: saved.free! })).toBe(true);
    expect(validBoard(converted)).toBe(true);
  },
);
it("snaps a rotated straight sideways only inside tolerance and at the same level", () => {
  const b = straight(1);
  b.steps[0].id = "30352";
  b.free = fromSequence(line, b.steps, 39);
  const placed = addMultistart(b, 0, -1)!;
  const original = placed.free[1];
  placed.free[1] = { ...original, x: original.x + 9, a: original.a + 0.01 };
  expect(snap(placed, [1], 4).marks).toHaveLength(0);
  const aligned = snap(placed, [1], 16);
  expect(pairedStart({ ...placed, free: aligned.free })).toBe(true);
  expect(groups(aligned.free)).toHaveLength(2);
  placed.steps[1].elevated = true;
  expect(snap(placed, [1], 16).marks).toHaveLength(0);
});
it.each([-1, 1] as const)(
  "snaps partial concentric curves and connects only consecutive ends %i",
  (side) => {
    const steps = [{ id: "20571", dir: -side }];
    const b = parallelSection(
      { line, steps, free: fromSequence(line, steps, 54) },
      0,
      side,
    )!;
    b.free = split(b.free, 2);
    b.free[2].x += 8;
    b.free[2].a += 0.04;
    const result = snap(b, [2], 26);
    expect(result.free[1].next).toBe(2);
    expect(validBoard({ ...b, free: result.free })).toBe(true);
    b.free[1].y += 1000;
    const lateral = snap(b, [2], 26);
    expect(lateral.marks).toHaveLength(1);
    expect(lateral.free[2].x).toBeCloseTo(b.free[2].x - 8);
    expect(lateral.free[2].a).toBeCloseTo(b.free[2].a - 0.04);
  },
);
it("does not pull a straight into a blocked parallel row", () => {
  const b = straight(2);
  b.free[0].next = null;
  b.free[1] = { x: 3, y: 200, a: 0, next: null };
  b.steps[0].guardrail = "right";
  expect(snap(b, [1], 15).marks).toHaveLength(0);
});

it("previews a Multistart drop over an existing straight without stacking pieces", () => {
  const b = straight(1);
  b.steps[0].id = "30352";
  const row = parallelSection(b, 0, 1)!;
  const at = { x: 171, y: 201, a: 0 };
  const preview = previewMultistart(row, at, 10)!;
  expect(preview.index).toBe(1);
  expect(preview.board.steps.map((s) => s.id)).toEqual(["30352", "30370"]);
  expect(row.steps[1].id).toBe("20509");
  expect(previewMultistart(row, at, 1)).toBeUndefined();
  row.steps[1].attachments = ["20560"];
  expect(previewMultistart(row, at, 10)).toBeUndefined();
});
