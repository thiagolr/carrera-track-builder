import { EmptyCollection, matchesCollection } from "./CollectionSearch";
import { t } from "./i18n";
import { useState } from "react";
import { savedBoxes as boxes, carsInBox } from "./boxes";
import type { Project } from "./data";
import { family } from "./catalog";
export function Boxes({
  search,
  collectionOnly,
  p,
  edit,
  quantity,
}: {
  search: string;
  collectionOnly: boolean;
  p: Project;
  edit: (patch: Partial<Project>) => void;
  quantity: (n: number, update: (n: number) => void) => React.ReactNode;
}) {
  const custom = p.customBoxes ?? [];

  const [owned, showOwned] = useState(false);
  const list = [
    ...custom
      .map((b, i) => ({
        ...b,
        lines: [b.line ?? p.line],
        id: "",
        source: "",
        year: "",
        photo: "",
        note: "",
        manual: "",
        set: (q: number) =>
          edit({
            customBoxes: custom.map((x, j) => (i === j ? { ...x, q } : x)),
          }),
        remove: () => edit({ customBoxes: custom.filter((_, j) => i !== j) }),
      }))
      .filter((b) => collectionOnly || b.line === p.line),
    ...boxes
      .filter(
        (b) => collectionOnly || (b.id !== "10102" && b.lines.includes(p.line)),
      )
      .map((b) => ({
        ...b,
        q: p.boxes?.[b.id] ?? 0,
        set: (q: number) => edit({ boxes: { ...p.boxes, [b.id]: q } }),
        remove: undefined,
      })),
  ]
    .filter((b) => (!collectionOnly && !owned) || b.q > 0)
    .filter((b) => matchesCollection(search, b.name, b.id, b.year));
  return (
    <>
      {!collectionOnly && (
        <div className="row">
          <label>
            <input
              type="checkbox"
              checked={owned}
              onChange={(e) => showOwned(e.target.checked)}
            />{" "}
            {t("Só minhas caixas")}
          </label>
          <span>
            {list.length} {t("resultado(s)")}
          </span>
        </div>
      )}
      <div className="packList">
        {list.map((b, i) => (
          <div className="boxCard" key={b.id || i}>
            <div className="row">
              <b>
                {b.name}
                <small>
                  {b.id ? (
                    <a href={b.source} target="_blank" rel="noreferrer">
                      {b.id !== "10102" && "#" + b.id + " · "}{" "}
                      {b.year && b.year + " · "}
                      {t("Fonte")}
                    </a>
                  ) : (
                    t("Personalizada")
                  )}
                  {b.manual && (
                    <>
                      {" "}
                      ·{" "}
                      <a href={b.manual} target="_blank" rel="noreferrer">
                        {t("Referência adicional")}
                      </a>
                    </>
                  )}
                </small>
              </b>
              {quantity(b.q, b.set)}
            </div>
            {b.photo && <BoxPhoto src={b.photo} name={b.name} code={b.id} />}
            {carsInBox(b.id).map((m) => (
              <div key={m.code}>
                1 × {m.name} · #{m.code.slice(3)}
              </div>
            ))}
            {["90986", "30021"].includes(b.id) && (
              <p>
                {t(
                  "Carros à escolha. Adicione os modelos escolhidos em Carros.",
                )}
              </p>
            )}
            {b.id === "30052" && <p>{t("Sem carros.")}</p>}
            {Object.entries(b.items).map(([id, n]) => (
              <div key={id}>
                {n} × {family(b.lines[0]).parts.find((a) => a.id === id)?.name}{" "}
                · {id.includes("-") ? t("ID interno") + " " + id : "#" + id}
              </div>
            ))}
            {b.note && <p>{t(b.note)}</p>}
            {b.remove && !b.q && (
              <button onClick={b.remove}>{t("Excluir cadastro")}</button>
            )}
          </div>
        ))}
      </div>
      {!list.length && <EmptyCollection filtered={!!search.trim() || owned} />}
    </>
  );
}

function BoxPhoto({
  src,
  name,
  code,
}: {
  src: string;
  name: string;
  code: string;
}) {
  const [failed, setFailed] = useState(false);
  return failed ? (
    <button className="photoRetry" onClick={() => setFailed(false)}>
      {t("Foto indisponível · Tentar novamente")}
    </button>
  ) : (
    <img
      className="boxPhoto"
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      src={src}
      alt={t("Caixa") + " " + name + " #" + code}
      onError={() => setFailed(true)}
    />
  );
}
