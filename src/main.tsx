import { useAssembly } from "./useAssembly";
import {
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
import { inventory, boxedCars, collectionUsage } from "./boxes";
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
  PenLine,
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
  measured,
  schema,
  type Project,
  type Data,
} from "./data";
import "./style.css";
const key = "trackbuilder.v1";
const m = (n: number) =>
  (n / 1000).toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }) + " m";
function read() {
  try {
    return upgradeSaved(
      schema.parse(JSON.parse(localStorage.getItem(key) || "null")),
    );
  } catch {
    return initial;
  }
}
function App() {
  const [data, set] = useState<Data>(read),
    [modal, open] = useState(""),
    [msg, say] = useState(""),
    [saved, save] = useState(true);
  const [past, undo] = useState<Project[]>([]),
    [future, redo] = useState<Project[]>([]);
  const [sel, select] = useState(-1),
    [grid, toggle] = useState(true),
    [limit, restrict] = useState(false),
    [onlyRemaining, setOnlyRemaining] = useState(false),
    [left, turn] = useState(false);
  const [search, filter] = useState(""),
    [cat, category] = useState("Todas"),
    [show, sidebar] = useState(innerWidth > 760);
  const [zoom, scale] = useState(1),
    [pan, move] = useState([0, 0]),
    [size, resize] = useState([900, 600]);

  const [custom, setCustom] = useState(false);
  const [pending, pick] = useState<Part | null>(null);
  const [hover, hint] = useState<Part | null>(null);
  const canvas = useRef<SVGSVGElement>(null),
    drag = useRef<number[] | null>(null);
  const p = data.projects[data.active],
    { parts, w, gap, scale: ratio } = family(p.line, p.profile);
  const stock = inventory(p);
  const kit = equipment(parts, stock);
  const pendingModules = kit.required.filter(
    (id) => p.steps.length && !p.steps.some((s) => s.id === id),
  );
  useEffect(() => {
    if (pendingModules.length)
      say(
        "Sem espaço para " +
          pendingModules
            .map((id) => parts.find((a) => a.id === id)?.name)
            .join(" e ") +
          ". Reserve uma reta padrão livre por módulo.",
      );
  }, [data.active, pendingModules.join(",")]);
  const assembly = useAssembly(p, sel, select, left, commitFree);
  const free = assembly.track;
  const steps = free ? assembly.current.steps : p.steps,
    track = free ?? layout(p.line, steps, p.angle, p.profile),
    used = counts(steps);
  const usage = collectionUsage(stock, used, p.extras);
  const missing = (id: string) =>
    Math.max(0, (used[id] || 0) - (stock[id] || 0));
  const absent = Object.keys(used).reduce((a, id) => a + missing(id), 0);
  const cars = p.cars ?? [];
  const included = boxedCars(p);
  const carCount =
    cars.reduce((total, car) => total + car.q, 0) +
    Array.from(included.values()).reduce((a, b) => a + b, 0);
  const sum =
    carCount +
    Object.values(stock).reduce((a, b) => a + b, 0) +
    p.extras.reduce((a, b) => a + b.q, 0);
  const remaining = (id: string) =>
    Math.max(0, (stock[id] ?? 0) - (used[id] ?? 0));
  const balanceLabel = (q: number, halves = false) => {
    if (halves) return q === 1 ? "1 metade" : q + " metades";
    return q === 1 ? "1 disponível" : q + " disponíveis";
  };
  const matchesSearch = (name: string, id: string) =>
    (name + " 200" + id).toLowerCase().includes(search.trim().toLowerCase());
  const visible = parts.filter(
    (a) =>
      (cat === "Todas" || cat === a.category) &&
      (onlyRemaining
        ? (a.hairpin ? hairpinAvailable(remaining) : remaining(a.id)) > 0
        : !limit || stock[a.id]) &&
      matchesSearch(a.name, a.id),
  );
  const visibleExtras =
    onlyRemaining && (cat === "Todas" || cat === "Inventário")
      ? p.extras.filter((a) => a.q > 0 && matchesSearch(a.name, a.id))
      : [];
  const [W, H] = size;
  const base =
    free && assembly.frame
      ? assembly.frame
      : {
          x: (track.left + track.right) / 2,
          y: (track.top + track.bottom) / 2,
          unit: Math.max(
            (track.width + w * 1.8) / W,
            (track.height + w * 1.8) / H,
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
    setCustom(false);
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
        close();
        select(-1);
      }
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, []);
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
    const n = s.filter((v) => v.id === "30352").length;
    if (n > 1 || (!n && p.steps.some((v) => v.id === "30352"))) {
      say("Mantenha uma única Control Unit #30352 na pista.");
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
  function commitFree(b: Board, index: number) {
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
    if (b.steps.length > 250) return say("Limite de 250 peças por pista.");
    const before = counts(p.steps);
    if (
      limit &&
      Object.entries(counts(b.steps)).some(
        ([id, q]) => q > Math.max(before[id] || 0, stock[id] || 0),
      )
    )
      return say("Estoque insuficiente. Desative “Só minha coleção”.");
    if (!validBoard(b))
      return say("Encaixe inválido. A montagem foi preservada.");
    edit({ steps: b.steps as Project["steps"], free: b.free });
    select(index);
    close();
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
          !!v.attachments?.includes("30341") !==
            !!p.steps[i].attachments?.includes("30341")
        )
          nodes = nodes.map((n, k) => (k === i ? { ...n, next: null } : n));
      });
      return commitFree({ ...p, steps: s, free: nodes }, sel);
    }
    const prepared = prepare(s);
    if (!prepared) return;
    s = prepared;
    if (s.length > 250) return say("Limite de 250 peças por pista.");
    if (
      limit &&
      Object.entries(counts(s)).some(
        ([id, q]) => q > Math.max(used[id] || 0, stock[id] || 0),
      )
    )
      return say("Estoque insuficiente. Desative “Só minha coleção”.");
    edit({
      steps: s as Project["steps"],
      angle,
      free: p.free ? fromSequence(p.line, s, angle, p.profile) : undefined,
    });
    close();
    fit();
  }
  function updateStep(index: number, patch: Partial<Step>) {
    change(p.steps.map((s, i) => (i === index ? { ...s, ...patch } : s)));
  }
  function insert(a: Part, index: number, remove = 0) {
    const s: Step[] = [...p.steps];
    s.splice(index, remove, {
      id: a.id,
      dir: a.turn ?? (a.r && left ? -1 : 1),
    });
    change(s);
    if (innerWidth <= 760) sidebar(false);
  }
  function add(a: Part) {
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
    if (a.group && a.l && track.joined) {
      pick(a);
      open("Substituir trecho");
      return;
    }
    if (track.joined && sel < 0 && (a.r || a.l))
      return say(
        "Selecione uma peça da pista para inserir depois dela ou limpe a pista.",
      );
    if (!a.r && !a.l) {
      open("Minha coleção");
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
      Exportar biblioteca e pistas (JSON)
    </button>
  );
  const quantity = (q: number, update: (v: number) => void) => (
    <span className="qty">
      <button disabled={!q} onClick={() => update(q - 1)}>
        <Minus />
      </button>
      <input
        aria-label="Quantidade"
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
                {a.mount ? "· #" + a.mount : !a.l && !a.r ? "· Estoque" : ""}
              </small>
            </span>
            <b>
              {used[a.id]} usadas · {stock[a.id] || 0} disponíveis
            </b>
            <strong>{missing(a.id)} faltam</strong>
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
    .filter((v) => v.p.id === pending?.mount)
    .sort((a, b) => Number(b.i === sel) - Number(a.i === sel));
  const spans = pending
    ? track.pieces.filter((v) => replaceSpan(steps, v.i, pending) > 0)
    : [];
  const categories = ["Todas", ...new Set(parts.map((a) => a.category))];
  function demo() {
    reset({
      ...data,
      active: data.projects.length,
      projects: [...data.projects, digitalDemo()],
    });
    if (innerWidth <= 760) sidebar(false);
  }
  const status = track.collisions.size
    ? "Sobreposição"
    : free && free.sections.length > 1
      ? free.sections.length + " trechos"
      : track.closed
        ? "Circuito fechado"
        : steps.length
          ? "Pista aberta"
          : "Pista vazia";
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
    for (const [id, n] of Object.entries(counts([step]))) {
      running[id] = (running[id] || 0) + n;
      if (running[id] > (stock[id] || 0)) exceeds = true;
    }
    return exceeds;
  });
  const planning = modal === "Gerar pista" || modal === "Pista em 8";
  function planner(title: string) {
    assembly.cancel();
    open(title);
  }
  return (
    <>
      <header>
        <div className="brand">
          <i />
          TRACK<span>BUILDER</span>
        </div>
        <button className="line" onClick={() => open("Projetos")}>
          <span>Carrera</span> {p.line}
          <ChevronDown />
        </button>
        <div className="space" />
        <button
          className="collection"
          aria-label="Minha coleção"
          onClick={() => open("Minha coleção")}
        >
          <Boxes />
          <span>Minha coleção</span>
          <b>{sum}</b>
        </button>
        <button
          className="primary"
          disabled={!parts.some((a) => a.r)}
          onClick={() => planner("Gerar pista")}
        >
          <Dices />
          Gerar pista
        </button>
        <button title="Projetos e backup" onClick={() => open("Projetos")}>
          <MoreHorizontal />
        </button>
      </header>
      <main>
        {show && (
          <aside>
            <div className="asideTitle">
              <Library /> Biblioteca
              <button
                title="Recolher biblioteca"
                onClick={() => sidebar(false)}
              >
                <X />
              </button>
            </div>
            <button className="example" onClick={() => open("Caixas e sets")}>
              Caixas e sets
            </button>
            <label className="search">
              <Search />
              <input
                placeholder="Buscar peça ou código"
                value={search}
                onChange={(e) => filter(e.target.value)}
              />
            </label>
            <div className="tabs">
              {categories.map((c) => (
                <button
                  key={c}
                  className={cat === c ? "active" : ""}
                  onClick={() => category(c)}
                >
                  {c}
                </button>
              ))}
            </div>
            <label className="switch">
              <input
                type="checkbox"
                checked={limit}
                onChange={() => restrict(!limit)}
              />
              Só minha coleção
            </label>
            <label className="switch">
              <input
                type="checkbox"
                checked={onlyRemaining}
                onChange={(event) => setOnlyRemaining(event.target.checked)}
              />
              Só peças que sobraram
            </label>
            <div className="cards" key={cat + search + onlyRemaining}>
              {visible.map((a) => {
                const available = a.hairpin
                  ? hairpinAvailable(remaining)
                  : remaining(a.id);
                const incomplete = a.hairpin
                  ? (limit || onlyRemaining) && !available
                  : onlyRemaining && available < unitsPerStep(a.id);
                const chicane = a.fixed === "narrow";
                return (
                  <button
                    className="card"
                    key={a.id}
                    disabled={incomplete}
                    draggable={
                      !incomplete && (!!free || !track.joined) && !!(a.l || a.r)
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
                    onClick={() => add(a)}
                    title={
                      a.hairpin
                        ? incomplete
                          ? "Faltam componentes para completar o Hairpin R1"
                          : "Inserir as 17 peças do Hairpin R1 · distâncias estimadas"
                        : incomplete
                          ? "São necessárias duas metades para montar a chicane"
                          : a.l || a.r
                            ? "Encaixar na sequência"
                            : a.mount
                              ? "Conectar a #" + a.mount
                              : "Somente inventário"
                    }
                  >
                    {a.l || a.r ? (
                      <Thumb {...{ p: a, w, gap }} />
                    ) : a.mount ? (
                      <div className="device">
                        {a.edge || a.group === "Boxes" ? (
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
                    )}
                    <b>
                      {a.hairpin
                        ? "Hairpin R1"
                        : chicane && !incomplete
                          ? "Chicane completa"
                          : a.name}
                    </b>
                    <small>
                      #{a.id}{" "}
                      {a.hairpin
                        ? "· 17 peças"
                        : chicane
                          ? incomplete
                            ? "· falta 1 metade"
                            : "· usa 2 metades"
                          : a.mount
                            ? "· #" + a.mount
                            : !a.l && !a.r
                              ? "· Estoque"
                              : ""}
                    </small>
                    {a.hairpin ? (
                      <span className="remainingQty">
                        {available} {available === 1 ? "conjunto" : "conjuntos"}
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
                  onClick={() => open("Minha coleção")}
                >
                  <Box style={{ height: 65 }} />
                  <b>{a.name}</b>
                  <small>#{a.id} · Estoque</small>
                  <span className="remainingQty">{balanceLabel(a.q)}</span>
                </button>
              ))}
              {!visible.length && !visibleExtras.length && (
                <p>
                  {onlyRemaining && !usage.unused && usage.total
                    ? "Todas as peças da coleção estão em uso."
                    : "Nenhuma peça disponível. Confira os filtros e a coleção."}
                </p>
              )}
            </div>
            {parts.some((a) => a.r) && (
              <button className="example" onClick={() => planner("Pista em 8")}>
                <Route /> Pista em 8
              </button>
            )}
            {p.line === "Digital 132" && (
              <button className="example" onClick={demo}>
                <Route />
                Abrir exemplo digital
              </button>
            )}
            <button className="direction" onClick={() => turn(!left)}>
              <ArrowLeftRight /> Curvas para a {left ? "esquerda" : "direita"}
            </button>
          </aside>
        )}
        <section>
          <div className={"bar " + (free ? "freeBar" : "")}>
            {!show && (
              <button title="Biblioteca" onClick={() => sidebar(true)}>
                <Library />
              </button>
            )}
            <button
              className={"mode " + (free ? "enabled" : "")}
              title="Alternar modo de montagem"
              onClick={switchMode}
            >
              {free ? <Move /> : <Link2 />}
              {free ? "Livre" : "Sequencial"}
              <ChevronDown />
            </button>
            <button className="title" onClick={() => open("Projetos")}>
              {p.name} <PenLine />
            </button>
            <div className="space" />
            <button
              title="Desfazer"
              disabled={!past.length}
              aria-keyshortcuts="Control+Z Meta+Z"
              onClick={undoEdit}
            >
              <Undo2 />
            </button>
            <button
              title="Refazer"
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
              title="Girar circuito 15°"
              onClick={() => {
                edit({ angle: (p.angle + 15) % 360 });
                fit();
              }}
            >
              <RotateCw />
            </button>
            <button
              className={grid ? "on" : ""}
              title="Grade"
              onClick={() => toggle(!grid)}
            >
              <Grid2x2 />
            </button>
            <button title="Limpar pista" onClick={() => change([])}>
              <Trash2 />
            </button>
          </div>
          <div
            className={"board " + (grid ? "grid" : "")}
            style={{ backgroundPosition: pan[0] + "px " + pan[1] + "px" }}
          >
            <div className={"badge " + (track.closed ? "ok" : "")}>
              {track.closed ? <CheckCircle2 /> : <TriangleAlert />}
              {status}
            </div>
            <div className="save">
              <Save />
              {saved ? "Salvo localmente" : "Erro ao salvar"}
            </div>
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
                        if (!free) select(sel === i ? -1 : i);
                      }}
                    >
                      <Rail
                        p={a}
                        {...{ w, gap, dir }}
                        flip={Math.cos(at.a) < 0}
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
                        missing={short[i]}
                      />
                      <title>
                        {a.hairpin
                          ? "Hairpin R1 · 17 peças · medidas estimadas"
                          : a.name}{" "}
                        #{a.id}
                      </title>
                    </g>
                  );
                })}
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
                    <title>Arraste para girar livremente</title>
                  </g>
                </g>
              )}
            </svg>
            {free && (
              <div className="freeTools">
                {assembly.placing ? (
                  <button onClick={assembly.cancel}>
                    {assembly.placing.name} · Toque para posicionar <X />
                  </button>
                ) : (
                  <>
                    <button
                      className={!assembly.whole ? "chosen" : ""}
                      onClick={() => assembly.group(false)}
                      title="Arrastar apenas uma peça"
                    >
                      <MousePointer2 />
                      Peça
                    </button>
                    <button
                      className={assembly.whole ? "chosen" : ""}
                      onClick={() => assembly.group(true)}
                      title="Mover todas as peças conectadas"
                    >
                      <Move />
                      Trecho
                    </button>
                    <button
                      className={assembly.magnet ? "chosen" : ""}
                      title="Ativar ou desativar encaixe automático"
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
                  ? "Escolha uma peça na biblioteca para começar."
                  : "Esta linha ainda não tem geometria cadastrada."}
                <button
                  onClick={() =>
                    parts.some((a) => a.r)
                      ? sidebar(true)
                      : open("Minha coleção")
                  }
                >
                  {parts.some((a) => a.r)
                    ? "Abrir biblioteca"
                    : "Cadastrar peças"}
                </button>
              </div>
            )}
            {selected && (
              <div className={free ? "selected freeSelection" : "selected"}>
                #{selected.id}{" "}
                <button
                  aria-pressed={!!selected.elevated}
                  title="Passagem elevada · altura simbólica"
                  onClick={() =>
                    updateStep(sel, { elevated: !selected.elevated })
                  }
                >
                  {selected.elevated ? "Baixar" : "Elevar"}
                </button>
                {free && p.free && (
                  <>
                    <button
                      title="Girar 15° à esquerda"
                      onClick={() => assembly.rotate(-15, view)}
                    >
                      <RotateCcw />
                    </button>
                    <button
                      title="Girar 15° à direita"
                      onClick={() => assembly.rotate(15, view)}
                    >
                      <RotateCw />
                    </button>
                    <button
                      title="Desconectar peça"
                      disabled={
                        p.free[sel].next === null &&
                        !p.free.some((v) => v.next === sel)
                      }
                      onClick={() =>
                        commitFree({ ...p, free: split(p.free!, sel) }, sel)
                      }
                    >
                      <Unlink />
                      Soltar
                    </button>
                    <button
                      title="Desconectar somente a saída"
                      disabled={p.free[sel].next === null}
                      onClick={() =>
                        commitFree(
                          { ...p, free: split(p.free!, sel, true) },
                          sel,
                        )
                      }
                    >
                      Dividir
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
                          Fechar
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
                      ? "Usar direta"
                      : current.exit === "pit"
                        ? "Entrar nos boxes"
                        : "Trocar trilho"}
                  </button>
                ) : free ? null : (
                  "· Inserir depois"
                )}
                {selected.attachments?.length ? (
                  <button onClick={() => open("Acessórios conectados")}>
                    <Boxes />
                  </button>
                ) : null}
                {(current?.r && !current.turn) ||
                selected.attachments?.some(
                  (id) => parts.find((a) => a.id === id)?.tag === "STR",
                ) ? (
                  <button
                    title="Inverter curva ou lado da borda"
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
                  title="Excluir peça"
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
                Percursos
              </button>
            )}
            <div className="zoom">
              <button
                title="Reduzir"
                onClick={() => scale(Math.max(0.3, zoom - 0.15))}
              >
                <Minus />
              </button>
              {Math.round(zoom * 100)}%
              <button
                title="Ampliar"
                onClick={() => scale(Math.min(5, zoom + 0.15))}
              >
                <Plus />
              </button>
              <hr />
              <button title="Ajustar à tela" onClick={fit}>
                <Maximize />
              </button>
            </div>
            {free && free.sections.length > 0 ? (
              <button className="sections" onClick={() => open("Trechos")}>
                Trecho {focusIndex} de {free.sections.length} <ChevronDown />
              </button>
            ) : (
              <div className="snap">
                <Magnet /> Encaixe automático
              </div>
            )}
          </div>
          <footer>
            {[
              [
                track.lanes[0] ? "Trilho 1 → 2" : "Trilho 1",
                (track.estimated[0] ? "≈ " : "") + m(track.one),
              ],
              [
                !track.lanes[1] ? "Trilho 2 → 1" : "Trilho 2",
                (track.estimated[1] ? "≈ " : "") + m(track.two),
              ],
              [
                "Diferença",
                (track.estimated.some(Boolean) ? "≈ " : "") +
                  m(Math.abs(track.one - track.two)),
              ],
              [
                "Dimensões",
                (track.pieces.some((v) => v.p.hairpin) ? "≈ " : "") +
                  m(track.width) +
                  " × " +
                  m(track.height),
              ],
            ].map(([a, b]) => (
              <div key={a}>
                <small>{a}</small>
                <b>{b}</b>
              </div>
            ))}
            <button
              title="Peças utilizadas e sobras da coleção"
              onClick={() => open("Peças utilizadas")}
            >
              <Layers />
              <span>
                {Object.values(used).reduce((a, b) => a + b, 0)} peças
                {usage.total > 0 && (
                  <span className="usagePercent">
                    {usagePercent(usage)} da coleção
                  </span>
                )}
              </span>
              <strong>{absent} faltam</strong>
            </button>
          </footer>
        </section>
      </main>
      {modal && (
        <div
          className={"overlay " + (planning ? "planning" : "")}
          onClick={close}
        >
          <article key={modal} onClick={(e) => e.stopPropagation()}>
            <h2>
              {modal}
              <button onClick={close}>
                <X />
              </button>
            </h2>
            {modal === "Substituir trecho" && pending && (
              <>
                {pending.edge && (
                  <p>
                    Borda com largura nominal de 10 cm.{" "}
                    {pending.tag === "STR"
                      ? "Selecione a reta e use a inversão para trocar de lado."
                      : ""}
                  </p>
                )}
                <p>
                  {pending.fixed === "narrow"
                    ? "Chicane completa (2 metades)"
                    : pending.name}{" "}
                  · #{pending.id}. Selecione o início de{" "}
                  {pending.turn
                    ? "uma reta padrão seguida de uma curva 1/60° " +
                      (pending.turn === 1 ? "à direita" : "à esquerda")
                    : pending.l / 345 + " reta(s) padrão"}
                  . A pista mantém o formato.
                </p>
                {spans.map((v) => (
                  <button
                    key={v.i}
                    className="row"
                    onClick={() =>
                      insert(pending, v.i, replaceSpan(steps, v.i, pending))
                    }
                  >
                    Posição {v.i + 1} {v.i === sel ? "· selecionada" : ""}
                    <span>Substituir</span>
                  </button>
                ))}
                {!spans.length && (
                  <p>
                    Nenhum trecho compatível. Remova uma peça para abrir o
                    circuito ou comece uma nova pista.
                  </p>
                )}
              </>
            )}
            {modal === "Conectar acessório" && pending && (
              <>
                {pending.edge && (
                  <p>
                    Borda com largura nominal de 10 cm.{" "}
                    {pending.tag === "STR"
                      ? "Selecione a reta e use a inversão para trocar de lado."
                      : ""}
                  </p>
                )}
                <p>
                  {pending.name} · #{pending.id}. Selecione o módulo #
                  {pending.mount} para conectar ou remover.
                </p>
                {pending.id === "30341" && (
                  <p>
                    A extensão usa também uma reta #20509 e aumenta o
                    comprimento em 345 mm. Reajuste o lado oposto para fechar a
                    pista.
                  </p>
                )}
                {!mounts.length && (
                  <p>
                    Primeiro insira{" "}
                    {parts.find((a) => a.id === pending.mount)?.name} na pista.
                  </p>
                )}
                {mounts.map((v) => (
                  <button
                    key={v.i}
                    className="row"
                    onClick={() =>
                      updateStep(v.i, {
                        attachments: v.attachments.includes(pending.id)
                          ? v.attachments.filter((id) => id !== pending.id)
                          : [...v.attachments, pending.id],
                      })
                    }
                  >
                    {v.p.name} · posição {v.i + 1}{" "}
                    {sel === v.i ? "· selecionada" : ""}
                    <span>
                      {v.attachments.includes(pending.id)
                        ? "Remover"
                        : "Conectar"}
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
                  O trilho 1 começa à esquerda no sentido das setas. Dourado
                  indica desvio disponível e verde indica desvio ativado. A
                  troca só afeta quem chega pelo lado compatível.
                </p>
                {["Evolution", "Exclusiv"].includes(p.line) &&
                  specials.filter((v) => v.p.fixed === "cross").length % 2 ===
                    1 && (
                    <p role="alert">
                      Na pista analógica, use cruzamentos #20517 em pares para
                      manter os controles independentes.
                    </p>
                  )}
                {specials.map((v) =>
                  v.p.fixed ? (
                    <div className="row" key={v.i}>
                      <span>
                        {v.i + 1}. #{v.p.id}
                        <small>
                          {v.p.fixed === "cross"
                            ? "Cruzamento fixo · troca os dois trilhos"
                            : "Chicane completa · mantém os trilhos"}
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
                          {v.p.exit === "pit"
                            ? "Esquerda → boxes → esquerda"
                            : v.p.exit === "both"
                              ? "Inverte os dois trilhos"
                              : v.p.exit === "right"
                                ? "Esquerda → direita"
                                : "Direita → esquerda"}
                        </small>
                      </span>
                      <b>{v.divert ? "Desvio ativo" : "Direta"}</b>
                    </button>
                  ),
                )}
                {free && <h3>Trecho {focusIndex}</h3>}
                {[track.one, track.two].map((d, i) => (
                  <p key={i}>
                    Trilho {i + 1} → {track.lanes[i] + 1} ·{" "}
                    {track.estimated[i] ? "≈ " : ""}
                    {m(d)}
                    {(free?.active?.closed ?? track.closed) &&
                      track.lanes[i] !== i &&
                      (track.lanes[1 - i] === i
                        ? " · retorno em duas voltas ≈ " +
                          m(track.one + track.two)
                        : " · sem retorno com estas escolhas")}
                  </p>
                ))}
                <p>
                  Desvios, cruzamentos e chicanes usam curvas suaves estimadas.
                  As medidas exatas das ranhuras não estão disponíveis. As
                  voltas consideram as mesmas escolhas a cada passagem.
                </p>
              </>
            )}
            {free &&
              (modal === "Trechos" || modal === "Voltar ao sequencial") && (
                <>
                  <p>
                    {modal === "Trechos"
                      ? "O rodapé mostra as distâncias do trecho selecionado. As dimensões incluem toda a montagem. Azul indica entrada e vermelho indica saída."
                      : "Há trechos separados. Escolha um para criar uma cópia sequencial. A montagem livre original será preservada."}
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
                                  p.name.slice(0, 60) + " · Trecho " + (i + 1),
                                free: undefined,
                                angle: (p.free![first].a / rad) % 360,
                                steps: section.ids.map((k) => p.steps[k]),
                              },
                            ],
                          });
                      }}
                    >
                      <span>
                        Trecho {i + 1} · {section.ids.length} peças
                        <small>
                          {section.closed
                            ? "Fechado"
                            : section.joined
                              ? "Sobreposição"
                              : "Aberto"}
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
                  <button>Renomear</button>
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
                        Falta encaixar{" "}
                        {pendingModules.map((id) => "#" + id).join(", ")}
                      </small>
                    )}
                    {i === data.active && <CheckCircle2 />}
                  </button>
                ))}
                <h3>Nova coleção e pista</h3>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget),
                      line = String(f.get(custom ? "custom" : "line")).trim();
                    if (line)
                      reset({
                        ...data,
                        active: data.projects.length,
                        projects: [
                          ...data.projects,
                          empty(
                            line,
                            "Circuito " +
                              String(data.projects.length + 1).padStart(2, "0"),
                          ),
                        ],
                      });
                  }}
                >
                  <select
                    name="line"
                    aria-label="Linha Carrera"
                    defaultValue={lines.includes(p.line) ? p.line : lines[0]}
                    onChange={(e) => setCustom(!e.target.value)}
                  >
                    {lines.map((l) => (
                      <option key={l}>{l}</option>
                    ))}
                    <option value="">Outra linha</option>
                  </select>
                  {custom && (
                    <input
                      name="custom"
                      placeholder="Linha"
                      maxLength={80}
                      required
                    />
                  )}
                  <button className="primary">Criar</button>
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
                          name: "Novo circuito",
                          steps: [],
                          free: p.free ? [] : undefined,
                          angle: 0,
                        },
                      ],
                    })
                  }
                >
                  <Plus />
                  Nova pista com cópia do estoque
                </button>
                <p>
                  Os dados ficam neste navegador. Um único arquivo reúne todas
                  as pistas, peças avulsas, carros, caixas e sets de cada
                  projeto. Importar substitui todas as coleções e pistas.
                </p>
                {exportButton}
                <label className="upload">
                  <ArrowUpFromLine />
                  Importar backup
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
                              "Substituir todas as coleções e pistas pelo backup?",
                            )
                          )
                            reset(upgradeSaved(d));
                        } catch {
                          say("Backup inválido. Nenhum projeto foi alterado.");
                        }
                    }}
                  />
                </label>
              </>
            )}
            {modal === "Caixas e sets" && (
              <>
                <button onClick={() => open("Minha coleção")}>
                  Minha coleção
                </button>
                <BoxPanel p={p} edit={edit} quantity={quantity} />
              </>
            )}
            {modal === "Carros" && (
              <>
                <button onClick={() => open("Minha coleção")}>
                  Minha coleção
                </button>
                <button className="example" onClick={() => open("Meus carros")}>
                  Meus carros ({carCount}) · Cadastro manual
                </button>
                <CarCatalog p={p} edit={edit} quantity={quantity} />
              </>
            )}
            {modal === "Meus carros" && (
              <>
                <button onClick={() => open("Carros")}>
                  Voltar ao catálogo
                </button>
                <p>
                  Carrera {p.line} · {p.name}. Cadastre aqui apenas carros
                  avulsos ou de sets com modelos à escolha.
                </p>
                {included.size > 0 && (
                  <>
                    <h3>Carros das caixas</h3>
                    {Array.from(included, ([code, q]) => {
                      const model = modelFor(p.line, code)!;
                      return (
                        <div className="row" key={code}>
                          <CarPhoto model={model} />
                          <span>
                            {model.name}
                            <small>#{code}</small>
                          </span>
                          <b>× {q}</b>
                        </div>
                      );
                    })}
                    <button
                      className="example"
                      onClick={() => open("Caixas e sets")}
                    >
                      Ajustar caixas
                    </button>
                  </>
                )}
                <h3>Carros avulsos</h3>
                <form
                  className="carForm"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const form = e.currentTarget;
                    const fields = new FormData(form);
                    const name = String(fields.get("model")).trim();
                    const code = String(fields.get("code")).trim() || undefined;
                    const q = Number(fields.get("count"));
                    const existing = cars.find(
                      (c) =>
                        c.code === code &&
                        c.name.toLowerCase() === name.toLowerCase(),
                    );
                    if (existing && existing.q + q > 9999)
                      return say("Máximo de 9999 unidades por modelo.");
                    edit({
                      cars: existing
                        ? cars.map((c) =>
                            c === existing ? { ...c, q: c.q + q } : c,
                          )
                        : [{ name, code, q }, ...cars],
                    });
                    form.reset();
                  }}
                >
                  <input
                    name="model"
                    aria-label="Modelo do carro"
                    placeholder="Modelo do carro"
                    maxLength={80}
                    required
                    pattern=".*\S.*"
                  />
                  <input
                    name="code"
                    aria-label="Código do carro"
                    placeholder="Código (opcional)"
                    maxLength={80}
                  />
                  <input
                    name="count"
                    aria-label="Quantidade de carros"
                    type="number"
                    min={1}
                    max={9999}
                    required
                    defaultValue={1}
                  />
                  <button className="primary">
                    <Car />
                    Adicionar carro
                  </button>
                </form>
                {cars.map((car, i) => {
                  const model = modelFor(p.line, car.code);
                  return (
                    <div className="row" key={i}>
                      {model && <CarPhoto key={model.code} model={model} />}
                      <span style={{ overflowWrap: "anywhere" }}>
                        {car.name}
                        {car.code && <small>#{car.code}</small>}
                      </span>
                      {quantity(car.q, (q) =>
                        edit({
                          cars: cars.map((c) => (c === car ? { ...c, q } : c)),
                        }),
                      )}
                      <button
                        aria-label={"Excluir " + car.name}
                        onClick={() =>
                          edit({ cars: cars.filter((c) => c !== car) })
                        }
                      >
                        <X />
                      </button>
                    </div>
                  );
                })}
              </>
            )}
            {modal === "Minha coleção" && (
              <>
                <button onClick={() => open("Projetos")}>
                  Carrera {p.line} · Trocar ou cadastrar linha <ChevronDown />
                </button>
                <p>
                  Conte segmentos avulsos e módulos digitais completos. O kit
                  Pit Lane inclui o adaptador. Não conte os componentes do kit
                  novamente. {ratio && "Pista em escala " + ratio + "."} Clique
                  no código para consultar a fonte.
                </p>
                <button
                  className="example"
                  onClick={() => open("Caixas e sets")}
                >
                  Caixas e sets
                </button>
                <button className="example" onClick={() => open("Carros")}>
                  <Car />
                  Carros ({carCount})
                </button>
                {exportButton}
                <h3>Peças avulsas</h3>
                {parts.map((a) => (
                  <div className="row" key={a.id}>
                    <span>
                      {a.name}
                      <small>
                        {a.source ? (
                          <a href={a.source} target="_blank" rel="noreferrer">
                            #{a.id}
                          </a>
                        ) : (
                          "#" + a.id
                        )}{" "}
                        ·{" "}
                        {a.l
                          ? a.turn
                            ? "Reta + curva 1/60°"
                            : a.l + " mm"
                          : a.r
                            ? "Raio médio " + a.r + " mm"
                            : a.mount
                              ? "Conectar a #" + a.mount
                              : "Somente inventário"}
                        {(stock[a.id] || 0) > (p.stock[a.id] || 0) && (
                          <small>
                            {stock[a.id] - (p.stock[a.id] || 0)} das caixas ·{" "}
                            {stock[a.id]} no total
                          </small>
                        )}
                      </small>
                    </span>
                    {quantity(p.stock[a.id] || 0, (q) =>
                      edit({ stock: { ...p.stock, [a.id]: q } }),
                    )}
                  </div>
                ))}
                {!parts.some((a) => a.r) && p.line !== "HYBRID" && (
                  <button onClick={() => open("Medidas da pista")}>
                    Cadastrar geometria de dois trilhos
                  </button>
                )}
                {p.line === "HYBRID" && (
                  <p>Módulos sem ranhuras. Apenas inventário nesta versão.</p>
                )}
                <h3>Outras peças e acessórios</h3>
                <p>Cadastro manual para inventário, sem encaixe ou cálculo.</p>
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
                        edit({ extras: p.extras.filter((_, j) => i !== j) })
                      }
                    >
                      <X />
                    </button>
                  </div>
                ))}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget),
                      name = String(f.get("name")).trim(),
                      id = String(f.get("code")).trim();
                    if (name && id) {
                      edit({ extras: [...p.extras, { name, id, q: 1 }] });
                      e.currentTarget.reset();
                    }
                  }}
                >
                  <input
                    required
                    name="name"
                    maxLength={80}
                    placeholder="Nome"
                  />
                  <input
                    required
                    maxLength={80}
                    name="code"
                    placeholder="Código"
                  />
                  <button className="primary">Adicionar</button>
                </form>
              </>
            )}
            {modal === "Medidas da pista" && (
              <>
                <p>
                  Use medidas da sua coleção em milímetros. Informe códigos
                  numéricos distintos e um ângulo que divida 180°. As duas peças
                  serão a biblioteca deste projeto.
                </p>
                <form
                  className="measure"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget);
                    const result = measured.safeParse({
                      straight: f.get("straight"),
                      curve: f.get("curve"),
                      ...Object.fromEntries(
                        ["l", "w", "gap", "angle", "r"].map((k) => [
                          k,
                          Number(f.get(k)),
                        ]),
                      ),
                    });
                    if (!result.success)
                      return say(
                        "Confira códigos, largura, espaçamento, raio e ângulo.",
                      );
                    edit({ profile: result.data });
                    close();
                    filter("");
                    category("Todas");
                  }}
                >
                  {[
                    ["straight", "Código da reta"],
                    ["curve", "Código da curva"],
                    ["l", "Comprimento da reta"],
                    ["w", "Largura da pista"],
                    ["gap", "Distância entre centros das ranhuras"],
                    ["r", "Raio até o centro da pista"],
                    ["angle", "Ângulo em graus"],
                  ].map(([k, label]) => (
                    <label key={k}>
                      {label}
                      <input
                        name={k}
                        required
                        type={k.length >= 5 ? "text" : "number"}
                        step="any"
                      />
                    </label>
                  ))}
                  <button className="primary">Salvar medidas</button>
                </form>
              </>
            )}
            {modal === "Peças utilizadas" && (
              <>
                <CollectionUsage usage={usage} parts={parts} />
                <p>
                  {status} · Pontos amarelos indicam peças faltantes. Medidas
                  nominais aproximadas
                  {!track.closed ? " do trecho montado" : ""}.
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
