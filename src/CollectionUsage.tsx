import { t, locale } from "./i18n";
import type { collectionUsage } from "./boxes";
import type { Part } from "./catalog";
type Usage = ReturnType<typeof collectionUsage>;

export function usagePercent({ ratio, unused }: Usage) {
  if (ratio === null) return "";
  if (ratio >= 0.9995 && unused) return locale === "en" ? ">99.9%" : ">99,9%";
  if (ratio > 0 && ratio < 0.0005) return locale === "en" ? "<0.1%" : "<0,1%";
  return ratio.toLocaleString(locale, {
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
      aria-label={t("Aproveitamento da coleção")}
    >
      <div>
        <b>{t("Aproveitamento da coleção")}</b>
        {usage.ratio !== null && <strong>{usagePercent(usage)}</strong>}
      </div>
      {usage.total ? (
        <>
          <progress
            aria-label={t("Peças da coleção usadas")}
            value={usage.applied}
            max={usage.total}
          />
          <span>
            {usage.applied} {t("de")} {usage.total}{" "}
            {t("peças e acessórios usados")}
          </span>
          {usage.unused ? (
            <details>
              <summary>
                {usage.unused === 1
                  ? t("Sobrou 1 peça")
                  : t("Sobraram") + " " + usage.unused + " " + t("peças")}{" "}
                {t("· Ver lista")}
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
            <div>{t("Nenhuma peça sobrou.")}</div>
          )}
        </>
      ) : (
        <span>{t("Sem peças cadastradas nesta coleção.")}</span>
      )}
    </div>
  );
}
