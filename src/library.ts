import { z } from "zod";
import { savedBoxes as boxes, inventory } from "./boxes";
import { lines, family } from "./catalog";
import { empty, project, type Project } from "./data";
import { upgradeSaved } from "./upgradeSaved";

// The analog extension and the Digital Duo share a printed product number.
export function partKey(line: string, id: string) {
  return line === "Evolution" && id === "10102" ? "evolution-10102" : id;
}
export const shelfParts = [
  ...new Map(
    lines.flatMap((line) =>
      family(line).parts.map((part) => {
        const key = partKey(line, part.id);
        return [key, { ...part, key }] as const;
      }),
    ),
  ).values(),
];
const keys = new Set(shelfParts.map((a) => a.key));
const {
  stock,
  extras,
  cars,
  boxes: sets,
  customBoxes,
  ...trackFields
} = project.shape;
const collectionSchema = z
  .object({ stock, extras, cars, boxes: sets, customBoxes })
  .refine(
    (c) =>
      Object.keys(c.stock).every((id) => keys.has(id) || /^\d+$/.test(id)) &&
      Object.keys(c.boxes ?? {}).every((id) =>
        boxes.some((b) => b.id === id),
      ) &&
      (c.customBoxes ?? []).every(
        (b) =>
          b.line &&
          Object.keys(b.items).length > 0 &&
          Object.keys(b.items).every((id) =>
            family(b.line!).parts.some((a) => a.id === id),
          ),
      ) &&
      (c.cars ?? []).every((a) => a.line),
  );
export type Collection = z.infer<typeof collectionSchema>;
const fileSchema = z
  .object({
    version: z.literal(2),
    active: z.number().int().nonnegative(),
    collection: collectionSchema,
    projects: z.array(
      z
        .strictObject(trackFields)
        .transform((t): Project => ({ ...t, stock: {}, extras: [] }))
        .pipe(project),
    ),
  })
  .refine((d) => (d.projects.length ? !!d.projects[d.active] : d.active === 0));
export type Workspace = z.infer<typeof fileSchema>;

function trackOnly({
  stock,
  extras,
  cars,
  boxes,
  customBoxes,
  ...track
}: Project) {
  return track;
}
export function serialize(d: Workspace) {
  return JSON.stringify({ ...d, projects: d.projects.map(trackOnly) });
}

export function collectionStock(c: Collection) {
  const result = { ...c.stock };
  for (const box of boxes) {
    const q = c.boxes?.[box.id];
    if (q)
      for (const [id, n] of Object.entries(box.items)) {
        const key = partKey(box.lines[0], id);
        result[key] = (result[key] ?? 0) + n * q;
      }
  }
  for (const box of c.customBoxes ?? [])
    for (const [id, n] of Object.entries(box.items)) {
      const key = partKey(box.line!, id);
      result[key] = (result[key] ?? 0) + n * box.q;
    }
  return result;
}

// Supply the editor with only parts explicitly listed for its line. Keep
// compatible set records so workshop car assignments still see boxed cars.
export function forTrack(track: Project, c: Collection): Project {
  const total = collectionStock(c);
  const compatible = Object.fromEntries(
    boxes
      .filter((b) => b.lines.includes(track.line) && c.boxes?.[b.id])
      .map((b) => [b.id, c.boxes![b.id]]),
  );
  const packed = inventory({
    ...empty(track.line, track.name),
    boxes: compatible,
  });
  const stock: Project["stock"] = {};
  for (const part of family(track.line).parts) {
    const q =
      (total[partKey(track.line, part.id)] ?? 0) - (packed[part.id] ?? 0);
    if (q > 0) stock[part.id] = q;
  }
  return {
    ...trackOnly(track),
    stock,
    boxes: compatible,
    extras: c.extras,
    cars: c.cars?.filter((a) => a.line === track.line),
  };
}
export function loadWorkspace(value: unknown): Workspace {
  const d = fileSchema.parse(value);
  // Older releases stored the Digital Duo template as a custom box.
  const duo = boxes.find((b) => b.id === "10102")!;
  const c = d.collection;
  if (c.customBoxes) {
    let quantity = c.boxes?.[duo.id] ?? 0;
    c.customBoxes = c.customBoxes.filter((box) => {
      if (
        box.name !== "WIRELESS+ Digital Duo #10102" ||
        !duo.lines.includes(box.line!) ||
        Object.keys(box.items).length !== Object.keys(duo.items).length ||
        !Object.entries(duo.items).every(([id, n]) => box.items[id] === n) ||
        quantity + box.q > 9999
      )
        return true;
      quantity += box.q;
      return false;
    });
    if (quantity) c.boxes = { ...c.boxes, [duo.id]: quantity };
  }
  const upgraded = upgradeSaved({
    version: 1,
    active: d.active,
    projects: d.projects.map((p) => forTrack(p, d.collection)),
  });
  return {
    ...d,
    projects: upgraded.projects.map((p) => ({
      ...trackOnly(p),
      stock: {},
      extras: [],
    })),
  };
}
