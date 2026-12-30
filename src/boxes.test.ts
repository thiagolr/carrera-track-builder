import { it, expect } from "vitest";
import { inventory, boxes, collectionUsage } from "./boxes";
it("counts owned units and distinguishes surplus from shortages", () => {
  const extras = [{ id: "20509", name: "Acessório manual", q: 1 }];
  const stock = { "20509": 2, "20516": 3, "20517": 0 };
  const used = { "20509": 5, "20516": 2, "20571": 6 };
  expect(collectionUsage(stock, used, extras)).toEqual({
    applied: 4,
    total: 6,
    unused: 2,
    ratio: 4 / 6,
    remaining: [{ id: "20516", name: "", q: 1 }, ...extras],
  });
  expect(collectionUsage({}, used, []).ratio).toBeNull();
  expect(collectionUsage(stock, {}, []).ratio).toBe(0);
});
import { family } from "./catalog";
import { empty, initial, schema } from "./data";
it.each(["Digital 132", "Digital 124"])(
  "restores five packs and totals their components for %s",
  (line) => {
    const stock = {
      20611: 1,
      "terminal-20602": 1,
      "interna-20613": 1,
      "trava-10109": 1,
    };
    const project = {
      ...empty(line, "Teste"),
      stock,
      boxes: { 20611: 2, 85509: 2, 20602: 2, 30353: 2, 20613: 2 },
    };
    const saved = schema.parse(
      JSON.parse(JSON.stringify({ ...initial, projects: [project] })),
    ).projects[0];
    expect(inventory(saved)).toEqual({
      20611: 5,
      85509: 2,
      20602: 2,
      "reta-20602": 2,
      "saida-20602": 2,
      "terminal-20602": 5,
      30353: 2,
      30360: 2,
      "trava-10109": 17,
      20598: 12,
      20613: 6,
      "reta-20613": 4,
      "borda-20613": 4,
      20561: 6,
      "interna-20613": 7,
    });
    expect(inventory({ ...saved, boxes: {} })).toEqual(stock);
  },
);
it.each([
  "Digital 132",
  "Digital 124",
  "Evolution",
  "Exclusiv",
  "GO!!!",
  "GO!!! Plus",
  "Digital 143",
])("restores support packs and loose items for %s", (line) => {
  const mini = family(line).mini;
  const id = mini ? "61642" : "85219";
  const stock: Record<string, number> = mini
    ? { 61642: 1 }
    : { 85219: 1, "terminal-85219": 1, "conector-85219": 1 };
  const project = { ...empty(line, "Teste"), stock, boxes: { [id]: 2 } };
  const saved = schema.parse({ ...initial, projects: [project] }).projects[0];
  expect(inventory(saved)).toEqual(
    mini
      ? { 61642: 17 }
      : { 85219: 33, "terminal-85219": 9, "conector-85219": 5 },
  );
  expect(inventory({ ...saved, boxes: {} })).toEqual(stock);
  expect(
    inventory({ ...saved, boxes: { [mini ? "85219" : "61642"]: 1 } }),
  ).toEqual(stock);
});
it.each(["Digital 132", "Digital 124", "Evolution"])(
  "tracks packs separately from loose items for %s",
  (line) => {
    const stock = { 20571: 1, 20577: 2, 20612: 3 };
    const project = {
      ...initial.projects[0],
      steps: [],
      line,
      stock,
      boxes: { 20571: 2, 20577: 2, 20612: 2 },
    };
    const saved = schema.parse({ ...initial, projects: [project] }).projects[0];
    expect(inventory(saved)).toEqual({ 20571: 7, 20577: 14, 20612: 7 });
    expect(inventory({ ...saved, boxes: {} })).toEqual(stock);
  },
);
it("restricts support 61642 to compact lines", () => {
  for (const line of ["GO!!!", "GO!!! Plus", "Digital 143", "Digital 132"]) {
    const support = family(line).parts.find((part) => part.id === "61642");
    if (line === "Digital 132") expect(support).toBeUndefined();
    else expect(support).toMatchObject({ group: "Inventário", l: 0, r: 0 });
  }
});
it.each(["Digital 132", "Digital 124", "Evolution", "Exclusiv"])(
  "counts 12 physical pieces per #26956 pack for %s",
  (line) => {
    const project = {
      ...initial.projects[0],
      steps: [],
      line,
      boxes: { "26956": 2 },
      stock: { "20516": 1 },
    };
    const saved = schema.parse({ ...initial, projects: [project] }).projects[0];
    expect(inventory(saved)).toEqual({
      20509: 8,
      20517: 4,
      20516: 5,
      20572: 8,
    });
    expect(inventory({ ...saved, boxes: {} })).toEqual({ 20516: 1 });
  },
);
it.each(["Digital 132", "Digital 124"])("restores Duo for %s", (line) => {
  const project = {
    ...initial.projects[0],
    line,
    boxes: { "10109": 2 },
    stock: { "30360": 1 },
  };
  const saved = schema.parse({ ...initial, projects: [project] });
  expect(inventory(saved.projects[0])).toEqual({
    10111: 4,
    10112: 2,
    10113: 2,
    30360: 3,
    20598: 4,
    "bateria-10109": 4,
    "borda-10109": 2,
    "trava-10109": 16,
  });
});
it("combines packs, loose parts and custom sets without changing the project", () => {
  const p = {
    ...initial.projects[0],
    stock: { "20509": 2 },
    boxes: { "30012": 2, "30367": 1 },
    customBoxes: [{ name: "Box", q: 2, items: { "30356": 1 } }],
  };
  const saved = schema.parse(
    JSON.parse(JSON.stringify({ ...initial, projects: [p] })),
  );
  expect(inventory(saved.projects[0])).toEqual({
    20509: 26,
    20571: 18,
    30352: 2,
    30347: 3,
    30365: 3,
    30343: 1,
    30356: 2,
  });
  expect(inventory({ ...p, boxes: {}, customBoxes: [] })).toEqual({ 20509: 2 });
  expect(p.stock).toEqual({ 20509: 2 });
});
it("checks each component's product line", () => {
  for (const box of boxes)
    for (const line of box.lines)
      for (const id of Object.keys(box.items))
        expect(family(line).parts.some((a) => a.id === id)).toBe(true);
  for (const patch of [
    { boxes: { 999: 1 } },
    { boxes: { 30012: -1 } },
    { customBoxes: [{ name: "X", q: 1, items: { 999: 2 } }] },
  ])
    expect(
      schema.safeParse({
        ...initial,
        projects: [{ ...initial.projects[0], ...patch }],
      }).success,
    ).toBe(false);
});
it("preserves sets from 2007 through 2026 and legacy parts", () => {
  expect(new Set(boxes.map((b) => b.id)).size).toBe(boxes.length);
  expect(boxes.length).toBeGreaterThanOrEqual(131);
  for (const b of boxes) {
    expect(b.name.trim()).toBeTruthy();
    expect(b.source).toMatch(/^https:/);
    expect(Object.keys(b.items).length).toBeGreaterThan(0);
    for (const n of Object.values(b.items))
      expect(Number.isInteger(n) && n > 0).toBe(true);
  }
  const p = { ...initial.projects[0], boxes: { "30126": 1, "30173": 1 } };
  expect(inventory(p)).toMatchObject({
    30344: 1,
    30343: 1,
    30345: 1,
    20571: 23,
    20509: 15,
  });
  expect(
    schema.safeParse({ ...initial, projects: [{ ...p, line: "Digital 124" }] })
      .success,
  ).toBe(false);
});
it("counts components in all eight reviewed sets", () => {
  const get = (code: string) =>
    inventory({ ...initial.projects[0], boxes: { [code]: 1 } });
  expect(get("30168")["20509"]).toBe(4);
  expect(get("30176")["20509"]).toBe(12);
  expect(get("30127")["20587"]).toBe(1);
  expect(get("30130")).toMatchObject({ "ponte-30130": 1, 30343: 1, 30345: 1 });
  expect(get("30137")).toMatchObject({ 30343: 1, 30345: 1 });
  expect(get("30021")).toMatchObject({
    20551: 7,
    20561: 7,
    20591: 6,
    20562: 6,
    20598: 8,
    "ajuste-30021": 1,
  });
  expect(get("30052")).toEqual(get("90986"));
  expect(get("30052")).toMatchObject({
    30363: 1,
    20551: 10,
    20561: 10,
    20591: 2,
    20562: 2,
  });
  const project = {
    ...initial.projects[0],
    stock: { "ponte-30130": 1, "ajuste-30021": 2 },
    boxes: { "30130": 2 },
  };
  expect(
    inventory(schema.parse({ ...initial, projects: [project] }).projects[0])[
      "ponte-30130"
    ],
  ).toBe(3);
});
it("uses direct image links for every pack", () => {
  for (const box of boxes)
    expect(box.photo).toMatch(/^https:\/\/.+\.(?:jpe?g|webp)(?:\?.*)?$/i);
});
