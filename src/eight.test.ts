import { it, expect } from "vitest";
import { layout } from "./engine";
import { large, small } from "./catalog";
import { figureEight } from "./eight";
import { schema, initial } from "./data";

it.each([...large, ...small])("builds a figure-eight bridge for %s", (line) => {
  const steps = figureEight(line);
  const t = layout(line, steps, 37);
  expect(t.closed).toBe(true);
  expect(t.one).toBeCloseTo(t.two);
  for (const elevated of [true, false]) {
    const flat = layout(
      line,
      steps.map((s) => ({ ...s, elevated })),
      37,
    );
    expect(flat.joined).toBe(true);
    expect(flat.closed).toBe(false);
    expect(flat.one).toBe(t.one);
  }
  const data = structuredClone(initial);
  data.projects[0] = {
    ...data.projects[0],
    line,
    steps: steps as (typeof data.projects)[0]["steps"],
  };
  expect(
    schema.parse(JSON.parse(JSON.stringify(data))).projects[0].steps,
  ).toEqual(steps);
});
