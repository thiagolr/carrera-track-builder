import { expect, test } from "vitest";
import { inventory } from "./boxes";
import { empty } from "./data";
import { forTrack, loadWorkspace, serialize, type Workspace } from "./library";

function sample(): Workspace {
  return {
    version: 2,
    active: 1,
    collection: {
      stock: { 20509: 4, 30352: 1, 10102: 2, "evolution-10102": 3 },
      extras: [],
      customBoxes: [
        { line: "Digital 124", name: "Pack", q: 2, items: { 20509: 3 } },
      ],
    },
    projects: ["Digital 132", "Digital 124", "Evolution"].map((line) =>
      empty(line, line),
    ),
  };
}
test("one collection survives reopening and supplies only line-compatible parts", () => {
  const saved = JSON.parse(serialize(sample()));
  expect(saved.projects.every((p: object) => !("stock" in p))).toBe(true);
  const d = loadWorkspace(saved);
  expect(d.active).toBe(1);
  const [small, large, analog] = d.projects.map((t) =>
    inventory(forTrack(t, d.collection)),
  );
  for (const digital of [small, large])
    expect(digital).toMatchObject({ 20509: 10, 30352: 1, 10102: 2 });
  expect(analog).toMatchObject({ 20509: 10, 10102: 3 });
  expect(analog[30352]).toBeUndefined();
});
test("reject invalid inventory, nested stock and obsolete backups", () => {
  const d = JSON.parse(serialize(sample()));
  expect(() => loadWorkspace({ ...d, version: 1 })).toThrow();
  expect(() => loadWorkspace({ ...d, projects: sample().projects })).toThrow();
  d.collection.stock[20509] = -1;
  expect(() => loadWorkspace(d)).toThrow();
});

test("merges legacy Duo templates once without converting analog stock or unrelated custom packs", () => {
  const data = sample();
  const old = {
    line: "Digital 132",
    name: "WIRELESS+ Digital Duo #10102",
    items: { 10111: 2, 10112: 1, 10113: 1, 30360: 1, "borda-10109": 1 },
    q: 2,
  };
  data.collection.boxes = { "10102": 1 };
  data.collection.customBoxes = [old, { ...old, items: { 20509: 1 } }];
  const migrated = loadWorkspace(JSON.parse(serialize(data)));
  const again = loadWorkspace(JSON.parse(serialize(migrated)));
  expect(again.collection.boxes?.["10102"]).toBe(3);
  expect(again.collection.customBoxes).toHaveLength(1);
  expect(again.collection.stock).toEqual(data.collection.stock);
  expect(
    inventory(forTrack(again.projects[0], again.collection))["10111"],
  ).toBe(6);
  expect(
    inventory(forTrack(again.projects[2], again.collection))["10111"],
  ).toBeUndefined();
});

test("an empty track list preserves the collection and accepts only index zero", () => {
  const workspace = { ...sample(), active: 0, projects: [] };
  const saved = JSON.parse(serialize(workspace));
  expect(loadWorkspace(saved)).toEqual(workspace);
  expect(() => loadWorkspace({ ...saved, active: 1 })).toThrow();
});

test("combines both old spacer keys once and preserves adapter attachments", () => {
  const saved = JSON.parse(serialize(sample()));
  saved.collection.stock = { 30359: 1, "borda-10109": 2, "ajuste-30021": 3 };
  saved.collection.customBoxes[0].items = {
    "borda-10109": 1,
    "ajuste-30021": 1,
  };
  saved.projects[0].steps = ["borda-10109", "ajuste-30021"].map((id) => ({
    id: "30360",
    dir: 1,
    attachments: [id],
  }));
  const d = loadWorkspace(saved);
  expect(d.collection.stock).toEqual({ 30359: 6 });
  expect(d.collection.customBoxes?.[0].items).toEqual({ 30359: 2 });
  expect(
    d.projects[0].steps.filter((s) => s.attachments?.includes("30359")),
  ).toHaveLength(2);
  expect(loadWorkspace(JSON.parse(serialize(d))).collection).toEqual(
    d.collection,
  );
});

test("combines legacy track locks with modern clips once, keeping U-shaped locks separate", () => {
  const saved = JSON.parse(serialize(sample()));
  saved.collection.stock = { 85204: 1, 85245: 2, "trava-10109": 3 };
  saved.collection.boxes = { 10109: 1, 30353: 1, 30358: 1, 85245: 1 };
  saved.collection.customBoxes[0].items = { "trava-10109": 2, 85245: 1 };
  saved.projects[0].fittings = { 85204: 1, 85245: 1, "trava-10109": 2 };
  const d = loadWorkspace(saved);
  expect(d.collection.stock).toEqual({ 85204: 1, 85245: 5 });
  expect(d.collection.customBoxes?.[0].items).toEqual({ 85245: 3 });
  expect(d.projects[0].fittings).toEqual({ 85204: 1, 85245: 3 });
  const reopened = loadWorkspace(JSON.parse(serialize(d)));
  expect(
    inventory(forTrack(reopened.projects[1], reopened.collection)),
  ).toMatchObject({ 85204: 1, 85245: 51 });
  expect(reopened.projects[0].fittings).toEqual(d.projects[0].fittings);
});
