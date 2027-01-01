import type { Project } from "./data";
import {
  layout,
  overlap,
  point,
  origin,
  rad,
  type Step,
  type Stock,
} from "./engine";
import type { Part } from "./catalog";
import dimensions from "./scenery.json";

export type Scenery = NonNullable<Project["scene"]>[number];
export type Track = ReturnType<typeof layout>;
export const groups = [
  "Montagem direta",
  "Encaixe em outra peça",
  "Utilização automática",
  "Somente inventário",
  "Medida necessária",
  "Conjuntos",
];
const automatic = new Set([
  "30350",
  "30351",
  "85220",
  "85219",
  "85509",
  "terminal-85219",
  "conector-85219",
  "20598",
  "20599",
  "20600",
  "85201",
  "exit-20603",
  "saida-20602",
  "reta-20613",
  "borda-20613",
  "interna-20613",
  "foot-85201",
  "21146",
]);
export const fittings = ["85204", "85209", "85245"] as const;
export const standardSupports = [
  "85201",
  "foot-85201",
  "short-85201",
  "long-85201",
];
export const supports = [
  "short-85201",
  "long-85201",
  "85202",
  "85203",
] as const;
export const controlIds = ["30352", "30344", "20515", "20518", "10118"];
export const siteTab = (id: string) => {
  if (Object.hasOwn(dimensions, id) || id === "21146") return "Cenário";
  if (["10111", "10121", "bateria-10109", "26732", "26743"].includes(id))
    return "Carros";
  if (["20584", "20585"].includes(id)) return "Alimentação";
  if (fittings.some((k) => k === id)) return "Fixação";
  if (supports.some((k) => k === id) || id === "foot-85201") return "Alturas";
  if (["ponte-30130", "30342", "30344"].includes(id)) return "Sistema";
  return "";
};
export function usageGroup(a: Part) {
  if (a.l || a.r || Object.hasOwn(dimensions, a.id)) return groups[0];
  if (a.requiresMeasurement) return groups[4];
  if (a.mount) return groups[1];
  if (automatic.has(a.id) || fittings.some((k) => k === a.id)) return groups[2];
  if (siteTab(a.id) && a.id !== "ponte-30130") return groups[1];
  return groups[3];
}
export function sceneCorners(
  o: Scenery,
  xOffset = 0,
  width = dimensions[o.id].width,
) {
  const half = dimensions[o.id].depth / 2,
    a = o.angle * rad;
  return [
    [-width / 2, -half],
    [width / 2, -half],
    [width / 2, half],
    [-width / 2, half],
  ].map(([x, y]) => ({
    x: o.x + (x + xOffset) * Math.cos(a) - y * Math.sin(a),
    y: o.y + y * Math.cos(a) + (x + xOffset) * Math.sin(a),
    a,
  }));
}
export function siteBounds(track: Track, scene: Scenery[] = []) {
  const pts = scene.flatMap((o) => sceneCorners(o));
  const left = Math.min(track.left, ...pts.map((p) => p.x)),
    right = Math.max(track.right, ...pts.map((p) => p.x)),
    top = Math.min(track.top, ...pts.map((p) => p.y)),
    bottom = Math.max(track.bottom, ...pts.map((p) => p.y));
  return {
    left,
    right,
    top,
    bottom,
    width: right - left,
    height: bottom - top,
  };
}
export function sceneConflicts(track: Track, scene: Scenery[] = []) {
  const bad = new Set<number>();
  const outlines = scene.map((o) => sceneCorners(o));
  scene.forEach((o, i) => {
    const opening = o.id === "21145" ? (o.opening ?? 0) : 0;
    const width = (dimensions[o.id].width - opening) / 2;
    const walls = opening
      ? [
          sceneCorners(o, -(opening + width) / 2, width),
          sceneCorners(o, (opening + width) / 2, width),
        ]
      : [outlines[i]];
    if (
      track.pieces.some((p) =>
        p.strips.some((s) => walls.some((poly) => overlap(poly, s))),
      )
    )
      bad.add(i);
    for (let j = 0; j < i; j++)
      if (overlap(outlines[i], outlines[j])) {
        bad.add(i);
        bad.add(j);
      }
  });
  return bad;
}
export function hardwareUsage(
  p: Pick<Project, "scene" | "bindings" | "fittings">,
  steps: Step[],
  joined: boolean,
  free?: Project["free"],
  stock: Stock = {},
) {
  const bill: Stock = {};
  const add = (id: string, n = 1) => {
    if (n) bill[id] = (bill[id] ?? 0) + n;
  };
  for (const o of p.scene ?? []) {
    add(o.id);
    add("21146", o.people);
  }
  for (const b of p.bindings ?? []) {
    if (b.controller) add(b.controller);
    if (b.battery) add("bateria-10109");
    if (b.decoder) add(b.decoder);
  }
  const joints = free
    ? free.filter((n) => n.next !== null).length
    : Math.max(0, steps.length - (joined ? 0 : 1));
  for (const id of fittings)
    add(id, (p.fittings?.[id] ?? 0) * (id === "85209" ? steps.length : joints));
  for (const s of steps) {
    if (s.cable) add(s.cable);
    if (s.support) {
      add(s.support);
      if (s.support.endsWith("-85201")) add("foot-85201");
    }
  }
  // Reserve explicit height assignments first. An overpass uses up to eight
  // remaining components without asserting a particular mix of column sizes.
  let needed = steps.filter((s) => s.id === "20587").length * 8;
  for (const id of standardSupports) {
    if (!needed) break;
    const available = Math.max(0, (stock[id] ?? 0) - (bill[id] ?? 0));
    const take = Math.min(available, needed);
    add(id, take);
    needed -= take;
  }
  return bill;
}
export function cables(track: Track, steps: Step[]) {
  const at = (i: number) => {
    const v = track.pieces[i];
    return v ? point(v.at, v.p, v.dir, 0.5) : origin;
  };
  const sources = steps.flatMap((s, i) =>
    controlIds.includes(s.id) || s.fourStart ? [at(i)] : [],
  );
  return steps.flatMap((s, i) => {
    if (!s.cable) return [];
    const end = at(i);
    const dist = (q: typeof end) => Math.hypot(end.x - q.x, end.y - q.y);
    const start = sources.slice().sort((a, b) => dist(a) - dist(b))[0];
    const length = start ? dist(start) : Infinity;
    return [
      {
        i,
        start,
        end,
        length,
        ok: length <= (s.cable === "20584" ? 5000 : 10000),
      },
    ];
  });
}
