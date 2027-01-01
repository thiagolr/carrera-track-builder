import { it, expect } from "vitest";
import { family } from "./catalog";
import { inventory, boxes } from "./boxes";
import { layout, counts } from "./engine";
import { initial, empty, schema } from "./data";

it.each(["Digital 132", "Digital 124"])(
  "validates digital stock and pit adapter placement for %s",
  (line) => {
    const { parts } = family(line);
    const ids = new Set(parts.map((p) => p.id));
    expect(ids.size).toBe(parts.length);
    expect(ids.has("30326")).toBe(line === "Digital 132");
    expect(ids.has("20768")).toBe(line === "Digital 124");
    expect(ids.has("20518")).toBe(false);
    expect(ids.has("30371")).toBe(true);
    expect(ids.has("85245")).toBe(true);
    expect(ids.has("trava-10109")).toBe(false);
    expect(boxes.filter((b) => b.lines.includes(line))).toHaveLength(
      line === "Digital 132" ? 220 : 91,
    );
    const pit = { id: "30356", dir: 1 as const, divert: true };
    const project = {
      ...empty(line, "Pit"),
      boxes: { 30374: 1, 30368: 1, 30341: 1, 20601: 1, 10120: 2, 26959: 1 },
      steps: [{ ...pit, attachments: ["20602", "30368", "30341"] }],
    };
    const saved = schema.parse({ ...initial, projects: [project] }).projects[0];
    const used = counts(saved.steps);
    expect(used).toMatchObject({
      30356: 1,
      20509: 2,
      30368: 1,
      30341: 1,
      "terminal-20602": 2,
    });
    expect(inventory(saved)).toEqual({
      ...used,
      20509: 6,
      20573: 4,
      10121: 4,
      10122: 2,
    });
    const extended = layout(line, saved.steps);
    const base = layout(line, [pit]);
    expect(extended.one - base.one).toBeCloseTo(690);
    expect(extended.two - base.two).toBeCloseTo(690);
    expect(
      schema.safeParse({
        ...initial,
        projects: [
          {
            ...project,
            steps: [{ id: "20509", dir: 1, attachments: ["30368"] }],
          },
        ],
      }).success,
    ).toBe(false);
  },
);
