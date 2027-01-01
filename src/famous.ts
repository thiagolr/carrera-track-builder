import mapRoutes from "./traces.json";
import openRoutes from "./openTraces.json";
import gtRoutes from "./gtTraces.json";
import smoothRoutes from "./smoothTraces.json";
import ringRoutes from "./nurburgring.json";
export const ringNames = new Set(Object.keys(ringRoutes));
type Fit = { code: string; angle: number; error: number };
type Trace = string | Fit;
export const smoothTraces: Record<string, Fit[]> = {
  ...smoothRoutes,
  ...ringRoutes,
};
export const traces: Record<string, Trace[]> = {
  ...mapRoutes,
  ...openRoutes,
  ...gtRoutes,
};
export const suppliedMaps = new Set(Object.keys(gtRoutes));
const variants: Record<string, string> = {
  Nürburgring: "Nürburgring GP",
  Alsace: "Alsace Village",
  "Dragon Trail": "Dragon Trail Seaside",
  "Grand Valley": "Grand Valley Highway 1",
  "Sainte-Croix": "Sainte-Croix A",
  "Tokyo Expressway": "Tokyo Expressway East",
  "Kyoto Driving Park": "Kyoto Driving Park Yamagiwa + Miyabi",
  "Lago Maggiore": "Lago Maggiore Full Course",
  "Lake Louise": "Lake Louise Long",
  "Sardegna Road Track": "Sardegna Road Track A",
};
export const circuitName = (name: string) => variants[name] ?? name;

// Opposite straight pairs, triangular extension, signed S-bend and its position.

// These are original Carrera designs, not measured racing lines.

type Profile = [number, number, number, number, number, number];

const f1: Record<string, Profile> = {
  "Albert Park": [3, 1, 2, 1, 30, 1],
  Shanghai: [5, 1, 1, 1, 60, 2],
  Suzuka: [2, 2, 0, 0, 0, 0],
  Miami: [4, 1, 2, 1, -60, 1],
  "Gilles-Villeneuve": [5, 0, 1, 0, 30, 4],
  Monaco: [1, 1, 0, 1, -60, 1],
  "Barcelona-Catalunya": [4, 2, 1, 0, 30, 3],
  "Red Bull Ring": [2, 0, 0, 3, 0, 0],
  Silverstone: [3, 2, 2, 0, -30, 1],
  "Spa-Francorchamps": [3, 0, 1, 3, -30, 0],
  Hungaroring: [2, 2, 1, 1, 60, 1],
  Zandvoort: [2, 1, 1, 0, -60, 0],
  Monza: [5, 0, 0, 1, 30, 5],
  Madrid: [3, 1, 2, 0, 60, 1],
  Baku: [6, 1, 0, 1, -60, 0],
  Sakhir: [4, 1, 1, 1, 60, 3],
  "Marina Bay": [3, 2, 1, 0, -60, 2],
  "Circuit of the Americas": [4, 2, 1, 1, -30, 1],
  "Hermanos Rodríguez": [5, 2, 0, 0, 60, 4],
  Interlagos: [3, 1, 1, 2, -60, 0],
  "Las Vegas": [6, 1, 1, 0, 30, 2],
  Lusail: [3, 2, 2, 1, 30, 2],
  "Yas Marina": [4, 1, 2, 0, 60, 3],
};

const gt: Record<string, Profile | null> = {
  ...Object.fromEntries(
    [
      "Barcelona-Catalunya",
      "Gilles-Villeneuve",
      "Interlagos",
      "Monza",
      "Red Bull Ring",
      "Spa-Francorchamps",
      "Suzuka",
      "Yas Marina",
    ].map((name) => [name, f1[name]]),
  ),
  "Le Mans": [7, 0, 1, 2, 30, 3],
  Autopolis: [3, 2, 0, 1, 60, 2],
  "Brands Hatch": [2, 1, 0, 2, -30, 0],
  Daytona: [3, 0, 0, 1, 0, 0],
  Fuji: [6, 1, 0, 0, 60, 5],
  Goodwood: [2, 1, 2, 1, 0, 0],
  "Road Atlanta": [4, 0, 1, 1, -30, 2],
  "Mount Panorama": [5, 1, 2, 0, 60, 0],
  Nürburgring: [5, 3, 2, 2, -60, 2],
  ...Object.fromEntries(Object.keys(ringRoutes).map((name) => [name, null])),
  SUGO: [2, 2, 0, 1, -30, 1],
  Tsukuba: [2, 0, 1, 0, 60, 1],
  "Watkins Glen": [3, 1, 0, 2, 30, 1],
  "Laguna Seca": [3, 1, 1, 0, -60, 2],
  "Willow Springs": [3, 0, 2, 2, 0, 0],
  Alsace: [2, 2, 2, 1, -60, 1],
  "Alsace Test Course": [1, 0, 1, 2, 30, 1],
  "Autumn Ring": [1, 1, 1, 1, 60, 0],
  "Lago Maggiore": [4, 2, 2, 1, 60, 1],
  "Blue Moon Bay": [1, 0, 0, 2, 0, 0],
  "Broad Bean Raceway": [1, 0, 1, 1, 0, 0],
  "Sainte-Croix": [5, 2, 2, 2, 30, 1],
  "Sainte-Croix B": [3, 2, 1, 2, 60, 2],
  "Sainte-Croix C": [4, 1, 2, 2, -60, 2],
  "Deep Forest": [3, 1, 0, 1, -30, 2],
  "Dragon Trail": [3, 0, 0, 3, 60, 2],
  "Dragon Trail Gardens": [2, 2, 1, 1, -60, 1],
  "Eiger Nordwand": [1, 0, 1, 1, -60, 0],
  "Grand Valley": [4, 1, 1, 2, 30, 3],
  "Grand Valley South": [2, 1, 0, 1, 30, 1],
  "High Speed Ring": [4, 0, 1, 0, 30, 1],
  "Kyoto Driving Park": [3, 2, 1, 2, -30, 2],
  "Northern Isle Speedway": [1, 0, 0, 0, 0, 0],
  "Sardegna Road Track": [4, 1, 0, 2, 60, 1],
  "Special Stage Route X": [9, 0, 0, 0, 0, 0],
  "Trial Mountain": [4, 2, 0, 1, -60, 3],
  "Tokyo Expressway": [6, 0, 1, 0, -30, 4],
  "Tokyo Expressway Central": [3, 1, 1, 0, 30, 2],
  "Tokyo Expressway South": [4, 1, 0, 1, -30, 3],
  "Colorado Springs": [2, 1, 1, 1, 30, 0],
  "Fishermans Ranch": [3, 3, 2, 1, 60, 1],
  "Sardegna Windmills": [2, 0, 2, 1, -30, 1],
  "Lake Louise": [1, 0, 0, 1, 0, 0],
};

export const series = {
  "F1 · 2026": f1,
  "Gran Turismo 7": gt,
  Clássicos: {
    Jeddah: [6, 0, 0, 1, -30, 3],
    Imola: [4, 0, 1, 2, -60, 2],
    Estoril: [3, 1, 0, 2, 60, 0],
    Hockenheim: [5, 0, 1, 1, 60, 1],
  } as Record<string, Profile>,
};

export type Circuit = { name: string; profile: Profile | null };
