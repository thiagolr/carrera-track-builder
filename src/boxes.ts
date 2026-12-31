import digitalAccessories from "./digitalAccessories.json";
import evolutionProducts from "./evolution.json";
import digital132 from "./digital132.json";
import setCars from "./setCars.json";
import models from "./cars.json";
const contents: Record<string, string[]> = setCars;
const byCode = new Map(models.map((m) => [m.code, m]));
export function carsInBox(id: string) {
  return (contents[id] ?? []).map((code) => byCode.get(code)!);
}
export function boxedCars(p: Project) {
  const result = new Map<string, number>();
  for (const b of boxes) {
    const q = p.boxes?.[b.id];
    if (!q || !b.lines.includes(p.line)) continue;
    for (const model of carsInBox(b.id))
      result.set(model.code, (result.get(model.code) ?? 0) + q);
  }
  return result;
}
import {
  extension26956Source,
  guardrailSource,
  pitShoulders,
  pitShoulderSource,
  hairpinSource,
  hairpinItems,
  rollSource,
} from "./catalog";
import type { Project } from "./data";
export type Box = {
  source: string;
  year?: string;
  photo: string;
  note?: string;
  manual?: string;
  id: string;
  name: string;
  lines: string[];
  items: Record<string, number>;
};
export const boxes: Box[] = [
  ...[
    ...evolutionProducts.map((p) => ({
      ...p,
      lines: p.shared
        ? ["Evolution", "Digital 132", "Digital 124"]
        : ["Evolution"],
    })),
    ...digitalAccessories.map((p) => ({
      ...p,
      lines: p.line ? [p.line] : ["Digital 132", "Digital 124"],
    })),
  ].flatMap(({ id, source, pack, lines }): Box[] =>
    pack
      ? [
          {
            id,
            source,
            lines,
            ...pack,
            items: Object.fromEntries(
              Object.entries(pack.items).map(([id, count]) => [
                id,
                Number(count),
              ]),
            ),
          },
        ]
      : [],
  ),
  {
    id: "85509",
    name: "Guardrail Roll 20 m",
    lines: ["Digital 132", "Digital 124", "Evolution"],
    source: rollSource,
    photo:
      "https://www.slotcar-union.com/17089-large_default/carrera-85509-carrera-guard-rail.webp",
    items: { 85509: 1 },
  },
  {
    id: "20611",
    name: "Straight 1/3 (2 pcs)",
    lines: ["Digital 132", "Digital 124", "Evolution"],
    source:
      "https://www.slotcar-union.com/fr/droites-bordures-droites/20056-carrera-20611-13-droite-2-pcs-4007486206113.html",
    photo:
      "https://www.slotcar-union.com/50509-large_default/carrera-20611-13-droite-2-pcs.webp",
    items: { 20611: 2 },
  },
  {
    id: "30353",
    name: "Driver Display",
    lines: ["Digital 132", "Digital 124"],
    source:
      "https://www.slotcar-union.com/en/power-supplies-controllers/783-carrera-digital-30353-driver-display-4007486303539.html",
    manual:
      "https://slotnerd.de/wp-content/uploads/2015/02/Carrera-Driver-Display-30353-Anleitung.pdf#page=3",
    photo:
      "https://www.slotcar-union.com/1331-large_default/carrera-digital-30353-driver-display.webp",
    items: { 30353: 1, 30360: 1, 20598: 2, "trava-10109": 8 },
  },
  {
    id: "20602",
    name: "Outside Shoulder for Pit Stop Lane (5 pcs)",
    lines: ["Digital 132", "Digital 124"],
    source: pitShoulderSource,
    photo:
      "https://www.menzels-lokschuppen.de/media/13/cc/ea/1775651087/2-20602.jpg",
    items: pitShoulders,
    note: "Encaixe a entrada #20602 na Pit Lane para usar as cinco peças juntas.",
  },
  {
    id: "20613",
    name: "Hairpin R1 (17 pcs)",
    lines: ["Digital 132", "Digital 124", "Evolution"],
    source:
      "https://www.slotcar-union.com/en/r1-curves-borders/7804-carrera-20613-hairpin-curve-4007486206137.html",
    manual: hairpinSource,
    photo:
      "https://www.slotcar-union.com/18991-large_default/carrera-20613-hairpin-curve.webp",
    items: hairpinItems,
  },
  {
    id: "85219",
    name: "Guardrail Supports (22 pcs)",
    lines: ["Digital 132", "Digital 124", "Evolution"],
    source: guardrailSource,
    photo:
      "https://www.slotcar-union.com/42748-large_default/carrera-85219-guard-rail-supports.webp",
    items: { 85219: 16, "terminal-85219": 4, "conector-85219": 2 },
  },
  {
    id: "26956",
    name: "Extension Set 3 · Expansion kit",
    lines: ["Digital 132", "Digital 124", "Evolution"],
    source: extension26956Source,
    manual:
      "https://oakridgestores.com/race-sets/1-32-scale-slot-car-racing/carrera-digital-slot-car-track-accessories/carrera-slot-car-track-extension-set-2-1-32-1-24-scale-26956/",
    photo:
      "https://www.avxperten.dk/images/product/132262/800x800/carrera-26956-digital-132-evolution-udvidelsessaet-til-racerbane-3ar-da-1749778086.jpg",
    items: { 20509: 4, 20517: 2, 20516: 2, 20572: 4 },
    note: "A chicane usa as duas metades juntas. Cada cruzamento troca os trilhos automaticamente.",
  },
  {
    id: "10109",
    name: "WIRELESS+ Set Duo 2,4 GHz",
    lines: ["Digital 132", "Digital 124"],
    source: "https://www.carreraslots.com/slot-car/10109.html",
    manual:
      "https://www.myracer.de/media/Carrera_BA_Wireless_10109_D.pdf#page=2",
    photo:
      "https://www.huenerbein.de/media/36/39/bd/1708538492/20010109_a-140.jpg?ts=1708538492",
    items: {
      10111: 2,
      10112: 1,
      10113: 1,
      30360: 1,
      20598: 2,
      "bateria-10109": 2,
      "borda-10109": 1,
      "trava-10109": 8,
    },
    note: "As duas terminações de borda são uma esquerda e uma direita. Inclui manual.",
  },
  ...digital132.map((b) => ({
    ...b,
    items: Object.fromEntries(
      Object.entries(b.items).map(([id, q]) => [id, Number(q)]),
    ),
    lines: ["Digital 132"],
  })),
  {
    source: "https://www.carreraslots.com/slot-car/30367.html",
    photo:
      "https://www.slotcar-union.com/50449-large_default/carrera-digital-30367-extension-set.webp",
    id: "30367",
    name: "Track Extension Set",
    lines: ["Digital 132", "Digital 124"],
    items: { 20509: 4, 30347: 1, 30365: 1, 30343: 1 },
  },
  {
    id: "20571",
    name: "Curve 1/60° (3 pcs)",
    lines: ["Digital 132", "Digital 124", "Evolution"],
    source:
      "https://www.slotcar-union.com/fr/r1-courbes-bordures/20058-carrera-20571-courbe-radius-1-60-3-pcs-4007486205710.html",
    photo:
      "https://www.slotcar-union.com/50513-large_default/carrera-20571-courbe-radius-1-60-3-pcs.webp",
    items: { 20571: 3 },
  },
  {
    id: "20577",
    name: "Curve 1/30° (6 pcs)",
    lines: ["Digital 132", "Digital 124", "Evolution"],
    source:
      "https://www.slotcar-union.com/en/r1-curves-borders/20059-carrera-20577-radius-1-curve-30-6-pcs-4007486205772.html",
    photo:
      "https://www.slotcar-union.com/50422-large_default/carrera-20577-radius-1-curve-30-6-pcs.webp",
    items: { 20577: 6 },
  },
  {
    id: "20612",
    name: "Straight 1/4 (2 pcs)",
    lines: ["Digital 132", "Digital 124", "Evolution"],
    source:
      "https://www.slotcar-union.com/en/straights-straight-borders/20057-carrera-20612-14-straight-2-pcs-4007486206120.html",
    photo:
      "https://www.slotcar-union.com/50511-large_default/carrera-20612-14-straight-2-pcs.webp",
    items: { 20612: 2 },
  },
];
export function inventory(p: Project) {
  const total = { ...p.stock };
  for (const box of [
    ...boxes
      .filter((b) => b.lines.includes(p.line))
      .map((b) => ({ ...b, q: p.boxes?.[b.id] ?? 0 })),
    ...(p.customBoxes ?? []),
  ]) {
    if (box.q)
      for (const [id, n] of Object.entries(box.items))
        total[id] = (total[id] ?? 0) + n * box.q;
  }
  return total;
}

export function collectionUsage(
  stock: Project["stock"],
  used: Record<string, number>,
  extras: Project["extras"],
) {
  let applied = 0;
  const remaining: Project["extras"] = [];
  for (const [id, available] of Object.entries(stock)) {
    const taken = Math.min(available, used[id] ?? 0);
    applied += taken;
    if (available > taken)
      remaining.push({ id, name: "", q: available - taken });
  }
  // Manual inventory entries cannot be placed, even if their code matches.
  remaining.push(...extras.filter((item) => item.q > 0));
  const unused = remaining.reduce((sum, item) => sum + item.q, 0);
  const total = applied + unused;
  return {
    applied,
    unused,
    total,
    remaining,
    ratio: total ? applied / total : null,
  };
}

// Only convert a loose record after its owner identifies the Digital Duo variant.
// The product listing does not quantify the extra shoulder ends.
export function unpackDigitalDuo(p: Project): Partial<Project> | undefined {
  const count = p.stock["10102"] ?? 0;
  if (!["Digital 132", "Digital 124"].includes(p.line) || count < 1) return;
  return { ...addDigitalDuo(p), stock: { ...p.stock, "10102": count - 1 } };
}
export const duoName = "WIRELESS+ Digital Duo #10102";
export function addDigitalDuo(p: Project) {
  if (!["Digital 132", "Digital 124"].includes(p.line)) return;
  const name = duoName;
  const items: Record<string, number> = {
    "10111": 2,
    "10112": 1,
    "10113": 1,
    "30360": 1,
    "borda-10109": 1,
  };
  const customBoxes = [...(p.customBoxes ?? [])];
  const i = customBoxes.findIndex(
    (b) =>
      b.name === name &&
      b.q < 9999 &&
      Object.keys(b.items).length === Object.keys(items).length &&
      Object.entries(items).every(([id, n]) => b.items[id] === n),
  );
  if (i < 0) customBoxes.unshift({ name, items, q: 1 });
  else customBoxes[i] = { ...customBoxes[i], q: customBoxes[i].q + 1 };
  return { customBoxes };
}
