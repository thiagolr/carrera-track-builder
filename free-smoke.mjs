import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [1280, 390]) {
    const page = await browser.newPage({
      viewport: { width, height: 840 },
      hasTouch: true,
    });
    page.setDefaultTimeout(3000);
    page.on("pageerror", console.error);
    await page.addInitScript(() => localStorage.setItem("trackbuilder.language", "pt-BR"));
    await page.goto(
      new URL("./dist/CarreraTrackBuilder.html", import.meta.url).href,
    );
    const loc = (s) => page.locator(s);
    const state = () =>
      page.evaluate(
        () => JSON.parse(localStorage.getItem("trackbuilder.v2")).projects[0],
      );
    const click = async (s) => loc(s).click();
    const shot = (stage) =>
      page.screenshot({ path: ".verification/free" + width + stage + ".png" });
    await click(".bar .direction");
    assert.equal(await loc(".direction").getAttribute("title"), "Curvas para a esquerda");
    await click(".bar .direction");
    await click(".mode");
    await loc(".freeTools").waitFor();
    await shot("start");
    const box = await loc('[data-index="1"]').boundingBox();
    let x = box.x + box.width / 2,
      y = box.y + box.height / 2;
    async function drag(ax, ay, bx, by) {
      await page.mouse.move(ax, ay);
      await page.mouse.down();
      await page.mouse.move(bx, by, { steps: 8 });
      await page.mouse.up();
      await page.waitForTimeout(90);
    }
    const dy = width > 760 ? -95 : -108;
    await drag(x, y, x, y + dy);
    await shot("split");
    assert.equal((await state()).free[0].next, null);
    assert.equal(await loc(".badge").innerText(), "2 trechos");
    await click('[title="Girar 15° à direita"]');
    assert.ok((await state()).free[1].a > 0);
    await click('[title="Desfazer"]');
    await drag(x, y + dy, x + 3, y + 2);
    await shot("joined");
    const joined = await state();
    assert.equal(joined.free[0].next, 1);
    assert.equal(joined.free[1].next, 2);
    assert.equal(await loc(".badge").innerText(), "Circuito fechado");
    await click('[title="Desconectar somente a saída"]');
    assert.equal(await loc(".badge").innerText(), "Pista aberta");
    await page.getByText("Fechar", { exact: true }).click();
    await click('[title="Desconectar somente a saída"]');
    const piece = async (i) =>
      loc('[data-index="' + i + '"]:not([data-turn])').boundingBox();
    const other = await piece(7);
    await page.mouse.click(
      other.x + other.width / 2,
      other.y + other.height / 2,
    );
    await click('[title="Desconectar somente a saída"]');
    assert.equal(await loc(".badge").innerText(), "2 trechos");
    await page.getByText("Trecho", { exact: true }).click();
    const fifth = await piece(5),
      gx = fifth.x + fifth.width / 2,
      gy = fifth.y + fifth.height / 2;
    await drag(gx, gy, gx + 35, gy - 55);
    assert.match(await loc(".sections").innerText(), /de 2/);
    await shot("group");
    const split = await state();
    await page.keyboard.press("Delete");
    const remaining = await state();
    assert.deepEqual(remaining.steps, split.steps.filter((_, i) => i < 2 || i > 7));
    assert.equal(remaining.free[1].next, null);
    assert.equal(remaining.free[2].next, 3);
    await page.keyboard.press("Control+z");
    assert.deepEqual(await state(), split);
    await drag(gx + 35, gy - 55, gx, gy);
    assert.equal(await loc(".badge").innerText(), "Circuito fechado");
    await page.reload();
    assert.equal(await loc(".badge").innerText(), "Circuito fechado");
    await click(".mode");
    assert.equal(await loc(".badge").innerText(), "Circuito fechado");
    await click('[title="Limpar pista"]');
    const clear = page.getByRole("dialog", { name: "Limpar pista?" });
    const original = await state();
    await clear.screenshot({ path: ".verification/clear" + width + ".png" });
    await page.keyboard.press("Escape");
    await clear.waitFor({ state: "hidden" });
    assert.deepEqual(await state(), original);
    await page.getByTitle("Limpar pista").click();
    await clear.getByText("Cancelar").click();
    assert.deepEqual(await state(), original);
    await page.getByTitle("Limpar pista").click();
    await page.getByRole("dialog").getByText("Limpar", { exact: true }).click();
    await click(".mode");
    if (width < 760) await click('[title="Biblioteca"]');
    await loc(".card").first().click();
    const svg = await loc(".canvas").boundingBox();
    await page.touchscreen.tap(svg.x + svg.width / 2, svg.y + svg.height / 2);
    await loc('[data-index="0"]:not([data-turn])').waitFor();
    assert.equal((await state()).free.length, 2);
    assert.equal((await state()).steps[1].id, "30352");
    const handle = await loc("[data-turn]").boundingBox();
    const hx = handle.x + handle.width / 2,
      hy = handle.y + handle.height / 2;
    await drag(hx, hy, hx + 54, hy + 54);
    assert.ok(Math.abs((await state()).free[0].a - Math.PI / 2) < 0.05);
    await click('[title="Desfazer"]');
    if (width < 760) await click('[title="Biblioteca"]');
    await loc(".card").first().click();
    await page.touchscreen.tap(
      svg.x + svg.width / 2,
      svg.y + svg.height / 2 + 130,
    );
    assert.equal((await state()).free.length, 3);
    await click(".mode");
    await page.locator("article .row").first().click();
    const after = await page.evaluate(() =>
      JSON.parse(localStorage.getItem("trackbuilder.v2")),
    );
    assert.equal(after.projects[0].free.length, 3);
    assert.equal(after.projects[after.active].steps.length, 2);
    assert.equal(after.projects[after.active].free, undefined);
    console.log(width, "ok");
    await page.close();
  }
} finally {
  await browser.close();
}

