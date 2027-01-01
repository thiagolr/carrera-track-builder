import { expect, it } from "vitest";
import { layout } from "./engine";
import { laneDividers } from "./dividers";

const straight = { id: "20509", dir: 1 };
const curve = { id: "20571", dir: -1 };

it("continues the divider through curved joints in connection order", () => {
  const track = layout("Digital 132", [straight, straight, curve, straight], 0);
  const marks = laneDividers({
    ...track,
    sections: [
      { ids: [1, 2, 0], joined: false },
      { ids: [3], joined: false },
    ],
  });
  expect(marks[2].offset).toBe(345);
  expect(marks[0].offset).toBeCloseTo(345 + (297 * Math.PI) / 3);
  expect(marks[3].offset).toBe(0);
  expect(marks.every((m) => m.period === 57)).toBe(true);
});

it("fits whole divider cycles across the closing joint", () => {
  const track = layout("Digital 132", Array(6).fill(curve), 35);
  expect(track.joined).toBe(true);
  const marks = laneDividers(track);
  const last = marks.at(-1)!;
  const cycles = (last.offset + last.length) / last.period;
  expect(cycles).toBeCloseTo(Math.round(cycles));
  expect(marks.every((m) => m.period === last.period)).toBe(true);
});
