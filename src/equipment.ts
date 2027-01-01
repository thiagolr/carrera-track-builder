import type { Part } from "./catalog";
import type { Step, Stock } from "./engine";

// Two sockets per side. https://www.hobbyquarters.com/car30360-adapter-unit.html
export const adapterPorts = 4;
export const usesPort = (id: string) =>
  ["30354", "30357", "30353", "10113", "10114"].includes(id);
export const freePorts = (ids: string[]) =>
  adapterPorts - ids.filter(usesPort).length;
export function validAttachments(host: string, ids: string[]) {
  const unique = host === "30360" ? ids.filter((id) => id !== "30353") : ids;
  return (
    new Set(unique).size === unique.length &&
    (host !== "30360" || freePorts(ids) >= 0)
  );
}

// A permutation keeps unoccupied positions available for future automatic additions.
// Indices 0/1 and 2/3 are on opposite edges in the adapter's local frame.
export const defaultSockets = [0, 1, 2, 3];
export function socketIndices(step: Step) {
  return (step.attachments ?? []).flatMap((id, i) => (usesPort(id) ? [i] : []));
}
export function setSocket(
  step: Step,
  port: number,
  id?: string,
  from?: number,
) {
  const order = [...(step.socketOrder ?? defaultSockets)];
  const indices = socketIndices(step);
  const target = order.indexOf(port);
  if (step.id !== "30360" || target < 0) return;
  const attachments = [...(step.attachments ?? [])];
  if (id) {
    if (target < indices.length || !usesPort(id)) return;
    const slot = from === undefined ? indices.length : order.indexOf(from);
    if (from === undefined) {
      attachments.push(id);
      if (!validAttachments(step.id, attachments)) return;
    } else if (attachments[indices[slot]] !== id) return;
    [order[target], order[slot]] = [order[slot], order[target]];
  } else {
    if (target >= indices.length) return;
    attachments.splice(indices[target], 1);
    order.push(...order.splice(target, 1));
  }
  return { ...step, attachments, socketOrder: order };
}

export type SocketRef = { host: number; port: number };

export function socketDevice(step: Step, port: number) {
  const slot = (step.socketOrder ?? defaultSockets).indexOf(port);
  return step.attachments?.[socketIndices(step)[slot]];
}

// Commit both ends together, preserving the physical count even with limited stock.
export function moveSocket<T extends Step>(
  steps: T[],
  source: SocketRef,
  target: SocketRef,
) {
  const origin = steps[source.host],
    destination = steps[target.host];
  if (origin?.id !== "30360" || destination?.id !== "30360") return;
  const id = socketDevice(origin, source.port);
  if (!id) return;
  const same = source.host === target.host;
  const added = setSocket(
    destination,
    target.port,
    id,
    same ? source.port : undefined,
  );
  if (!added) return;
  const removed = same ? undefined : setSocket(origin, source.port);
  return steps.map((s, i) => {
    const patch =
      i === target.host ? added : i === source.host ? removed : undefined;
    return patch
      ? { ...s, attachments: patch.attachments, socketOrder: patch.socketOrder }
      : s;
  });
}

export function moveStart(
  steps: Step[],
  index: number,
  parts: Part[],
): Step[] | undefined {
  const source = steps.findIndex((s) => s.fourStart || s.id === "30352");
  const target = steps[index];
  if (
    source < 0 ||
    !target ||
    target.fourStart ||
    steps.some((s) => s.id === "30370") ||
    !(
      (target.id === "30350" && target.fourSpan !== 0) ||
      (target.id === "20509" && !target.attachments?.length)
    )
  )
    return;
  const from = steps[source];
  const accessories = (from.attachments ?? []).filter((id) =>
    parts.some((p) => p.id === id && p.mount === "30352"),
  );
  return steps.map((s, i) => {
    if (i === source)
      return {
        ...s,
        id: s.fourStart ? s.id : "20509",
        fourStart: undefined,
        attachments: s.attachments?.filter((id) => !accessories.includes(id)),
      };
    if (i !== index) return s;
    return {
      ...s,
      ...(s.id === "30350" ? { fourStart: true } : { id: "30352" }),
      attachments: [...(s.attachments ?? []), ...accessories],
    };
  });
}

export function equipment(parts: Part[], stock: Stock, legacy = false) {
  const central = legacy ? "30344" : "30352";
  const control = parts.some((p) => p.id === central);
  const addons = parts.filter(
    (p) =>
      !legacy &&
      p.group === "Digitais" &&
      p.mount &&
      stock[p.id] > 0 &&
      ["30352", "30360"].includes(p.mount),
  );
  const adapter =
    control && stock["30360"] > 0 && addons.some((p) => p.mount === "30360");
  const required = control ? [central, ...(adapter ? ["30360"] : [])] : [];
  function attach(steps: Step[]) {
    const installed = steps.flatMap((s) => s.attachments ?? []);
    const used = new Set(installed);
    let displays =
      (stock["30353"] ?? 0) - installed.filter((id) => id === "30353").length;
    return steps.map((s) => {
      const extra: string[] = [];
      let free = freePorts(s.attachments ?? []);
      for (const p of addons) {
        if (p.mount !== (s.fourStart ? "30352" : s.id)) continue;
        if (p.id === "30353") {
          while (displays > 0 && free > 0) {
            extra.push(p.id);
            displays--;
            free--;
          }
        } else if (!used.has(p.id) && (s.id !== "30360" || free > 0)) {
          extra.push(p.id);
          used.add(p.id);
          free--;
        }
      }
      return extra.length
        ? { ...s, attachments: [...(s.attachments ?? []), ...extra] }
        : s;
    });
  }
  return {
    control,
    central,
    required,
    attach,
    start: () => attach(required.map((id) => ({ id, dir: 1 }))),
  };
}
