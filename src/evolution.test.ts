import { expect, it } from "vitest";
import { boxes, inventory } from "./boxes";
import { family } from "./catalog";
import { empty, initial, schema } from "./data";
import { circuit, layout, replaceSpan } from "./engine";

const line = "Evolution";
const { parts } = family(line);
it("keeps Evolution track, shoulders and inventory separate from digital equipment", () => {
  const ids = new Set(parts.map((p) => p.id));
  expect(ids.size).toBe(parts.length);
  expect(ids.has("30352")).toBe(false);
  expect(parts.filter((p) => p.group === "Bordas")).toHaveLength(22);
  for (const p of parts.filter((p) => p.mount))
    expect(ids.has(p.mount!)).toBe(true);
  for (const id of ["20574", "20575", "20576", "20579", "20587"])
    expect(parts.find((p) => p.id === id)?.group).not.toBe("Inventário");
  expect(parts).toHaveLength(70);
  expect(boxes.filter((b) => b.lines.includes(line))).toHaveLength(50);
});
it.each(["20515", "20518"])(
  "replaces a standard straight with #%s without changing either slot",
  (id) => {
    const steps = circuit(line, 1, 0, 0);
    const before = layout(line, steps);
    expect(
      replaceSpan(
        steps,
        0,
        parts.find((p) => p.id === id)!,
      ),
    ).toBe(1);
    steps[0].id = id;
    const after = layout(line, steps);
    expect(after.closed).toBe(true);
    expect(after.one).toBeCloseTo(before.one);
    expect(after.two).toBeCloseTo(before.two);
    for (const digital of ["Digital 132", "Digital 124"])
      expect(family(digital).parts.some((p) => p.id === id)).toBe(false);
  },
);
it("expands analog packs and restores loose stock independently", () => {
  const project = {
    ...empty(line, "Track"),
    stock: { 20509: 1 },
    boxes: {
      20518: 2,
      26953: 1,
      26955: 1,
      20587: 1,
      20562: 2,
      20594: 1,
      20601: 2,
    },
  };
  const saved = schema.parse({ ...initial, projects: [project] }).projects[0];
  expect(inventory(saved)).toEqual({
    20518: 2,
    20509: 11,
    20517: 2,
    20571: 4,
    20577: 4,
    20587: 4,
    "support-20587": 8,
    20562: 12,
    20598: 4,
    20594: 6,
    20599: 2,
  });
  expect(inventory({ ...saved, boxes: {} })).toEqual(project.stock);
});

it("keeps the four-lane extension separate from the WIRELESS set", () => {
  expect(boxes.some((b) => b.id === "10102")).toBe(false);
  const p = {
    ...empty(line, "Wireless"),
    stock: { 10102: 1 },
    boxes: { 10101: 2 },
  };
  expect(inventory(p)).toEqual({
    10102: 1,
    "controller-10101": 4,
    "tower-10101": 2,
    "section-10101": 2,
    "strap-10101": 4,
  });
});
