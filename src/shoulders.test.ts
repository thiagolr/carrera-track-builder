import { expect, it } from "vitest";
import { family } from "./catalog";
import { finishShoulders } from "./shoulders";
import type { Step } from "./engine";
const { parts } = family("Digital 132");
const curve = (dir = 1, attachments = ["20562"]): Step => ({
  id: "20572",
  dir,
  attachments,
});
const straight: Step = { id: "20509", dir: 1 };
const run = (steps: Step[], stock = 10, joined = false) =>
  finishShoulders(steps, parts, { "20598": stock }, joined);
it("caps both ends on independent sides within stock", () => {
  const s = curve(1, ["20591", "20562"]);
  expect(run([straight, s, straight]).installed).toBe(4);
  expect(run([straight, s, straight], 1).ends[1]).toHaveLength(1);
  expect(run([straight, s, straight], 0).needed).toBe(4);
  expect(run([straight, s, straight], 0).used["20598"]).toBeUndefined();
});
it("follows physical sides through reversed bends and straight extensions", () => {
  const r = run([
    straight,
    curve(),
    curve(-1, ["20591"]),
    { id: "20509", dir: 1, attachments: ["20560"] },
    straight,
  ]);
  expect(r.ends).toEqual([
    [],
    [{ side: -1, at: "start" }],
    [],
    [{ side: -1, at: "end" }],
    [],
  ]);
  expect(run([curve(), curve(-1)]).needed).toBe(0);
});
it("handles loops, seams and removed shoulders", () => {
  const ring = Array.from({ length: 12 }, () => curve());
  expect(run(ring, 10, true).needed).toBe(0);
  ring[4] = curve(1, []);
  expect(run(ring, 10, true).needed).toBe(0);
  expect(run(ring).needed).toBe(0);
});
it("uses explicit free connections instead of array order", () => {
  const r = finishShoulders(
    [curve(), straight, curve(), straight],
    parts,
    { "20598": 3 },
    false,
    [{ next: 2 }, { next: 0 }, { next: 3 }, { next: null }],
  );
  expect(r.needed).toBe(2);
  expect(r.ends[2]).toEqual([{ side: -1, at: "end" }]);
  expect(r.installed).toBe(2);
});
it("reserves hairpin kit ends before allocating optional ends", () => {
  const r = run([straight, curve(), { id: "20613", dir: 1 }], 5);
  expect(r.installed).toBe(1);
  expect(r.used["20598"]).toBe(5);
});

it("skips the mid-bend end without using stock and caps only the straight approach", () => {
  const r = run([straight, curve(), curve(1, []), straight]);
  expect(r.ends[1]).toEqual([{ side: -1, at: "start" }]);
  expect(r.needed).toBe(1);
  expect(r.used["20598"]).toBe(1);
  expect(run([curve()]).needed).toBe(0);
});
it("continues stripes across radii, reversed turns and the sequence seam", () => {
  const a = curve(),
    b: Step = { id: "20571", dir: -1, attachments: ["20551"] };
  const { stripes } = run([b, straight, a], 10, true);
  expect(stripes[2][-1].offset).toBe(0);
  expect(stripes[0][-1].offset).toBeCloseTo(((495 + 185) * Math.PI) / 6);
  expect(stripes[0][-1].length).toBeCloseTo(((297 - 185) * Math.PI) / 3);
  expect(stripes[0][-1].dash).toBe(42);
});
it("closes a ring with a whole number of stripe pairs", () => {
  const { stripes } = run(
    Array.from({ length: 12 }, () => curve()),
    10,
    true,
  );
  const last = stripes[11][-1];
  const pairs = (last.offset + last.length) / (2 * last.dash);
  expect(pairs).toBeCloseTo(Math.round(pairs));
});

it("reserves shared ends for bottleneck and pit kits before optional curve ends", () => {
  const pit: Step = { id: "30356", dir: 1, attachments: ["20602"] };
  const entry: Step = { id: "30350", dir: 1, attachments: ["20603"] };
  const result = run([entry, pit, straight, curve(), straight], 4);
  expect(result.used[20598]).toBe(4);
  expect(result.installed).toBe(0);
});

it("reserves the pit lane pair before assigning optional curve ends", () => {
  const pit: Step = { id: "30356", dir: 1, attachments: ["20602"] };
  const result = run([pit, straight, curve(), straight], 3);
  expect(result.used[20598]).toBe(3);
  expect(result.installed).toBe(1);
});
