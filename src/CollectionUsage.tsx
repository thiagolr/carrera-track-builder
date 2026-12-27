import type { collectionUsage } from "./boxes";
import type { Part } from "./catalog";
type Usage = ReturnType<typeof collectionUsage>;

export function usagePercent({ ratio, unused }: Usage) {
  if (ratio === null) return "";
  if (ratio >= 0.9995 && unused) return ">99,9%";
  if (ratio > 0 && ratio < 0.0005) return "<0,1%";
  return ratio.toLocaleString("pt-BR", {
    style: "percent",
    maximumFractionDigits: 1,
  });
}

export function CollectionUsage({
  usage,
  parts,
}: {
  usage: Usage;
  parts: Part[];
}) {
  return (
    <div
      role="group"
      className="collectionUsage"
      aria-label="Aproveitamento da coleção"
    >
      <div>
        <b>Aproveitamento da coleção</b>
        {usage.ratio !== null && <strong>{usagePercent(usage)}</strong>}
      </div>
      {usage.total ? (
        <>
          <progress
            aria-label="Peças da coleção usadas"
            value={usage.applied}
            max={usage.total}
          />
          <span>
            {usage.applied} de {usage.total} peças e acessórios usados
          </span>
          {usage.unused ? (
            <details>
              <summary>
                {usage.unused === 1
                  ? "Sobrou 1 peça"
                  : "Sobraram " + usage.unused + " peças"}{" "}
                · Ver lista
              </summary>
              <ul>
                {usage.remaining.map(({ id, name, q }, i) => (
                  <li key={i}>
                    <span>
                      #{id} {name || parts.find((part) => part.id === id)?.name}
                    </span>
                    <b>× {q}</b>
                  </li>
                ))}
              </ul>
            </details>
          ) : (
            <div>Nenhuma peça sobrou.</div>
          )}
        </>
      ) : (
        <span>Sem peças cadastradas nesta coleção.</span>
      )}
    </div>
  );
}
