import { hairpinLead, rad } from "./engine";
import type { Part } from "./catalog";

export const dividerPeriod = 57;
export type Divider = { offset: number; period: number; length: number };

export function centerLength(p: Part) {
  if (p.fourPath) return p.l;
  return (p.hairpin ? 2 * hairpinLead : p.l) + p.r * p.angle * rad;
}

export function laneDividers(track: {
  pieces: { p: Part }[];
  joined: boolean;
  sections?: { ids: number[]; joined: boolean }[];
}) {
  const marks = track.pieces.map(({ p }) => ({
    length: centerLength(p),
    offset: 0,
    period: dividerPeriod,
  }));
  const sections = track.sections ?? [
    { ids: marks.map((_, i) => i), joined: track.joined },
  ];
  for (const { ids, joined } of sections) {
    let distance = 0;
    for (const i of ids) {
      marks[i].offset = distance;
      distance += marks[i].length;
    }
    // Fit complete dash-gap pairs around the loop, including its final joint.
    if (joined && distance > 0) {
      const period =
        distance / Math.max(1, Math.round(distance / dividerPeriod));
      for (const i of ids) marks[i].period = period;
    }
  }
  return marks;
}
