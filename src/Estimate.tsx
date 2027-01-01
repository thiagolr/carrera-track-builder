import { t } from "./i18n";

export function Estimate() {
  const label = t("As medidas são estimadas.");
  return (
    <span className="estimate" title={label} aria-label={label}>
      ≈
    </span>
  );
}

export function measurement(value: string) {
  return value.startsWith("≈") ? (
    <>
      <Estimate />
      {value.slice(1)}
    </>
  ) : (
    value
  );
}
