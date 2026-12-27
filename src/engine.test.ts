import { it, expect } from "vitest";
import { layout, counts, circuit, generate, fits, origin } from "./engine";
import { schema, initial, measured } from "./data";
import { large, small } from "./catalog";
const profile = {
  w: 200,
  gap: 100,
  r: 350,
  l: 300,
  angle: 90,
  straight: "001",
  curve: "002",
};
it("preserva os comprimentos da circunferência ao girar", () => {
  for (const angle of [0, 15, 90, 180]) {
    const arc = layout(
      "Teste",
      Array(4).fill({ id: "002", dir: 1 }),
      angle,
      profile,
    );
    expect(arc.closed).toBe(true);
    expect(arc.one).toBeCloseTo(800 * Math.PI);
    expect(arc.two).toBeCloseTo(600 * Math.PI);
  }
});
it("rejeita geometria inválida", () => {
  expect(measured.safeParse({ ...profile, gap: 230 }).success).toBe(false);
  expect(measured.safeParse({ ...profile, angle: 37 }).success).toBe(false);
});
it("separa as famílias e preserva a sequência no backup", () => {
  expect(schema.parse(JSON.parse(JSON.stringify(initial)))).toEqual(initial);
  expect(
    schema.safeParse({
      ...initial,
      projects: [{ ...initial.projects[0], line: "GO!!!" }],
    }).success,
  ).toBe(false);
});
it("rejeita sobreposição mesmo quando as pontas coincidem", () => {
  const s = circuit("Digital 132", 0, 0, 0);
  expect(layout("Digital 132", [...s, ...s]).closed).toBe(false);
  expect(layout("Digital 132", s.slice(1)).joined).toBe(false);
  expect(fits(origin, { ...origin, x: 0.1 })).toBe(false);
  expect(fits(origin, { ...origin, a: 0.1 })).toBe(false);
});
it.each([...small, ...large])(
  "gera circuitos reproduzíveis para %s",
  (line) => {
    for (const seed of [1, 18, 20, 51, 400]) {
      const s = generate(line, {}, false, seed)!;
      expect(s).toEqual(generate(line, {}, false, seed));
      expect(layout(line, s).closed).toBe(true);
    }
    expect(generate(line, {}, true, 42)).toBeNull();
    expect(generate(line, {}, false, 42, 10, 10)).toBeNull();
  },
);
it("limita pelas quantidades físicas", () => {
  expect(generate("Digital 132", { "20571": 5 }, true, 7)).toBeNull();
  expect(counts(generate("Evolution", { "20571": 6 }, true, 7)!)).toEqual({
    "20571": 6,
  });
});
it("valida o exemplo inicial", () => {
  const result = layout("Digital 132", initial.projects[0].steps);
  expect(result.closed).toBe(true);
  expect(result.one - result.two).toBeCloseTo(2 * Math.PI * 99);
});
