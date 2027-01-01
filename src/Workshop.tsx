import { useRef, useState } from "react";
import { family, compatibleControl } from "./catalog";
import { layout, point, type Stock, type Step } from "./engine";
import { modelFor } from "./CarCatalog";
import { inventory, boxedCars } from "./boxes";
import { schema, type Project } from "./data";
import { finishShoulders } from "./shoulders";
import { t, locale } from "./i18n";
import {
  cables,
  sceneConflicts,
  siteBounds,
  hardwareUsage,
  controlIds,
  fittings,
  supports,
  type Scenery,
  type Track,
} from "./installation";
import dimensions from "./scenery.json";
import "./workshop.css";

const number = (v: number) =>
  v.toLocaleString(locale, { maximumFractionDigits: 1 });
export function SiteLayer({
  scene = [],
  steps,
  track,
}: {
  scene?: Scenery[];
  steps: Step[];
  track: Track;
}) {
  const conflicts = sceneConflicts(track, scene);
  return (
    <g pointerEvents="none">
      {scene.map((o, i) => {
        const { width: w, depth: d } = dimensions[o.id];
        const arch = o.id === "21145";
        return (
          <g key={i} transform={`translate(${o.x} ${o.y}) rotate(${o.angle})`}>
            <rect
              x={-w / 2}
              y={-d / 2}
              width={w}
              height={d}
              rx="12"
              stroke={conflicts.has(i) ? "#ee303e" : "#45566d"}
              strokeWidth="8"
              fill={conflicts.has(i) ? "#fee1dd" : arch ? "#fce5af" : "#dfe8f4"}
              fillOpacity={arch ? 0.6 : 1}
            />
            {arch && o.opening ? (
              <rect
                x={-o.opening / 2}
                y={-d / 2}
                width={o.opening}
                height={d}
                fill="white"
                opacity=".48"
              />
            ) : null}
            {o.id === "21143" &&
              Array.from({ length: 5 }, (_, k) => (
                <rect
                  key={k}
                  x={-w / 2 + 20}
                  y={-d / 2 + 18 + k * 37}
                  width={w - 40}
                  height="18"
                  fill={k % 2 ? "#5c7b9d" : "#97acc7"}
                />
              ))}
            {o.id === "21144" && (
              <path d="M-155 -125H155V60H-155Z" fill="#91a8c4" />
            )}
            <text
              textAnchor="middle"
              y={arch ? 15 : 110}
              fontSize="40"
              fontWeight="700"
              fill="#13233b"
            >
              #{o.id}
              {o.people ? " · " + o.people : ""}
            </text>
          </g>
        );
      })}
      {cables(track, steps).map((c) =>
        c.start ? (
          <line
            key={c.i}
            x1={c.start.x}
            y1={c.start.y}
            x2={c.end.x}
            y2={c.end.y}
            stroke={c.ok ? "#f5ae28" : "#e42838"}
            strokeDasharray="20 12"
            strokeWidth="9"
          />
        ) : null,
      )}
      {track.pieces.map(({ i, at }) =>
        steps[i]?.heightMM || steps[i]?.support ? (
          <g key={i} transform={`translate(${at.x} ${at.y})`}>
            <circle r="18" fill="#167792" stroke="white" strokeWidth="4" />
            <text
              y="-25"
              textAnchor="middle"
              fontSize="36"
              stroke="white"
              strokeWidth="6"
              paintOrder="stroke"
              fill="#094364"
            >
              {number(steps[i].heightMM ?? 0)} mm
            </text>
          </g>
        ) : null,
      )}
    </g>
  );
}

function bill(p: Project) {
  const track = layout(p.line, p.steps, p.angle, p.profile, p.free);
  const stock = inventory(p);
  return {
    ...finishShoulders(
      p.steps,
      family(p.line).parts,
      stock,
      track.joined,
      p.free,
    ).used,
    ...hardwareUsage(p, p.steps, track.joined, p.free, stock),
  };
}
export function Workshop({
  project,
  limited,
  selected,
  start,
  apply,
}: {
  project: Project;
  limited: boolean;
  selected: number;
  start: string;
  apply: (p: Project) => void;
}) {
  const [p, set] = useState(project),
    [tab, go] = useState(start || "Sistema"),
    [index, pick] = useState(
      selected >= 0 && selected < project.steps.length ? selected : 0,
    ),
    [item, choose] = useState(0);
  const [message, warn] = useState("");
  const drag = useRef<{
    x: number;
    y: number;
    bounds: ReturnType<typeof siteBounds>;
  } | null>(null);
  const parts = family(p.line).parts,
    stock = inventory(p),
    scene = p.scene ?? [],
    bindings = p.bindings ?? [],
    o = scene[item],
    s = p.steps[index];
  const has = (id: string) => parts.some((a) => a.id === id);
  const label = (id: string) => parts.find((a) => a.id === id)?.name ?? id;
  const digital = has("30352");
  const track = layout(p.line, p.steps, p.angle, p.profile, p.free),
    bounds = siteBounds(track, scene),
    bad = sceneConflicts(track, scene);
  const frame = drag.current?.bounds ?? bounds;
  const selectedPart = track.pieces[index];
  const width = Math.max(1000, frame.width + 600),
    depth = Math.max(700, frame.height + 600);
  const patch = (change: Partial<Project>) => {
    warn("");
    set({ ...p, ...change });
  };
  const update = (change: Partial<Project["steps"][number]>) =>
    patch({
      steps: p.steps.map((a, i) => (i === index ? { ...a, ...change } : a)),
    });
  const move = (change: Partial<Scenery>) =>
    patch({
      scene: scene.map((a, i) => (i === item ? { ...a, ...change } : a)),
    });
  const central = p.legacy ? "30344" : "30352";
  const mapped = [
    ...(p.cars ?? []),
    ...Array.from(boxedCars(p), ([code, q]) => ({
      code,
      q,
      name: modelFor(p.line, code)?.name ?? code,
    })),
  ];
  const available = mapped.filter(
    (c) =>
      bindings.filter((b) => b.car === c.name && b.code === c.code).length <
      mapped.reduce(
        (n, a) => n + (a.name === c.name && a.code === c.code ? a.q : 0),
        0,
      ),
  );
  const before = bill(project),
    used = bill(p);
  const missing = Object.keys(used).filter(
    (id) => used[id] > Math.max(before[id] ?? 0, stock[id] ?? 0),
  );
  const fields = (id: string) =>
    [label(id), " #" + id, " · " + number(stock[id] ?? 0)].join("");
  const modes = [
    "Sistema",
    "Alturas",
    "Cenário",
    "Alimentação",
    "Carros",
    "Fixação",
  ].filter((a) => digital || ["Sistema", "Alturas", "Alimentação"].includes(a));
  function changeControl(legacy: boolean) {
    const next = legacy ? "30344" : "30352";
    const updated = p.steps.map((a) =>
      a.id === central ? { ...a, id: next } : a,
    );
    if (
      updated.some(
        (a) =>
          (legacy && a.fourStart) ||
          !compatibleControl(a.id, legacy) ||
          a.attachments?.some((id) => !compatibleControl(id, legacy)),
      )
    )
      return warn(
        t("Remova os módulos incompatíveis antes de trocar a central."),
      );
    patch({ legacy, steps: updated });
  }
  function save() {
    const result = schema.safeParse({ version: 1, active: 0, projects: [p] });
    if (!result.success) return warn(t("Confira os valores e os encaixes."));
    if (limited && missing.length)
      return warn(t("Estoque insuficiente.") + " " + missing.join(", "));
    apply(result.data.projects[0]);
  }
  function location(e: React.PointerEvent<SVGSVGElement>) {
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      e.currentTarget.getScreenCTM()!.inverse(),
    );
    return pt;
  }
  const [measuring, focusMeasure] = useState<"10102" | "end-10118">(
    "end-10118",
  );
  const mode = modes.includes(tab) ? tab : modes[0];
  return (
    <div className="workshop">
      <nav>
        {modes.map((k) => (
          <button
            key={k}
            aria-pressed={mode === k}
            onClick={() => {
              go(k);
              warn("");
            }}
          >
            {t(k)}
          </button>
        ))}
      </nav>
      <div className="workGrid">
        <div className="workMap">
          {mode === "Sistema" && !digital && !p.steps.length ? (
            <>
              <svg
                viewBox="0 0 500 300"
                role="img"
                aria-label={t("Meça de junta a junta, sem incluir os pinos.")}
              >
                <text
                  x="250"
                  y="42"
                  fill="#123a61"
                  textAnchor="middle"
                  fontSize="21"
                  fontWeight="700"
                >
                  {measuring === "10102" ? "#10102" : "#10118"}
                </text>
                <path
                  fill="#364355"
                  d="M78 76H422V102H447V125H422V184H447V207H422V234H78V207H103V184H78V125H103V102H78Z"
                />
                <path
                  d="M103 114H447M103 195H447"
                  stroke="#a4b4c3"
                  strokeWidth="13"
                />
                <path
                  d="M103 114H447M103 195H447"
                  stroke="#141f2c"
                  strokeWidth="5"
                />
                <path
                  d="M78 64V273M422 64V273"
                  stroke="#dc263b"
                  strokeWidth="3"
                  strokeDasharray="6 4"
                />
                <path
                  d="M80 260H420M94 252L80 260L94 268M406 252L420 260L406 268"
                  stroke="#dc263b"
                  strokeWidth="3"
                  fill="none"
                />
                <rect
                  x="161"
                  y="242"
                  width="178"
                  height="36"
                  rx="8"
                  fill="#f4f8fc"
                />
                <text
                  x="250"
                  y="267"
                  textAnchor="middle"
                  fill="#123a61"
                  fontSize="21"
                  fontWeight="700"
                >
                  {p.wirelessMM?.[measuring]
                    ? number(p.wirelessMM[measuring]!)
                    : "—"}{" "}
                  mm
                </text>
              </svg>
              <b>{t("Meça de junta a junta, sem incluir os pinos.")}</b>
            </>
          ) : (
            <>
              <svg
                viewBox={[
                  (frame.left + frame.right - width) / 2,
                  (frame.top + frame.bottom - depth) / 2,
                  width,
                  depth,
                ].join(" ")}
                onPointerDown={(e) => {
                  if (mode !== "Cenário") return;
                  const q = location(e);
                  const k = scene.findIndex((a) => {
                    const r = (-a.angle * Math.PI) / 180,
                      dx = q.x - a.x,
                      dy = q.y - a.y;
                    return (
                      Math.abs(dx * Math.cos(r) - dy * Math.sin(r)) <=
                        dimensions[a.id].width / 2 &&
                      Math.abs(dx * Math.sin(r) + dy * Math.cos(r)) <=
                        dimensions[a.id].depth / 2
                    );
                  });
                  if (k < 0) return;
                  choose(k);
                  drag.current = {
                    x: q.x - scene[k].x,
                    y: q.y - scene[k].y,
                    bounds,
                  };
                  e.currentTarget.setPointerCapture(e.pointerId);
                }}
                onPointerMove={(e) => {
                  if (!drag.current) return;
                  const q = location(e);
                  move({
                    x: Math.round(q.x - drag.current.x),
                    y: Math.round(q.y - drag.current.y),
                  });
                }}
                onLostPointerCapture={() => {
                  if (!drag.current) return;
                  drag.current = null;
                  patch({ scene: [...scene] });
                }}
              >
                {track.pieces.map((v) => (
                  <g
                    key={v.i}
                    onClick={() => pick(v.i)}
                    style={{ cursor: "pointer" }}
                  >
                    {v.strips.map((r, i) => (
                      <polygon
                        key={i}
                        points={r.map((z) => z.x + "," + z.y).join(" ")}
                        fill={
                          v.i === index
                            ? "#1465d7"
                            : track.collisions.has(v.i)
                              ? "#d33940"
                              : p.steps[v.i].elevated
                                ? "#197e97"
                                : "#303848"
                        }
                        stroke="white"
                        strokeWidth="1"
                      />
                    ))}
                    <circle cx={v.at.x} cy={v.at.y} r="8" fill="white" />
                  </g>
                ))}
                <SiteLayer scene={scene} steps={p.steps} track={track} />
              </svg>
              <b>
                {number(bounds.width)} × {number(bounds.height)} mm
              </b>
            </>
          )}
          {bad.size > 0 && (
            <p role="alert">
              {t("Sobreposição no cenário")} ·{" "}
              {[...bad].map((i) => "#" + scene[i].id).join(", ")}
            </p>
          )}
          {p.steps.some(
            (a, i) =>
              a.attachments?.includes("30342") &&
              p.steps[
                p.free
                  ? p.free.findIndex((n) => n.next === i)
                  : i
                    ? i - 1
                    : track.joined
                      ? p.steps.length - 1
                      : -1
              ]?.id !== "20509",
          ) && (
            <p role="alert">
              {t("Reserve uma reta padrão antes do contador #30342.")}
            </p>
          )}
          {track.collisions.size > 0 && (
            <p role="alert">{t("Sobreposição na pista")}</p>
          )}
        </div>
        <div className="workFields">
          {mode === "Sistema" && !digital && (
            <>
              <small>
                {t(
                  "Use apenas se a peça tiver dois trilhos retos e conectores Evolution padrão nas duas extremidades. Informe a distância entre os encaixes. Deixe vazio se não puder confirmar.",
                )}
              </small>
              {(["end-10118", "10102"] as const).map((id) => {
                const locked = p.steps.some((a) => a.id === id);
                return (
                  <label key={id}>
                    <a
                      href={parts.find((a) => a.id === id)?.source}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {id === "10102" ? "#10102" : "#10118"} · {label(id)}
                    </a>
                    {t("Comprimento medido (mm)")}
                    <input
                      data-measure={id}
                      onFocus={() => focusMeasure(id)}
                      type="number"
                      min="1"
                      max="10000"
                      step="any"
                      disabled={locked}
                      value={p.wirelessMM?.[id] ?? ""}
                      onChange={(e) => {
                        const wirelessMM = { ...p.wirelessMM };
                        if (e.target.value)
                          wirelessMM[id] = Number(e.target.value);
                        else delete wirelessMM[id];
                        patch({ wirelessMM });
                      }}
                    />
                    {locked && (
                      <small>
                        {t("Remova a peça da pista para alterar a medida.")}
                      </small>
                    )}
                  </label>
                );
              })}
              <small>
                {t(
                  "A medida habilita a geometria da reta. A ligação elétrica e a posição das pistas paralelas precisam ser conferidas separadamente.",
                )}
              </small>
            </>
          )}
          {mode === "Sistema" && digital && (
            <>
              <label>
                {t("Central digital")}
                <select
                  value={central}
                  onChange={(e) => changeControl(e.target.value === "30344")}
                >
                  <option value="30352">Control Unit #30352</option>
                  <option value="30344">Black Box #30344</option>
                </select>
              </label>
              <small>
                {t(
                  "A troca preserva o comprimento da reta. O contador #30342 usa mais 345 mm junto à Black Box.",
                )}
              </small>
              <label>
                {t("Ponte do kit #30130 · comprimento horizontal medido (mm)")}
                <input
                  type="number"
                  min="1"
                  max="10000"
                  placeholder="≈ 1035"
                  value={p.bridgeMM ?? ""}
                  disabled={p.steps.some((a) => a.id === "ponte-30130")}
                  onChange={(e) =>
                    patch({
                      bridgeMM: e.target.value
                        ? Number(e.target.value)
                        : undefined,
                    })
                  }
                />
              </label>
              <small>
                {t(
                  "Sem medida, usamos três retas padrão (≈ 1.035 mm). Meça entre os encaixes da ponte montada para ajustar.",
                )}
              </small>
            </>
          )}
          {["Alturas", "Alimentação"].includes(mode) && (
            <>
              {s ? (
                <label>
                  {t("Peça da pista")}
                  <select value={index} onChange={(e) => pick(+e.target.value)}>
                    {p.steps.map((a, i) => (
                      <option key={i} value={i}>
                        {i + 1} · {label(a.id)}
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
                <p>{t("Escolha uma peça na biblioteca para começar.")}</p>
              )}
            </>
          )}
          {mode === "Alturas" && s && (
            <>
              <label>
                {t("Altura na entrada (mm)")}
                <input
                  type="number"
                  min="0"
                  max="5000"
                  disabled={s.attachments?.includes("71590")}
                  value={s.heightMM ?? ""}
                  placeholder="0"
                  onChange={(e) =>
                    update({ heightMM: +e.target.value || undefined })
                  }
                />
              </label>
              <small>
                {t(
                  "A saída acompanha a altura da próxima peça. Confira a folga física nos cruzamentos.",
                )}
              </small>
              {selectedPart && (
                <b>
                  {t("Rampa")} ·{" "}
                  {number(
                    (100 * (selectedPart.exitHeight - selectedPart.height)) /
                      (selectedPart.p.l +
                        (selectedPart.p.r * selectedPart.p.angle * Math.PI) /
                          180),
                  )}
                  %
                </b>
              )}
              {digital && (
                <label>
                  {t("Suporte")}
                  <select
                    value={s.support ?? ""}
                    onChange={(e) =>
                      update({
                        support: (e.target.value ||
                          undefined) as typeof s.support,
                      })
                    }
                  >
                    <option value="">—</option>
                    {supports
                      .filter((id) => id !== "85202" || selectedPart?.p.banked)
                      .map((id) => (
                        <option key={id} value={id}>
                          {fields(id)}
                        </option>
                      ))}
                  </select>
                </label>
              )}
              <small>
                {t(
                  "A altura é medida na pista montada. Os suportes são contabilizados sem presumir a altura final.",
                )}
              </small>
            </>
          )}
          {mode === "Alimentação" && s && (
            <>
              <label>
                {t("Cabo adicional")}
                <select
                  disabled={controlIds.includes(s.id)}
                  value={s.cable ?? ""}
                  onChange={(e) =>
                    update({
                      cable: (e.target.value || undefined) as typeof s.cable,
                    })
                  }
                >
                  <option value="">—</option>
                  {["20584", "20585"].map((id) => (
                    <option key={id} value={id}>
                      {fields(id)}
                    </option>
                  ))}
                </select>
              </label>
              <small>
                {t(
                  "Distância mínima em linha reta até a alimentação mais próxima. Reserve folga para o caminho real.",
                )}
              </small>
              {cables(track, p.steps).map((c) => (
                <b key={c.i} className={c.ok ? "" : "problem"}>
                  {c.i + 1} ·{" "}
                  {c.start ? number(c.length) + " mm" : t("Sem alimentação")}{" "}
                  {c.start && !c.ok && t("Cabo curto")}
                </b>
              ))}
            </>
          )}
          {mode === "Fixação" && (
            <>
              <small>
                {t(
                  "Informe quantas travas usar por junta e quantos clipes de parafuso por módulo. Zero desativa o cálculo.",
                )}
              </small>
              {fittings.filter(has).map((id) => (
                <label key={id}>
                  {fields(id)}
                  <input
                    type="number"
                    min="0"
                    max="99"
                    value={p.fittings?.[id] ?? ""}
                    placeholder="0"
                    onChange={(e) =>
                      patch({
                        fittings: { ...p.fittings, [id]: +e.target.value },
                      })
                    }
                  />
                  <small>
                    {t("Necessário")} · {used[id] ?? 0}
                  </small>
                </label>
              ))}
            </>
          )}
          {mode === "Cenário" && (
            <>
              {Object.keys(dimensions)
                .filter(has)
                .map((id) => (
                  <button
                    key={id}
                    onClick={() => {
                      choose(scene.length);
                      patch({
                        scene: [
                          ...scene,
                          {
                            id: id as Scenery["id"],
                            x: Math.round(bounds.right + 300),
                            y: Math.round(bounds.top),
                            angle: 0,
                            people: 0,
                          },
                        ],
                      });
                    }}
                  >
                    + {fields(id)}
                  </button>
                ))}
              {o && (
                <>
                  <select
                    aria-label={t("Cenário")}
                    value={item}
                    onChange={(e) => choose(+e.target.value)}
                  >
                    {scene.map((a, i) => (
                      <option key={i} value={i}>
                        {i + 1} · {label(a.id)}
                      </option>
                    ))}
                  </select>
                  <a
                    target="_blank"
                    rel="noreferrer"
                    href={dimensions[o.id].source}
                  >
                    {dimensions[o.id].width} × {dimensions[o.id].depth} ×{" "}
                    {dimensions[o.id].height} mm
                  </a>
                  <small>
                    {t(
                      "Arraste no mapa ou ajuste as coordenadas em milímetros.",
                    )}
                  </small>
                  <div className="workCoords">
                    {(["x", "y", "angle"] as const).map((k) => (
                      <label key={k}>
                        {k === "angle" ? "°" : k.toUpperCase()}
                        <input
                          type="number"
                          value={o[k]}
                          onChange={(e) => move({ [k]: +e.target.value })}
                        />
                      </label>
                    ))}
                  </div>
                  {o.id === "21143" && has("21146") && (
                    <label>
                      {fields("21146")}
                      <input
                        type="number"
                        min="0"
                        value={o.people}
                        onChange={(e) => move({ people: +e.target.value })}
                      />
                    </label>
                  )}
                  {o.id === "21145" && (
                    <label>
                      {t("Vão livre medido (mm)")}
                      <input
                        type="number"
                        min="0"
                        max="549"
                        value={o.opening ?? ""}
                        onChange={(e) => move({ opening: +e.target.value })}
                      />
                      <small>{t("Confira a altura livre sob o arco.")}</small>
                    </label>
                  )}
                  <button
                    onClick={() => {
                      patch({ scene: scene.filter((_, i) => i !== item) });
                      choose(0);
                    }}
                  >
                    {t("Remover")}
                  </button>
                </>
              )}
            </>
          )}
          {mode === "Carros" && (
            <>
              <small>
                {t(
                  "Associe um controle ou decoder a cada carro. Confira o encaixe do decoder no modelo físico.",
                )}
              </small>
              {available.length ? (
                <select
                  aria-label={t("Carros")}
                  value=""
                  onChange={(e) => {
                    const car = available[+e.target.value];
                    if (car)
                      patch({
                        bindings: [
                          ...bindings,
                          { car: car.name, code: car.code },
                        ],
                      });
                  }}
                >
                  <option value="" disabled>
                    + {t("Carros")}
                  </option>
                  {available.map((c, i) => (
                    <option key={i} value={i}>
                      {c.name} · {c.code}
                    </option>
                  ))}
                </select>
              ) : (
                <b>{t("Nenhum carro disponível.")}</b>
              )}
              {bindings.map((b, i) => {
                const bind = (v: Partial<typeof b>) =>
                  patch({
                    bindings: bindings.map((x, k) =>
                      k === i ? { ...x, ...v } : x,
                    ),
                  });
                const rx = b.controller === "10111" ? "10112" : "10122";
                return (
                  <div className="workBinding" key={i}>
                    <b>
                      {b.car} {b.code}{" "}
                      {!mapped.some(
                        (c) => c.name === b.car && c.code === b.code,
                      ) && t("Fora da coleção")}
                    </b>
                    <select
                      aria-label={t("Controle")}
                      value={b.controller ?? ""}
                      onChange={(e) =>
                        bind({
                          controller: (e.target.value ||
                            undefined) as typeof b.controller,
                          battery: false,
                        })
                      }
                    >
                      <option value="">—</option>
                      {["10111", "10121"].map((id) => (
                        <option key={id} value={id}>
                          {fields(id)}
                        </option>
                      ))}
                    </select>
                    {b.controller && (
                      <small>
                        #{rx} ·{" "}
                        {used[rx] ? t("Conectado") : t("Receptor ausente")}
                      </small>
                    )}
                    {b.controller === "10111" && (
                      <label>
                        <input
                          type="checkbox"
                          checked={!!b.battery}
                          onChange={(e) => bind({ battery: e.target.checked })}
                        />{" "}
                        LiPo
                      </label>
                    )}
                    {has("26732") && (
                      <select
                        aria-label="Decoder"
                        value={b.decoder ?? ""}
                        onChange={(e) =>
                          bind({
                            decoder: (e.target.value ||
                              undefined) as typeof b.decoder,
                          })
                        }
                      >
                        <option value="">—</option>
                        {["26732", "26743"].map((id) => (
                          <option key={id} value={id}>
                            {fields(id)}
                          </option>
                        ))}
                      </select>
                    )}
                    <button
                      onClick={() =>
                        patch({ bindings: bindings.filter((_, j) => i !== j) })
                      }
                    >
                      {t("Remover")}
                    </button>
                  </div>
                );
              })}
            </>
          )}
        </div>
      </div>
      {missing.length > 0 && (
        <small>
          {t("Faltam")} ·{" "}
          {missing
            .map((id) => "#" + id + " × " + (used[id] - (stock[id] ?? 0)))
            .join(", ")}
        </small>
      )}
      {message && <p role="alert">{message}</p>}
      <button className="primary" onClick={save}>
        {t("Aplicar")}
      </button>
    </div>
  );
}
