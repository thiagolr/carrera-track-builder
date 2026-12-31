import english from "./en.json";

type Language = "en" | "pt-BR";
const key = "trackbuilder.language";

function readLanguage(): Language {
  try {
    if (localStorage.getItem(key) === "pt-BR") return "pt-BR";
  } catch {
    // Storage may be disabled for standalone HTML files.
  }
  return "en";
}

export let locale = readLanguage();
function updateDocument() {
  document.documentElement.lang = locale;
  document.title = t(
    "Carrera Track Builder | Planejador de pistas de autorama",
  );
  const description = document.querySelector<HTMLMetaElement>(
    'meta[name="description"]',
  );
  if (description)
    description.content = t(
      "Crie pistas Carrera Digital 132, gere circuitos com sua coleção, compare o comprimento das faixas e descubra quais peças faltam. Grátis e sem cadastro.",
    );
}
if (typeof document !== "undefined") updateDocument();

export function changeLanguage(next: Language) {
  locale = next;
  updateDocument();
  try {
    localStorage.setItem(key, next);
    return true;
  } catch {
    return false;
  }
}

export function t(message: string): string {
  return locale === "en" && Object.hasOwn(english, message)
    ? english[message as keyof typeof english]
    : message;
}
