import { t } from "./i18n";
import { Search, Boxes } from "lucide-react";
import { lines } from "./catalog";

export function matchesCollection(
  query: string,
  name: string,
  code = "",
  year = "",
) {
  if (!query.trim()) return true;
  const fullCode = /^\d{5}$/.test(code) ? "200" + code : code;
  const text = [name, fullCode, year].join(" ").toLowerCase();
  return query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .every((word) => text.includes(word.replace(/^#/, "")));
}

export function CollectionSearch({
  query,
  change,
  line,
  selectLine,
}: {
  query: string;
  change: (value: string) => void;
  line?: string;
  selectLine: (line: string) => void;
}) {
  const label = t("Buscar por nome ou código");
  return (
    <div className="collectionSearch">
      <label className="search">
        <Search />
        <input
          type="search"
          aria-label={label}
          placeholder={label}
          value={query}
          onChange={(e) => change(e.target.value)}
        />
      </label>
      {line && (
        <select
          className="catalogLine"
          aria-label={t("Linha do catálogo")}
          value={line}
          onChange={(e) => selectLine(e.target.value)}
        >
          {lines.map((l) => (
            <option key={l}>{l}</option>
          ))}
        </select>
      )}
    </div>
  );
}

export function EmptyCollection({ filtered }: { filtered: boolean }) {
  const Icon = filtered ? Search : Boxes;
  return (
    <div className="emptyCollection" role="status">
      <Icon aria-hidden="true" />
      {filtered
        ? t("Nenhum resultado. Tente outro nome ou código.")
        : t("Ainda não há itens nesta aba.")}
    </div>
  );
}
