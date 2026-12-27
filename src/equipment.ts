import type { Part } from "./catalog";
import type { Step, Stock } from "./engine";

export function equipment(parts: Part[], stock: Stock) {
  const control = parts.some((p) => p.id === "30352");
  const addons = parts.filter(
    (p) => p.mount && stock[p.id] > 0 && ["30352", "30360"].includes(p.mount),
  );
  const adapter =
    control && stock["30360"] > 0 && addons.some((p) => p.mount === "30360");
  const required = control ? ["30352", ...(adapter ? ["30360"] : [])] : [];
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
    required,
    attach,
    start: () => attach(required.map((id) => ({ id, dir: 1 }))),
  };
}
