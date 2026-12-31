import { t } from "./i18n";
import { useState } from "react";
import { Car, Plus, Search } from "lucide-react";
import models from "./cars.json";
import { boxedCars } from "./boxes";
import type { Project } from "./data";

type Model = (typeof models)[number];
export function modelFor(line: string, code?: string) {
  return models.find(
    (m) => m.line === line && (m.code === code || m.code.slice(3) === code),
  );
}
export function CarPhoto({ model }: { model: Model }) {
  const [failed, fail] = useState(false);
  return (
    <a
      className="carPhoto"
      href={model.source}
      target="_blank"
      rel="noreferrer"
      aria-label={t("Consultar modelo:") + " " + model.name}
    >
      {failed || !model.photo ? (
        <>
          <Car /> {t("Foto indisponível")}
        </>
      ) : (
        <img
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          src={
            model.photo.includes("cdn.shopify.com")
              ? model.photo + "&width=400"
              : model.photo
          }
          alt={model.name}
          onError={() => fail(true)}
        />
      )}
    </a>
  );
}
export function CarCatalog({
  p,
  edit,
  quantity,
}: {
  p: Project;
  edit: (patch: Partial<Project>) => void;
  quantity: (n: number, update: (q: number) => void) => React.ReactNode;
}) {
  const [search, setSearch] = useState("");
  const cars = p.cars ?? [];
  const included = boxedCars(p);
  const available = models.filter((m) => m.line === p.line);
  const filtered = available.filter((m) =>
    search
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .every((word) => (m.name + " " + m.code).toLowerCase().includes(word)),
  );
  if (!available.length)
    return (
      <p>
        {t("Ainda não há fotos cadastradas para")} {p.line}
        {t(". Use o cadastro manual.")}
      </p>
    );
  return (
    <>
      <h3>
        {t("Catálogo")} {p.line} · {filtered.length}
      </h3>
      <label className="search">
        <Search />
        <input
          type="search"
          placeholder={t("Buscar carro por nome ou código")}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </label>
      <p>
        {t(
          "Fotos externas disponíveis com internet. Clique na foto para consultar o modelo.",
        )}
      </p>
      {!filtered.length && (
        <p>{t("Nenhum carro encontrado. Tente outro nome ou código.")}</p>
      )}
      <div className="carGrid">
        {filtered.map((model) => {
          const { name, code } = model;
          const fromBoxes = included.get(code) ?? 0;
          const owned = cars.find(
            (c) => c.code === code || c.code === code.slice(3),
          );
          return (
            <div className="carCard" key={code}>
              <CarPhoto model={model} />
              <strong>{name}</strong>
              <small>#{code}</small>
              {fromBoxes > 0 && (
                <small>
                  {fromBoxes} {t("das caixas ·")} {fromBoxes + (owned?.q ?? 0)}{" "}
                  {t("no total")}
                </small>
              )}
              {owned ? (
                quantity(owned.q, (q) =>
                  edit({
                    cars: cars.map((c) => (c === owned ? { ...c, q } : c)),
                  }),
                )
              ) : (
                <button
                  className="example"
                  aria-label={t("Adicionar") + " " + name}
                  onClick={() =>
                    edit({ cars: [{ name, code, q: 1 }, ...cars] })
                  }
                >
                  <Plus />
                  {fromBoxes ? t("Avulso") : t("Adicionar")}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}
