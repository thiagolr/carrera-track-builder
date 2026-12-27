import { useState } from "react";
import { boxes, carsInBox } from "./boxes";
import type { Project } from "./data";
import { family } from "./catalog";
export function Boxes({
  p,
  edit,
  quantity,
}: {
  p: Project;
  edit: (patch: Partial<Project>) => void;
  quantity: (n: number, update: (n: number) => void) => React.ReactNode;
}) {
  const { parts } = family(p.line, p.profile);
  const custom = p.customBoxes ?? [];
  const [search, filter] = useState("");
  const [owned, showOwned] = useState(false);
  const [creating, create] = useState(false);
  const [items, update] = useState<Record<string, number>>({});
  const [name, rename] = useState("");
  if (creating)
    return (
      <>
        <p>
          Informe a composição de uma caixa. Conte cada desvio completo uma vez.
        </p>
        <label className="search">
          <input
            placeholder="Nome ou código da caixa"
            maxLength={80}
            value={name}
            onChange={(e) => rename(e.target.value)}
          />
        </label>
        {parts.map((a) => (
          <div className="row" key={a.id}>
            <span>
              {a.name}
              <small>#{a.id}</small>
            </span>
            {quantity(items[a.id] ?? 0, (q) => update({ ...items, [a.id]: q }))}
          </div>
        ))}
        <div className="boxActions">
          <button onClick={() => create(false)}>Voltar</button>
          <button
            className="primary"
            disabled={!name.trim() || !Object.values(items).some(Boolean)}
            onClick={() => {
              edit({
                customBoxes: [
                  {
                    name: name.trim(),
                    items: Object.fromEntries(
                      Object.entries(items).filter(([, n]) => n),
                    ),
                    q: 1,
                  },
                  ...custom,
                ],
              });
              create(false);
              rename("");
              update({});
              filter("");
            }}
          >
            Adicionar caixa
          </button>
        </div>
      </>
    );
  const list = [
    ...custom.map((b, i) => ({
      ...b,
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
    })),
    ...boxes
      .filter((b) => b.lines.includes(p.line))
      .map((b) => ({
        ...b,
        q: p.boxes?.[b.id] ?? 0,
        set: (q: number) => edit({ boxes: { ...p.boxes, [b.id]: q } }),
        remove: undefined,
      })),
  ]
    .filter((b) => !owned || b.q > 0)
    .filter((b) =>
      (
        b.name +
        " " +
        (b.year ?? "") +
        " " +
        (b.id ? "#200" + b.id + " #" + b.id : "")
      )
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
    );
  return (
    <>
      <p>
        {p.line} · Ajuste a quantidade de caixas para somar ou retirar peças e
        carros da coleção. Só os componentes listados entram no estoque.
      </p>
      <label className="search">
        <input
          placeholder="Buscar set por nome ou código ou ano"
          value={search}
          onChange={(e) => filter(e.target.value)}
        />
      </label>
      <div className="row">
        <label>
          <input
            type="checkbox"
            checked={owned}
            onChange={(e) => showOwned(e.target.checked)}
          />{" "}
          Só minhas caixas
        </label>
        <span>{list.length} resultado(s)</span>
      </div>
      {parts.length > 0 && (
        <button className="example" onClick={() => create(true)}>
          + Cadastrar caixa personalizada
        </button>
      )}
      {list.map((b, i) => (
        <div className="boxCard" key={b.id || i}>
          <div className="row">
            <b>
              {b.name}
              <small>
                {b.id ? (
                  <a href={b.source} target="_blank" rel="noreferrer">
                    #{b.id} · {b.year && b.year + " · "}Fonte
                  </a>
                ) : (
                  "Personalizada"
                )}
                {b.manual && (
                  <>
                    {" "}
                    ·{" "}
                    <a href={b.manual} target="_blank" rel="noreferrer">
                      Referência adicional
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
            <p>Carros à escolha. Adicione os modelos escolhidos em Carros.</p>
          )}
          {b.id === "30052" && <p>Sem carros.</p>}
          {Object.entries(b.items).map(([id, n]) => (
            <div key={id}>
              {n} × {parts.find((a) => a.id === id)?.name} ·{" "}
              {id.includes("-") ? "ID interno " + id : "#" + id}
            </div>
          ))}
          {b.note && <p>{b.note}</p>}
          {b.remove && !b.q && (
            <button onClick={b.remove}>Excluir cadastro</button>
          )}
        </div>
      ))}
      {!list.length && <p>Nenhuma caixa encontrada para esta linha.</p>}
      {!parts.length && (
        <p>Cadastre a geometria da pista para disponibilizar peças.</p>
      )}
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
      Foto indisponível · Tentar novamente
    </button>
  ) : (
    <img
      className="boxPhoto"
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      src={src}
      alt={"Caixa " + name + " #" + code}
      onError={() => setFailed(true)}
    />
  );
}
