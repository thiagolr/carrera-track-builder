import type { Part } from "./catalog";
import type { Step, Stock } from "./engine";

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
    const used = new Set(steps.flatMap((s) => s.attachments ?? []));
    return steps.map((s) => {
      const extra = addons
        .filter(
          (p) => p.mount === (s.fourStart ? "30352" : s.id) && !used.has(p.id),
        )
        .map((p) => p.id);
      extra.forEach((id) => used.add(id));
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
