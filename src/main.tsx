import { Workshop, SiteLayer } from "./Workshop";
import {
  groups as useGroups,
  siteTab,
  usageGroup,
  hardwareUsage,
  siteBounds,
  sceneConflicts,
} from "./installation";
import { Wrench } from "lucide-react";
import { type FourBend, fourPairs } from "./catalog";
import { railPlan } from "./guardrails";
import { finishShoulders } from "./shoulders";
import { t, locale, changeLanguage } from "./i18n";
import { useAssembly } from "./useAssembly";
import {
  expandRoad,
  resizeExpansion,
  parallelSection,
  fromSequence,
  snap,
  ports,
  split,
  remove,
  midpoint,
  validBoard,
  type Board,
} from "./free";
import { rad } from "./engine";
import { Unlink, RotateCcw, Link2, Move, MousePointer2 } from "lucide-react";
import { Boxes as BoxPanel } from "./BoxPanel";
import { Car } from "lucide-react";
import { CarCatalog, CarPhoto, modelFor } from "./CarCatalog";
import {
  unpackDigitalDuo,
  inventory,
  boxedCars,
  collectionUsage,
} from "./boxes";
import { CollectionUsage, usagePercent } from "./CollectionUsage";
import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Boxes,
  Plus,
  Minus,
  Undo2,
  Redo2,
  Trash2,
  RotateCw,
  Maximize,
  Grid2x2,
  Search,
  X,
  Dices,
  ChevronDown,
  ArrowUpFromLine,
  Download,
  Layers,
  CheckCircle2,
  TriangleAlert,
  MoreHorizontal,
  ArrowLeftRight,
  Magnet,
  Library,
  Box,
  Monitor,
  TrafficCone,
  Gauge,
  Route,
  Save,
} from "lucide-react";
import {
  family,
  projectParts,
  alternativeAccessory,
  compatibleControl,
  pitExtensionCount,
  mountsOn,
  lines,
  hairpinAvailable,
  unitsPerStep,
  type Part,
} from "./catalog";
import { Planner } from "./PlannerPanel";
import { upgradeSaved } from "./upgradeSaved";
import { equipment } from "./equipment";
import { point, replaceSpan, counts, layout, type Step } from "./engine";
import { Rail, Start, Thumb, transform } from "./Track";
import {
  digitalDemo,
  empty,
  initial,
  readLocalData,
  schema,
  type Project,
  type Data,
} from "./data";
import "./style.css";
const key = "trackbuilder.v1";
const m = (n: number) =>
  (n / 1000).toLocaleString(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }) + " m";
function read() {
  try {
    return upgradeSaved(
      readLocalData(JSON.parse(localStorage.getItem(key) || "null")),
    );
  } catch {
    return {
      ...initial,
      projects: initial.projects.map((project) => ({
        ...project,
        name: t(project.name),
      })),
    };
  }
}
const brandIcon =
  document.querySelector<HTMLLinkElement>('link[rel="icon"]')?.href;

function App() {
  const [rowInput, setRowInput] = useState("4");
  const rows = Number(rowInput);
  const [bends, setBends] = useState<FourBend[]>([]);
  const [pair, setPair] = useState(0);
  const [after, setAfter] = useState(0);
  const validRows =
    rowInput !== "" &&
    Number.isInteger(rows) &&
    rows >= (bends.length ? 0 : 1) &&
    rows <= 123;
  const centerBends = bends.map((v) => ({
    ...v,
    after: Math.min(rows, v.after),
  }));
  const draftStep: Step = {
    id: "30350",
    dir: 1,
    fourSpan: rows,
    fourBends: centerBends,
  };

  const [language, setLanguage] = useState(locale);
  const [data, set] = useState<Data>(read),
    [modal, open] = useState(""),
    [msg, say] = useState(""),
    [saved, save] = useState(true);
  const previewFour =
    modal === "4 trilhos · Retas e curvas" && validRows
      ? layout("Digital 132", [draftStep])
      : null;
  const [past, undo] = useState<Project[]>([]),
    [future, redo] = useState<Project[]>([]);
  const [shoulder, pickShoulder] = useState<{
    index: number;
    id: string;
  } | null>(null);
  function select(index: number) {
    pickShoulder(null);
    setSelection(index);
  }
  const [sel, setSelection] = useState(-1),
    [grid, toggle] = useState(true),
    [limit, restrict] = useState(false),
    [onlyRemaining, setOnlyRemaining] = useState(false),
    [left, turn] = useState(false);
  const [search, filter] = useState(""),
    [cat, category] = useState("Todas"),
    [show, sidebar] = useState(innerWidth > 760);
  const [expanded, expand] = useState(false);
  type CollectionView =
    "tracks" | "cars" | "sets" | "addParts" | "addSets" | "addCars";
  const [collectionView, setView] = useState<CollectionView>("tracks");
  const loose = collectionView === "addParts";
  const [useFilter, chooseUse] = useState("");
  const [workTab, setWorkTab] = useState("");
  function workshop(tab = "") {
    assembly.cancel();
    setWorkTab(tab);
    open("Instalação");
  }
  const [stockUse, setStockUse] = useState("");
  const [stockSearch, setStockSearch] = useState("");
  function navigateCollection(next: CollectionView) {
    setStockUse("");
    setStockSearch("");
    setView(next);
  }
  function showCollection() {
    navigateCollection("tracks");
    open("");
    sidebar(true);
    expand(true);
  }
  function backToTrack() {
    expand(false);
    sidebar(innerWidth > 760);
  }
  const [zoom, scale] = useState(1),
    [pan, move] = useState([0, 0]),
    [size, resize] = useState([900, 600]);

  const [pending, pick] = useState<Part | null>(null);
  const [hover, hint] = useState<Part | null>(null);
  const canvas = useRef<SVGSVGElement>(null),
    drag = useRef<number[] | null>(null);
  const p = data.projects[data.active],
    { parts: raw, w, gap, scale: ratio } = family(p.line, p.profile);
  const parts = projectParts(raw, p);
  const stock = inventory(p);
  const kit = equipment(parts, stock, p.legacy);
  const pendingModules = kit.required.filter(
    (id) => p.steps.length && !p.steps.some((s) => s.id === id),
  );
  useEffect(() => {
    if (pendingModules.length)
      say(
        t("Sem espaço para") +
          " " +
          pendingModules
            .map((id) => parts.find((a) => a.id === id)?.name)
            .join(" " + t("e") + " ") +
          t(". Reserve uma reta padrão livre por módulo."),
      );
  }, [data.active, pendingModules.join(",")]);
  const assembly = useAssembly(p, sel, select, left, commitFree);
  const free = assembly.track;
  const steps = free ? assembly.current.steps : p.steps,
    track = free ?? layout(p.line, steps, p.angle, p.profile),
    { used, ends, stripes, needed, installed, narrow } = finishShoulders(
      steps,
      parts,
      stock,
      track.joined,
      free ? assembly.current.free : undefined,
    );
  const rails = railPlan(
    steps,
    parts,
    w,
    stock,
    track.joined,
    free ? assembly.current.free : undefined,
  );
  Object.assign(
    used,
    rails.used,
    hardwareUsage(
      p,
      steps,
      track.joined,
      free ? assembly.current.free : undefined,
    ),
  );
  const fullBounds = siteBounds(track, p.scene);
  const conflicts = sceneConflicts(track, p.scene);
  const usage = collectionUsage(stock, used, p.extras);
  function exceedsRails(candidate: Step[], nodes?: Project["free"]) {
    if (
      limit &&
      p.fittings &&
      Object.entries(
        hardwareUsage(
          p,
          candidate,
          !nodes && layout(p.line, candidate, p.angle, p.profile).joined,
          nodes,
        ),
      ).some(([id, n]) => n > Math.max(used[id] ?? 0, stock[id] ?? 0))
    )
      return true;
    if (!limit || !rails.supported || !candidate.some((s) => s.guardrail))
      return false;
    const plan = railPlan(
      candidate,
      parts,
      w,
      stock,
      !nodes && layout(p.line, candidate, p.angle, p.profile).joined,
      nodes,
    );
    return (
      plan.missingMM > rails.missingMM ||
      plan.missingSupports > rails.missingSupports
    );
  }
  const missing = (id: string) =>
    Math.max(0, (used[id] || 0) - (stock[id] || 0));
  const absent = Object.keys(used).reduce(
    (a, id) => a + missing(id),
    rails.missingFittings,
  );
  const cars = p.cars ?? [];
  const included = boxedCars(p);
  const carCount =
    cars.reduce((total, car) => total + car.q, 0) +
    Array.from(included.values()).reduce((a, b) => a + b, 0);
  const groupOrder = [
    "Retas",
    "Curvas",
    ...new Set(parts.map((a) => a.category)),
  ];
  const visibleStock = parts
    .filter(
      (a) =>
        (!stockUse || usageGroup(a) === stockUse) &&
        (loose || stock[a.id] > 0) &&
        (a.name + " #" + a.id)
          .toLowerCase()
          .includes(stockSearch.trim().toLowerCase()),
    )
    .sort(
      (a, b) => groupOrder.indexOf(a.category) - groupOrder.indexOf(b.category),
    );
  function partImage(a: Part) {
    return a.l || a.r ? (
      <Thumb {...{ p: a, w, gap }} />
    ) : a.edge ? (
      <Thumb
        p={parts.find((x) => x.id === a.mount)!}
        w={w}
        gap={gap}
        shoulderOnly={a}
      />
    ) : a.mount ? (
      <div className="device">
        {a.group === "Boxes" ? (
          <TrafficCone />
        ) : a.id === "30353" ? (
          <Gauge />
        ) : (
          <Monitor />
        )}
        {a.tag}
      </div>
    ) : (
      <Box style={{ height: 65 }} />
    );
  }
  const sum =
    carCount +
    Object.values(stock).reduce((a, b) => a + b, 0) +
    p.extras.reduce((a, b) => a + b.q, 0);
  const remaining = (id: string) =>
    Math.max(0, (stock[id] ?? 0) - (used[id] ?? 0));
  const balanceLabel = (q: number, halves = false) => {
    if (halves) return q === 1 ? t("1 metade") : q + " " + t("metades");
    return q === 1 ? t("1 disponível") : q + " " + t("disponíveis");
  };
  const matchesSearch = (name: string, id: string) =>
    (name + " 200" + id).toLowerCase().includes(search.trim().toLowerCase());
  const visible = parts.filter(
    (a) =>
      (!useFilter || usageGroup(a) === useFilter) &&
      (cat === "Todas" || cat === a.category) &&
      (onlyRemaining
        ? (a.hairpin ? hairpinAvailable(remaining) : remaining(a.id)) > 0
        : !limit || stock[a.id]) &&
      matchesSearch(a.name, a.id),
  );
  const visibleExtras =
    (!useFilter || useFilter === useGroups[3]) &&
    onlyRemaining &&
    (cat === "Todas" || cat === "Inventário")
      ? p.extras.filter((a) => a.q > 0 && matchesSearch(a.name, a.id))
      : [];
  const [W, H] = size;
  const base =
    free && assembly.frame
      ? assembly.frame
      : {
          x: (fullBounds.left + fullBounds.right) / 2,
          y: (fullBounds.top + fullBounds.bottom) / 2,
          unit: Math.max(
            (fullBounds.width + w * 1.8) / W,
            (fullBounds.height + w * 1.8) / H,
            free ? Math.max((w * 5) / W, (w * 3) / H) : 0.6,
          ),
        };
  const unit = base.unit / zoom,
    cx = base.x - pan[0] * unit,
    cy = base.y - pan[1] * unit;
  const view = { x: cx, y: cy, unit, base };
  function world(e: { clientX: number; clientY: number }) {
    const rect = canvas.current!.getBoundingClientRect();
    return {
      x: cx + (e.clientX - rect.left - W / 2) * unit,
      y: cy + (e.clientY - rect.top - H / 2) * unit,
      a: 0,
    };
  }
  const fit = () => {
    assembly.lock(null);
    move([0, 0]);
    scale(1);
  };
  const close = () => {
    assembly.cancel();

    pick(null);
    open("");

    hint(null);
  };
  useEffect(() => {
    const el = canvas.current!,
      o = new ResizeObserver(() =>
        resize([el.clientWidth || 1, el.clientHeight || 1]),
      );
    o.observe(el);
    return () => o.disconnect();
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(data));
      save(true);
    } catch {
      save(false);
    }
  }, [data]);
  useEffect(() => {
    if (msg) {
      const id = setTimeout(() => say(""), 3500);
      return () => clearTimeout(id);
    }
  }, [msg]);
  useEffect(() => {
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (!modal && expanded) backToTrack();
        close();
        select(-1);
      }
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [modal, expanded]);
  function reset(d: Data) {
    set(d);
    undo([]);
    redo([]);
    select(-1);
    fit();
    close();
    filter("");
    category("Todas");
    restrict(false);
    chooseUse("");
    setOnlyRemaining(false);
  }
  function write(next: Project) {
    assembly.cancel();
    if (!next.free || !p.free) assembly.lock(null);
    set({
      ...data,
      projects: data.projects.map((q, i) => (i === data.active ? next : q)),
    });
    select(-1);
    hint(null);
  }
  function undoEdit() {
    const previous = past.at(-1);
    if (!previous) return;
    redo([...future, p]);
    write(previous);
    undo(past.slice(0, -1));
  }
  function redoEdit() {
    const next = future.at(-1);
    if (!next) return;
    undo([...past, p]);
    write(next);
    redo(future.slice(0, -1));
  }
  useEffect(() => {
    function historyShortcut(e: KeyboardEvent) {
      if (
        modal ||
        e.defaultPrevented ||
        e.isComposing ||
        e.altKey ||
        !(e.ctrlKey || e.metaKey) ||
        (e.target instanceof HTMLElement &&
          (e.target.isContentEditable ||
            e.target.matches("input, textarea, select")))
      )
        return;
      const key = e.key.toLowerCase();
      if (key !== "z" && !(key === "y" && !e.shiftKey)) return;
      e.preventDefault();
      if (e.shiftKey || key === "y") redoEdit();
      else undoEdit();
    }
    window.addEventListener("keydown", historyShortcut);
    return () => window.removeEventListener("keydown", historyShortcut);
  });
  function edit(patch: Partial<Project>) {
    undo([...past.slice(-49), p]);
    redo([]);
    write({ ...p, ...patch });
  }
  function prepare(s: Step[]) {
    if (!kit.control || !s.length) return s;
    const n = s.filter((v) => v.id === kit.central).length;
    if (n > 1 || (!n && p.steps.some((v) => v.id === kit.central))) {
      say(
        p.legacy
          ? t("Mantenha uma única Black Box #30344 na pista.")
          : t("Mantenha uma única Control Unit #30352 na pista."),
      );
      return null;
    }
    if (!p.steps.length)
      return kit.attach([
        ...s,
        ...kit.start().filter((v) => !s.some((a) => a.id === v.id)),
      ]);
    return s.length > p.steps.length ||
      s.some((v, i) => v.id !== p.steps[i]?.id)
      ? kit.attach(s)
      : s;
  }
  function commitFree(b: Board, index: number, parallel = false) {
    const prepared = prepare(b.steps);
    if (!prepared) return;
    if (prepared.length > b.steps.length) {
      const nodes = [...b.free];
      for (let i = nodes.length; i < prepared.length; i++) {
        const prev = prepared[i - 1];
        const at = point(
          nodes[i - 1],
          parts.find((a) => a.id === prev.id)!,
          prev.dir,
        );
        nodes[i - 1] = { ...nodes[i - 1], next: i };
        nodes.push({ ...at, next: null });
      }
      b = { ...b, free: nodes };
    }
    b = { ...b, steps: prepared };
    if (b.steps.length > 250) return say(t("Limite de 250 peças por pista."));
    if (exceedsRails(b.steps, b.free))
      return say(t("Faltam guard rails, suportes ou fixadores."));
    const before = counts(p.steps, p.line);
    if (
      limit &&
      Object.entries(counts(b.steps, p.line)).some(
        ([id, q]) => q > Math.max(before[id] || 0, stock[id] || 0),
      )
    )
      return say(t("Estoque insuficiente. Desative “Só minha coleção”."));
    if (!validBoard(b))
      return say(t("Encaixe inválido. A montagem foi preservada."));
    if (
      parallel &&
      [...layout(b.line, b.steps, 0, b.profile, b.free).collisions].some(
        (i) => i >= p.steps.length,
      )
    )
      return say(t("O trecho paralelo colide com outra peça."));
    edit({ steps: b.steps as Project["steps"], free: b.free });
    select(index);
    close();
  }
  function chooseLength() {
    setBends(p.steps[sel]?.fourBends ?? []);
    setAfter(
      Math.floor(
        (p.steps[sel]?.id === "30350" ? (p.steps[sel].fourSpan ?? 1) : 4) / 2,
      ),
    );
    setRowInput(
      String(p.steps[sel]?.id === "30350" ? (p.steps[sel].fourSpan ?? 1) : 4),
    );
    open("4 trilhos · Retas e curvas");
  }
  function addExpansion(length?: number) {
    const source = {
      ...p,
      free: p.free ?? fromSequence(p.line, p.steps, p.angle, p.profile),
    };
    const result =
      p.steps[sel].id === "30350"
        ? { board: source, index: sel }
        : expandRoad(source, sel);
    if (!result)
      return say(
        t(
          "Selecione a saída aberta ou uma das cinco retas #20509 consecutivas livres no mesmo nível.",
        ),
      );
    const resized =
      length === undefined
        ? result
        : resizeExpansion(result.board, result.index, length, centerBends);
    if (!resized && (bends.length || p.steps[sel].fourBends?.length))
      return say(
        t(
          "A curva mudaria o encaixe do circuito fechado. Abra o trecho no modo livre para editar.",
        ),
      );
    if (!resized)
      return say(
        t(
          "Faltam retas #20509 livres ao lado da transição. Escolha um trecho menor.",
        ),
      );
    const { board, index } = resized;
    if (
      !validBoard(board) ||
      layout(board.line, board.steps, 0, board.profile, board.free).collisions
        .size > 0
    )
      return say(t("Sem espaço para a transição de quatro trilhos."));
    if (
      p.free ||
      board.free.some(
        (node, i) => i < board.free.length - 1 && node.next !== i + 1,
      )
    )
      commitFree(board, index);
    else change(board.steps);
    fit();
  }
  function switchMode() {
    if (assembly.draft || assembly.placing) {
      assembly.cancel();
      return;
    }
    if (!p.free) {
      edit({ free: fromSequence(p.line, p.steps, p.angle, p.profile) });
      fit();
      return;
    }
    if (free && free.sections.length > 1) {
      open("Voltar ao sequencial");
      return;
    }
    const ids = free?.active?.ids ?? [];
    edit({
      free: undefined,
      steps: ids.map((i) => p.steps[i]),
      angle: ((p.free[ids[0]]?.a ?? 0) / rad) % 360,
    });
    fit();
  }
  function change(s: Step[], angle = p.angle) {
    if (p.free && s.length === p.steps.length && s.length) {
      let nodes = p.free;
      s.forEach((v, i) => {
        if (
          (v.dir !== p.steps[i].dir &&
            parts.some((a) => a.id === v.id && a.r)) ||
          !!v.attachments?.includes("30342") !==
            !!p.steps[i].attachments?.includes("30342") ||
          pitExtensionCount(v.attachments) !==
            pitExtensionCount(p.steps[i].attachments)
        )
          nodes = nodes.map((n, k) => (k === i ? { ...n, next: null } : n));
      });
      return commitFree({ ...p, steps: s, free: nodes }, sel);
    }
    const prepared = prepare(s);
    if (!prepared) return;
    s = prepared;
    if (exceedsRails(s))
      return say(t("Faltam guard rails, suportes ou fixadores."));
    const before = counts(p.steps, p.line);
    if (s.length > 250) return say(t("Limite de 250 peças por pista."));
    if (
      limit &&
      Object.entries(counts(s, p.line)).some(
        ([id, q]) => q > Math.max(before[id] || 0, stock[id] || 0),
      )
    )
      return say(t("Estoque insuficiente. Desative “Só minha coleção”."));
    edit({
      steps: s as Project["steps"],
      angle,
      free: p.free ? fromSequence(p.line, s, angle, p.profile) : undefined,
    });
    close();
    fit();
  }
  function updateStep(index: number, patch: Partial<Step>) {
    const current = p.steps[index];
    if (
      !p.free &&
      track.joined &&
      current.id === "30344" &&
      patch.attachments
    ) {
      const before = current.attachments?.includes("30342") ?? false;
      const after = patch.attachments.includes("30342");
      if (before !== after) {
        const next = p.steps[index + 1];
        const s: Step[] = [...p.steps];
        s[index] = { ...current, ...patch };
        if (before) {
          s.splice(index + 1, 0, {
            id: "20509",
            dir: 1,
            elevated: current.elevated,
          });
          return change(s);
        }
        if (
          next?.id === "20509" &&
          !next.attachments?.length &&
          !next.heightMM &&
          !next.support &&
          !next.cable &&
          !next.guardrail &&
          !!next.elevated === !!current.elevated
        ) {
          s.splice(index + 1, 1);
          return change(s);
        }
      }
    }
    change(p.steps.map((s, i) => (i === index ? { ...s, ...patch } : s)));
  }
  function insert(a: Part, index: number, remove = 0) {
    const s: Step[] = [...p.steps];
    s.splice(index, remove, {
      id: a.id,
      spanMM: a.measuredSpan,
      ...(a.bridge ? { elevated: true } : {}),
      dir: a.turn ?? (a.r && left ? -1 : 1),
    });
    change(s);
    if (innerWidth <= 760) sidebar(false);
  }
  function add(a: Part) {
    if (a.requiresMeasurement) return workshop("Sistema");
    if (a.id === "10102" && p.line !== "Evolution") {
      showCollection();
      if (p.stock["10102"]) {
        navigateCollection("addParts");
        setStockSearch("10102");
      } else navigateCollection("addSets");
      return;
    }
    if (!compatibleControl(a.id, p.legacy)) return workshop("Sistema");
    if (!a.l && !a.r && !a.mount && siteTab(a.id))
      return workshop(siteTab(a.id));

    if (a.mount) {
      pick(a);
      open("Conectar acessório");
      return;
    }
    if (free && (a.r || a.l)) {
      assembly.cancel();
      if (a.hairpin && p.free && !assembly.draft) {
        const board = { ...p, free: p.free };
        const end = free.active?.ids.at(-1);
        const outlet = ports(board).find((q) => q.out && q.i === end);
        const at = outlet?.at ?? {
          x: p.steps.length ? free.right + w : 0,
          y: 0,
          a: 0,
        };
        const next: Board = {
          ...board,
          steps: [...p.steps, { id: a.id, dir: left ? -1 : 1 }],
          free: [...p.free, { ...at, next: null }],
        };
        if (outlet) next.free = snap(next, [p.steps.length], 0.01).free;
        commitFree(next, p.steps.length);
        fit();
        if (innerWidth <= 760) sidebar(false);
        return;
      }
      assembly.place(a);
      select(-1);
      if (innerWidth <= 760) sidebar(false);
      return;
    }
    if (a.measuredSpan && track.joined && a.l % 345)
      return say(
        t("Abra a pista para inserir uma peça de comprimento personalizado."),
      );
    if (a.group && a.l && track.joined) {
      pick(a);
      open("Substituir trecho");
      return;
    }
    if (track.joined && sel < 0 && (a.r || a.l))
      return say(
        t(
          "Selecione uma peça da pista para inserir depois dela ou limpe a pista.",
        ),
      );
    if (!a.r && !a.l) {
      showCollection();
      return;
    }
    insert(a, sel < 0 ? p.steps.length : sel + 1);
  }
  function backup() {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob([JSON.stringify(data)], { type: "application/json" }),
    );
    link.download = "carrera-biblioteca-e-pistas.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
  const exportButton = (
    <button className="example" onClick={backup}>
      <Download />
      {t("Exportar biblioteca e pistas (JSON)")}
    </button>
  );
  const quantity = (q: number, update: (v: number) => void) => (
    <span className="qty">
      <button disabled={!q} onClick={() => update(q - 1)}>
        <Minus />
      </button>
      <input
        aria-label={t("Quantidade")}
        type="number"
        min="0"
        max="9999"
        value={q}
        onChange={(e) =>
          update(
            Math.min(9999, Math.max(0, Math.floor(Number(e.target.value)))),
          )
        }
      />
      <button disabled={q >= 9999} onClick={() => update(q + 1)}>
        <Plus />
      </button>
    </span>
  );
  const report = (
    <>
      {parts
        .filter((a) => used[a.id])
        .map((a) => (
          <div className="row" key={a.id}>
            <span>
              {a.name}
              <small>
                #{a.id}{" "}
                {a.mount
                  ? "· #" + a.mount
                  : !a.l && !a.r
                    ? t(usageGroup(a))
                    : ""}
              </small>
            </span>
            <b>
              {used[a.id]} {t("usadas ·")} {stock[a.id] || 0} {t("disponíveis")}
            </b>
            <strong>
              {missing(a.id)} {t("faltam")}
            </strong>
          </div>
        ))}
    </>
  );
  const selected = p.steps[sel],
    current = track.pieces[sel]?.p;
  const specials = track.pieces.filter(
    (v) => (v.p.exit || v.p.fixed) && (!free || free.active?.ids.includes(v.i)),
  );
  const mounts = track.pieces
    .filter(
      (v) =>
        pending &&
        mountsOn(pending, v.p.id, steps[v.i].elevated || !!steps[v.i].heightMM),
    )
    .sort((a, b) => Number(b.i === sel) - Number(a.i === sel));
  const spans = pending
    ? track.pieces.filter((v) => replaceSpan(steps, v.i, pending) > 0)
    : [];
  const categories = ["Todas", ...new Set(parts.map((a) => a.category))];
  function demo() {
    expand(false);
    reset({
      ...data,
      active: data.projects.length,
      projects: [...data.projects, digitalDemo()],
    });
    if (innerWidth <= 760) sidebar(false);
  }
  const status = track.collisions.size
    ? t("Sobreposição")
    : free && free.sections.length > 1
      ? free.sections.length + " " + t("trechos")
      : track.closed
        ? t("Circuito fechado")
        : steps.length
          ? t("Pista aberta")
          : t("Pista vazia");
  const pivot =
    free && sel >= 0 && track.pieces[sel]
      ? midpoint(
          track.pieces[sel].at,
          track.pieces[sel].p,
          track.pieces[sel].dir,
        )
      : null;
  const focusIndex = free ? free.sections.indexOf(free.active) + 1 : 0;
  const running: Record<string, number> = {};
  const short = steps.map((step) => {
    let exceeds = false;
    for (const [id, n] of Object.entries(counts([step], p.line))) {
      running[id] = (running[id] || 0) + n;
      if (running[id] > (stock[id] || 0)) exceeds = true;
    }
    return exceeds;
  });
  const planning = modal === "Gerar pista" || modal === "Pista em 8";
  function planner(title: string) {
    if (expanded) backToTrack();
    assembly.cancel();
    open(title);
  }
  return (
    <>
      <header>
        <div className="brand">
          <img src={brandIcon} alt="" />
          TRACK<span>BUILDER</span>
        </div>
        <button className="line" onClick={() => open("Projetos")}>
          <span className="projectName">{p.name}</span>
          <ChevronDown />
          <small>Carrera {p.line}</small>
        </button>
        <div className="space" />{" "}
        <div className="save">
          <Save />
          {saved ? t("Salvo localmente") : t("Erro ao salvar")}
        </div>
        <button
          className="collection"
          aria-label={t("Minha coleção")}
          onClick={() => showCollection()}
        >
          <Boxes />
          <span>{t("Minha coleção")}</span>
          <b>{sum}</b>
        </button>
        <button
          className="primary"
          disabled={!parts.some((a) => a.r)}
          onClick={() => planner("Gerar pista")}
        >
          <Dices />
          {t("Gerar pista")}
        </button>
        <button title={t("Configurações")} onClick={() => open("Projetos")}>
          <MoreHorizontal />
        </button>
      </header>
      <main>
        {show && (
          <aside className={expanded ? "catalog" : undefined}>
            {expanded ? (
              <div className="catalogBar">
                <strong>
                  <Boxes /> {t("Minha coleção")} · {sum}
                </strong>
                <span>
                  {p.name} · {p.line}
                </span>
                <button className="primary" onClick={backToTrack}>
                  {t("Voltar à pista")}
                </button>
              </div>
            ) : (
              <div className="asideTitle">
                <Library /> {t("Biblioteca")}
                <button
                  title={t("Recolher biblioteca")}
                  onClick={() => sidebar(false)}
                >
                  <X />
                </button>
              </div>
            )}
            {expanded ? (
              <div className="partPane inventoryPane">
                <div className="collectionNav">
                  <nav>
                    {(
                      [
                        ["tracks", "Pistas"],
                        ["cars", "Carros"],
                        ["sets", "Conjuntos"],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        aria-pressed={collectionView === id}
                        onClick={() => navigateCollection(id)}
                      >
                        {t(label)}
                      </button>
                    ))}
                  </nav>
                  <div className="stockActions">
                    <button
                      className="addParts"
                      aria-pressed={loose}
                      onClick={() => navigateCollection("addParts")}
                    >
                      + {t("Peças")}
                    </button>
                    <button
                      className="addSets"
                      aria-pressed={collectionView === "addSets"}
                      onClick={() => navigateCollection("addSets")}
                    >
                      + {t("Conjuntos")}
                    </button>
                  </div>
                </div>
                <div
                  className="collectionBody"
                  key={data.active + collectionView}
                >
                  {collectionView === "sets" || collectionView === "addSets" ? (
                    <div className="packPane">
                      <BoxPanel
                        collectionOnly={collectionView === "sets"}
                        p={p}
                        edit={edit}
                        quantity={quantity}
                      />
                    </div>
                  ) : collectionView === "cars" ||
                    collectionView === "addCars" ? (
                    <div className="garage">
                      <div className="carActions">
                        <button
                          className="example"
                          onClick={() =>
                            navigateCollection(
                              collectionView === "cars" ? "addCars" : "cars",
                            )
                          }
                        >
                          {collectionView === "cars"
                            ? "+ " + t("Carros")
                            : t("Meus carros")}
                        </button>
                      </div>
                      {collectionView === "addCars" ? (
                        <>
                          <details>
                            <summary>{t("Cadastro manual")}</summary>
                            <form
                              className="carForm"
                              onSubmit={(e) => {
                                e.preventDefault();
                                const form = e.currentTarget;
                                const fields = new FormData(form);
                                const name = String(fields.get("model")).trim();
                                const code =
                                  String(fields.get("code")).trim() ||
                                  undefined;
                                const q = Number(fields.get("count"));
                                const existing = cars.find(
                                  (c) =>
                                    c.code === code &&
                                    c.name.toLowerCase() === name.toLowerCase(),
                                );
                                if (existing && existing.q + q > 9999)
                                  return say(
                                    t("Máximo de 9999 unidades por modelo."),
                                  );
                                edit({
                                  cars: existing
                                    ? cars.map((c) =>
                                        c === existing
                                          ? { ...c, q: c.q + q }
                                          : c,
                                      )
                                    : [{ name, code, q }, ...cars],
                                });
                                form.reset();
                              }}
                            >
                              <input
                                name="model"
                                aria-label={t("Modelo do carro")}
                                placeholder={t("Modelo do carro")}
                                maxLength={80}
                                required
                                pattern=".*\S.*"
                              />
                              <input
                                name="code"
                                aria-label={t("Código do carro")}
                                placeholder={t("Código (opcional)")}
                                maxLength={80}
                              />
                              <input
                                name="count"
                                aria-label={t("Quantidade de carros")}
                                type="number"
                                min={1}
                                max={9999}
                                required
                                defaultValue={1}
                              />
                              <button className="primary">
                                <Car />
                                {t("Adicionar carro")}
                              </button>
                            </form>
                          </details>
                          <CarCatalog p={p} edit={edit} quantity={quantity} />
                        </>
                      ) : (
                        <>
                          {!carCount && !cars.length && (
                            <p>
                              {t(
                                "Adicione carros pelo catálogo ou pelo cadastro manual.",
                              )}
                            </p>
                          )}
                          <div className="stockRows">
                            {included.size > 0 && (
                              <h4>{t("Carros das caixas")}</h4>
                            )}
                            {Array.from(included, ([code, q]) => {
                              const model = modelFor(p.line, code);
                              return (
                                <div className="stockItem" key={code}>
                                  {model ? <CarPhoto model={model} /> : <Car />}
                                  <span>
                                    {model?.name}
                                    <small>#{code}</small>
                                  </span>
                                  <b>× {q}</b>
                                </div>
                              );
                            })}
                            {!!cars.length && <h4>{t("Carros avulsos")}</h4>}
                            {cars.map((car, i) => {
                              const model = modelFor(p.line, car.code);
                              return (
                                <div className="stockItem" key={i}>
                                  {model ? (
                                    <CarPhoto key={model.code} model={model} />
                                  ) : (
                                    <div className="partImage">
                                      <Car />
                                    </div>
                                  )}
                                  <span>
                                    {car.name}
                                    {car.code && <small>#{car.code}</small>}
                                  </span>
                                  <div className="carControls">
                                    {quantity(car.q, (q) =>
                                      edit({
                                        cars: cars.map((c) =>
                                          c === car ? { ...c, q } : c,
                                        ),
                                      }),
                                    )}
                                    <button
                                      aria-label={t("Excluir") + " " + car.name}
                                      onClick={() =>
                                        edit({
                                          cars: cars.filter((c) => c !== car),
                                        })
                                      }
                                    >
                                      <X />
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </>
                      )}
                    </div>
                  ) : (
                    <>
                      {loose && (
                        <>
                          <p>
                            {t(
                              "Conte segmentos avulsos e módulos digitais completos. O kit Pit Lane inclui o adaptador. Não conte os componentes do kit novamente.",
                            )}{" "}
                            {ratio && t("Pista em escala") + " " + ratio + "."}{" "}
                            {t("Clique no código para consultar a fonte.")}
                          </p>
                        </>
                      )}
                      <label className="search">
                        <Search />
                        <input
                          placeholder={t("Buscar peça ou código")}
                          value={stockSearch}
                          onChange={(e) => setStockSearch(e.target.value)}
                        />
                      </label>
                      <select
                        className="useFilter"
                        aria-label={t("Tipo de uso")}
                        value={stockUse}
                        onChange={(e) => setStockUse(e.target.value)}
                      >
                        <option value="">{t("Todos os tipos de uso")}</option>
                        {useGroups.map((g) => (
                          <option key={g} value={g}>
                            {t(g)}
                          </option>
                        ))}
                      </select>
                      {!loose &&
                        !Object.values(stock).some(Boolean) &&
                        !p.extras.length && (
                          <p>
                            {t(
                              "Adicione peças avulsas ou caixas para começar.",
                            )}
                          </p>
                        )}
                      <div className="stockRows">
                        {visibleStock.map((a, index, list) => (
                          <div className="stockEntry" key={a.id}>
                            {(!index ||
                              list[index - 1].category !== a.category) && (
                              <h4>{t(a.category)}</h4>
                            )}
                            <div className="row stockItem">
                              <div className="partImage" aria-hidden="true">
                                {partImage(a)}
                              </div>
                              <span>
                                {a.name}
                                <small>
                                  {a.source ? (
                                    <a
                                      href={a.source}
                                      target="_blank"
                                      rel="noreferrer"
                                    >
                                      #{a.id}
                                    </a>
                                  ) : (
                                    "#" + a.id
                                  )}{" "}
                                  ·{" "}
                                  {a.l
                                    ? a.turn
                                      ? t("Reta + curva 1/60°")
                                      : a.l.toLocaleString(locale) + " mm"
                                    : a.r
                                      ? t("Raio médio") + " " + a.r + " mm"
                                      : a.mount
                                        ? t("Conectar a #") + a.mount
                                        : ""}
                                  <em
                                    className={
                                      "useBadge u" +
                                      useGroups.indexOf(usageGroup(a))
                                    }
                                  >
                                    {t(usageGroup(a))}
                                  </em>
                                  {loose &&
                                    (stock[a.id] || 0) >
                                      (p.stock[a.id] || 0) && (
                                      <small>
                                        {stock[a.id] - (p.stock[a.id] || 0)}{" "}
                                        {t("das caixas ·")} {stock[a.id]}{" "}
                                        {t("no total")}
                                      </small>
                                    )}
                                </small>
                              </span>
                              {loose ? (
                                quantity(p.stock[a.id] || 0, (q) =>
                                  edit({ stock: { ...p.stock, [a.id]: q } }),
                                )
                              ) : (
                                <b>× {stock[a.id]}</b>
                              )}
                            </div>
                          </div>
                        ))}
                        {p.line !== "Evolution" &&
                          p.stock["10102"] > 0 &&
                          visibleStock.some((a) => a.id === "10102") && (
                            <details className="duoConfirm">
                              <summary>
                                {t("Identificar o conjunto #10102")}
                              </summary>
                              <p>
                                {t(
                                  "Converta uma unidade avulsa apenas se for o kit Digital Duo, não a conexão analógica antiga. Confira o conteúdo físico.",
                                )}
                              </p>
                              <p>
                                2 × #10111 · #10112 · #10113 · #30360 ·{" "}
                                {t("Compensador de borda")}
                              </p>
                              <p>
                                {t(
                                  "Registre as ponteiras separadamente. A caixa ficará em Conjuntos.",
                                )}
                              </p>
                              <button
                                onClick={() => {
                                  const patch = unpackDigitalDuo(p);
                                  if (patch) {
                                    edit(patch);
                                    say(t("Conjunto Digital Duo adicionado."));
                                  }
                                }}
                              >
                                {t("Confirmar e converter uma unidade")}
                              </button>
                            </details>
                          )}
                        {(loose || p.extras.length > 0) && (
                          <h3>{t("Outras peças e acessórios")}</h3>
                        )}
                        {loose && (
                          <p>
                            {t(
                              "Cadastro manual para inventário, sem encaixe ou cálculo.",
                            )}
                          </p>
                        )}
                        {p.extras.map((a, i) => (
                          <div className="row" key={i}>
                            {a.name} #{a.id}
                            {quantity(a.q, (q) =>
                              edit({
                                extras: p.extras.map((x, j) =>
                                  i === j ? { ...x, q } : x,
                                ),
                              }),
                            )}
                            <button
                              onClick={() =>
                                edit({
                                  extras: p.extras.filter((_, j) => i !== j),
                                })
                              }
                            >
                              <X />
                            </button>
                          </div>
                        ))}
                        {loose && (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              const f = new FormData(e.currentTarget),
                                name = String(f.get("name")).trim(),
                                id = String(f.get("code")).trim();
                              if (name && id) {
                                edit({
                                  extras: [...p.extras, { name, id, q: 1 }],
                                });
                                e.currentTarget.reset();
                              }
                            }}
                          >
                            <input
                              required
                              name="name"
                              maxLength={80}
                              placeholder={t("Nome")}
                            />
                            <input
                              required
                              maxLength={80}
                              name="code"
                              placeholder={t("Código")}
                            />
                            <button className="primary">
                              {t("Adicionar")}
                            </button>
                          </form>
                        )}
                      </div>
                    </>
                  )}{" "}
                </div>
                <div className="stockTools">
                  <button onClick={() => open("Projetos")}>
                    Carrera {p.line} {t("· Trocar ou cadastrar linha")}{" "}
                    <ChevronDown />
                  </button>

                  {exportButton}
                </div>
              </div>
            ) : (
              <div className="partPane">
                <label className="search">
                  <Search />
                  <input
                    placeholder={t("Buscar peça ou código")}
                    value={search}
                    onChange={(e) => filter(e.target.value)}
                  />
                </label>
                <select
                  className="useFilter"
                  aria-label={t("Tipo de uso")}
                  value={useFilter}
                  onChange={(e) => {
                    chooseUse(e.target.value);
                    category("Todas");
                  }}
                >
                  <option value="">{t("Todos os tipos de uso")}</option>
                  {useGroups.map((g) => (
                    <option key={g} value={g}>
                      {t(g)}
                    </option>
                  ))}
                </select>
                <div className="tabs">
                  {categories.map((c) => (
                    <button
                      key={c}
                      className={cat === c ? "active" : ""}
                      onClick={() => category(c)}
                    >
                      {t(c)}
                    </button>
                  ))}
                </div>
                <label className="switch">
                  <input
                    type="checkbox"
                    checked={limit}
                    onChange={() => restrict(!limit)}
                  />
                  {t("Só minha coleção")}
                </label>
                <label className="switch">
                  <input
                    type="checkbox"
                    checked={onlyRemaining}
                    onChange={(event) => setOnlyRemaining(event.target.checked)}
                  />
                  {t("Só peças que sobraram")}
                </label>
                <div className="cards" key={cat + search + onlyRemaining}>
                  {visible.map((a) => {
                    const available = a.hairpin
                      ? hairpinAvailable(remaining)
                      : remaining(a.id);
                    const incomplete = a.hairpin
                      ? (limit || onlyRemaining) && !available
                      : onlyRemaining && available < unitsPerStep(a.id, p.line);
                    const chicane = a.fixed === "narrow";
                    return (
                      <button
                        className="card"
                        key={a.id}
                        disabled={incomplete}
                        draggable={
                          !incomplete &&
                          (!!free || !track.joined) &&
                          compatibleControl(a.id, p.legacy) &&
                          !!(a.l || a.r)
                        }
                        onDragStart={(e) => {
                          e.dataTransfer.setData("text/plain", a.id);
                          assembly.cancel();
                          hint(a);
                        }}
                        onDragEnd={() => {
                          hint(null);
                          assembly.cancel();
                        }}
                        onClick={() => {
                          if (expanded) backToTrack();
                          add(a);
                        }}
                        title={
                          a.hairpin
                            ? incomplete
                              ? t(
                                  "Faltam componentes para completar o Hairpin R1",
                                )
                              : t(
                                  "Inserir as 17 peças do Hairpin R1 · distâncias estimadas",
                                )
                            : incomplete && !chicane
                              ? t(
                                  "Estoque insuficiente. Desative “Só minha coleção”.",
                                )
                              : incomplete
                                ? t(
                                    "São necessárias duas metades para montar a chicane",
                                  )
                                : a.l || a.r
                                  ? t("Encaixar na sequência")
                                  : a.mount
                                    ? t("Conectar a #") + a.mount
                                    : siteTab(a.id)
                                      ? t("Instalação")
                                      : t(usageGroup(a))
                        }
                      >
                        {partImage(a)}
                        <b>
                          {a.hairpin
                            ? "Hairpin R1"
                            : chicane && !incomplete
                              ? t("Chicane completa")
                              : a.name}
                        </b>
                        <small>
                          #{a.id} {(a.banked || a.bridge) && "≈ "}
                          {a.units && a.units > 1 ? "× " + a.units : ""}
                          {a.id === "20603" && " · 2 + 2 + 2 ≈"}
                          {a.id === "30358" && "+ #30359"}
                          {a.hairpin
                            ? t("· 17 peças")
                            : chicane
                              ? incomplete
                                ? t("· falta 1 metade")
                                : t("· usa 2 metades")
                              : a.mount
                                ? "· #" + a.mount
                                : ""}
                          <em
                            className={
                              "useBadge u" + useGroups.indexOf(usageGroup(a))
                            }
                          >
                            {t(usageGroup(a))}
                          </em>
                        </small>
                        {a.hairpin ? (
                          <span className="remainingQty">
                            {available}{" "}
                            {available === 1 ? t("conjunto") : t("conjuntos")}
                          </span>
                        ) : onlyRemaining ? (
                          <span className="remainingQty">
                            {balanceLabel(available, chicane)}
                          </span>
                        ) : (
                          <span>{stock[a.id] || 0}</span>
                        )}
                      </button>
                    );
                  })}
                  {visibleExtras.map((a, i) => (
                    <button
                      className="card"
                      key={"extra-" + i}
                      onClick={() => showCollection()}
                    >
                      <Box style={{ height: 65 }} />
                      <b>{a.name}</b>
                      <small>
                        #{a.id} {t("· Estoque")}
                      </small>
                      <span className="remainingQty">{balanceLabel(a.q)}</span>
                    </button>
                  ))}
                  {!visible.length && !visibleExtras.length && (
                    <p>
                      {onlyRemaining && !usage.unused && usage.total
                        ? t("Todas as peças da coleção estão em uso.")
                        : t(
                            "Nenhuma peça disponível. Confira os filtros e a coleção.",
                          )}
                    </p>
                  )}
                </div>
                <div className="templates">
                  {parts.some((a) => a.r) && (
                    <button
                      className="example"
                      onClick={() => planner("Pista em 8")}
                    >
                      <Route /> {t("Pista em 8")}
                    </button>
                  )}
                  {p.line === "Digital 132" && (
                    <button className="example" onClick={demo}>
                      <Route />
                      {t("Abrir exemplo digital")}
                    </button>
                  )}
                </div>
                <button className="direction" onClick={() => turn(!left)}>
                  <ArrowLeftRight /> {t("Curvas para a")}{" "}
                  {left ? t("esquerda") : t("direita")}
                </button>
              </div>
            )}
          </aside>
        )}
        <section
          className={grid ? "grid" : undefined}
          style={{ backgroundPosition: pan[0] + "px " + pan[1] + "px" }}
        >
          <div className="toolStrip">
            <div className={"bar " + (free ? "freeBar" : "")}>
              {!show && (
                <button title={t("Biblioteca")} onClick={() => sidebar(true)}>
                  <Library />
                </button>
              )}
              <button
                className={"mode " + (free ? "enabled" : "")}
                title={t("Alternar modo de montagem")}
                onClick={switchMode}
              >
                {free ? <Move /> : <Link2 />}
                {free ? t("Livre") : t("Sequencial")}
                <ChevronDown />
              </button>

              <button
                title={t("Desfazer")}
                disabled={!past.length}
                aria-keyshortcuts="Control+Z Meta+Z"
                onClick={undoEdit}
              >
                <Undo2 />
              </button>
              <button
                title={t("Refazer")}
                disabled={!future.length}
                aria-keyshortcuts="Control+Y Control+Shift+Z Meta+Shift+Z Meta+Y"
                onClick={redoEdit}
              >
                <Redo2 />
              </button>
              <hr />
              <button
                hidden={!!free}
                style={free ? { display: "none" } : {}}
                title={t("Girar circuito 15°")}
                onClick={() => {
                  edit({ angle: (p.angle + 15) % 360 });
                  fit();
                }}
              >
                <RotateCw />
              </button>
              <button
                className={grid ? "on" : ""}
                title={t("Grade")}
                onClick={() => toggle(!grid)}
              >
                <Grid2x2 />
              </button>
              <button
                title={t("Instalação")}
                aria-label={t("Instalação")}
                onClick={() => workshop()}
              >
                <Wrench />
              </button>
              <button title={t("Limpar pista")} onClick={() => change([])}>
                <Trash2 />
              </button>
            </div>
          </div>
          <div className="board">
            <svg
              ref={canvas}
              className="canvas"
              viewBox={[
                cx - (W * unit) / 2,
                cy - (H * unit) / 2,
                W * unit,
                H * unit,
              ].join(" ")}
              onWheel={(e) =>
                scale(
                  Math.min(5, Math.max(0.3, zoom * (e.deltaY > 0 ? 0.9 : 1.1))),
                )
              }
              onPointerDown={(e) => {
                if (!e.isPrimary) return;
                if (!assembly.placing && !assembly.draft) {
                  const target = (e.target as Element).closest(
                    "[data-shoulder]",
                  );
                  const host = target?.closest("[data-index]");
                  if (target && host) {
                    e.stopPropagation();
                    const index = Number(host.getAttribute("data-index"));
                    const id = target.getAttribute("data-shoulder")!;
                    select(-1);
                    if (shoulder?.index !== index || shoulder.id !== id)
                      pickShoulder({ index, id });
                    return;
                  }
                }
                if (free && assembly.start(e, world(e), view)) return;
                drag.current = [e.clientX - pan[0], e.clientY - pan[1]];
                if (e.target === canvas.current) {
                  select(-1);
                  canvas.current!.setPointerCapture(e.pointerId);
                }
              }}
              onPointerMove={(e) => {
                if (!e.isPrimary) return;
                if (free && assembly.pointer(e, world(e), view)) return;
                if (drag.current && e.buttons)
                  move([
                    e.clientX - drag.current[0],
                    e.clientY - drag.current[1],
                  ]);
              }}
              onPointerUp={(e) => {
                if (free) assembly.pointer(e, world(e), view, true);
                drag.current = null;
              }}
              onPointerCancel={() => {
                assembly.cancel();
                drag.current = null;
              }}
              onDragStart={(e) => e.preventDefault()}
              onDragOver={(e) => {
                e.preventDefault();
                if (free && hover) {
                  e.dataTransfer.dropEffect = "copy";
                  assembly.draw(assembly.previewPart(hover, world(e), view));
                  return;
                }
                if (hover) {
                  const b = canvas.current!.getBoundingClientRect();
                  e.dataTransfer.dropEffect =
                    Math.hypot(
                      e.clientX - b.left - W / 2 - (track.end.x - cx) / unit,
                      e.clientY - b.top - H / 2 - (track.end.y - cy) / unit,
                    ) < 55
                      ? "copy"
                      : "none";
                }
              }}
              onDrop={(e) => {
                if (free && hover) {
                  e.preventDefault();
                  assembly.finish(assembly.previewPart(hover, world(e), view));
                  return;
                }
                e.preventDefault();
                const b = canvas.current!.getBoundingClientRect();
                if (
                  hover &&
                  Math.hypot(
                    e.clientX - b.left - W / 2 - (track.end.x - cx) / unit,
                    e.clientY - b.top - H / 2 - (track.end.y - cy) / unit,
                  ) < 55
                ) {
                  select(-1);
                  insert(hover, p.steps.length);
                }
              }}
            >
              {[...track.pieces]
                .sort(
                  (a, b) =>
                    Number(!!steps[a.i].elevated) -
                    Number(!!steps[b.i].elevated),
                )
                .map(({ p: a, at, i, dir, divert, attachments }) => {
                  return (
                    <g
                      key={i}
                      data-index={i}
                      transform={transform(at)}
                      style={{ cursor: free ? "grab" : "pointer" }}
                      onClick={(e) => {
                        e.stopPropagation();
                        if ((e.target as Element).closest("[data-shoulder]"))
                          return;
                        if (!free) select(sel === i ? -1 : i);
                      }}
                    >
                      <Rail
                        p={a}
                        {...{ w, gap, dir }}
                        flip={Math.cos(at.a) < 0}
                        guardrail={steps[i].guardrail}
                        fittings={rails.fittings[i]}
                        extensions={rails.extensions[i]}
                        selectedShoulder={
                          shoulder?.index === i ? shoulder.id : undefined
                        }
                        stripes={stripes[i]}
                        shoulderEnds={ends[i]}
                        elevated={steps[i].elevated}
                        divert={divert}
                        addons={attachments.map((id) =>
                          parts.find((x) => x.id === id)!,
                        )}
                        selected={
                          free && assembly.whole && sel >= 0
                            ? free.active?.ids.includes(i)
                            : sel === i
                        }
                        error={track.collisions.has(i)}
                        missing={short[i] || rails.short.has(i)}
                      />
                      <title>
                        {a.banked
                          ? t(
                              "Curvas inclinadas em projeção plana. Confira as retas de transição e os suportes antes da montagem.",
                            )
                          : a.hairpin
                            ? t("Hairpin R1 · 17 peças · medidas estimadas")
                            : a.name}{" "}
                        #{a.id}
                      </title>
                    </g>
                  );
                })}
              <SiteLayer scene={p.scene} steps={steps} track={track} />
              {steps.length > 0 && (
                <g transform={transform(track.start)} pointerEvents="none">
                  <Start w={w} />
                </g>
              )}
              {!free && hover && (
                <g opacity=".55" transform={transform(track.end)}>
                  <Rail
                    p={hover}
                    {...{ w, gap }}
                    dir={hover.turn ?? (left ? -1 : 1)}
                  />
                </g>
              )}
              {!free && (!track.joined || hover) && (
                <circle
                  cx={track.end.x}
                  cy={track.end.y}
                  r={unit * 8}
                  stroke="white"
                  strokeWidth={unit * 3}
                  fill="#e52434"
                />
              )}
              {free &&
                ports(assembly.current).map(({ at, i, out }) => (
                  <g
                    pointerEvents="none"
                    key={i + ":" + out}
                    transform={transform(at)}
                  >
                    <circle
                      r={unit * 7}
                      fill={out ? "#dd3445" : "#147cdc"}
                      stroke="white"
                      strokeWidth={2 * unit}
                    />
                    <path
                      d="M-2 -3L2 0 -2 3"
                      transform={"scale(" + unit + ")"}
                      fill="none"
                      stroke="#fff"
                      strokeWidth="1.6"
                    />
                  </g>
                ))}
              {free &&
                assembly.draft?.marks.map((at, i) => (
                  <circle
                    key={i}
                    cx={at.x}
                    cy={at.y}
                    r={unit * 10}
                    stroke="#00ab76"
                    fill="#56eab9"
                    strokeWidth={unit * 3}
                    pointerEvents="none"
                  />
                ))}
              {free && pivot && !assembly.draft && (
                <g
                  transform={
                    "translate(" +
                    pivot.x +
                    " " +
                    pivot.y +
                    ") scale(" +
                    unit +
                    ")"
                  }
                >
                  <path
                    d="M0 0V-50"
                    stroke="#2179ce"
                    strokeDasharray="4 3"
                    strokeWidth={2}
                    pointerEvents="none"
                  />
                  <g
                    data-index={sel}
                    data-turn=""
                    style={{ cursor: "crosshair" }}
                  >
                    <circle
                      cy={-54}
                      r="15"
                      fill="#1765bd"
                      stroke="white"
                      strokeWidth="2"
                    />
                    <RotateCw
                      x={-9}
                      y={-63}
                      color="white"
                      width={18}
                      height={18}
                    />
                    <title>{t("Arraste para girar livremente")}</title>
                  </g>
                </g>
              )}
            </svg>
            {free && (
              <div className="freeTools">
                {assembly.placing ? (
                  <button onClick={assembly.cancel}>
                    {assembly.placing.name} {t("· Toque para posicionar")} <X />
                  </button>
                ) : (
                  <>
                    <button
                      className={!assembly.whole ? "chosen" : ""}
                      onClick={() => assembly.group(false)}
                      title={t("Arrastar apenas uma peça")}
                    >
                      <MousePointer2 />
                      {t("Peça")}
                    </button>
                    <button
                      className={assembly.whole ? "chosen" : ""}
                      onClick={() => assembly.group(true)}
                      title={t("Mover todas as peças conectadas")}
                    >
                      <Move />
                      {t("Trecho")}
                    </button>
                    <button
                      className={assembly.magnet ? "chosen" : ""}
                      title={t("Ativar ou desativar encaixe automático")}
                      aria-pressed={assembly.magnet}
                      onClick={() => assembly.toggle(!assembly.magnet)}
                    >
                      <Magnet />
                      Snap
                    </button>
                  </>
                )}
              </div>
            )}
            {!steps.length && !assembly.placing && !hover && (
              <div className="empty">
                {parts.some((a) => a.r)
                  ? t("Escolha uma peça na biblioteca para começar.")
                  : t("Esta linha ainda não tem geometria cadastrada.")}
                <button
                  onClick={() =>
                    parts.some((a) => a.r) ? sidebar(true) : showCollection()
                  }
                >
                  {parts.some((a) => a.r)
                    ? t("Abrir biblioteca")
                    : t("Cadastrar peças")}
                </button>
              </div>
            )}
            {shoulder && (
              <div className={free ? "selected freeSelection" : "selected"}>
                #{shoulder.id}
                <button
                  title={t("Excluir peça")}
                  onClick={() => {
                    const { index, id } = shoulder;
                    const attachments = p.steps[index].attachments?.filter(
                      (a) => a !== id,
                    );
                    updateStep(index, { attachments });
                    select(-1);
                  }}
                >
                  <Trash2 /> {t("Remover")}
                </button>
                <button onClick={() => select(-1)}>
                  <X />
                </button>
              </div>
            )}
            {selected && (
              <div className={free ? "selected freeSelection" : "selected"}>
                {current?.exit === "four"
                  ? "#30350 + #30351"
                  : "#" + selected.id}{" "}
                {current?.exit === "four" ? (
                  <button
                    onClick={chooseLength}
                    disabled={!!assembly.draft || !!assembly.placing}
                  >
                    {t("4 trilhos")} · {m(current.l - 1380)}
                  </button>
                ) : (
                  <select
                    style={{ maxWidth: 125 }}
                    aria-label={t("4 trilhos")}
                    value=""
                    disabled={!!assembly.draft || !!assembly.placing}
                    onChange={(event) => {
                      if (event.target.value === "length")
                        return chooseLength();
                      if (event.target.value === "auto") return addExpansion();
                      const board = parallelSection(
                        {
                          ...p,
                          free:
                            p.free ??
                            fromSequence(p.line, p.steps, p.angle, p.profile),
                        },
                        sel,
                        event.target.value === "left" ? -1 : 1,
                      );
                      if (!board)
                        return say(
                          t(
                            "Sem peça paralela compatível neste lado. Verifique o raio e os guard rails.",
                          ),
                        );
                      commitFree(board, p.steps.length, true);
                    }}
                  >
                    <option value="" disabled>
                      {t("4 trilhos")}
                    </option>
                    {["Digital 132", "Digital 124"].includes(p.line) && (
                      <>
                        <option value="auto">
                          {t("Automático · 2 → 4 → 2")}
                        </option>
                        <option value="length">
                          {t("Comprimento e curvas…")}
                        </option>
                      </>
                    )}
                    <option value="left">{t("Adicionar à esquerda")}</option>
                    <option value="right">{t("Adicionar à direita")}</option>
                  </select>
                )}
                <select
                  disabled={current?.exit === "four"}
                  aria-label="Guard rail"
                  title={t("Guard rails e suportes")}
                  value={selected.guardrail ?? ""}
                  onChange={(event) => {
                    const guardrail = (event.target.value ||
                      undefined) as Step["guardrail"];
                    const candidate = p.steps.map((s, i) =>
                      i === sel ? { ...s, guardrail } : s,
                    );
                    if (guardrail && exceedsRails(candidate, p.free))
                      return say(
                        t("Faltam guard rails, suportes ou fixadores."),
                      );
                    edit({ steps: candidate });
                    select(sel);
                  }}
                >
                  <option value="">{t("Sem guard rail")}</option>
                  <option value="left">{t("Guard rail à esquerda")}</option>
                  <option value="right">{t("Guard rail à direita")}</option>
                  <option value="both">{t("Guard rail nos dois lados")}</option>
                </select>
                <button
                  disabled={selected.attachments?.includes("71590")}
                  aria-pressed={!!selected.elevated}
                  title={t("Passagem elevada · altura simbólica")}
                  onClick={() =>
                    updateStep(sel, { elevated: !selected.elevated })
                  }
                >
                  {selected.elevated ? t("Baixar") : t("Elevar")}
                </button>
                {free && p.free && (
                  <>
                    <button
                      title={t("Girar 15° à esquerda")}
                      onClick={() => assembly.rotate(-15, view)}
                    >
                      <RotateCcw />
                    </button>
                    <button
                      title={t("Girar 15° à direita")}
                      onClick={() => assembly.rotate(15, view)}
                    >
                      <RotateCw />
                    </button>
                    <button
                      title={t("Desconectar peça")}
                      disabled={
                        p.free[sel].next === null &&
                        !p.free.some((v) => v.next === sel)
                      }
                      onClick={() =>
                        commitFree({ ...p, free: split(p.free!, sel) }, sel)
                      }
                    >
                      <Unlink />
                      {t("Soltar")}
                    </button>
                    <button
                      title={t("Desconectar somente a saída")}
                      disabled={p.free[sel].next === null}
                      onClick={() =>
                        commitFree(
                          { ...p, free: split(p.free!, sel, true) },
                          sel,
                        )
                      }
                    >
                      {t("Dividir")}
                    </button>
                    {!free.active?.joined &&
                      free.active?.ids.at(-1) === sel &&
                      free.active.canClose && (
                        <button
                          onClick={() =>
                            commitFree(
                              {
                                ...p,
                                free: p.free!.map((n, i) =>
                                  i === sel
                                    ? { ...n, next: free.active.ids[0] }
                                    : n,
                                ),
                              },
                              sel,
                            )
                          }
                        >
                          {t("Fechar")}
                        </button>
                      )}
                  </>
                )}
                {current?.exit ? (
                  <button
                    className="routeButton"
                    onClick={() =>
                      updateStep(sel, { divert: !selected.divert })
                    }
                  >
                    {selected.divert
                      ? t("Usar direta")
                      : current.exit === "four"
                        ? t("Usar externas")
                        : current.exit === "pit"
                          ? t("Entrar nos boxes")
                          : t("Trocar trilho")}
                  </button>
                ) : free ? null : (
                  t("· Inserir depois")
                )}
                {selected.attachments?.length ? (
                  <button onClick={() => open("Acessórios conectados")}>
                    <Boxes />
                  </button>
                ) : null}
                {current?.fixed === "chicane" ||
                (current?.r && !current.turn) ||
                selected.attachments?.some(
                  (id) => parts.find((a) => a.id === id)?.tag === "STR",
                ) ? (
                  <button
                    title={t("Inverter curva ou lado da borda")}
                    onClick={() =>
                      change(
                        p.steps.map((s, i) =>
                          i === sel ? { ...s, dir: -s.dir } : s,
                        ),
                      )
                    }
                  >
                    <ArrowLeftRight />
                  </button>
                ) : null}
                <button
                  title={t("Excluir peça")}
                  onClick={() => {
                    const rest = p.steps.filter((_, i) => i !== sel);
                    if (p.free)
                      commitFree(
                        { ...p, steps: rest, free: remove(p.free, sel) },
                        -1,
                      );
                    else change(rest);
                  }}
                >
                  <Trash2 />
                </button>
                <button onClick={() => select(-1)}>
                  <X />
                </button>
              </div>
            )}
            {specials.length > 0 && (
              <button className="routes" onClick={() => open("Percursos")}>
                <Route />
                {t("Percursos")}
              </button>
            )}
            <div className="zoom">
              <button
                title={t("Reduzir")}
                onClick={() => scale(Math.max(0.3, zoom - 0.15))}
              >
                <Minus />
              </button>
              {Math.round(zoom * 100)}%
              <button
                title={t("Ampliar")}
                onClick={() => scale(Math.min(5, zoom + 0.15))}
              >
                <Plus />
              </button>
              <hr />
              <button title={t("Ajustar à tela")} onClick={fit}>
                <Maximize />
              </button>
            </div>
            {free && free.sections.length > 0 ? (
              <button className="sections" onClick={() => open("Trechos")}>
                {t("Trecho")} {focusIndex} {t("de")} {free.sections.length}{" "}
                <ChevronDown />
              </button>
            ) : (
              <div className="snap">
                <Magnet /> {t("Encaixe automático")}
              </div>
            )}
          </div>
          <footer>
            {[
              [
                track.lanes[0] ? t("Trilho 1 → 2") : t("Trilho 1"),
                (track.estimated[0] ? "≈ " : "") + m(track.one),
              ],
              [
                !track.lanes[1] ? t("Trilho 2 → 1") : t("Trilho 2"),
                (track.estimated[1] ? "≈ " : "") + m(track.two),
              ],
              [
                t("Diferença"),
                (track.estimated.some(Boolean) ? "≈ " : "") +
                  m(Math.abs(track.one - track.two)),
              ],
              [
                t("Dimensões"),
                (track.pieces.some(
                  (v) => v.p.hairpin || v.p.banked || v.p.bridge,
                )
                  ? "≈ "
                  : "") +
                  m(fullBounds.width) +
                  " × " +
                  m(fullBounds.height),
              ],
            ].map(([a, b]) => (
              <div key={a}>
                <small>{a}</small>
                <b>{b}</b>
              </div>
            ))}
            <button
              title={t("Peças utilizadas e sobras da coleção")}
              onClick={() => open("Peças utilizadas")}
            >
              <Layers />
              <span>
                {Object.values(used).reduce((a, b) => a + b, 0)} {t("peças")}
                {rails.mm > 0 && (
                  <span className="usagePercent">
                    {m(rails.mm)} · {rails.supports} {t("suportes")}
                  </span>
                )}
                {needed > 0 && (
                  <span className="usagePercent">
                    {narrow
                      ? t("Ponteiras #20598 / #20599")
                      : t("Ponteiras #20598")}{" "}
                    · {installed}/{needed}
                  </span>
                )}
                {usage.total > 0 && (
                  <span className="usagePercent">
                    {usagePercent(usage)} {t("da coleção")}
                  </span>
                )}
              </span>
              <strong>
                {absent} {t("faltam")}
              </strong>
            </button>
            <div
              className={
                "badge " + (track.closed && !conflicts.size ? "ok" : "")
              }
            >
              {track.closed && !conflicts.size ? (
                <CheckCircle2 />
              ) : (
                <TriangleAlert />
              )}
              {conflicts.size ? t("Sobreposição no cenário") : status}
            </div>
          </footer>
        </section>
      </main>
      {modal && (
        <div
          className={
            "overlay " +
            (planning
              ? "planning"
              : modal === "Instalação"
                ? "workOverlay"
                : "")
          }
          onClick={close}
        >
          <article key={modal} onClick={(e) => e.stopPropagation()}>
            <h2>
              {t(modal)}
              <button onClick={close}>
                <X />
              </button>
            </h2>
            {modal === "Instalação" && (
              <Workshop
                project={p}
                limited={limit}
                selected={sel}
                start={workTab}
                apply={(next) => {
                  edit(next);
                  close();
                  fit();
                }}
              />
            )}
            {modal === "4 trilhos · Retas e curvas" && (
              <form
                className="expansionLength"
                onSubmit={(e) => {
                  e.preventDefault();
                  addExpansion(rows);
                }}
              >
                <div className="row">
                  {t("Pares de retas #20509")}
                  <span className="qty">
                    <button
                      type="button"
                      aria-label={t("Diminuir")}
                      disabled={rows <= (bends.length ? 0 : 1)}
                      onClick={() => setRowInput(String(rows - 1))}
                    >
                      <Minus />
                    </button>
                    <input
                      aria-label={t("Pares de retas #20509")}
                      type="number"
                      inputMode="numeric"
                      required
                      min={bends.length ? 0 : 1}
                      max={123}
                      value={rowInput}
                      onChange={(e) => setRowInput(e.target.value)}
                    />
                    <button
                      type="button"
                      aria-label={t("Aumentar")}
                      disabled={rows >= 123}
                      onClick={() => setRowInput(String(rows + 1))}
                    >
                      <Plus />
                    </button>
                  </span>
                </div>
                <div className="bendTools">
                  <label>
                    {t("Raios")}
                    <select
                      value={pair}
                      onChange={(e) => setPair(Number(e.target.value))}
                    >
                      {fourPairs.map((_, i) => (
                        <option key={i} value={i}>
                          R{i + 1} / R{i + 2}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    {t("Após quantos pares?")}
                    <select
                      value={Math.min(after, validRows ? rows : 0)}
                      onChange={(e) => setAfter(Number(e.target.value))}
                    >
                      {Array.from(
                        { length: (validRows ? rows : 0) + 1 },
                        (_, i) => (
                          <option key={i} value={i}>
                            {i === 0 ? t("Antes das retas") : i}
                          </option>
                        ),
                      )}
                    </select>
                  </label>
                  {[-1, 1].map((dir) => (
                    <button
                      key={dir}
                      type="button"
                      disabled={
                        bends.length >= 24 ||
                        !Number.isInteger(rows) ||
                        rows < 0 ||
                        rows > 123
                      }
                      onClick={() =>
                        setBends(
                          [
                            ...centerBends,
                            { dir, pair, after: Math.min(after, rows) },
                          ].sort((a, b) => a.after - b.after),
                        )
                      }
                    >
                      {dir < 0 ? t("↶ Esquerda 30°") : t("Direita 30° ↷")}
                    </button>
                  ))}
                </div>
                {bends.length > 0 && (
                  <div className="bendList">
                    {centerBends.map((v, i) => (
                      <button
                        type="button"
                        key={i}
                        title={t("Remover curva")}
                        onClick={() =>
                          setBends(bends.filter((_, j) => j !== i))
                        }
                      >
                        {v.after} · {v.dir === 1 ? "↷" : "↶"} R{v.pair + 1}/R
                        {v.pair + 2} ×
                      </button>
                    ))}
                  </div>
                )}
                {previewFour ? (
                  <div aria-live="polite">
                    {bends.length > 0 && (
                      <svg
                        className="bendPreview"
                        viewBox={[
                          previewFour.left - 50,
                          previewFour.top - 50,
                          previewFour.width + 100,
                          previewFour.height + 100,
                        ].join(" ")}
                      >
                        <Rail
                          p={previewFour.pieces[0].p}
                          w={w}
                          gap={gap}
                          divert
                          error={!!previewFour.collisions.size}
                        />
                      </svg>
                    )}
                    {previewFour.collisions.size > 0 && (
                      <p role="alert">
                        {t("O trecho cruza a si mesmo. Ajuste as curvas.")}
                      </p>
                    )}
                    <div className="row">
                      {bends.length
                        ? t("Eixo central com 4 trilhos")
                        : t("Trecho com 4 trilhos")}
                      <b>{m(previewFour.pieces[0].p.l - 1380)}</b>
                    </div>
                    <div className="row">
                      {t("Total com as transições")}
                      <b>{m(previewFour.pieces[0].p.l)}</b>
                    </div>
                    <div className="row">
                      #30350 + #30351
                      <b>
                        {Object.entries(counts([draftStep], p.line))
                          .filter(([id]) => id.startsWith("205"))
                          .map(([id, n]) => n + " × #" + id)
                          .join(" · ")}
                      </b>
                    </div>
                  </div>
                ) : (
                  <p>
                    {t("Adicione uma curva ou use de 1 a 123 pares de retas.")}
                  </p>
                )}
                <p>
                  {bends.length
                    ? t(
                        "Combine curvas de 30°. A posição 0 fica antes das retas. Toque em uma curva da lista para removê-la.",
                      )
                    : t(
                        "Em circuitos fechados, o ajuste usa ou devolve retas vizinhas para manter o fechamento.",
                      )}
                </p>
                <button
                  className="primary"
                  disabled={!previewFour || !!previewFour.collisions.size}
                >
                  {t("Aplicar comprimento")}
                </button>
              </form>
            )}
            {modal === "Substituir trecho" && pending && (
              <>
                {pending.edge && (
                  <p>
                    {t("Borda com largura nominal de 10 cm.")}{" "}
                    {pending.tag === "STR"
                      ? t(
                          "Selecione a reta e use a inversão para trocar de lado.",
                        )
                      : ""}
                  </p>
                )}
                <p>
                  {pending.fixed === "narrow"
                    ? t("Chicane completa (2 metades)")
                    : pending.name}{" "}
                  · #{pending.id}
                  {t(". Selecione o início de")}{" "}
                  {pending.turn
                    ? t("uma reta padrão seguida de uma curva 1/60°") +
                      " " +
                      (pending.turn === 1 ? t("à direita") : t("à esquerda"))
                    : pending.l / 345 + " " + t("reta(s) padrão")}
                  {t(". A pista mantém o formato.")}
                </p>
                {spans.map((v) => (
                  <button
                    key={v.i}
                    className="row"
                    onClick={() =>
                      insert(pending, v.i, replaceSpan(steps, v.i, pending))
                    }
                  >
                    {t("Posição")} {v.i + 1}{" "}
                    {v.i === sel ? t("· selecionada") : ""}
                    <span>{t("Substituir")}</span>
                  </button>
                ))}
                {!spans.length && (
                  <p>
                    {t(
                      "Nenhum trecho compatível. Remova uma peça para abrir o circuito ou comece uma nova pista.",
                    )}
                  </p>
                )}
              </>
            )}
            {modal === "Conectar acessório" && pending && (
              <>
                {pending.edge && (
                  <p>
                    {t("Borda com largura nominal de 10 cm.")}{" "}
                    {pending.tag === "STR"
                      ? t(
                          "Selecione a reta e use a inversão para trocar de lado.",
                        )
                      : ""}
                  </p>
                )}
                <p>
                  {pending.name} · #{pending.id}
                  {t(". Selecione o módulo #")}
                  {[pending.mount, ...(pending.otherMounts ?? [])].join(
                    " / #",
                  )}{" "}
                  {t("para conectar ou remover.")}
                </p>
                {pending.id === "26715" && (
                  <p role="alert">
                    {t(
                      "A ficha #20518 indica #26715, mas a ficha do transformador cita #20515. Confirme a versão com a Carrera antes de ligar.",
                    )}
                  </p>
                )}
                {(pending.id === "ajuste-30021" ||
                  pending.id === "borda-10109") && (
                  <p>
                    {t(
                      "O compensador é contabilizado na Adapter Unit. O contorno lateral é esquemático.",
                    )}
                  </p>
                )}
                {pending.id === "30342" && (
                  <p>
                    {t(
                      "Use uma reta padrão antes da central. O contador acrescenta 345 mm.",
                    )}
                  </p>
                )}
                {pitExtensionCount([pending.id]) > 0 && (
                  <p>
                    {t(
                      "A extensão usa também uma reta #20509 e aumenta o comprimento em 345 mm. Reajuste o lado oposto para fechar a pista.",
                    )}
                  </p>
                )}
                {!mounts.length && (
                  <p>
                    {t("Primeiro insira")}{" "}
                    {parts.find((a) => a.id === pending.mount)?.name}{" "}
                    {t("na pista.")}
                  </p>
                )}
                {mounts.map((v) => (
                  <button
                    key={v.i}
                    className="row"
                    onClick={() => {
                      const other = alternativeAccessory(pending.id);
                      if (other && v.attachments.includes(other))
                        return say(
                          t("Remova primeiro o acessório alternativo.") +
                            " #" +
                            other,
                        );
                      return updateStep(v.i, {
                        attachments: v.attachments.includes(pending.id)
                          ? v.attachments.filter((id) => id !== pending.id)
                          : [...v.attachments, pending.id],
                      });
                    }}
                  >
                    {v.p.name} {t("· posição")} {v.i + 1}{" "}
                    {sel === v.i ? t("· selecionada") : ""}
                    <span>
                      {v.attachments.includes(pending.id)
                        ? t("Remover")
                        : t("Conectar")}
                    </span>
                  </button>
                ))}
              </>
            )}
            {modal === "Acessórios conectados" &&
              selected?.attachments?.map((id) => (
                <button
                  className="row"
                  key={id}
                  onClick={() =>
                    updateStep(sel, {
                      attachments: selected.attachments?.filter(
                        (k) => k !== id,
                      ),
                    })
                  }
                >
                  {parts.find((a) => a.id === id)?.name} · #{id}
                  <Trash2 />
                </button>
              ))}
            {modal === "Percursos" && (
              <>
                <p>
                  {t(
                    "O trilho 1 começa à esquerda no sentido das setas. Dourado indica desvio disponível e verde indica desvio ativado. A troca só afeta quem chega pelo lado compatível.",
                  )}
                </p>
                {p.line === "Evolution" &&
                  specials.filter((v) => v.p.fixed === "cross").length % 2 ===
                    1 && (
                    <p role="alert">
                      {t(
                        "Na pista analógica, use cruzamentos #20517 em pares para manter os controles independentes.",
                      )}
                    </p>
                  )}
                {specials.map((v) =>
                  v.p.fixed ? (
                    <div className="row" key={v.i}>
                      <span>
                        {v.i + 1}. #{v.p.id}
                        <small>
                          {v.p.fixed === "cross"
                            ? t("Cruzamento fixo · troca os dois trilhos")
                            : t("Chicane completa · mantém os trilhos")}
                        </small>
                      </span>
                    </div>
                  ) : (
                    <button
                      className="row"
                      key={v.i}
                      onClick={() => updateStep(v.i, { divert: !v.divert })}
                    >
                      <span>
                        {v.i + 1}. {v.p.name}
                        <small>
                          #{v.p.id} ·{" "}
                          {v.p.exit === "four"
                            ? t("2 → 4 → 2 · externas")
                            : v.p.exit === "pit"
                              ? t("Esquerda → boxes → esquerda")
                              : v.p.exit === "both"
                                ? t("Inverte os dois trilhos")
                                : v.p.exit === "right"
                                  ? t("Esquerda → direita")
                                  : t("Direita → esquerda")}
                        </small>
                      </span>
                      <b>{v.divert ? t("Desvio ativo") : t("Direta")}</b>
                    </button>
                  ),
                )}
                {free && (
                  <h3>
                    {t("Trecho")} {focusIndex}
                  </h3>
                )}
                {[track.one, track.two].map((d, i) => (
                  <p key={i}>
                    {t("Trilho")} {i + 1} → {track.lanes[i] + 1} ·{" "}
                    {track.estimated[i] ? "≈ " : ""}
                    {m(d)}
                    {(free?.active?.closed ?? track.closed) &&
                      track.lanes[i] !== i &&
                      (track.lanes[1 - i] === i
                        ? " " +
                          t("· retorno em duas voltas ≈") +
                          " " +
                          m(track.one + track.two)
                        : " " + t("· sem retorno com estas escolhas"))}
                  </p>
                ))}
                <p>
                  {t(
                    "Desvios, cruzamentos e chicanes usam curvas suaves estimadas. As medidas exatas das ranhuras não estão disponíveis. As voltas consideram as mesmas escolhas a cada passagem.",
                  )}
                </p>
              </>
            )}
            {free &&
              (modal === "Trechos" || modal === "Voltar ao sequencial") && (
                <>
                  <p>
                    {modal === "Trechos"
                      ? t(
                          "O rodapé mostra as distâncias do trecho selecionado. As dimensões incluem toda a montagem. Azul indica entrada e vermelho indica saída.",
                        )
                      : t(
                          "Há trechos separados. Escolha um para criar uma cópia sequencial. A montagem livre original será preservada.",
                        )}
                  </p>
                  {free.sections.map((section, i) => (
                    <button
                      key={i}
                      className="row"
                      onClick={() => {
                        const first = section.ids[0];
                        if (modal === "Trechos") {
                          select(first);
                          close();
                          fit();
                        } else
                          reset({
                            ...data,
                            active: data.projects.length,
                            projects: [
                              ...data.projects,
                              {
                                ...p,
                                name:
                                  p.name.slice(0, 60) +
                                  " " +
                                  t("· Trecho") +
                                  " " +
                                  (i + 1),
                                free: undefined,
                                angle: (p.free![first].a / rad) % 360,
                                steps: section.ids.map((k) => p.steps[k]),
                              },
                            ],
                          });
                      }}
                    >
                      <span>
                        {t("Trecho")} {i + 1} · {section.ids.length}{" "}
                        {t("peças")}
                        <small>
                          {section.closed
                            ? t("Fechado")
                            : section.joined
                              ? t("Sobreposição")
                              : t("Aberto")}
                        </small>
                      </span>
                      <b>
                        {section.estimated[0] ? "≈" : ""}
                        {m(section.one)} / {section.estimated[1] ? "≈" : ""}
                        {m(section.two)}
                      </b>
                    </button>
                  ))}
                </>
              )}
            {modal === "Projetos" && (
              <>
                <button onClick={() => workshop()}>
                  <Wrench />
                  {t("Instalação")}
                </button>
                <section className="settings">
                  <strong>{t("Configurações")}</strong>
                  <label>
                    {t("Idioma")}
                    <select
                      aria-label={t("Idioma")}
                      value={language}
                      onChange={(e) => {
                        const next =
                          e.target.value === "pt-BR" ? "pt-BR" : "en";
                        const saved = changeLanguage(next);
                        setLanguage(next);
                        say(
                          saved
                            ? ""
                            : t("Preferência não salva neste navegador."),
                        );
                      }}
                    >
                      <option value="en" lang="en">
                        English
                      </option>
                      <option value="pt-BR" lang="pt-BR">
                        Português (Brasil)
                      </option>
                    </select>
                  </label>
                </section>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const name = String(
                      new FormData(e.currentTarget).get("name"),
                    ).trim();
                    if (name) {
                      edit({ name });
                      close();
                    }
                  }}
                >
                  <input
                    name="name"
                    required
                    maxLength={80}
                    defaultValue={p.name}
                  />
                  <button>{t("Renomear")}</button>
                </form>
                {data.projects.map((q, i) => (
                  <button
                    key={i}
                    className="row"
                    onClick={() => reset({ ...data, active: i })}
                  >
                    {q.name} · {q.line}
                    {i === data.active && pendingModules.length > 0 && (
                      <small>
                        {t("Falta encaixar")}{" "}
                        {pendingModules.map((id) => "#" + id).join(", ")}
                      </small>
                    )}
                    {i === data.active && <CheckCircle2 />}
                  </button>
                ))}
                <h3>{t("Nova coleção e pista")}</h3>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget),
                      line = String(f.get("line")).trim();
                    if (lines.includes(line))
                      reset({
                        ...data,
                        active: data.projects.length,
                        projects: [
                          ...data.projects,
                          empty(
                            line,
                            t("Circuito") +
                              " " +
                              String(data.projects.length + 1).padStart(2, "0"),
                          ),
                        ],
                      });
                  }}
                >
                  <select
                    name="line"
                    aria-label={t("Linha Carrera")}
                    defaultValue={lines.includes(p.line) ? p.line : lines[0]}
                  >
                    {lines.map((l) => (
                      <option key={l}>{l}</option>
                    ))}
                  </select>
                  <button className="primary">{t("Criar")}</button>
                </form>
                <button
                  onClick={() =>
                    reset({
                      ...data,
                      active: data.projects.length,
                      projects: [
                        ...data.projects,
                        {
                          ...p,
                          name: t("Novo circuito"),
                          scene: undefined,
                          bindings: undefined,
                          steps: [],
                          free: p.free ? [] : undefined,
                          angle: 0,
                        },
                      ],
                    })
                  }
                >
                  <Plus />
                  {t("Nova pista com cópia do estoque")}
                </button>
                <p>
                  {t(
                    "Os dados ficam neste navegador. Um único arquivo reúne todas as pistas, peças avulsas, carros, caixas e sets de cada projeto. Importar substitui todas as coleções e pistas.",
                  )}
                </p>
                {exportButton}
                <label className="upload">
                  <ArrowUpFromLine />
                  {t("Importar backup")}
                  <input
                    hidden
                    type="file"
                    accept=".json"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (f)
                        try {
                          const d = schema.parse(JSON.parse(await f.text()));
                          if (
                            confirm(
                              t(
                                "Substituir todas as coleções e pistas pelo backup?",
                              ),
                            )
                          )
                            reset(upgradeSaved(d));
                        } catch {
                          say(
                            t("Backup inválido. Nenhum projeto foi alterado."),
                          );
                        }
                    }}
                  />
                </label>
              </>
            )}
            {modal === "Peças utilizadas" && (
              <>
                {rails.mm > 0 && (
                  <section className="railReport">
                    <b>{t("Guard rails e suportes")}</b>
                    <table>
                      <thead>
                        <tr>
                          <th></th>
                          <th>{t("Necessário")}</th>
                          <th>{t("Na coleção")}</th>
                          <th>{t("Faltam")}</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <th>Guard rail</th>
                          <td>{m(rails.mm)}</td>
                          <td>{rails.supported ? m(rails.available) : "—"}</td>
                          <td>{rails.supported ? m(rails.missingMM) : "—"}</td>
                        </tr>
                        <tr>
                          <th>{t("Suportes")}</th>
                          <td>{rails.supports}</td>
                          <td>{rails.supported ? rails.holders : "—"}</td>
                          <td>
                            {rails.supported ? rails.missingSupports : "—"}
                          </td>
                        </tr>
                        {rails.supported &&
                          [rails.caps, rails.joins].map((item, i) => (
                            <tr key={i}>
                              <th>{i ? t("Conectores") : t("Ponteiras")}</th>
                              <td>{item.needed}</td>
                              <td>{item.available}</td>
                              <td>{item.needed - item.installed}</td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                    {rails.supported && (
                      <small>
                        {t(
                          "Verde indica suportes, vermelho indica ponteiras e azul indica emendas. Cada kit #85220 inclui 12 ponteiras e 6 conectores.",
                        )}{" "}
                      </small>
                    )}
                    <small>
                      {t(
                        "Estimativa de 8 suportes por metro, mínimo de 2 por trecho e lado. Sem margem para cortes.",
                      )}{" "}
                      {rails.supported
                        ? t(
                            "Cada kit #85220 inclui 3 m e 24 suportes. Cada rolo #85509 tem 20 m. Suportes avulsos #85219.",
                          )
                        : t(
                            "Estoque de guard rails não verificado para esta linha.",
                          )}
                    </small>
                  </section>
                )}
                <CollectionUsage usage={usage} parts={parts} />
                <p>
                  {status}{" "}
                  {t(
                    "· Pontos amarelos indicam peças faltantes. Medidas nominais aproximadas",
                  )}
                  {!track.closed ? " " + t("do trecho montado") : ""}.
                </p>
                {report}
              </>
            )}
            {planning && (
              <Planner
                project={p}
                limited={limit}
                bridge={modal === "Pista em 8"}
                apply={({ steps, angle }, limited) => {
                  edit({
                    steps: steps as Project["steps"],
                    angle,
                    free: p.free
                      ? fromSequence(p.line, steps, angle, p.profile)
                      : undefined,
                  });
                  restrict(limited);
                  close();
                  fit();
                  if (innerWidth <= 760) sidebar(false);
                }}
              />
            )}
          </article>
        </div>
      )}
      {msg && <div className="toast">{msg}</div>}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
