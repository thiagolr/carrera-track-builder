import { it, expect } from "vitest";
import { boxedCars, carsInBox, boxes } from "./boxes";
import { initial, schema } from "./data";
import sets from "./setCars.json";
it("resolves car models from sets without duplicating variants", () => {
  expect(Object.keys(sets).sort()).toEqual(
    boxes
      .filter((b) => b.year !== undefined)
      .map((b) => b.id)
      .sort(),
  );
  for (const [id, codes] of Object.entries(sets)) {
    expect(carsInBox(id).map((m) => m.code)).toEqual(codes);
    expect(carsInBox(id).every((m) => m.line === "Digital 132")).toBe(true);
  }
  expect(carsInBox("30126")).toHaveLength(2);
});
it("restores cars from packs without changing loose cars", () => {
  const cars = [{ name: "Ford GT", code: "30913", q: 1 }];
  const p = schema.parse({
    ...initial,
    projects: [
      {
        ...initial.projects[0],
        cars,
        boxes: { "30012": 2, "90952": 1, "30052": 1 },
      },
    ],
  }).projects[0];
  expect(boxedCars(p).get("20030913")).toBe(3);
  expect(boxedCars(p).get("20030915")).toBe(2);
  expect(boxedCars({ ...p, boxes: {} }).size).toBe(0);
  expect(p.cars).toEqual(cars);
});
