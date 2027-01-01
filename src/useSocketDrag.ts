import { useRef, type PointerEvent } from "react";
import { moveSocket, socketDevice, type SocketRef } from "./equipment";
import type { Project } from "./data";
import type { Part } from "./catalog";

type CanvasEvent = PointerEvent<SVGSVGElement>;
type Gesture = {
  source: SocketRef;
  steps: Project["steps"];
  pointer: number;
  x: number;
  y: number;
  moved: boolean;
  active?: Element;
};

export function useSocketDrag(
  steps: Project["steps"],
  parts: Part[],
  tap: (host: number, port: number) => void,
  commit: (steps: Project["steps"]) => void,
) {
  const gesture = useRef<Gesture | null>(null);
  const preview = useRef<HTMLDivElement>(null);
  function cancel() {
    gesture.current?.active?.removeAttribute("data-drop");
    gesture.current = null;
    if (preview.current) preview.current.hidden = true;
  }
  function start(e: CanvasEvent) {
    if (!e.isPrimary || e.button !== 0) return;
    const item = (e.target as Element).closest(
      "[data-device-port],[data-socket=used]",
    );
    const host = item?.closest("[data-index]");
    if (!item || !host) return;
    const source = {
      host: Number(host.getAttribute("data-index")),
      port: Number(
        item.getAttribute("data-device-port") ?? item.getAttribute("data-port"),
      ),
    };
    const id = socketDevice(steps[source.host], source.port);
    if (!id) return;
    cancel();
    gesture.current = {
      source,
      steps,
      pointer: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      moved: false,
    };
    if (preview.current)
      preview.current.textContent = parts.find((a) => a.id === id)?.name ?? id;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function pointer(e: CanvasEvent, end = false) {
    const g = gesture.current;
    if (!g || g.pointer !== e.pointerId) return false;
    if (g.steps !== steps) {
      cancel();
      return true;
    }
    if (!g.moved && Math.hypot(e.clientX - g.x, e.clientY - g.y) < 5) {
      if (end) {
        cancel();
        tap(g.source.host, g.source.port);
      }
      return true;
    }
    g.moved = true;
    // Measure rendered socket centers so rotated roadbeds and zoom use the same pixel tolerance.
    let nearest: Element | undefined;
    const tolerance = e.pointerType === "touch" ? 25 : 17;
    let distance = Infinity;
    for (const socket of e.currentTarget.querySelectorAll(
      "[data-index] [data-port]",
    )) {
      const rect = socket.querySelector("circle")!.getBoundingClientRect();
      const d = Math.hypot(
        rect.left + rect.width / 2 - e.clientX,
        rect.top + rect.height / 2 - e.clientY,
      );
      if (d < distance && d <= Math.max(tolerance, rect.width / 2)) {
        nearest = socket;
        distance = d;
      }
    }
    const next =
      nearest &&
      moveSocket(steps, g.source, {
        host: Number(
          nearest.closest("[data-index]")!.getAttribute("data-index"),
        ),
        port: Number(nearest.getAttribute("data-port")),
      });
    g.active?.removeAttribute("data-drop");
    g.active = nearest;
    nearest?.setAttribute("data-drop", next ? "valid" : "blocked");
    if (end) {
      cancel();
      if (next) commit(next);
    } else if (preview.current) {
      preview.current.hidden = false;
      preview.current.style.left = e.clientX + "px";
      preview.current.style.top = e.clientY + "px";
      preview.current.dataset.drop = next ? "valid" : "blocked";
    }
    return true;
  }
  return { preview, start, pointer, cancel };
}
