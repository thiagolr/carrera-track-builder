import { adapterPorts, validAttachments } from "./equipment";
import { savedBoxes as boxes } from "./boxes";
import { validBoard } from "./free";
import { z } from "zod";
import {
  alternativeAccessory,
  family,
  lines,
  mountsOn,
  compatibleControl,
} from "./catalog";
import { assemblyPart, circuit } from "./engine";
const label = z.string().trim().min(1).max(80);
const qty = z.number().int().min(0).max(9999);
// Older backups keyed some shared parts by the package they came in.
function canonicalPart(id: string) {
  if (id === "support-20587") return "85201";
  if (id === "terminal-20602" || id === "end-20603") return "20598";
  if (id === "reta-20602") return "20560";
  if (id === "trava-10109") return "85245";
  return id === "borda-10109" || id === "ajuste-30021" ? "30359" : id;
}
function mergeLegacyParts(items: Record<string, number>) {
  for (const id of Object.keys(items)) {
    const key = canonicalPart(id);
    if (key === id) continue;
    items[key] = (items[key] ?? 0) + items[id];
    delete items[id];
  }
  return items;
}
const dimension = z.number().min(1).max(10000);
export const measured = z
  .object({
    w: dimension,
    gap: dimension,
    l: dimension,
    r: dimension,
    angle: z.number().int().min(15).max(90),
    straight: z.string().regex(/^\d{1,20}$/),
    curve: z.string().regex(/^\d{1,20}$/),
  })
  .refine(
    (a) =>
      a.gap < a.w &&
      a.r > a.w / 2 &&
      180 % a.angle === 0 &&
      a.straight !== a.curve,
  );
export const project = z
  .object({
    legacy: z.boolean().optional(),
    wirelessMM: z
      .partialRecord(z.enum(["10102", "end-10118"]), dimension)
      .optional(),
    bridgeMM: z.number().finite().positive().max(10000).optional(),
    scene: z
      .array(
        z.object({
          id: z.enum(["21143", "21144", "21145"]),
          x: z.number().finite().min(-1e6).max(1e6),
          y: z.number().finite().min(-1e6).max(1e6),
          angle: z.number().finite().min(-360).max(360),
          people: qty,
          opening: z.number().min(0).lt(550).optional(),
        }),
      )
      .max(100)
      .optional(),
    bindings: z
      .array(
        z.object({
          car: label.max(120),
          code: label.optional(),
          controller: z.enum(["10111", "10121"]).optional(),
          battery: z.boolean().optional(),
          decoder: z.enum(["26732", "26743"]).optional(),
        }),
      )
      .max(250)
      .optional(),
    fittings: z
      .partialRecord(
        z.enum(["85204", "85209", "85245", "trava-10109"]),
        z.number().int().min(0).max(99),
      )
      .transform(mergeLegacyParts)
      .pipe(
        z.partialRecord(
          z.enum(["85204", "85209", "85245"]),
          z.number().int().min(0).max(99),
        ),
      )
      .optional(),
    equipmentUpdated: z.boolean().optional(),
    profile: measured.optional(),
    boxes: z.record(z.string(), qty).optional(),
    customBoxes: z
      .array(
        z.object({
          name: label,
          q: qty,
          line: label.refine((l) => lines.includes(l)).optional(),
          items: z
            .record(z.string(), qty.min(1))
            .transform(mergeLegacyParts)
            .pipe(z.record(z.string(), qty.min(1))),
        }),
      )
      .optional(),
    free: z
      .array(
        z.object({
          x: z.number().finite(),
          y: z.number().finite(),
          a: z.number().finite(),
          next: z.number().int().nonnegative().nullable(),
        }),
      )
      .max(250)
      .optional(),
    line: label,
    name: label,
    stock: z
      .record(z.string().regex(/^[a-z0-9-]+$/), qty)
      .transform(mergeLegacyParts)
      .pipe(z.record(z.string(), qty)),
    extras: z.array(z.object({ name: label, id: label, q: qty })),
    cars: z
      .array(
        z.object({
          name: z.string().trim().min(1).max(120),
          code: label.optional(),
          line: label.refine((l) => lines.includes(l)).optional(),
          q: qty,
        }),
      )
      .optional(),
    steps: z
      .array(
        z.object({
          id: z.string(),
          spanMM: z.number().finite().positive().max(10000).optional(),
          heightMM: z.number().finite().min(0).max(5000).optional(),
          cable: z.enum(["20584", "20585"]).optional(),
          support: z
            .enum(["short-85201", "long-85201", "85202", "85203"])
            .optional(),
          fourStart: z.boolean().optional(),
          fourSpan: z.number().int().min(0).max(123).optional(),
          fourBends: z
            .array(
              z.object({
                after: z.number().int().min(0).max(123),
                pair: z.union([z.literal(0), z.literal(1), z.literal(2)]),
                dir: z.union([z.literal(-1), z.literal(1)]),
              }),
            )
            .min(1)
            .max(24)
            .optional(),
          guardrail: z.enum(["left", "right", "both"]).optional(),
          elevated: z.boolean().optional(),
          divert: z.boolean().optional(),
          socketOrder: z
            .array(
              z
                .number()
                .int()
                .min(0)
                .max(adapterPorts - 1),
            )
            .length(adapterPorts)
            .optional(),
          attachments: z
            .array(z.string().transform(canonicalPart))
            .max(16)
            .optional(),
          dir: z.union([z.literal(-1), z.literal(1)]),
        }),
      )
      .max(250),
    angle: z.number().finite().min(-360).max(360),
  })
  .refine(
    (p) =>
      lines.includes(p.line) &&
      !p.profile &&
      (!p.legacy || p.line !== "Evolution") &&
      (!p.bridgeMM || p.line !== "Evolution") &&
      (!p.wirelessMM || p.line === "Evolution") &&
      (!p.scene ||
        p.scene.every(
          (o) =>
            family(p.line).parts.some((a) => a.id === o.id) &&
            (!o.people || (o.id === "21143" && p.line === "Digital 124")) &&
            (!o.opening || o.id === "21145"),
        )) &&
      (!p.bindings ||
        p.bindings.every(
          (b) =>
            p.line !== "Evolution" &&
            (!b.decoder || p.line === "Digital 132") &&
            (!b.battery || b.controller === "10111"),
        )) &&
      Object.keys(p.fittings ?? {}).every((id) =>
        family(p.line).parts.some((a) => a.id === id),
      ) &&
      p.steps.every(
        (s) =>
          compatibleControl(s.id, p.legacy) &&
          (s.id === "10102" || s.id === "end-10118"
            ? p.line === "Evolution" &&
              !!s.spanMM &&
              p.wirelessMM?.[s.id] === s.spanMM
            : s.id === "ponte-30130"
              ? p.bridgeMM === s.spanMM
              : !s.spanMM) &&
          (s.support !== "85202" ||
            family(p.line).parts.some((a) => a.id === s.id && a.banked)) &&
          (!s.support ||
            family(p.line).parts.some((a) => a.id === s.support)) &&
          (!s.socketOrder ||
            (s.id === "30360" &&
              new Set(s.socketOrder).size === adapterPorts)) &&
          (!s.heightMM || !s.attachments?.includes("71590")) &&
          s.attachments?.every(
            (id) =>
              compatibleControl(id, p.legacy) &&
              !s.attachments?.includes(alternativeAccessory(id) ?? ""),
          ) !== false,
      ) &&
      Object.keys(p.stock).every(
        (id) =>
          /^\d+$/.test(id) || family(p.line).parts.some((a) => a.id === id),
      ) &&
      Object.keys(p.boxes ?? {}).every((id) =>
        boxes.some((b) => b.id === id && b.lines.includes(p.line)),
      ) &&
      (p.customBoxes ?? []).every(
        (b) =>
          Object.keys(b.items).length > 0 &&
          Object.keys(b.items).every((id) =>
            family(p.line, p.profile).parts.some((a) => a.id === id),
          ),
      ) &&
      (!p.steps.some((s) => s.fourStart) ||
        (!p.legacy &&
          ["Digital 132", "Digital 124"].includes(p.line) &&
          !p.profile &&
          p.steps.filter(
            (s) => s.fourStart || s.id === "30352" || s.id === "30370",
          ).length === 1)) &&
      p.steps.every(
        (s) =>
          (!s.fourStart || (s.id === "30350" && s.fourSpan !== 0)) &&
          family(p.line, p.profile).parts.some(
            (a) =>
              a.id === s.id &&
              ((s.fourSpan === undefined && !s.fourBends) ||
                (s.id === "30350" && !p.profile)) &&
              (s.fourSpan !== 0 || !!s.fourBends) &&
              (!s.fourBends ||
                s.fourBends.every((v) => v.after <= (s.fourSpan ?? 1))) &&
              (a.r || assemblyPart(a, s).l) &&
              (!a.turn || a.turn === s.dir) &&
              (!s.divert || !!assemblyPart(a, s).exit) &&
              (!s.attachments ||
                (validAttachments(s.id, s.attachments) &&
                  s.attachments.every((id) =>
                    family(p.line, p.profile).parts.some(
                      (m) =>
                        m.id === id &&
                        (mountsOn(m, s.id, s.elevated) ||
                          (!!s.fourStart && mountsOn(m, "30352", s.elevated))),
                    ),
                  ))),
          ),
      ),
  )
  .refine(
    (p) =>
      !p.free ||
      p.steps.some(
        (s) => !family(p.line, p.profile).parts.some((a) => a.id === s.id),
      ) ||
      validBoard({ ...p, free: p.free }),
  );
export const schema = z
  .object({
    version: z.literal(1),
    active: z.number().int().nonnegative(),
    projects: z.array(project).min(1),
  })
  .refine((v) => !!v.projects[v.active]);
export function readLocalData(value: unknown) {
  const saved = z
    .object({
      version: z.literal(1),
      active: z.number().int().nonnegative(),
      projects: z.array(z.object({ line: label }).passthrough()),
    })
    .parse(value);
  const projects = saved.projects.filter((p) => lines.includes(p.line));
  const active = Math.max(0, projects.indexOf(saved.projects[saved.active]));
  return schema.parse({ ...saved, projects, active });
}
export type Data = z.infer<typeof schema>;
export type Project = Data["projects"][number];
export const empty = (line: string, name: string): Project => ({
  line,
  name,
  stock: {},
  extras: [],
  steps: [],
  angle: 0,
});
export const initial: Data = {
  version: 1,
  active: 0,
  projects: [
    {
      ...empty("Digital 132", "Circuito 01"),
      steps: circuit("Digital 132").map((s, i) =>
        i === 0 ? { ...s, id: "30352" } : s,
      ) as Project["steps"],
    },
  ],
};

export function digitalDemo(): Project {
  const curve = () =>
    Array.from({ length: 3 }, () => ({
      id: "20571",
      dir: 1 as const,
      attachments: ["20561"],
    }));
  return {
    ...empty("Digital 132", "GP Digital 132"),
    steps: [
      { id: "30352", dir: 1, attachments: ["30355"] },
      { id: "30347", dir: 1, divert: true },
      { id: "30356", dir: 1, divert: true },
      ...curve(),
      { id: "30360", dir: 1, attachments: ["30354", "30357"] },
      { id: "30345", dir: 1 },
      { id: "20509", dir: 1 },
      { id: "20509", dir: 1 },
      { id: "20509", dir: 1 },
      ...curve(),
    ],
  };
}
