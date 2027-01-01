import { laneDividers } from "./dividers";
import { Estimate } from "./Estimate";
import { TrackConfirmation } from "./TrackConfirmation";
import { equipment } from "./equipment";
import { siteBounds, hardwareUsage } from "./installation";
import { SiteLayer } from "./Workshop";
import license from "./F1-LICENSE.txt?raw";
import openRoutes from "./openTraces.json";
import {
  ringNames,
  series,
  circuitName,
  suppliedMaps,
  smoothTraces,
} from "./famous";
import { railPlan } from "./guardrails";
import { t, locale } from "./i18n";
import { CollectionUsage } from "./CollectionUsage";
import { useEffect, useRef, useState } from "react";
import {
  ChevronRight,
  ChevronLeft,
  Dices,
  Replace,
  Save,
  AlertTriangle,
  LoaderCircle,
} from "lucide-react";
import type { Project } from "./data";
import {
  family,
  availableUnits,
  compatibleControl,
  projectParts,
} from "./catalog";
import { collectionUsage, inventory } from "./boxes";
import { finishShoulders } from "./shoulders";
import { layout } from "./engine";
import {
  maxFourSections,
  search,
  selectableParts,
  type Plan,
  type Style,
} from "./planner";
import { Rail, Start, transform } from "./Track";
import "./planner.css";

const openFits = Object.fromEntries(
  [...Object.keys(openRoutes), ...ringNames].map((name) => [
    name,
    smoothTraces[name],
  ]),
);
const openData =
  "data:application/json;charset=utf-8," +
  encodeURIComponent(JSON.stringify({ openRoutes, smoothTraces: openFits }));
const styles: Record<Style, string> = {
  any: "Variado",
  flat: "Clássico",
  technical: "Técnico",
  eight: "Em 8",
};
const cm = (mm: number) =>
  (Math.ceil(mm - 1e-6) / 10).toLocaleString(locale) + " cm";
const meters = (mm: number) =>
  (mm / 1000).toLocaleString(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }) + " m";
const seed = () => String(Math.floor(Math.random() * 1000000));
const key = "trackbuilder.table.v1";
function table() {
  try {
    const [width, depth] = JSON.parse(localStorage.getItem(key) || "[]");
    return { width: String(width ?? ""), depth: String(depth ?? "") };
  } catch {
    return { width: "", depth: "" };
  }
}
type Destination = "replace" | { name: string };
type Props = {
  defaultName: string;
  project: Project;
  limited: boolean;
  apply: (plan: Plan, limit: boolean, destination: Destination) => void;
};
export function Planner({ project, limited, defaultName, apply }: Props) {
  const { line, profile } = project;
  const stock = inventory(project);
  const { parts, w, gap } = family(line, profile);
  const supportsFourLanes =
    ["Digital 132", "Digital 124"].includes(line) && !profile;
  const hasDigitalModules = parts.some((p) => p.exit);
  const options = selectableParts(
    projectParts(parts, project).filter((p) =>
      compatibleControl(p.id, project.legacy),
    ),
    stock,
  );
  const [query, filter] = useState("");
  const matches = options.filter((p) =>
    (p.name + " 200" + p.id).toLowerCase().includes(query.trim().toLowerCase()),
  );
  const totalDegrees = parts
    .filter((a) => a.r)
    .reduce((total, a) => total + a.angle * availableUnits(a, stock), 0);
  const haveCurves = parts.some(
    (p) => p.r && !p.turn && availableUnits(p, stock) > 0,
  );
  const [form, set] = useState(() => ({
    ...table(),
    group: "F1 · 2026" as keyof typeof series,
    circuit: "",
    limit: limited || haveCurves,
    maximize: false,
    digital: false,
    fourLanes: false,
    fourSections: 1,
    varyFour: false,
    fourRows: "",
    fourStart: false,
    style: "any" as Style,
    seed: seed(),
    target: "",
    required: [] as string[],
  }));
  const [plans, show] = useState<Plan[]>([]),
    [index, choose] = useState(0),
    [running, busy] = useState(true),
    [stopped, stop] = useState(false);
  const patch = (values: Partial<typeof form>) => {
    show([]);
    choose(0);
    busy(true);
    stop(false);
    set({ ...form, ...values });
  };
  const width = Number(form.width) * 10 || undefined,
    depth = Number(form.depth) * 10 || undefined;
  const varied = form.fourLanes && form.fourSections > 1 && form.varyFour;
  const invalidRows =
    form.fourLanes &&
    form.fourRows !== "" &&
    (!Number.isInteger(Number(form.fourRows)) ||
      Number(form.fourRows) < (varied ? 2 : 1) ||
      Number(form.fourRows) > 123);
  const invalid =
    invalidRows ||
    [form.width, form.depth, form.target].some(
      (v) => v !== "" && (!Number.isFinite(Number(v)) || Number(v) <= 0),
    ) ||
    !/^\d{1,9}$/.test(form.seed);
  useEffect(() => {
    if (stopped || invalid) {
      busy(false);
      return;
    }
    const iterator = search({
      site: project,
      legacy: project.legacy,
      bridgeMM: project.bridgeMM,
      wirelessMM: project.wirelessMM,
      line,
      stock: inventory(project),
      profile,
      limit: form.limit,
      maximize: form.maximize,
      seed: Number(form.seed),
      style: form.style,
      circuit: form.circuit
        ? { name: form.circuit, profile: series[form.group][form.circuit] }
        : undefined,
      width,
      depth,
      digital: form.digital,
      fourLanes: form.fourLanes,
      fourStart: form.fourLanes && form.fourStart,
      fourSections: form.fourSections,
      varyFour: varied,
      fourRows: form.fourLanes ? Number(form.fourRows) || undefined : undefined,
      required: form.required,
      target: Number(form.target) * 1000 || undefined,
    });
    let timer: number;
    function run() {
      const start = performance.now();
      do {
        const item = iterator.next();
        if (item.done) {
          show(item.value);
          busy(false);
          return;
        }
      } while (performance.now() - start < 10);
      timer = window.setTimeout(run, 0);
    }
    timer = window.setTimeout(run, 160);
    return () => window.clearTimeout(timer);
  }, [form, project, stopped, invalid, width, depth, line, profile, varied]);
  const plan = plans[index];
  const expansions = plan?.steps.filter((s) => s.fourBends?.length) ?? [];
  const drawing = plan && layout(line, plan.steps, plan.angle, profile);
  const dividers = drawing ? laneDividers(drawing) : [];
  const preview = drawing && {
    ...drawing,
    ...siteBounds(drawing, project.scene),
  };
  const { used, ends, stripes, needed, installed, narrow } = finishShoulders(
    plan?.steps ?? [],
    parts,
    stock,
    true,
  );
  const rails = railPlan(plan?.steps ?? [], parts, w, stock, true);
  Object.assign(
    used,
    rails.used,
    hardwareUsage(project, plan?.steps ?? [], true, undefined, stock),
  );
  const usage = collectionUsage(stock, used, project.extras);
  const missing = Object.entries(used).reduce(
    (sum, [id, n]) => sum + Math.max(0, n - (stock[id] || 0)),
    rails.missingFittings,
  );
  const W = width ?? plan?.width,
    H = depth ?? plan?.depth;
  const pad = Math.max(W || 0, H || 0) * 0.055;
  const saveDialog = useRef<HTMLDialogElement>(null);
  const nameInput = useRef<HTMLInputElement>(null);
  const confirmation = useRef<HTMLDialogElement>(null);
  function replaceTrack() {
    const starter = equipment(parts, stock, project.legacy).start();
    const hasLayout =
      project.steps.length > 0 &&
      (project.angle !== 0 ||
        project.free ||
        project.legacy ||
        project.steps.length !== starter.length ||
        project.steps.some(
          ({ id, dir, attachments, ...edits }, i) =>
            id !== starter[i].id ||
            dir !== starter[i].dir ||
            JSON.stringify(attachments) !==
              JSON.stringify(starter[i].attachments) ||
            Object.values(edits).some((value) => value !== undefined),
        ));
    if (hasLayout) confirmation.current?.showModal();
    else accept("replace");
  }
  function accept(destination: Destination) {
    try {
      localStorage.setItem(key, JSON.stringify([form.width, form.depth]));
    } catch {}
    apply(plan, form.limit, destination);
  }
  return (
    <div className="planner">
      <div className="constraints">
        <div className="plannerGroup">
          <b>{t("Espaço disponível")}</b>
          <div className="fields">
            {(["width", "depth"] as const).map((k) => (
              <label key={k}>
                {k === "width" ? t("Largura") : t("Profundidade")} (cm)
                <input
                  type="number"
                  min="1"
                  step="any"
                  inputMode="decimal"
                  placeholder={t("Sem limite")}
                  value={form[k]}
                  onChange={(e) => patch({ [k]: e.target.value })}
                />
              </label>
            ))}
          </div>
        </div>
        <div className="plannerGroup">
          <b>{t("Traçado")}</b>
          <label className="switch">
            <input
              type="checkbox"
              checked={!!form.circuit}
              onChange={() =>
                patch({
                  circuit: form.circuit
                    ? ""
                    : Object.keys(series[form.group])[0],
                  fourLanes: false,
                  required: form.required.filter(
                    (id) => id !== "20603" && id !== "30370",
                  ),
                })
              }
            />
            {t("Pistas famosas")}
          </label>
          {form.circuit ? (
            <>
              <select
                aria-label={t("Categoria de circuitos")}
                value={form.group}
                onChange={(e) => {
                  const group = e.target.value as keyof typeof series;
                  patch({ group, circuit: Object.keys(series[group])[0] });
                }}
              >
                {Object.keys(series).map((g) => (
                  <option key={g} value={g}>
                    {g === "Clássicos" ? t("Clássicos") : g}
                  </option>
                ))}
              </select>
              <select
                aria-label={t("Circuito")}
                value={form.circuit}
                onChange={(e) => patch({ circuit: e.target.value })}
              >
                {Object.keys(series[form.group]).map((n) => (
                  <option key={n} value={n}>
                    {circuitName(n)}
                  </option>
                ))}
              </select>
              <small>
                {t(
                  plan?.mapped
                    ? "Aproximação baseada no mapa do circuito. Dois trilhos, sem escala real."
                    : "Traçados originais inspirados nos circuitos, sem escala real. Apenas dois trilhos.",
                )}
              </small>
              {form.circuit === "Nürburgring Nordschleife Tourist" && (
                <small>
                  {t(
                    "Largada na Döttinger Höhe. As distâncias incluem a volta completa, sem o desvio pelo estacionamento.",
                  )}
                </small>
              )}
              {plan?.mapped &&
                (suppliedMaps.has(form.circuit) ? (
                  <small>
                    {form.circuit === "Autumn Ring"
                      ? "StrategyWiki · Gran Turismo 5"
                      : "GT ENG!NE · Gran Turismo 7"}
                  </small>
                ) : Object.hasOwn(openRoutes, form.circuit) ||
                  ringNames.has(form.circuit) ? (
                  <small>
                    ©{" "}
                    <a
                      href="https://www.openstreetmap.org/copyright"
                      target="_blank"
                      rel="noreferrer"
                    >
                      OpenStreetMap
                    </a>{" "}
                    ·{" "}
                    <a
                      href="https://github.com/chendo/opentrackdata"
                      target="_blank"
                      rel="noreferrer"
                    >
                      OpenTrackData
                    </a>{" "}
                    ·{" "}
                    <a href={openData} download="openTraces.json">
                      ODbL 1.0 ↓
                    </a>
                  </small>
                ) : (
                  <details>
                    <summary>© Tomislav Bacinger · MIT</summary>
                    <small>{license}</small>
                  </details>
                ))}
            </>
          ) : (
            <>
              <div className="kinds">
                {(Object.keys(styles) as Style[]).map((style) => (
                  <button
                    key={style}
                    aria-pressed={style === form.style}
                    onClick={() => patch({ style })}
                  >
                    {t(styles[style])}
                  </button>
                ))}
              </div>
              <small>
                {
                  {
                    any: t("Combina circuitos planos e elevados."),
                    flat: t("Curvas no mesmo sentido, sem ponte."),
                    technical: t("Curvas e contracurvas, sem ponte."),
                    eight: t("Dois laços com uma passagem elevada."),
                  }[form.style]
                }
              </small>
            </>
          )}
        </div>
        <div className="plannerGroup">
          <b>{t("Minha coleção")}</b>
          <label className="switch">
            <input
              type="checkbox"
              checked={form.limit}
              onChange={() => patch({ limit: !form.limit, maximize: false })}
            />
            {t("Só minha coleção")}
          </label>
          <small>
            {line} · {usage.total} {t("peças cadastradas")}
          </small>
          <details className="mandatory">
            <summary>
              {t("Peças obrigatórias (")}
              {form.required.length})
            </summary>
            <p>
              {t(
                "Cada pista terá pelo menos uma unidade de cada item marcado.",
              )}
              {options.some((p) => p.hairpin) &&
                " " + t("O Hairpin R1 conta como um conjunto completo.")}
            </p>
            {options.length ? (
              <>
                <input
                  type="search"
                  aria-label={t("Buscar peça obrigatória")}
                  placeholder={t("Nome ou código")}
                  value={query}
                  onChange={(e) => filter(e.target.value)}
                />
                <div className="mandatoryList">
                  {matches.map((p) => (
                    <label key={p.id}>
                      <input
                        type="checkbox"
                        checked={form.required.includes(p.id)}
                        onChange={(e) =>
                          patch({
                            ...(e.target.checked &&
                            ["20603", "30370"].includes(p.id)
                              ? { fourLanes: true, circuit: "" }
                              : {}),
                            ...(e.target.checked && p.bridge
                              ? { style: "eight" as const, circuit: "" }
                              : {}),
                            required: e.target.checked
                              ? [...form.required, p.id]
                              : form.required.filter((id) => id !== p.id),
                          })
                        }
                      />
                      <span>
                        {p.hairpin ? "Hairpin R1" : p.name}
                        <br />#{p.id} · {availableUnits(p, stock)}{" "}
                        {t("em estoque")}
                      </span>
                    </label>
                  ))}
                  {!matches.length && <p>{t("Nenhuma peça encontrada.")}</p>}
                </div>
                {!!form.required.length && (
                  <button
                    onClick={() => {
                      filter("");
                      patch({ required: [] });
                    }}
                  >
                    {t("Limpar seleção")}
                  </button>
                )}
              </>
            ) : (
              <p>
                {t("Cadastre peças compatíveis na coleção para selecionar.")}
              </p>
            )}
          </details>
          <label className="switch">
            <input
              type="checkbox"
              checked={form.maximize}
              onChange={() => patch({ maximize: !form.maximize, limit: true })}
            />
            {t("Usar o máximo de peças")}
          </label>
          {form.maximize && (
            <small>
              {t(
                "A pista com mais peças da coleção entre as encontradas aparece primeiro. A volta ideal desempata.",
              )}
            </small>
          )}
        </div>
        {(supportsFourLanes || hasDigitalModules) && (
          <div className="plannerGroup">
            <b>{t("Equipamento digital")}</b>
            {supportsFourLanes && (
              <>
                <label className="switch">
                  <input
                    type="checkbox"
                    disabled={!!form.circuit}
                    checked={form.fourLanes}
                    onChange={() =>
                      patch({
                        fourLanes: !form.fourLanes,
                        required: form.fourLanes
                          ? form.required.filter(
                              (id) => id !== "20603" && id !== "30370",
                            )
                          : form.required,
                      })
                    }
                  />
                  {t("4 trilhos com retas e curvas")}
                </label>
                {form.fourLanes && (
                  <>
                    {!project.legacy && (
                      <label>
                        <input
                          type="checkbox"
                          checked={
                            form.fourStart || form.required.includes("30370")
                          }
                          disabled={form.required.includes("30370")}
                          onChange={(e) =>
                            patch({ fourStart: e.target.checked })
                          }
                        />
                        {t("Largada em 4 trilhos")} · Control Unit #30352 +
                        Multistart Lane #30370
                      </label>
                    )}
                    <small>
                      {t(
                        "Cada trecho usa um kit #30350 e um #30351 para as transições 2 → 4 → 2.",
                      )}
                    </small>
                    <div className="fields">
                      <label>
                        {t("Trechos de 4 trilhos")}
                        <select
                          value={form.fourSections}
                          onChange={(e) =>
                            patch({ fourSections: Number(e.target.value) })
                          }
                        >
                          {Array.from({ length: maxFourSections }, (_, i) => (
                            <option key={i} value={i + 1}>
                              {i + 1}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label>
                        {varied ? t("Máx. de pares") : t("Pares por trecho")}
                        <input
                          type="number"
                          min={varied ? 2 : 1}
                          max={123}
                          step={1}
                          inputMode="numeric"
                          placeholder={t("Automático")}
                          value={form.fourRows}
                          onChange={(e) => patch({ fourRows: e.target.value })}
                        />
                      </label>
                    </div>
                    {form.fourSections > 1 && (
                      <label className="switch">
                        <input
                          type="checkbox"
                          checked={form.varyFour}
                          onChange={() => patch({ varyFour: !form.varyFour })}
                        />
                        {t("Variar comprimentos e curvas")}
                      </label>
                    )}
                    {varied && (
                      <small>
                        {t(
                          "O limite de pares vale para cada trecho. Deixe em branco para variar automaticamente.",
                        )}
                      </small>
                    )}
                  </>
                )}
              </>
            )}
            {hasDigitalModules && (
              <label className="switch">
                <input
                  type="checkbox"
                  checked={form.digital}
                  onChange={() => patch({ digital: !form.digital })}
                />
                {t("Incluir módulos digitais adicionais")}
              </label>
            )}
          </div>
        )}
        <div className="plannerGroup">
          <b>{t("Busca")}</b>
          <div className="fields">
            <label>
              {t("Volta ideal (m)")}
              <input
                type="number"
                step="any"
                min="0.01"
                placeholder={t("Opcional")}
                value={form.target}
                onChange={(e) => patch({ target: e.target.value })}
              />
            </label>
            <label>
              {t("Semente")}
              <input
                type="text"
                inputMode="numeric"
                maxLength={9}
                value={form.seed}
                onChange={(e) => patch({ seed: e.target.value })}
              />
            </label>
          </div>
        </div>
        <button className="shuffle" onClick={() => patch({ seed: seed() })}>
          <Dices />
          {t("Nova busca")}
        </button>
      </div>
      <div className="results">
        {plan && preview ? (
          <>
            <div className="planHead">
              <b>
                {circuitName(form.circuit) || t(styles[plan.style])} ·{" "}
                {Object.values(used).reduce((n, q) => n + q, 0)} {t("peças")}
              </b>
              <div>
                <button
                  title={t("Anterior")}
                  disabled={!index}
                  onClick={() => choose(index - 1)}
                >
                  <ChevronLeft />
                </button>
                {index + 1} / {plans.length}
                <button
                  title={t("Próxima pista")}
                  disabled={index === plans.length - 1}
                  onClick={() => choose(index + 1)}
                >
                  <ChevronRight />
                </button>
              </div>
            </div>
            <svg
              className="blueprint"
              aria-label={t("Prévia da pista")}
              viewBox={[
                (preview.left + preview.right - W) / 2 - pad,
                (preview.top + preview.bottom - H) / 2 - pad,
                W + pad * 2,
                H + pad * 2,
              ].join(" ")}
            >
              {(width || depth) && (
                <rect
                  x={(preview.left + preview.right - W) / 2}
                  y={(preview.top + preview.bottom - H) / 2}
                  width={W}
                  height={H}
                  fill="#e4edf877"
                  stroke="#7692b8"
                  vectorEffect="non-scaling-stroke"
                  strokeDasharray="5 4"
                />
              )}
              {[...preview.pieces]
                .sort(
                  (a, b) =>
                    Number(!!plan.steps[a.i].elevated) -
                    Number(!!plan.steps[b.i].elevated),
                )
                .map(({ at, p, i, dir }) => (
                  <g key={i} transform={transform(at)}>
                    <Rail
                      {...{ p, dir, w, gap }}
                      divider={dividers[i]}
                      stripes={stripes[i]}
                      shoulderEnds={ends[i]}
                      guardrail={plan.steps[i].guardrail}
                      fittings={rails.fittings[i]}
                      extensions={rails.extensions[i]}
                      addons={plan.steps[i].attachments?.map((id) =>
                        parts.find((a) => a.id === id)!,
                      )}
                      flip={Math.cos(at.a) < 0}
                      elevated={plan.steps[i].elevated}
                    />
                  </g>
                ))}
              <SiteLayer
                track={preview}
                steps={plan.steps}
                scene={project.scene}
              />
              <g transform={transform(preview.start)}>
                {!plan.steps.some((s) => s.fourStart || s.id === "30352") && (
                  <Start w={w} />
                )}
                {ringNames.has(form.circuit) && (
                  <circle
                    r={pad * 0.31}
                    fill="#008465"
                    stroke="white"
                    strokeWidth={pad * 0.09}
                  >
                    <title>{t("Largada")}</title>
                  </circle>
                )}
              </g>
            </svg>
            {ringNames.has(form.circuit) && (
              <small>
                <span style={{ color: "#008465" }} aria-hidden>
                  ●{" "}
                </span>
                {t("Largada")} ·{" "}
                {form.circuit.endsWith("Tourist")
                  ? "Döttinger Höhe"
                  : form.circuit.endsWith("24h")
                    ? "GP"
                    : "T13"}
              </small>
            )}
            <div className="numbers">
              <span>
                <small>{t("Dimensões")}</small>
                {preview.pieces.some(
                  ({ p }) => p.hairpin || p.banked || p.bridge,
                ) && (
                  <>
                    <Estimate />{" "}
                  </>
                )}
                {cm(preview.width)} × {cm(preview.height)}
              </span>
              <span>
                <small>
                  {t("Trilho 1")}
                  {preview.lanes[0] === 1 && " → 2"}
                </small>
                {preview.estimated[0] && (
                  <>
                    <Estimate />{" "}
                  </>
                )}
                {meters(preview.one)}
              </span>
              <span>
                <small>
                  {t("Trilho 2")}
                  {preview.lanes[1] === 0 && " → 1"}
                </small>
                {preview.estimated[1] && (
                  <>
                    <Estimate />{" "}
                  </>
                )}
                {meters(preview.two)}
              </span>
            </div>
            {expansions.length > 0 && (
              <small className="expansionSummary">
                {expansions.some((s) => s.fourStart) && (
                  <b>Control Unit #30352 + Multistart Lane #30370 · </b>
                )}
                <b>{expansions.length} × (2 → 4 → 2)</b> ·{" "}
                {expansions
                  .reduce(
                    (sum, s) =>
                      sum + 2 * ((s.fourSpan ?? 1) - Number(!!s.fourStart)),
                    0,
                  )
                  .toLocaleString(locale)}{" "}
                × #20509 ·{" "}
                {expansions.reduce(
                  (sum, s) => sum + (s.fourBends?.length ?? 0),
                  0,
                )}{" "}
                × 30° · {expansions.length} × #30350 + {expansions.length} ×
                #30351
                {varied &&
                  preview.pieces
                    .filter((piece) => piece.p.fourPath)
                    .map(({ p, i }, j) => {
                      const step = plan.steps[i];
                      const turns: {
                        pair: number;
                        dir: number;
                        after: number;
                        angle: number;
                      }[] = [];
                      for (const bend of step.fourBends!) {
                        const last = turns.at(-1);
                        if (
                          last &&
                          last.pair === bend.pair &&
                          last.dir === bend.dir &&
                          last.after === bend.after
                        )
                          last.angle += 30;
                        else turns.push({ ...bend, angle: 30 });
                      }
                      return (
                        <span className="sectionBreakdown" key={i}>
                          <b>
                            {t("Trecho")} {j + 1} · {meters(p.l - 1380)}
                          </b>
                          <span>
                            {2 * (step.fourSpan! - Number(!!step.fourStart))} ×
                            #20509 ·{" "}
                            {turns
                              .map(
                                (b) =>
                                  (b.dir < 0 ? "↶" : "↷") +
                                  b.angle +
                                  "° R" +
                                  (b.pair + 1) +
                                  "/R" +
                                  (b.pair + 2),
                              )
                              .join(" · ")}
                          </span>
                        </span>
                      );
                    })}
              </small>
            )}
            {!!used["20613"] && (
              <small>
                Hairpin R1 #20613 ×{" "}
                {plan.steps.filter((s) => s.id === "20613").length}{" "}
                {t("· medidas estimadas")}
              </small>
            )}
            {preview.pieces.some(({ p }) => p.banked) && (
              <small className="warning">
                {t(
                  "Curvas inclinadas em projeção plana. Confira as retas de transição e os suportes antes da montagem.",
                )}
              </small>
            )}
            {plan.style === "eight" && (
              <small className="warning">
                {t(
                  "Ponte em azul. Confira suportes, rampas e altura livre antes da montagem.",
                )}
              </small>
            )}
            {needed > 0 && (
              <small>
                {narrow
                  ? t("Ponteiras #20598 / #20599")
                  : t("Ponteiras #20598")}{" "}
                · {installed}/{needed}
              </small>
            )}
            {rails.supported && (
              <small className="railCoverage">
                {t("Curvas com guard rail externo")} ·{" "}
                {plan.steps.filter((s) => s.guardrail).length}/
                {preview.pieces.filter(({ p }) => p.r && p.angle).length}
                {" · "}
                {meters(rails.mm)} · {rails.supports} {t("suportes")}
                {rails.mm > 0 && (
                  <>
                    <br />
                    {t("Ponteiras")} {rails.caps.installed}/{rails.caps.needed}
                    {" · "}
                    {t("Conectores")} {rails.joins.installed}/
                    {rails.joins.needed}
                  </>
                )}
              </small>
            )}
            <CollectionUsage usage={usage} parts={parts} />
            <details key={index} className="requiredParts">
              <summary>
                {missing
                  ? missing + " " + t("peças faltantes")
                  : t("Todas as peças em estoque")}{" "}
                {t("· Ver lista")}
              </summary>
              {parts
                .filter((p) => used[p.id])
                .map((p) => (
                  <div key={p.id}>
                    #{p.id} {p.name} · {used[p.id]} {t("usadas /")}{" "}
                    {stock[p.id] || 0} {t("disponíveis")}
                  </div>
                ))}
            </details>
            {project.steps.some((s) => s.heightMM || s.cable || s.support) && (
              <small className="warning">
                {t(
                  "A nova pista substitui as alturas, os cabos e os suportes das peças atuais.",
                )}
              </small>
            )}
            {used["26715"] > 0 && (
              <small className="warning">
                {t(
                  "A ficha #20518 indica #26715, mas a ficha do transformador cita #20515. Confirme a versão com a Carrera antes de ligar.",
                )}
              </small>
            )}
            <TrackConfirmation
              dialog={confirmation}
              action="replace"
              name={project.name}
              onConfirm={() => accept("replace")}
            />
            <dialog
              ref={saveDialog}
              className="trackConfirmation"
              aria-labelledby="saveTrackTitle"
              onKeyDown={(event) => event.stopPropagation()}
            >
              <h3 id="saveTrackTitle">
                <Save />
                {t("Salvar como nova pista")}
              </h3>
              <form
                className="saveTrackForm"
                onSubmit={(event) => {
                  event.preventDefault();
                  const name = nameInput.current?.value.trim();
                  if (!name) return;
                  saveDialog.current?.close();
                  accept({ name });
                }}
              >
                <label htmlFor="newTrackName">{t("Nome da pista")}</label>
                <input
                  id="newTrackName"
                  ref={nameInput}
                  defaultValue={defaultName}
                  maxLength={80}
                  required
                  pattern=".*\S.*"
                />
                <div className="confirmationButtons">
                  <button
                    type="button"
                    onClick={() => saveDialog.current?.close()}
                  >
                    {t("Cancelar")}
                  </button>
                  <button type="submit" className="primary">
                    {t("Salvar")}
                  </button>
                </div>
              </form>
            </dialog>
            <div className="actions">
              <button
                disabled={plans.length < 2}
                onClick={() => choose((index + 1) % plans.length)}
              >
                {t("Outra")}
              </button>
              <button
                className="saveNewTrack"
                onClick={() => {
                  nameInput.current?.form?.reset();
                  saveDialog.current?.showModal();
                  nameInput.current?.select();
                }}
              >
                <Save />
                {t("Salvar como nova pista")}
              </button>
              <button className="primary" onClick={replaceTrack}>
                <Replace />
                {t("Substituir pista")}
              </button>
            </div>
          </>
        ) : (
          <div className="searchState" role="status">
            {running ? (
              <>
                <LoaderCircle />
                {t("Procurando circuitos fechados…")}
                <button
                  onClick={() => {
                    stop(true);
                    busy(false);
                  }}
                >
                  {t("Cancelar busca")}
                </button>
              </>
            ) : stopped ? (
              t("Busca cancelada. Sua pista foi preservada.")
            ) : invalid ? (
              invalidRows ? (
                varied ? (
                  t("Para variar, use um máximo de 2 a 123 pares.")
                ) : (
                  t("Use um número inteiro de 1 a 123.")
                )
              ) : (
                t("Use medidas positivas e uma semente numérica.")
              )
            ) : (
              <>
                <AlertTriangle />
                <b>{t("Nenhum traçado encontrado nesta busca.")}</b>
                <span>
                  {form.limit &&
                  parts.some((p) => p.id === "30352") &&
                  !stock[project.legacy ? "30344" : "30352"]
                    ? project.legacy
                      ? "Black Box #30344 · 0"
                      : t(
                          "Falta a Control Unit #30352. Cadastre a peça ou desative “Só minha coleção”.",
                        )
                    : form.fourLanes &&
                        form.fourStart &&
                        form.limit &&
                        !stock["30370"]
                      ? "Multistart Lane #30370 · 0"
                      : form.fourLanes &&
                          form.limit &&
                          ((stock["30350"] ?? 0) < form.fourSections ||
                            (stock["30351"] ?? 0) < form.fourSections)
                        ? t(
                            "Cada trecho exige um kit #30350 e um #30351. Reduza a quantidade de trechos ou desative “Só minha coleção”.",
                          )
                        : varied
                          ? t(
                              "Não foi possível variar os trechos. Confira as retas e os raios disponíveis, amplie a área ou tente outro traçado.",
                            )
                          : form.fourLanes
                            ? t(
                                "Revise a área, os pares de retas e as curvas de raios vizinhos. Tente o traçado variado ou outra semente.",
                              )
                            : form.required.length
                              ? t(
                                  "Não foi possível combinar as peças obrigatórias nesta busca. Revise a seleção, os encaixes, o estoque ou a área disponível.",
                                )
                              : form.limit && !haveCurves
                                ? t(
                                    "Cadastre curvas ou desative “Só minha coleção”.",
                                  )
                                : form.limit &&
                                    form.style === "eight" &&
                                    totalDegrees < 720
                                  ? t("Esta coleção soma") +
                                    " " +
                                    totalDegrees +
                                    t(
                                      "° em curvas. Para este modelo em 8 são necessários 720°. Tente o traçado variado.",
                                    )
                                  : form.style === "eight"
                                    ? t(
                                        "Experimente ampliar a área ou usar o traçado variado. O oito precisa de curvas para dois laços completos.",
                                      )
                                    : form.digital
                                      ? t(
                                          "Tente desativar os módulos digitais ou aumentar a área.",
                                        )
                                      : t(
                                          "Aumente o espaço, troque a semente ou revise a coleção.",
                                        )}
                </span>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
