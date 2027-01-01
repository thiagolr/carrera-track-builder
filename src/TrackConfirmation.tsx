import { useId, type ReactNode, type RefObject } from "react";
import { Replace, Trash2 } from "lucide-react";
import { t } from "./i18n";

export function TrackConfirmation({
  dialog,
  action,
  name,
  onConfirm,
}: {
  dialog: RefObject<HTMLDialogElement | null>;
  action: "clear" | "replace" | "delete";
  name: string;
  onConfirm: () => void;
}) {
  const deleting = action === "delete";
  const clear = action === "clear";
  return (
    <ConfirmationDialog
      dialog={dialog}
      icon={action === "replace" ? <Replace /> : <Trash2 />}
      title={
        deleting
          ? t("Excluir esta pista?")
          : (clear ? t("Limpar pista") : t("Substituir pista")) + "?"
      }
      confirmLabel={
        deleting ? t("Excluir") : clear ? t("Limpar") : t("Substituir")
      }
      onConfirm={onConfirm}
    >
      {deleting ? (
        <>
          <strong>“{name}”</strong> {t("será excluída permanentemente.")}
        </>
      ) : (
        <>
          {clear
            ? t("Todas as peças serão removidas de")
            : t("A pista gerada substituirá o traçado de")}{" "}
          <strong>“{name}”</strong>. {t("Você pode desfazer essa alteração.")}
        </>
      )}
    </ConfirmationDialog>
  );
}

export function ConfirmationDialog({
  dialog,
  title,
  icon,
  children,
  confirmLabel,
  onConfirm,
  onClose,
}: {
  dialog: RefObject<HTMLDialogElement | null>;
  title: string;
  icon: ReactNode;
  children: ReactNode;
  confirmLabel: string;
  onConfirm: () => void;
  onClose?: () => void;
}) {
  const id = useId();
  return (
    <dialog
      ref={dialog}
      className="trackConfirmation"
      aria-labelledby={id}
      aria-describedby={id + "-description"}
      onKeyDown={(event) => event.stopPropagation()}
      onClose={onClose}
    >
      <h3 id={id}>
        {icon}
        {title}
      </h3>
      <p id={id + "-description"}>{children}</p>
      <div className="confirmationButtons">
        <button onClick={() => dialog.current?.close()}>{t("Cancelar")}</button>
        <button
          className="primary"
          onClick={() => {
            dialog.current?.close();
            onConfirm();
          }}
        >
          {confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
