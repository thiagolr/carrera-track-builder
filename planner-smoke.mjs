import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [1280, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 840 } });
    page.setDefaultTimeout(5000);
    const sel = (x) => page.locator(x);
    const load = () =>
      page.evaluate(() => JSON.parse(localStorage.getItem("trackbuilder.v1")));
    await page.addInitScript(() => localStorage.setItem("trackbuilder.language", "pt-BR"));
    await page.goto(
      new URL("./dist/CarreraTrackBuilder.html", import.meta.url).href,
    );
    await sel(".badge").waitFor();
    await page.evaluate(() => {
      const key = "trackbuilder.v1",
        data = JSON.parse(localStorage.getItem(key));
      data.projects[0].stock = {
        20571: 12,
        20509: 2,
        30352: 1,
        30360: 1,
        30355: 1,
        30357: 1,
        30353: 1,
        85509: 1,
        85219: 4,
        "terminal-85219": 2,
      };
      localStorage.setItem(key, JSON.stringify(data));
    });
    await page.reload();
    const before = await load();
    await sel("header .primary").click();
    await page.getByLabel("Largura").fill("180");
    await page.getByLabel("Profundidade").fill("140");
    await page.getByText("Em 8", { exact: true }).click();
    await page.getByLabel("Semente").fill("41");
    await sel(".blueprint").waitFor();
    assert.equal(await sel(".blueprint [data-guardrail]:not([data-extension])").count(), 1);
    assert.equal(await sel(".blueprint [data-extension]").count(), 1);
    assert.equal(await sel(".blueprint [data-fitting=cap]").count(), 2);
    assert.equal(await sel(".blueprint [data-fitting=support]").count(), 4);
    assert.match(await sel(".railCoverage").innerText(), /1\/12/);
    await page.screenshot({ path: ".verification/planner" + width + ".png" });
    assert.match(await sel(".requiredParts summary").innerText(), /Todas/);
    assert.match(await sel(".collectionUsage").innerText(), /100%/);
    assert.match(
      await sel(".collectionUsage").innerText(),
      /Nenhuma peça sobrou/,
    );
    await page.getByLabel("Largura").fill("20");
    await page.getByText("Nenhum traçado", { exact: false }).waitFor();
    await page.getByLabel("Largura").fill("180");
    await page.getByText("Cancelar busca").click();
    await page.keyboard.press("Escape");
    assert.deepEqual(await load(), before);
    await sel("header .primary").click();
    await page.getByLabel("Largura").fill("180");
    await page.getByLabel("Profundidade").fill("140");
    await page.getByText("Em 8", { exact: true }).click();
    await page.getByLabel("Semente").fill("41");
    await page.getByText("Usar pista").click();
    assert.equal(await sel(".badge").innerText(), "Circuito fechado");
    assert.equal((await load()).projects[0].steps.length, 16);
    assert.equal((await load()).projects[0].steps.filter(s => s.guardrail).length, 1);
    assert.equal(await sel("[data-extension]").count(), 1);
    assert.equal(await sel("[data-fitting=cap]").count(), 2);
    assert.equal(await sel("[data-fitting=support]").count(), 4);
    assert.ok((await load()).projects[0].steps.some((s) => s.elevated));
    await sel("header .primary").click();
    assert.equal(await page.getByLabel("Largura").inputValue(), "180");
    await page.keyboard.press("Escape");
    await page.evaluate(() => {
      const key = "trackbuilder.v1";
      const data = JSON.parse(localStorage.getItem(key));
      data.projects[0].line = "Evolution";
      data.projects[0].steps = [];
      data.projects[0].stock = { 20571: 6, 20509: 2, 20611: 6 };
      localStorage.setItem(key, JSON.stringify(data));
    });
    await page.reload();
    await sel("header .primary").click();
    await page.getByText("Clássico", { exact: true }).click();
    await page.getByLabel("Largura").fill("113.7");
    await page.getByLabel("Profundidade").fill("79.2");
    const limited = sel(".planner").getByLabel("Só minha coleção");
    const maximize = page.getByLabel("Usar o máximo de peças");
    await limited.uncheck();
    await maximize.check();
    assert.ok(await limited.isChecked());
    await sel(".blueprint").waitFor();
    assert.match(await sel(".planHead").innerText(), /12 peças/);
    assert.match(await sel(".collectionUsage").innerText(), /85,7%/);
    await sel(".collectionUsage summary").click();
    await sel(".planner .actions").scrollIntoViewIfNeeded();
    assert.match(await sel(".collectionUsage li").innerText(), /#20509.*× 2/s);
    await page.screenshot({ path: ".verification/usage" + width + ".png" });
    assert.ok(
      await sel(".planning article").evaluate(
        (el) => el.scrollWidth <= el.clientWidth,
      ),
    );
    await limited.uncheck();
    assert.equal(await maximize.isChecked(), false);
    await maximize.check();
    await page.getByText("Usar pista").click();
    assert.equal(await sel(".badge").innerText(), "Circuito fechado");
    assert.equal(
      (await load()).projects[0].steps.filter((s) => s.id === "20611").length,
      6,
    );
    for (const mode of ["sequencial", "livre"]) {
      if (mode === "livre") await sel(".mode").click();
      assert.match(await sel("footer").innerText(), /85,7% da coleção/);
      await sel("footer button").click();
      await sel(".collectionUsage summary").click();
      assert.match(
        await sel(".collectionUsage li").innerText(),
        /#20509.*× 2/s,
      );
      await page.screenshot({ path: ".verification/manual-" + width + ".png" });
      await page.keyboard.press("Escape");
      await page.getByTitle("Limpar pista").click();
      assert.equal(await sel(".usagePercent").innerText(), "0% da coleção");
      await page.getByTitle("Desfazer").click();
      assert.equal(await sel(".usagePercent").innerText(), "85,7% da coleção");
      await page.getByTitle("Refazer").click();
      assert.equal(await sel(".usagePercent").innerText(), "0% da coleção");
      await page.getByTitle("Desfazer").click();
    }
    await page.evaluate(() => {
      const key = "trackbuilder.v1",
        data = JSON.parse(localStorage.getItem(key));
      data.projects[0].line = "Digital 132";
      data.projects[0].stock = { 30352: 1, 20509: 1, 20571: 3 };
      data.projects[0].boxes = { 20613: 1 };
      localStorage.setItem(key, JSON.stringify(data));
    });
    await page.reload();
    await sel("header .primary").click();
    await page.getByLabel("Largura").fill("210");
    await page.getByLabel("Profundidade").fill("110");
    await sel(".mandatory summary").click();
    const query = page.getByLabel("Buscar peça obrigatória");
    await query.fill("20613");
    await sel(".mandatoryList input").check();
    await query.fill("20509");
    await sel(".mandatoryList input").check();
    assert.match(await sel(".mandatory summary").innerText(), /\(2\)/);
    await query.fill("");
    await page.getByLabel("Profundidade").fill("50");
    await page.getByText(/Não foi possível combinar/).waitFor();
    assert.equal(await sel(".blueprint").count(), 0);
    await page.getByText("Limpar seleção", { exact: true }).click();
    assert.equal(await sel(".mandatoryList input:checked").count(), 0);
    await page.getByLabel("Profundidade").fill("110");
    await page.getByLabel(/Hairpin R1.*20613/).check();
    await page.getByText(/Hairpin R1 #20613 × 1/).waitFor();
    await page.screenshot({ path: ".verification/required-" + width + ".png" });
    assert.match(await sel(".collectionUsage").innerText(), /100%/);
    await page.getByText("Usar pista", { exact: true }).click();
    assert.equal(
      (await load()).projects[0].steps.filter((s) => s.id === "20613").length,
      1,
    );
    assert.match(await sel("footer").innerText(), /0 faltam/);
    console.log(width, "ok");
    await page.close();
  }
} finally {
  await browser.close();
}

