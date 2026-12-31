import { it, expect } from "vitest";
import { family } from "./catalog";
import { protectOuterCurves, railPlan } from "./guardrails";

const { parts, w } = family("Digital 132");
const straight = { id: "20509", dir: 1, guardrail: "both" } as const;

it("uses kits and loose stock without double counting", () => {
  const plan = railPlan(Array(5).fill(straight), parts, w, {85220:1,85219:2}, false);
  expect(plan).toMatchObject({mm:3450, supports:28, missingMM:450, missingSupports:2,
    used:{85220:1,85509:1,85219:4}});
  expect(railPlan([straight], parts, w, {85509:1,85219:6}, false))
    .toMatchObject({available:20000, missingMM:0, missingSupports:0, supports:6});
});

it("measures the actual outer edge including shoulders", () => {
  const curve = {id:"20571",dir:1,guardrail:"left"} as const;
  expect(railPlan([curve],parts,w,{},false).mm).toBeCloseTo(396*Math.PI/3);
  expect(railPlan([{...curve,dir:-1}],parts,w,{},false).mm).toBeCloseTo(198*Math.PI/3);
  expect(railPlan([{...curve,attachments:["20561"]}],parts,w,{},false).mm).toBeCloseTo(496*Math.PI/3);
});

it("rounds per connected run even in reverse storage order", () => {
  const steps = Array(5).fill(straight);
  expect(railPlan(steps,parts,w,{},false,steps.map(()=>({next:null}))).supports).toBe(30);
  expect(railPlan(steps,parts,w,{},false,steps.map((_,i)=>({next:i?i-1:null}))).supports).toBe(28);
});


it("limits automatic protection by kit length even with spare supports", () => {
  const turns = Array.from({length:10}, () => ({id:"20571",dir:1}));
  const stock = {85220:1,85219:100};
  const fitted = protectOuterCurves(turns,parts,w,stock);
  expect(fitted.filter(s => s.guardrail)).toHaveLength(7);
  expect(railPlan(fitted,parts,w,stock,true).missingMM).toBe(0);
});


it("caps open runs at their ends only, respecting individual stock", () => {
  const stock = {"terminal-85219":3,"conector-85219":2,85509:1,85219:20};
  const plan = railPlan([straight, straight],parts,w,stock,false);
  expect(plan.caps).toEqual({needed:4,installed:3,available:3});
  expect(plan.joins.needed).toBe(0);
  expect(plan.used["terminal-85219"]).toBe(3);
  expect(plan.fittings.flat().filter(f => f.kind === "cap").map(f => f.fraction)).toEqual([0,0,1]);
});

it("joins the ends of a continuous loop without caps", () => {
  const loop = Array(6).fill({id:"20571",dir:1,guardrail:"left"});
  const plan = railPlan(loop,parts,w,{85220:1},true);
  expect(plan.joins).toEqual({needed:1,installed:1,available:6});
  expect(plan.caps.needed).toBe(0);
  expect(plan.used).toEqual({85220:1});
  expect(railPlan(loop,parts,w,{85509:1},true).joins.installed).toBe(0);
});

it("places a connector at a strip change inside a piece", () => {
  const plan = railPlan(Array(10).fill({...straight,guardrail:"left"}),parts,w,{85220:2},false);
  expect(plan.joins.installed).toBe(1);
  expect(plan.fittings[8][0].fraction).toBeCloseTo((3000-8*345)/345);
  expect(plan.caps.installed).toBe(2);
});

it("follows free assembly links and caps each isolated section", () => {
  const plan = railPlan(Array(3).fill(straight),parts,w,{85220:1},false,
    [{next:null},{next:null},{next:0}]);
  expect(plan.caps.installed).toBe(8);
  expect(plan.joins.needed).toBe(0);
});

it("shares available supports across both sides and runs without exceeding stock", () => {
  const plan = railPlan([straight], parts, w, {85219:4}, false);
  const marks = plan.fittings.flat().filter(f => f.kind === "support");
  expect(marks.map(f => f.side)).toEqual([-1,-1,-1,1]);
  expect(marks[3].fraction).toBeCloseTo(0.5);
  expect(marks.length).toBe(plan.supports - plan.missingSupports);
});

it("places kit supports along the outer curve and adjoining straight", () => {
  const steps = [{...straight,guardrail:"left" as const},{id:"20571",dir:1,guardrail:"left" as const}];
  const plan = railPlan(steps,parts,w,{85220:1},false);
  const marks = plan.fittings.map(group => group.filter(f => f.kind === "support"));
  expect(marks.map(group => group.length)).toEqual([3,4]);
  expect(marks[1][0].fraction).toBeCloseTo((plan.mm / 2 - 345) / (plan.mm - 345));
});

const bare = {id:"20509",dir:1};
const turn = {id:"20571",dir:1,guardrail:"left" as const};
const arc = 396 * Math.PI / 3;

it("extends both ends onto connected straights and moves the caps", () => {
  const plan = railPlan([bare,turn,bare],parts,w,{85220:1},false);
  expect(plan.mm).toBeCloseTo(arc + 200);
  expect(plan.supports).toBe(5);
  expect(plan.caps.needed).toBe(2);
  expect(plan.fittings[0].find(f=>f.kind==="cap")?.fraction).toBeCloseTo(245/345);
  expect(plan.fittings[2].find(f=>f.kind==="cap")?.fraction).toBeCloseTo(100/345);
  expect(plan.fittings.flat().filter(f=>f.kind==="support")).toHaveLength(5);
});

it("reserves supports for the curve and skips extensions without tape", () => {
  const steps = [bare,turn,bare];
  expect(railPlan(steps,parts,w,{85509:1,85219:4},false).mm).toBeCloseTo(arc+50);
  expect(railPlan(steps,parts,w,{85219:8},false).mm).toBeCloseTo(arc);
  expect(railPlan(steps,parts,w,{85509:1,85219:3},false).mm).toBeCloseTo(arc);
});

it("merges overlapping tails but keeps a gap on longer straights", () => {
  const short = railPlan([turn,{id:"20611",dir:1},turn],parts,w,{85220:1},false);
  expect(short.mm).toBeCloseTo(2*arc+115);
  expect(short.caps.needed).toBe(2);
  const long = railPlan([turn,bare,turn],parts,w,{85220:1},false);
  expect(long.mm).toBeCloseTo(2*arc+200);
  expect(long.extensions[1]).toHaveLength(2);
  expect(long.caps.needed).toBe(4);
});

it("respects free connections, closure and shoulder alignment", () => {
  const steps = [turn,bare,bare];
  const plan = railPlan(steps,parts,w,{85220:1},false,[{next:null},{next:null},{next:0}]);
  expect(plan.mm).toBeCloseTo(arc+100);
  expect(plan.extensions[2]).toHaveLength(1);
  expect(railPlan(steps,parts,w,{85220:1},true).mm).toBeCloseTo(arc+200);
  const wide = railPlan([{...turn,attachments:["20561"]},bare],parts,w,{85220:1},false);
  expect(wide.extensions[1]).toHaveLength(0);
});
