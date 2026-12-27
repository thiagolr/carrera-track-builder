import { family, large, small } from "./catalog";
import type { Step } from "./engine";

export function figureEight(line: string): Step[] {
  const mini = small.includes(line);
  if (!mini && !large.includes(line)) return [];
  const straight = (elevated = false) =>
    Array.from({ length: 2 }, () => ({
      id: mini ? "61602" : "20509",
      dir: 1,
      elevated,
    }));
  const turn = (dir: number) =>
    Array.from({ length: mini ? 1 : 3 }, () => ({
      id: mini ? "61603" : "20577",
      dir,
    }));
  const steps: Step[] = [
    ...turn(-1),
    ...turn(1),
    ...straight(true),
    ...turn(1),
    ...turn(1),
    ...turn(1),
    ...straight(),
    ...turn(-1),
    ...straight(),
    ...turn(-1),
    ...straight(),
    ...turn(-1),
  ];
  if (family(line).parts.some((p) => p.id === "30352"))
    steps.find((s) => s.id === "20509" && !s.elevated)!.id = "30352";
  return steps;
}

