import { type Project } from "./data";
import { type Part } from "./catalog";
import { type layout, type Step } from "./engine";
import { finishShoulders } from "./shoulders";
import { railPlan } from "./guardrails";
import { siteBounds, hardwareUsage } from "./installation";
import { locale, t } from "./i18n";
type Track = ReturnType<typeof layout>;
export const m = (n: number) =>
  (n / 1000).toLocaleString(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }) + " m";

export function laneRows(track: Track) {
  return [
    [
      track.lanes[0] ? t("Trilho 1 → 2") : t("Trilho 1"),
      (track.estimated[0] ? "≈ " : "") + m(track.one),
    ],
    [
      !track.lanes[1] ? t("Trilho 2 → 1") : t("Trilho 2"),
      (track.estimated[1] ? "≈ " : "") + m(track.two),
    ],
  ];
}
export function dimensions(
  track: Track,
  fullBounds: ReturnType<typeof siteBounds>,
) {
  return (
    (track.pieces.some((v) => v.p.hairpin || v.p.banked || v.p.bridge)
      ? "≈ "
      : "") +
    m(fullBounds.width) +
    " × " +
    m(fullBounds.height)
  );
}
export function trackUsage(
  p: Project,
  steps: Step[],
  track: Track,
  parts: Part[],
  w: number,
  stock: Project["stock"],
  free?: Project["free"],
) {
  const shoulders = finishShoulders(steps, parts, stock, track.joined, free);
  const { used } = shoulders;
  const rails = railPlan(steps, parts, w, stock, track.joined, free);
  Object.assign(
    used,
    rails.used,
    hardwareUsage(p, steps, track.joined, free, stock),
  );
  const fullBounds = siteBounds(track, p.scene);
  const missing = (id: string) =>
    Math.max(0, (used[id] || 0) - (stock[id] || 0));
  const shortages: Record<string, number> = {};
  for (const id of Object.keys(used)) {
    const qty = missing(id);
    if (qty) shortages[id] = qty;
  }
  // Rail usage only counts installed fittings. Include the unfilled positions separately.
  if (rails.supported) {
    for (const [id, item] of [
      ["terminal-85219", rails.caps],
      ["conector-85219", rails.joins],
    ] as const) {
      const qty = item.needed - item.installed;
      if (qty > 0) shortages[id] = (shortages[id] ?? 0) + qty;
    }
  }
  const absent = Object.values(shortages).reduce((sum, n) => sum + n, 0);
  return { ...shoulders, rails, fullBounds, missing, absent, shortages };
}
