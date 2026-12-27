import { it, expect } from "vitest";
import {
  freeLayout,
  fromSequence,
  groups,
  ports,
  remove,
  rigid,
  snap,
  split,
  validBoard,
  type Board,
} from "./free";
import { initial, digitalDemo, schema } from "./data";
import { layout } from "./engine";
const line = "Digital 132";
function straight(n: number): Board {
  const steps = Array.from({ length: n }, () => ({ id: "20509", dir: 1 }));
  return { line, steps, free: fromSequence(line, steps, 0) };
}
it("encaixa o trecho inteiro com rotação e preserva suas conexões", () => {
  const b = straight(4);
  b.free = split(b.free, 1, true);
  b.free = rigid(b.free, [2, 3], b.free[2], { x: 699, y: 4, a: 1.3 });
  expect(freeLayout(b, 2).one).toBe(690);
  expect(snap(b, [2, 3], 5).marks).toHaveLength(0);
  const result = snap(b, [2, 3], 20);
  expect(result.marks).toHaveLength(1);
  b.free = result.free;
  expect(groups(b.free)).toEqual([[0, 1, 2, 3]]);
  expect(validBoard(b)).toBe(true);
  expect(b.free[3].x).toBeCloseTo(1035);
  expect(b.free[3].y).toBeCloseTo(0);
  expect(freeLayout(b, 0).two).toBe(1380);
});
it("liga duas extremidades e não fecha uma lacuna desalinhada", () => {
  const b = straight(3);
  b.free = split(b.free, 1);
  expect(snap(b, [1], 26).marks).toHaveLength(2);
  b.free[2].x += 0.05;
  expect(snap(b, [1], 26).marks).toHaveLength(1);
});
it("preserva percursos digitais e fecha a última peça do circuito", () => {
  const p = digitalDemo();
  const b = { ...p, free: fromSequence(line, p.steps, 47) };
  const original = layout(line, p.steps);
  b.free = split(b.free, 2);
  expect(freeLayout(b, 2).closed).toBe(false);
  b.free = snap(b, [2], 26).free;
  const result = freeLayout(b, 2);
  expect(result.closed).toBe(true);
  expect(ports(b)).toHaveLength(0);
  expect(result.lanes).toEqual(original.lanes);
  expect(result.one).toBeCloseTo(original.one);
  expect(result.two).toBeCloseTo(original.two);
});
it("rejeita ligações inválidas no backup e mantém os projetos antigos", () => {
  const data = structuredClone(initial),
    p = data.projects[0];
  expect(schema.parse(data)).toEqual(data);
  p.free = fromSequence(line, p.steps, 0);
  p.free = split(p.free, 1);
  expect(schema.parse(JSON.parse(JSON.stringify(data)))).toEqual(data);
  p.free[0].next = 550;
  expect(schema.safeParse(data).success).toBe(false);
  p.free[0].next = 2;
  expect(schema.safeParse(data).success).toBe(false);
  const b = straight(3);
  b.free[2] = { ...b.free[0] };
  expect(validBoard(b)).toBe(false);
});
it("reindexa após exclusão e detecta colisões entre trechos", () => {
  const b = straight(5);
  b.free = remove(b.free, 1);
  b.steps.splice(1, 1);
  expect(groups(b.free)).toEqual([[0], [1, 2, 3]]);
  expect(validBoard(b)).toBe(true);
  b.free[0].x = b.free[1].x;
  expect(freeLayout(b, 0).collisions.size).toBe(2);
});
it("mede na ordem de encaixe, mesmo se as peças foram criadas ao contrário", () => {
  const b = straight(2);
  b.free = [
    { ...b.free[1], next: null },
    { ...b.free[0], next: null },
  ];
  b.free = snap(b, [1], 1).free;
  expect(groups(b.free)).toEqual([[1, 0]]);
  expect(freeLayout(b, 1).one).toBe(690);
});
