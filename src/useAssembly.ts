import { useMemo, useRef, useState } from "react";
import type { Project } from "./data";
import type { Part } from "./catalog";
import { point, origin, rad, type Pose } from "./engine";
import {
  freeLayout,
  groups,
  midpoint,
  ports,
  rigid,
  snap,
  split,
  type Board,
} from "./free";

type Frame = { x: number; y: number; unit: number };
type View = Frame & { base: Frame };
type Draft = { board: Board; marks: Pose[]; index: number };
type Gesture = {
  index: number;
  start: Pose;
  rotate: boolean;
  whole: boolean;
  pointer: number;
};
export function useAssembly(
  p: Project,
  sel: number,
  select: (n: number) => void,
  left: boolean,
  commit: (b: Board, i: number) => void,
) {
  const [frame, lock] = useState<Frame | null>(null);
  const [whole, group] = useState(false),
    [magnet, toggle] = useState(true);
  const [placing, place] = useState<Part | null>(null);
  const [draft, draw] = useState<Draft | null>(null);
  const gesture = useRef<Gesture | null>(null);
  const board: Board = { ...p, free: p.free ?? [] };
  const current = draft?.board ?? board;
  const saved = useMemo(
    () => (p.free ? freeLayout({ ...p, free: p.free }, sel) : null),
    [p, sel],
  );
  const track = draft ? freeLayout(current, draft.index) : saved;
  function cancel() {
    draw(null);
    gesture.current = null;
    place(null);
  }
  function start(e: React.PointerEvent<SVGSVGElement>, at: Pose, view: View) {
    const target = (e.target as Element).closest("[data-index]");
    if (!target && !placing) return false;
    if (gesture.current) return true;
    lock(view.base);
    const index = placing
      ? p.steps.length
      : Number(target!.getAttribute("data-index"));
    if (!placing) select(index);
    gesture.current = {
      start: at,
      index,
      whole: whole || e.shiftKey,
      rotate: !placing && target!.hasAttribute("data-turn"),
      pointer: e.pointerId,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    return true;
  }
  function moved(
    index: number,
    all: boolean,
    delta: Pose,
    rotation: number,
    allow: boolean,
    unit = 1,
  ): Draft {
    const ids = all
      ? groups(board.free).find((g) => g.includes(index))!
      : [index];
    const piece = saved!.pieces[index];
    const pivot = midpoint(piece.at, piece.p, piece.dir);
    const free = rigid(
      all ? board.free : split(board.free, index),
      ids,
      pivot,
      { x: pivot.x + delta.x, y: pivot.y + delta.y, a: pivot.a + rotation },
    );
    const result =
      allow && magnet
        ? snap({ ...board, free }, ids, 26 * unit)
        : { free, marks: [] };
    return {
      index,
      board: { ...board, free: result.free },
      marks: result.marks,
    };
  }
  function previewPart(part: Part, at: Pose, view: View): Draft {
    lock(view.base);
    const dir = part.turn ?? (part.r && left ? -1 : 1),
      index = p.steps.length;
    const delta = midpoint(origin, part, dir);
    const node = { x: at.x - delta.x, y: at.y - delta.y, a: 0, next: null };
    const b = {
      ...board,
      steps: [
        ...board.steps,
        {
          id: part.id,
          spanMM: part.measuredSpan,
          dir,
          ...(part.bridge ? { elevated: true } : {}),
        },
      ],
      free: [...board.free, node],
    };
    const radius = 26 * view.unit;
    // A drop directly over a socket also works when the tile is grabbed at its center.
    const near = ports(board)
      .filter((q) => Math.hypot(at.x - q.at.x, at.y - q.at.y) <= radius)
      .sort(
        (a, b) =>
          Math.hypot(at.x - a.at.x, at.y - a.at.y) -
          Math.hypot(at.x - b.at.x, at.y - b.at.y),
      )[0];
    if (magnet && near) {
      const local = near.out ? origin : point(origin, part, dir);
      b.free = rigid(b.free, [index], local, near.at);
    }
    const result = magnet
      ? snap(b, [index], radius)
      : { free: b.free, marks: [] };
    return { index, board: { ...b, free: result.free }, marks: result.marks };
  }
  function finish(d: Draft) {
    cancel();
    commit(d.board, d.index);
  }
  function pointer(
    e: React.PointerEvent<SVGSVGElement>,
    at: Pose,
    view: View,
    up = false,
  ) {
    const g = gesture.current;
    if (!g) {
      if (placing && !up && !e.buttons) draw(previewPart(placing, at, view));
      return !!placing;
    }
    if (g.pointer !== e.pointerId) return true;
    const delta = { x: at.x - g.start.x, y: at.y - g.start.y, a: 0 };
    let next: Draft | undefined;
    if (placing) next = previewPart(placing, at, view);
    else if (Math.hypot(delta.x, delta.y) > 2 * view.unit) {
      let angle = 0;
      if (g.rotate) {
        const piece = saved!.pieces[g.index];
        const center = midpoint(piece.at, piece.p, piece.dir);
        angle =
          Math.atan2(at.y - center.y, at.x - center.x) -
          Math.atan2(g.start.y - center.y, g.start.x - center.x);
      }
      next = moved(
        g.index,
        g.whole,
        g.rotate ? origin : delta,
        angle,
        !e.altKey && !g.rotate,
        view.unit,
      );
    }
    if (up) {
      if (next) finish(next);
      else cancel();
    } else draw(next ?? null);
    return true;
  }
  function rotate(deg: number, view: View) {
    lock(view.base);
    finish(moved(sel, whole, origin, deg * rad, false));
  }
  return {
    frame,
    lock,
    whole,
    group,
    magnet,
    toggle,
    placing,
    place,
    draft,
    draw,
    track,
    current,
    cancel,
    start,
    pointer,
    previewPart,
    finish,
    rotate,
  };
}
