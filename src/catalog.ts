export const large = ["Digital 132", "Digital 124", "Evolution", "Exclusiv"];
export const small = ["GO!!!", "GO!!! Plus", "Digital 143"];
export const lines = [
  ...large,
  ...small,
  "FIRST",
  "HYBRID",
  "Profi",
  "Universal 132",
  "Carrera 124",
  "Servo 140",
  "Servo 160",
  "Servo 132",
  "Carrera 160",
];
export const reference =
  "https://backend.carrera-toys.com/api/cms/download/333684";
const book =
  "https://www.slotcar-union.com/img/cms/gallery/catalogues/Anciens/CARRERA%20Catalog%202009-2010.pdf#page=32";
const go =
  "https://www.carreraclub.com/fileadmin/user_upload/downloads/Carrera_Catalogue_US_2012.pdf#page=122";
export type FourBend = { after: number; pair: number; dir: number };
type Options = {
  fourPath?: { l: number; r: number }[];
  hairpin?: boolean;
  fixed?: "cross" | "narrow";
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
export const unitsPerStep = (id: string) => (id === "20516" ? 2 : 1);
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
  return p.hairpin
    ? hairpinAvailable((id) => stock[id] ?? 0)
    : Math.floor((stock[p.id] ?? 0) / unitsPerStep(p.id));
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
    ["borda-10109", "WIRELESS+ Shoulder End"],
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
    0,
    0,
    0,
    "https://slotcardatenbank.de/set/30130_937.html",
    { group: "Inventário" },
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
export const supportSource =
  "https://www.menzels-lokschuppen.de/carrera-61642-go-143-3d-stuetzensystem";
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
const compact = [
  part("61602", "Standard Straight", 342, 0, 0, go),
  part("61603", "Curve 1/90°", 0, 171, 90, go),
  part("61611", "Curve 1/45°", 0, 171, 45, go),
  part("61617", "Curve 2/45°", 0, 285, 45, go),
  part("61642", "3D Support", 0, 0, 0, supportSource, { group: "Inventário" }),
];
const firstSource =
  "https://www.slotcar-union.com/en/straights/26499-carrera-first-track-pack-4007486670020.html";
const first = [
  part("65504", "Straight", 0, 0, 0, firstSource),
  part("65506", "Curve 1/90°", 0, 0, 0, firstSource),
  part("65510", "Bottleneck", 0, 0, 0, firstSource),
];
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
      mini: false,
    };
  }
  const mini = small.includes(line);
  const parts = mini
    ? compact
    : large.includes(line)
      ? [
          ...big,
          ...(large.slice(0, 2).includes(line)
            ? digital
            : line === "Evolution"
              ? digital.filter((p) => Object.hasOwn(hairpinItems, p.id))
              : []),
        ]
      : line === "FIRST"
        ? first
        : [];
  return {
    parts,
    w: mini ? 114 : 198,
    gap: mini ? 60 : 99,
    scale: mini ? "1:43" : large.includes(line) ? "1:24" : "",
    mini,
  };
}
export type Part = ReturnType<typeof part>;
