import type { Part } from "./catalog";
import type { Step, Stock } from "./engine";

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
        .filter((p) => p.mount === s.id && !used.has(p.id))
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
