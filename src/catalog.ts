import geometry from "./planningGeometry.json";
import digitalAccessories from "./digitalAccessories.json";
import evolutionProducts from "./evolution.json";
export const lines = ["Digital 132", "Digital 124", "Evolution"];
export const reference =
  "https://backend.carrera-toys.com/api/cms/download/333684";
const book =
  "https://www.slotcar-union.com/img/cms/gallery/catalogues/Anciens/CARRERA%20Catalog%202009-2010.pdf#page=32";
export type FourBend = { after: number; pair: number; dir: number };
type Options = {
  fourPath?: { l: number; r: number }[];
  hairpin?: boolean;
  banked?: boolean;
  bridge?: boolean;
  measuredSpan?: number;
  requiresMeasurement?: boolean;
  units?: number;
  fixed?: "cross" | "narrow" | "chicane";
  otherMounts?: string[];
  edge?: number;
  exit?: "both" | "left" | "right" | "pit" | "four";
  turn?: 1 | -1;
  mount?: string;
  group?: string;
  tag?: string;
};
function part(
  id: string,
  name: string,
  l: number,
  r = 0,
  angle = 0,
  source = reference,
  options: Options = {},
) {
  return {
    id,
    name,
    l,
    r,
    angle,
    source,
    ...options,
    category: options.group ?? (r ? "Curvas" : l ? "Retas" : "Especiais"),
  };
}
export const extension26956Source =
  "https://www.crazy4slot.it/carrera/estensione-set-3-carrera-26956";
const trackGuide =
  "https://slotnerd.de/wp-content/uploads/2016/01/Carrera_Katalog_2016_D_DS_Ansicht_final.pdf#page=57";
export const unitsPerStep = (id: string, line?: string) =>
  id === "20604"
    ? 3
    : id === "20516"
      ? 2
      : id === "20597" || (id === "20587" && line === "Evolution")
        ? 4
        : 1;
export const pitShoulderSource =
  "https://www.carrera-revell-toys.com/carrera/product/20020602-outside-shoulder-for-pit-stop-lane-4";
export const hairpinSource =
  "https://www.slotcar-union.com/img/cms/gallery/catalogues/CARRERA%20SLOT%20Catalog%202024.pdf#page=89";
export const rollSource =
  "https://carrera-toys.com/en/products/20085509-carrera-guardrail-20m-digital-124-132-evolution";
export const hairpinItems = {
  20613: 3,
  "reta-20613": 2,
  "borda-20613": 2,
  20561: 3,
  "interna-20613": 3,
  20598: 4,
};
export function availableUnits(p: Part, stock: Record<string, number>) {
  if (p.id === "20603")
    return Math.floor(
      Math.min(...Object.keys(bottleneckSet).map((id) => stock[id] ?? 0)) / 2,
    );
  if (p.id === "30358")
    return Math.min(stock["30358"] ?? 0, stock["30359"] ?? 0);
  return p.hairpin
    ? hairpinAvailable((id) => stock[id] ?? 0)
    : Math.floor((stock[p.id] ?? 0) / (p.units ?? unitsPerStep(p.id)));
}
export function hairpinAvailable(balance: (id: string) => number) {
  return Math.min(
    ...Object.entries(hairpinItems).map(([id, n]) =>
      Math.floor(balance(id) / n),
    ),
  );
}
export const pitShoulders = {
  "20602": 1,
  "reta-20602": 1,
  "saida-20602": 1,
  "terminal-20602": 2,
};
const big = [
  part("20509", "Standard Straight", 345),
  part("20611", "Straight 1/3", 115),
  part("20612", "Straight 1/4", 86.25),
  part("20571", "Curve 1/60°", 0, 297, 60, book),
  part("20577", "Curve 1/30°", 0, 297, 30),
  part("20572", "Curve 2/30°", 0, 495, 30, book),
  part("20573", "Curve 3/30°", 0, 693, 30, book),
  part("20578", "Curve 4/15°", 0, 891, 15),
  part("20517", "Fixed Lane Crossing", 345, 0, 0, trackGuide, {
    group: "Especiais",
    fixed: "cross",
  }),
  part("20516", "Chicane Half", 690, 0, 0, trackGuide, {
    group: "Especiais",
    fixed: "narrow",
  }),
];
// Each pair spans 30 degrees. R4 needs two 15-degree pieces.
export const fourPairs = [
  ["20577", "20572"],
  ["20572", "20573"],
  ["20573", "20578"],
].map((ids) => {
  const parts = ids.map((id) => big.find((p) => p.id === id)!);
  return { radius: (parts[0].r + parts[1].r) / 2, parts };
});
const accessories =
  "https://www.toy.cz/db/downloads/370_carrera_katalog_2023_original.pdf#page=90";
const electronics =
  "https://slot32.de/media/files/pdf/carrera/car-cat/car-kat-2014.pdf#page=120";
const borders =
  "https://www.toy.cz/db/downloads/370_carrera_katalog_2023_original.pdf#page=88";
export function edgeSide(addon: Part, dir: number) {
  return (addon.edge ?? 0) * (addon.mount === "30356" ? 1 : dir);
}
const digital = [
  ...[
    ["10111", "WIRELESS+ Controller"],
    ["10112", "WIRELESS+ Receiver"],
    ["10113", "WIRELESS+ Dual Charging Station"],
    ["bateria-10109", "WIRELESS+ Controller LiPo Battery"],
    ["borda-10109", "WIRELESS+ Shoulder Spacer"],
    ["trava-10109", "Track Locking Clip"],
  ].map(([id, name]) =>
    part(
      id,
      name,
      0,
      0,
      0,
      "https://www.myracer.de/media/Carrera_BA_Wireless_10109_D.pdf#page=2",
      { group: "Inventário" },
    ),
  ),
  part(
    "20587",
    "Overpass · 4 Pieces",
    0,
    0,
    0,
    "https://www.myracer.de/EVOLUTION/EVO-Schienen/EVO-Gerade-Schienen/Carrera-UeBERFAHRT-4-teilig%3A%3A693.html",
    { group: "Inventário" },
  ),
  part(
    "ponte-30130",
    "Overpass · 2 Pieces",
    3 * 345,
    0,
    0,
    "https://www.myracer.de/EVOLUTION/EVO-Schienen/EVO-Gerade-Schienen/Carrera-UeBERFAHRT-4-teilig%3A%3A693.html",
    { group: "Especiais", bridge: true, tag: "30130" },
  ),
  part(
    "ajuste-30021",
    "Shoulder Spacer",
    0,
    0,
    0,
    "https://slotcardatenbank.de/set/30021_1001/846762973.pdf#page=2",
    { group: "Inventário" },
  ),
  part(
    "30344",
    "Black Box",
    0,
    0,
    0,
    "https://www.modellbau-ostheimer.de/P007412/carrera-digital-132-30344-black-box",
    { group: "Inventário" },
  ),
  part(
    "30342",
    "Black Box Lap Counter",
    0,
    0,
    0,
    "https://asset.conrad.com/media10/add/160267/c1/-/de/000518141ML01/bedienungsanleitung-518141-carrera-20030342-digital-132-digital-124-elektrischer-rundenzaehler-rundenzaehler.pdf",
    { group: "Inventário" },
  ),
  part("30347", "Double Lane Change", 690, 0, 0, accessories, {
    exit: "both",
    group: "Trocas",
  }),
  part("30343", "Left Lane Change", 690, 0, 0, accessories, {
    exit: "left",
    group: "Trocas",
  }),
  part("30345", "Right Lane Change", 690, 0, 0, accessories, {
    exit: "right",
    group: "Trocas",
  }),
  part(
    "30362",
    "Left Curve Lane Change · Inside → Outside",
    345,
    297,
    60,
    accessories,
    {
      turn: -1,
      exit: "right",
      group: "Trocas",
    },
  ),
  part(
    "30363",
    "Left Curve Lane Change · Outside → Inside",
    345,
    297,
    60,
    accessories,
    {
      turn: -1,
      exit: "left",
      group: "Trocas",
    },
  ),
  part(
    "30364",
    "Right Curve Lane Change · Inside → Outside",
    345,
    297,
    60,
    accessories,
    {
      turn: 1,
      exit: "left",
      group: "Trocas",
    },
  ),
  part(
    "30365",
    "Right Curve Lane Change · Outside → Inside",
    345,
    297,
    60,
    accessories,
    {
      turn: 1,
      exit: "right",
      group: "Trocas",
    },
  ),
  part("30356", "Pit Lane", 1035, 0, 0, accessories, {
    exit: "pit",
    group: "Boxes",
  }),
  part("30341", "Pit Lane Extension", 0, 0, 0, accessories, {
    mount: "30356",
    tag: "+345",
    group: "Boxes",
  }),
  ...[
    ["reta-20602", "Pit Lane Straight Shoulder"],
    ["saida-20602", "Pit Lane Exit Shoulder"],
    ["terminal-20602", "Pit Lane Shoulder End Piece"],
  ].map(([id, name]) =>
    part(id, name, 0, 0, 0, pitShoulderSource, { group: "Inventário" }),
  ),
  part("20602", "Pit Lane Shoulder · Entry", 0, 0, 0, pitShoulderSource, {
    mount: "30356",
    tag: "EDGE",
    edge: -1,
    group: "Boxes",
  }),
  part(
    "30361",
    "Pit Stop Adapter",
    0,
    0,
    0,
    "https://carrera-toys.com/en/products/20030361-pit-stop-adapter-unit",
    { group: "Boxes" },
  ),
  part(
    "30352",
    "Control Unit",
    345,
    0,
    0,
    "https://www.myracer.de/DIGITAL-132/D132-Digitale-Features/Carrera-Digital-124-132-Control-Unit::2433.html",
    { group: "Digitais", tag: "CU" },
  ),
  part("30360", "Adapter Unit", 345, 0, 0, electronics, {
    group: "Digitais",
    tag: "AUX",
  }),
  ...[
    ["30354", "Start Light", "30360", "START"],
    ["30357", "Position Tower", "30360", "POS"],
    ["30353", "Driver Display", "30360", "FUEL"],
    ["30355", "Lap Counter", "30352", "LAP"],
    ["30369", "AppConnect", "30352", "APP"],
  ].map(([id, name, mount, tag]) =>
    part(id, name, 0, 0, 0, electronics, { mount, tag, group: "Digitais" }),
  ),
  ...[
    ["30350", "Left Bottleneck"],
    ["30351", "Right Bottleneck"],
    ["30373", "Chicane"],
    ["20604", "Chicane Shoulder"],
    ["20603", "Bottleneck Shoulder"],
    ["20574", "Banked Curve R1"],
    ["20575", "Banked Curve R2"],
    ["20576", "Banked Curve R3"],
    ["20579", "Banked Curve R4"],
  ].map(([id, name]) =>
    part(id, name, 0, 0, 0, accessories, { group: "Inventário" }),
  ),
];
digital.push(
  part("20613", "Hairpin R1 Bend Section", 0, 297, 180, hairpinSource, {
    hairpin: true,
  }),
  ...[
    ["reta-20613", "Hairpin Straight 3/4"],
    ["borda-20613", "Hairpin Straight Shoulder"],
    ["interna-20613", "Hairpin Inside Shoulder with Tyres"],
  ].map(([id, name]) =>
    part(id, name, 0, 0, 0, hairpinSource, { group: "Inventário" }),
  ),
  ...[
    ["20571", "1/60°", "20551", "20561"],
    ["20577", "1/30°", "20590", "20567"],
    ["20572", "2/30°", "20591", "20562"],
    ["20573", "3/30°", "20592", "20563"],
    ["20578", "4/15°", "20593", "20568"],
  ].flatMap(([mount, label, inside, outside]) => [
    part(inside, "Inside Shoulder " + label, 0, 0, 0, borders, {
      mount,
      edge: 1,
      tag: "IN",
      group: "Bordas",
    }),
    part(outside, "Outside Shoulder " + label, 0, 0, 0, borders, {
      mount,
      edge: -1,
      tag: "OUT",
      group: "Bordas",
    }),
  ]),
  ...[
    ["20560", "20509", "Standard"],
    ["20588", "20611", "1/3"],
    ["20589", "20612", "1/4"],
  ].map(([id, mount, label]) =>
    part(id, label + " Straight Shoulder", 0, 0, 0, borders, {
      mount,
      edge: -1,
      tag: "STR",
      group: "Bordas",
    }),
  ),
  part(
    "85220",
    "Guardrail",
    0,
    0,
    0,
    "https://carrera-toys.com/en/products/20085220-guardrail-set",
    { group: "Inventário" },
  ),
  part("20598", "Outside Shoulder End Pieces", 0, 0, 0, borders, {
    group: "Inventário",
  }),
);
export const guardrailSource =
  "https://www.carreraslots.com/slot-car/85219.html";
big.push(
  part("85509", "Guardrail Roll 20 m", 0, 0, 0, rollSource, {
    group: "Inventário",
  }),
  part("85219", "Guardrail Support", 0, 0, 0, guardrailSource, {
    group: "Inventário",
  }),
  part("terminal-85219", "Guardrail End Piece", 0, 0, 0, guardrailSource, {
    group: "Inventário",
  }),
  part("conector-85219", "Guardrail Connector", 0, 0, 0, guardrailSource, {
    group: "Inventário",
  }),
);
const evolution = [
  ...digital.filter(
    ({ id, group, mount }) =>
      Object.hasOwn(hairpinItems, id) ||
      (group === "Bordas" && big.some((base) => base.id === mount)) ||
      ["20574", "20575", "20576", "20579", "85220"].includes(id),
  ),
  ...evolutionProducts.flatMap(({ id, name, source, lengthMM }) => {
    if (!name) return [];
    return [
      part(
        id,
        name,
        lengthMM ?? 0,
        0,
        0,
        source,
        lengthMM ? { group: "Especiais", tag: id } : { group: "Inventário" },
      ),
    ];
  }),
];
const pitExtensions = ["30341", "30368"];
export const pitExtensionCount = (ids: readonly string[] = []) =>
  pitExtensions.filter((id) => ids.includes(id)).length;

const digitalParts = [
  ...digital,
  ...evolution.filter((p) =>
    evolutionProducts.some(
      (item) => item.shared && item.name && item.id === p.id,
    ),
  ),
];
const digitalExtras = digitalAccessories.flatMap(
  ({ id, name, source, line }) =>
    name
      ? [
          {
            line,
            item: part(
              id,
              name,
              0,
              0,
              0,
              source,
              id === "30368"
                ? { mount: "30356", group: "Boxes", tag: "AUX" }
                : { group: "Inventário" },
            ),
          },
        ]
      : [],
);
// Project the nominal R1–R4 catalog arcs onto the editor plane.
const { banks, bankGuide, straights } = geometry;
const equipmentMounts: Record<string, string[]> = geometry.equipment;
function planningPart(p: Part, line: string): Part {
  const { id, name, source } = p;
  if (line === "Evolution" && (id === "10102" || id === "end-10118"))
    return part(id, name, 0, 0, 0, source, {
      group: "Especiais",
      requiresMeasurement: true,
    });
  if (id === "30344")
    return part(
      id,
      name,
      345,
      0,
      0,
      "https://www.slotcar-union.com/en/power-supplies-controllers/779-carrera-digital-30344-black-box-4007486303447.html",
      { group: "Digitais", tag: "BB" },
    );
  if (id === "30342")
    return part(
      id,
      name,
      0,
      0,
      0,
      "https://www.myracer.de/media/30342_lapcounter.pdf#page=2",
      { mount: "30344", group: "Digitais", tag: "LAP" },
    );
  if (id === "30361")
    return part(id, "Pit Stop Adapter · Replacement", 0, 0, 0, source, {
      mount: "30356",
      group: "Boxes",
      tag: "FUEL",
    });
  if (id === "20603")
    return part(id, "Bottleneck Shoulder · Entry", 0, 0, 0, source, {
      mount: "30350",
      group: "Bordas",
      tag: "WIDE",
    });
  if (id === "borda-10109" || id === "ajuste-30021")
    return part(
      id,
      name,
      0,
      0,
      0,
      id === "borda-10109"
        ? "https://downloads.revell.com/Manuals-Carrera/IM_20010109_1.pdf#page=3"
        : source,
      { mount: "30360", group: "Bordas", tag: "SP" },
    );
  if (id === "26715")
    return part(
      id,
      name,
      0,
      0,
      0,
      "https://carrera-toys.com/en/products/20020518-evolution-connecting-section",
      { mount: "20518", group: "Especiais", tag: "EU" },
    );
  if (id === "26710")
    return part(
      id,
      name,
      0,
      0,
      0,
      "https://www.myracer.de/SONSTIGE/Carrera-PROFI/2009-Carrera-EVOLUTION-PROFI-Trafo-14-8V-2-x-1-A%3A%3A2456.html",
      { mount: "20515", group: "Especiais", tag: "EU" },
    );
  if (equipmentMounts[id]) {
    const [mount, tag, ...otherMounts] = equipmentMounts[id];
    return part(id, name, 0, 0, 0, source, {
      mount,
      tag,
      otherMounts,
      group: "Especiais",
    });
  }
  for (const { id: mount, flat, inside, outside } of banks) {
    if (id === mount) {
      const arc = big.find((a) => a.id === flat)!;
      return part(
        id,
        name + " · " + arc.angle + "°",
        0,
        arc.r,
        arc.angle,
        bankGuide,
        { banked: true },
      );
    }
    if (id === inside || id === outside)
      return part(id, name, 0, 0, 0, source, {
        group: "Bordas",
        mount,
        edge: id === inside ? 1 : -1,
        tag: id === inside ? "IN" : "OUT",
      });
  }
  if (id === "20587")
    return part(id, "Overpass · 4 sections", 1380, 0, 0, trackGuide, {
      group: "Especiais",
      bridge: true,
      units: unitsPerStep(id, line),
      tag: "BRIDGE",
    });
  if (id === "20597")
    return part(id, name, 0, 0, 0, source, {
      mount: "20587",
      edge: -1,
      group: "Bordas",
      tag: "STR",
      units: 4,
    });
  if (id === "30373")
    return part(
      id,
      "Digital Chicane",
      1035,
      0,
      0,
      "https://carrera-toys.com/en/products/20030373-chicane-for-digital-124-132",
      { group: "Especiais", fixed: "chicane" },
    );
  if (id === "20604")
    return part(id, name, 0, 0, 0, source, {
      mount: "30373",
      edge: 1,
      group: "Bordas",
      units: 3,
    });
  if (id === "30358")
    return part(
      id,
      "Shoulder Connector + Complement",
      0,
      0,
      0,
      "https://downloads.revell.de/Manuals-Carrera/IM_20030358_0.pdf#page=6",
      {
        group: "Bordas",
        mount: "30352",
        otherMounts: ["30360", "30370"],
        edge: -1,
        tag: "STR",
      },
    );
  const straight = straights.find((a) => a.id === id);
  if (straight)
    return part(id, name, straight.lengthMM, 0, 0, straight.source, {
      group: straight.group,
      tag: straight.tag,
    });
  return p;
}
export function mountsOn(addon: Part, host: string, elevated = false) {
  if (addon.id === "71590" && elevated) return false;
  return addon.mount === host || !!addon.otherMounts?.includes(host);
}
const catalogs = new Map(
  lines.map((line) => {
    const modules =
      line === "Evolution"
        ? evolution
        : [
            ...digitalParts,
            ...digitalExtras
              .filter((p) => !p.line || p.line === line)
              .map((p) => p.item),
          ];
    return [line, [...big, ...modules].map((p) => planningPart(p, line))];
  }),
);
export type Profile = {
  w: number;
  gap: number;
  l: number;
  r: number;
  angle: number;
  straight: string;
  curve: string;
};
export function family(line: string, profile?: Profile) {
  if (profile) {
    const { w, gap, l, r, angle, straight, curve } = profile;
    return {
      parts: [
        part(straight, "Custom Straight", l, 0, 0, ""),
        part(curve, "Curve " + angle + "°", 0, r, angle, ""),
      ],
      w,
      gap,
      scale: "",
    };
  }
  const supported = lines.includes(line);
  return {
    parts: catalogs.get(line) ?? [],
    w: 198,
    gap: 99,
    scale: supported ? "1:24" : "",
  };
}
export type Part = ReturnType<typeof part>;

export const bottleneckSet: Record<string, number> = {
  "20603": 2,
  "exit-20603": 2,
  "end-20603": 2,
};
export const legacyOnly = ["30344", "30342"];
export function compatibleControl(id: string, legacy = false) {
  return legacy
    ? ![
        "30352",
        "30353",
        "30354",
        "30355",
        "30357",
        "30360",
        "30361",
        "30368",
        "30369",
        "30370",
        "30371",
        "30358",
        "10122",
        "10112",
        "10113",
        "10114",
        "30326",
        "20768",
        "30340",
        "30348",
      ].includes(id)
    : !legacyOnly.includes(id);
}
export function withMeasuredBridge(parts: Part[], length?: number) {
  if (!length) return parts;
  return parts.map((p) =>
    p.id === "ponte-30130"
      ? {
          ...p,
          l: length,
          group: "Especiais",
          category: "Especiais",
          bridge: true,
          tag: "30130",
          measuredSpan: length,
        }
      : p,
  );
}

export function alternativeAccessory(id: string) {
  const pairs = [
    ["26715", "26716"],
    ["borda-10109", "ajuste-30021"],
  ];
  return pairs.find((pair) => pair.includes(id))?.find((x) => x !== id);
}

export type WirelessMeasurements = Partial<
  Record<"10102" | "end-10118", number>
>;
export function measuredStraight(p: Part, length: number): Part {
  return {
    ...p,
    l: length,
    measuredSpan: length,
    tag: p.id === "10102" ? "IR" : "END",
    requiresMeasurement: false,
  };
}
export function projectParts(
  parts: Part[],
  project: { bridgeMM?: number; wirelessMM?: WirelessMeasurements },
) {
  const base = withMeasuredBridge(parts, project.bridgeMM);
  if (!project.wirelessMM) return base;
  return base.map((p) => {
    const l = p.requiresMeasurement
      ? project.wirelessMM?.[p.id as keyof WirelessMeasurements]
      : undefined;
    return l ? measuredStraight(p, l) : p;
  });
}
