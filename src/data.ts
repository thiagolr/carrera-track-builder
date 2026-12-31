import { boxes } from "./boxes";
import { validBoard } from "./free";
import { z } from "zod";
import { family, large, small } from "./catalog";
import { assemblyPart, circuit } from "./engine";
const label = z.string().trim().min(1).max(80);
const qty = z.number().int().min(0).max(9999);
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
const project = z
  .object({
    equipmentUpdated: z.boolean().optional(),
    profile: measured.optional(),
    boxes: z.record(z.string(), qty).optional(),
    customBoxes: z
      .array(
        z.object({
          name: label,
          q: qty,
          items: z.record(z.string(), qty.min(1)),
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
    stock: z.record(
      z
        .string()
        .regex(
          /^(?:\d+|ponte-30130|ajuste-30021|terminal-85219|conector-85219|trava-10109|(?:reta|saida|terminal)-20602|(?:reta|borda|interna)-20613)$/,
        ),
      qty,
    ),
    extras: z.array(z.object({ name: label, id: label, q: qty })),
    cars: z
      .array(
        z.object({
          name: z.string().trim().min(1).max(120),
          code: label.optional(),
          q: qty,
        }),
      )
      .optional(),
    steps: z
      .array(
        z.object({
          id: z.string(),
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
          attachments: z.array(z.string()).max(5).optional(),
          dir: z.union([z.literal(-1), z.literal(1)]),
        }),
      )
      .max(250),
    angle: z.number().finite().min(-360).max(360),
  })
  .refine(
    (p) =>
      (!p.profile || ![...large, ...small, "HYBRID"].includes(p.line)) &&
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
      p.steps.every((s) =>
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
              (new Set(s.attachments).size === s.attachments.length &&
                s.attachments.every((id) =>
                  family(p.line, p.profile).parts.some(
                    (m) => m.id === id && m.mount === s.id,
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
