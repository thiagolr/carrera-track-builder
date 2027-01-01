import assert from "node:assert/strict";
import { chromium } from "playwright";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [1280, 390]) {
    const p = await browser.newPage({ viewport: { width, height: 840 } });
    p.setDefaultTimeout(2400);
    await p.addInitScript(() =>
      localStorage.setItem("trackbuilder.language", "pt-BR"),
    );
    await p.goto(
      new URL("./dist/CarreraTrackBuilder.html", import.meta.url).href,
    );
    await p.locator(".generateTrack").click();
    await p.getByText("Em 8", { exact: true }).click();
    await p.getByText("Substituir pista", { exact: true }).click();
    await p.getByRole("dialog").getByText("Substituir", { exact: true }).click();
    await p.reload();
    assert.match(
      await p.locator(".badge").first().innerText(),
      /Circuito fechado/,
    );
    // Generated bridges vary in length and position with the seed.
    const elevated = await p.evaluate(() => {
      const data = JSON.parse(localStorage.getItem("trackbuilder.v2"));
      return data.projects[data.active].steps.flatMap((step, index) =>
        step.elevated ? [index] : [],
      );
    });
    assert.ok(elevated.length);
    for (const index of elevated) {
      await p
        .locator('g[data-index="' + index + '"]')
        .first()
        .click();
      await p.getByText("Baixar", { exact: true }).click();
      if (
        (await p.locator(".badge").first().innerText()).includes("Sobreposição")
      )
        break;
      await p.locator("[title=Desfazer]").click();
    }
    assert.match(await p.locator(".badge").first().innerText(), /Sobreposição/);
    await p.locator("[title=Desfazer]").click();
    assert.match(
      await p.locator(".badge").first().innerText(),
      /Circuito fechado/,
    );
  }
} finally {
  await browser.close();
}
