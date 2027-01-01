import { laneDividers } from "./dividers";
import { measurement } from "./Estimate";
import { useState, memo, useMemo, useRef } from "react";
import { TrackConfirmation } from "./TrackConfirmation";
import {
  ChevronDown,
  Copy,
  Map as MapIcon,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { family, lines, projectParts } from "./catalog";
import { empty, type Project } from "./data";
import { freeLayout } from "./free";
import { trackUsage, laneRows, dimensions } from "./trackMetrics";
import { layout } from "./engine";
import { equipment } from "./equipment";
import { inventory } from "./boxes";
import { forTrack, type Workspace } from "./library";
import { locale, t } from "./i18n";
import { PartImage } from "./PartImage";
import { Rail, transform } from "./Track";

function summarize(q: Project, collection: Workspace["collection"]) {
  const p = forTrack(q, collection);
  const { w, gap, parts: raw } = family(p.line, p.profile);
  const parts = projectParts(raw, p);
  const stock = inventory(p);
  const free = p.free ? freeLayout({ ...p, free: p.free }, -1) : null;
  const track = free ?? layout(p.line, p.steps, p.angle, p.profile);
  const { fullBounds, absent, used, shortages, rails } = trackUsage(
    p,
    p.steps,
    track,
    parts,
    w,
    stock,
    p.free,
  );
  return {
    track,
    fullBounds,
    absent,
    w,
    gap,
    items: Object.entries(shortages).map(([id, qty]) => ({
      id,
      qty,
      part: parts.find((a) => a.id === id),
      owned:
        id === "terminal-85219"
          ? rails.caps.available
          : id === "conector-85219"
            ? rails.joins.available
            : id === "85219"
              ? rails.holders
              : (stock[id] ?? 0),
    })),
    sections: free?.sections ?? [],
    count: Object.values(used).reduce((n, q) => n + q, 0),
  };
}
function LaneStats({ track }: { track: ReturnType<typeof layout> }) {
  return (
    <div className="laneStats">
      {laneRows(track).map(([label, value]) => (
        <div key={label}>
          <small>{label}</small>
          <b>{measurement(value)}</b>
        </div>
      ))}
    </div>
  );
}
export const Preview = memo(function Preview({
  track,
  project,
}: {
  track: ReturnType<typeof layout>;
  project: Project;
}) {
  const { w, gap, parts } = family(project.line, project.profile);
  const { left, top, width, height, pieces } = track;
  const dividers = laneDividers(track);
  return (
    <svg
      aria-hidden="true"
      viewBox={[left - 80, top - 80, width + 160, height + 160].join(" ")}
    >
      {pieces.map(({ at, p, dir }, i) => (
        <g key={i} transform={transform(at)}>
          <Rail
            socketOrder={project.steps[i].socketOrder}
            addons={
              p.id === "30360"
                ? pieces[i].attachments.map((id) =>
                    parts.find((a) => a.id === id)!,
                  )
                : undefined
            }
            flip={Math.cos(at.a) < 0}
            divider={dividers[i]}
            p={p}
            w={w}
            gap={gap}
            dir={dir}
          />
        </g>
      ))}
    </svg>
  );
});

export function nextTrackName(
  projects: Workspace["projects"],
  base = t("Circuito") + " " + String(projects.length + 1).padStart(2, "0"),
) {
  let name = base;
  for (let i = 2; projects.some((p) => p.name === name); i++) {
    const suffix = " " + i;
    name = base.slice(0, 80 - suffix.length) + suffix;
  }
  return name;
}

export function MyTracks({
  data,
  limit,
  save,
  open,
  back,
  warn,
}: {
  data: Workspace;
  limit: boolean;
  save: (d: Workspace) => void;
  open: (d: Workspace) => void;
  back: () => void;
  warn: (msg: string) => void;
}) {
  const { projects, active, collection } = data;
  const summaries = useMemo(
    () => projects.map((q) => summarize(q, collection)),
    [projects, collection],
  );
  const deleteDialog = useRef<HTMLDialogElement>(null);
  const [deleteIndex, setDeleteIndex] = useState(-1);
  const [renaming, rename] = useState(-1);
  function create(line: string, name: string) {
    const fresh = empty(line, name);
    const available = inventory(forTrack(fresh, collection));
    const modules = equipment(family(line).parts, available);
    if (limit && modules.required.some((id) => !available[id])) {
      warn(t("Estoque insuficiente. Desative “Só minha coleção”."));
      return;
    }
    fresh.steps = modules.start() as Project["steps"];
    return fresh;
  }
  function remove(i: number) {
    if (!projects[i]) return;
    const remaining = projects.filter((_, j) => j !== i);
    save({
      ...data,
      projects: remaining,
      active:
        i < active
          ? active - 1
          : Math.min(active, Math.max(0, remaining.length - 1)),
    });
    rename(-1);
  }
  const defaultName = nextTrackName(projects);
  return (
    <aside className="catalog trackLibrary">
      <TrackConfirmation
        dialog={deleteDialog}
        action="delete"
        name={projects[deleteIndex]?.name ?? ""}
        onConfirm={() => remove(deleteIndex)}
      />
      <div className="catalogBar">
        <strong>
          <MapIcon />
          {t("Minhas pistas")} <b>{projects.length.toLocaleString(locale)}</b>
        </strong>
        {projects.length > 0 && (
          <button aria-label={t("Fechar")} title={t("Fechar")} onClick={back}>
            <X />
          </button>
        )}
      </div>
      <div className="trackPane">
        <form
          className="createTrack"
          onSubmit={(e) => {
            e.preventDefault();
            const fields = new FormData(e.currentTarget);
            const line = String(fields.get("line"));
            if (!lines.includes(line)) return;
            const fresh = create(
              line,
              String(fields.get("name")).trim() || defaultName,
            );
            if (fresh)
              open({
                ...data,
                active: projects.length,
                projects: [...projects, fresh],
              });
          }}
        >
          <strong>{t("Nova pista")}</strong>
          <input
            name="name"
            aria-label={t("Nome da pista")}
            maxLength={80}
            placeholder={defaultName}
          />
          <select
            name="line"
            aria-label={t("Linha Carrera")}
            defaultValue={projects[active]?.line ?? "Digital 132"}
          >
            {lines.map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
          <button className="primary">
            <Plus />
            {t("Criar")}
          </button>
        </form>
        <div className="trackGrid">
          {projects.map((q, i) => {
            const {
              track,
              fullBounds,
              absent,
              items,
              sections,
              count,
              w,
              gap,
            } = summaries[i];
            return (
              <div key={i} className="trackCard" aria-current={i === active}>
                <button
                  className="openTrack"
                  onClick={() => open({ ...data, active: i })}
                  aria-label={t("Abrir") + " " + q.name}
                >
                  {i === active && <b>{t("Pista atual")}</b>}
                  {q.steps.length ? (
                    <Preview track={track} project={q} />
                  ) : (
                    <span>{t("Pista vazia")}</span>
                  )}
                </button>
                {renaming === i ? (
                  <form
                    className="renameTrack"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const name = String(
                        new FormData(e.currentTarget).get("rename"),
                      ).trim();
                      if (!name) return;
                      save({
                        ...data,
                        projects: projects.map((p, j) =>
                          i === j ? { ...p, name } : p,
                        ),
                      });
                      rename(-1);
                    }}
                  >
                    <input
                      name="rename"
                      autoFocus
                      onFocus={(e) => e.target.select()}
                      required
                      pattern=".*\S.*"
                      maxLength={80}
                      defaultValue={q.name}
                      aria-label={t("Nome da pista")}
                    />
                    <button>{t("Salvar")}</button>
                    <button type="button" onClick={() => rename(-1)}>
                      {t("Cancelar")}
                    </button>
                  </form>
                ) : (
                  <strong title={q.name}>{q.name}</strong>
                )}
                <small>
                  {q.line} · {count.toLocaleString(locale)}{" "}
                  {count === 1 ? t("peça") : t("peças")}
                </small>
                <div className="trackStats">
                  <div>
                    <small>{t("Dimensões")}</small>
                    <b>
                      {q.steps.length || q.scene?.length
                        ? measurement(dimensions(track, fullBounds))
                        : "—"}
                    </b>
                  </div>
                  {sections.length > 1 ? (
                    <details>
                      <summary>
                        {sections.length.toLocaleString(locale)} {t("trechos")}
                      </summary>
                      {sections.map((section, index) => (
                        <div key={index}>
                          <small>
                            {t("Trecho")} {(index + 1).toLocaleString(locale)}
                          </small>
                          <LaneStats track={section} />
                        </div>
                      ))}
                    </details>
                  ) : (
                    <LaneStats track={track} />
                  )}
                  {absent ? (
                    <details className="cardMissing" data-short="true">
                      <summary>
                        <small>{t("Faltam")}</small>
                        <b>
                          {absent.toLocaleString(locale)}{" "}
                          {absent === 1 ? t("peça") : t("peças")}
                          <ChevronDown aria-hidden="true" />
                        </b>
                      </summary>
                      <ul>
                        {items.map(({ id, part, qty, owned }) => (
                          <li key={id}>
                            <div className="partImage" aria-hidden="true">
                              <PartImage part={part} w={w} gap={gap} />
                            </div>
                            <span>
                              {part?.name}
                              <small>
                                {/^\d+$/.test(id) ? "#" : t("ID interno") + " "}
                                {id}
                              </small>
                            </span>
                            <div className="partCounts">
                              <span>
                                {t("Na coleção")}{" "}
                                <em>{owned.toLocaleString(locale)}</em>
                              </span>
                              <span>
                                {t("Faltam")}{" "}
                                <strong>× {qty.toLocaleString(locale)}</strong>
                              </span>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </details>
                  ) : (
                    <div className="cardMissing">
                      <small>{t("Faltam")}</small>
                      <b>0 {t("peças")}</b>
                    </div>
                  )}
                </div>
                <div className="trackActions">
                  <button
                    className="primary"
                    onClick={() => open({ ...data, active: i })}
                  >
                    {t("Abrir")}
                  </button>
                  <button
                    title={t("Renomear")}
                    aria-label={t("Renomear")}
                    onClick={() => rename(i)}
                  >
                    <Pencil />
                  </button>
                  <button
                    title={t("Duplicar")}
                    aria-label={t("Duplicar")}
                    onClick={() => {
                      const suffix = " · " + t("Cópia");
                      const copy = structuredClone(q);
                      copy.name = nextTrackName(
                        projects,
                        q.name.slice(0, 80 - suffix.length) + suffix,
                      );
                      save({ ...data, projects: [...projects, copy] });
                      rename(-1);
                    }}
                  >
                    <Copy />
                  </button>
                  <button
                    title={t("Excluir")}
                    aria-label={t("Excluir")}
                    onClick={() => {
                      setDeleteIndex(i);
                      deleteDialog.current?.showModal();
                    }}
                  >
                    <Trash2 />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
