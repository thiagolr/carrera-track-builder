import { expect, it } from "vitest";
import { family } from "./catalog";
import {
  equipment,
  freePorts,
  setSocket,
  moveSocket,
  socketDevice,
} from "./equipment";
import { digitalDemo, project } from "./data";

it("fills remaining sockets across adapters without double counting saved displays", () => {
  const kit = equipment(family("Digital 132").parts, {
    30360: 2,
    30353: 5,
    30354: 1,
    30357: 1,
  });
  const steps = kit.attach([
    { id: "30360", dir: 1, attachments: ["30353", "30359"] },
    { id: "30360", dir: 1 },
  ]);
  expect(steps.map((s) => freePorts(s.attachments!))).toEqual([0, 1]);
  expect(kit.attach(steps)).toEqual(steps);
});
it("accepts repeated displays only within the adapter capacity", () => {
  const p = digitalDemo();
  const ids = p.steps[6].attachments!;
  ids.push("30353", "30353");
  expect(project.parse(p).steps[6].attachments).toEqual(ids);
  ids.push("30353");
  expect(project.safeParse(p).success).toBe(false);
});

it("retains local socket assignments when moving, deleting and filling gaps", () => {
  const original = { id: "30360", dir: 1, attachments: ["30359"] };
  const first = setSocket(original, 3, "30353")!;
  expect(setSocket(first, 3, "30357")).toBeUndefined();
  const second = setSocket(first, 1, "30353")!;
  const moved = setSocket(second, 2, "30353", 1)!;
  expect(moved.socketOrder.slice(0, 2)).toEqual([3, 2]);
  const removed = setSocket(moved, 3)!;
  expect(removed.attachments).toEqual(["30359", "30353"]);
  expect(removed.socketOrder[0]).toBe(2);
  const filled = equipment(family("Digital 132").parts, { 30353: 4 }).attach([
    removed,
  ])[0];
  expect(filled.socketOrder?.[0]).toBe(2);
  expect(freePorts(filled.attachments!)).toBe(0);
  expect(original.attachments).toEqual(["30359"]);
});
it("round trips a rotated adapter and rejects duplicate or invalid socket numbers", () => {
  const p = digitalDemo();
  p.angle = 90;
  p.steps[6].socketOrder = [3, 1, 0, 2];
  expect(
    project.parse(JSON.parse(JSON.stringify(p))).steps[6].socketOrder,
  ).toEqual([3, 1, 0, 2]);
  for (const order of [
    [0, 0, 1, 2],
    [1, 2, 3, 4],
    [0, 1, 2],
  ]) {
    p.steps[6].socketOrder = order;
    expect(project.safeParse(p).success).toBe(false);
  }
});

it("transfers one display across adapters without disturbing occupied sides or counts", () => {
  const steps = [
    {
      id: "30360",
      dir: 1,
      attachments: ["30353", "30359", "30353"],
      socketOrder: [3, 1, 2, 0],
    },
    { id: "30360", dir: 1, attachments: ["30357"] },
    { id: "20509", dir: 1 },
  ];
  const source = { host: 0, port: 3 };
  expect(moveSocket(steps, source, { host: 1, port: 0 })).toBeUndefined();
  expect(moveSocket(steps, source, { host: 2, port: 2 })).toBeUndefined();
  const moved = moveSocket(steps, source, { host: 1, port: 2 })!;
  expect(socketDevice(moved[0], 3)).toBeUndefined();
  expect(socketDevice(moved[0], 1)).toBe("30353");
  expect(socketDevice(moved[1], 2)).toBe("30353");
  expect(socketDevice(moved[1], 0)).toBe("30357");
  expect(moved.flatMap((s) => s.attachments ?? []).sort()).toEqual(
    steps.flatMap((s) => s.attachments ?? []).sort(),
  );
  expect(socketDevice(steps[0], 3)).toBe("30353");
  expect(
    moveSocket(moved, { host: 1, port: 2 }, { host: 0, port: 3 }),
  ).toBeDefined();
});

it("leaves the source untouched for a full adapter, duplicate tower or empty source", () => {
  const steps = [
    { id: "30360", dir: 1, attachments: ["30357"] },
    { id: "30360", dir: 1, attachments: ["30357"] },
    { id: "30360", dir: 1, attachments: Array(4).fill("30353") },
  ];
  const source = { host: 0, port: 0 };
  expect(moveSocket(steps, source, { host: 1, port: 1 })).toBeUndefined();
  expect(moveSocket(steps, source, { host: 2, port: 3 })).toBeUndefined();
  expect(
    moveSocket(steps, { host: 0, port: 1 }, { host: 1, port: 2 }),
  ).toBeUndefined();
  expect(socketDevice(steps[0], 0)).toBe("30357");
});
