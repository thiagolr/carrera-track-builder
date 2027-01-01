import { memo, useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Map as MapIcon, Search } from "lucide-react";
import type { Project } from "./data";
import type { Workspace } from "./library";
import { freeLayout } from "./free";
import { layout } from "./engine";
import { Preview } from "./MyTracks";
import { t } from "./i18n";

const Thumbnail = memo(function Thumbnail({
  project: p,
}: {
  project: Project;
}) {
  const track = p.free
    ? freeLayout({ ...p, free: p.free }, -1)
    : layout(p.line, p.steps, p.angle, p.profile);
  return (
    <span className="pickerThumb">
      {track.pieces.length ? (
        <Preview track={track} project={p} />
      ) : (
        <MapIcon />
      )}
    </span>
  );
});

const normalize = (s: string) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();

export function TrackPicker({
  data: { projects, active },
  select,
}: {
  data: Workspace;
  select: (index: number) => void;
}) {
  const [open, show] = useState(false);
  const [query, search] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const current = projects[active];
  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) show(false);
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);
  function close() {
    show(false);
    trigger.current?.focus();
  }
  const term = normalize(query);
  const matches = open
    ? projects
        .map((p, index) => ({ p, index }))
        .filter(({ p }) =>
          normalize(p.name + " Carrera " + p.line).includes(term),
        )
    : [];
  return (
    <div
      className="trackPicker"
      ref={root}
      onBlur={(e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget))
          show(false);
      }}
      onKeyDown={(e) => {
        if (!open) return;
        if (e.key === "Escape") {
          e.stopPropagation();
          close();
        }
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          const items = Array.from(
            e.currentTarget.querySelectorAll<HTMLElement>(
              ".pickerPanel input, .pickerPanel button",
            ),
          );
          const next =
            items.indexOf(e.target as HTMLElement) +
            (e.key === "ArrowDown" ? 1 : -1);
          items[(next + items.length) % items.length]?.focus();
        }
      }}
    >
      <button
        className="line"
        ref={trigger}
        aria-expanded={open}
        aria-label={
          t("Pista atual") + " · " + current.name + " · " + current.line
        }
        onClick={() => {
          search("");
          show(!open);
        }}
      >
        <Thumbnail project={current} />
        <span className="projectName">{current.name}</span>
        <ChevronDown />
        <small>
          <span>Carrera </span>
          {current.line}
        </small>
      </button>
      {open && (
        <div className="pickerPanel">
          <label>
            <Search />
            <input
              autoFocus
              type="text"
              aria-label={t("Buscar pista")}
              placeholder={t("Buscar pista") + "…"}
              value={query}
              onChange={(e) => search(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.nativeEvent.isComposing)
                  root.current
                    ?.querySelector<HTMLButtonElement>(".pickerPanel button")
                    ?.click();
              }}
            />
          </label>
          <div className="pickerResults">
            {matches.map(({ p, index }) => (
              <button
                key={index}
                aria-current={index === active}
                onClick={() => {
                  close();
                  if (index !== active) select(index);
                }}
              >
                <Thumbnail project={p} />
                <span>
                  {p.name}
                  <small>{p.line}</small>
                </span>
                {index === active && <Check />}
              </button>
            ))}
            {!matches.length && (
              <p role="status">{t("Nenhuma pista encontrada")}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
