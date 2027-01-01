import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [1280, 390]) {
    const p = await browser.newPage({ viewport: { width, height: 840 } });
    p.setDefaultTimeout(3000);
    p.on("pageerror", (e) => console.error(e));
    await p.addInitScript(() => localStorage.setItem("trackbuilder.language", "pt-BR"));
    await p.goto(
      new URL("./dist/CarreraTrackBuilder.html", import.meta.url).href,
    );
    await p.evaluate(() =>
      localStorage.setItem(
        "trackbuilder.v2",
        JSON.stringify({
          version: 2,
          collection: { stock: { 30352: 1 }, boxes: { 20613: 1 }, extras: [] },
          active: 0,
          projects: [
            {
              name: "Teste",
              line: "Digital 132",
              steps: [],
              angle: 0,
            },
          ],
        }),
      ),
    );
    await p.reload();
    const open = async () => {
      if (width < 760 && !(await p.locator(".cards").isVisible()))
        await p.locator('[title="Biblioteca"]').click();
    };
    await open();
    await p.getByPlaceholder("Buscar peça ou código").fill("20613");
    await p.getByText("Só minha coleção", { exact: true }).first().click();
    const card = p.locator(".card").filter({ hasText: "Hairpin R1" });
    assert.equal(await card.locator(":scope > span").innerText(), "1");
    assert.match(await card.innerText(), /17 peças/);
    assert.doesNotMatch(await card.innerText(), /conjunto|kits?/i);
    await card.click();
    console.log(width, await p.locator("footer").innerText());
    await p.screenshot({ path: ".verification/hairpin-" + width + ".png" });
    assert.match(await p.locator("footer").innerText(), /18 peças/);
    await open();
    assert.ok(await card.isDisabled());
    await p.keyboard.press("Control+z");
    assert.ok(await card.isEnabled());
    await p.keyboard.press("Control+y");
    assert.ok(await card.isDisabled());
    await p.reload();
    await p.locator('[title="Alternar modo de montagem"]').click();
    await open();
    await p.getByPlaceholder("Buscar peça ou código").fill("20613");
    await card.click();
    console.log("free", await p.locator("footer").innerText());
    assert.match(await p.locator("footer").innerText(), /35 peças/);
    await p.close();
  }
} finally {
  await browser.close();
}
