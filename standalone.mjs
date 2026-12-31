import { readFileSync, writeFileSync } from "node:fs";
const html = readFileSync("dist/index.html", "utf8");
const inline = html
  .replace(
    'href="./favicon.svg"',
    'href="data:image/svg+xml;base64,' +
      readFileSync("dist/favicon.svg").toString("base64") +
      '"',
  )
  .replace(
    /<script [^>]*src="([^"]+)"><\/script>/,
    (_, src) =>
      '<script type="module">' +
      readFileSync("dist/" + src, "utf8").replace(/<\/script/gi, "<\\/script") +
      "</script>",
  )
  .replace(
    /<link rel="stylesheet" [^>]*href="([^"]+)">/,
    (_, src) => "<style>" + readFileSync("dist/" + src, "utf8") + "</style>",
  );
if (inline.includes('="./assets/'))
  throw Error("External resources found in standalone HTML");
writeFileSync("dist/CarreraTrackBuilder.html", inline);
