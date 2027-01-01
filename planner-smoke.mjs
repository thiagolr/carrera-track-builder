import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [1280, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 840 } });
    page.setDefaultTimeout(5000);
    const sel = (x) => page.locator(x);
    const load = () =>
      page.evaluate(() => JSON.parse(localStorage.getItem("trackbuilder.v2")));
    await page.addInitScript(() => localStorage.setItem("trackbuilder.language", "pt-BR"));
    await page.goto(
      new URL("./dist/CarreraTrackBuilder.html", import.meta.url).href,
    );
    await sel(".badge").waitFor();
    await page.evaluate(() => {
      const key = "trackbuilder.v2",
        data = JSON.parse(localStorage.getItem(key));
      data.collection.stock = {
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
    await sel(".toolStrip > .generateTrack").click();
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
    await sel(".toolStrip > .generateTrack").click();
    await page.getByLabel("Largura").fill("180");
    await page.getByLabel("Profundidade").fill("140");
    await page.getByText("Em 8", { exact: true }).click();
    await page.getByLabel("Semente").fill("41");
    const replace = page.getByText("Substituir pista", { exact: true });
    const dialog = page.getByRole("dialog", { name: "Substituir pista?" });
    const confirm = dialog.getByRole("button", { name: "Substituir", exact: true });
    await replace.click();
    await dialog.waitFor();
    assert.ok((await dialog.innerText()).includes(before.projects[0].name));
    await dialog.screenshot({ path: ".verification/replace" + width + ".png" });
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    assert.ok(await replace.isVisible());
    await replace.click();
    await dialog.getByText("Cancelar").click();
    assert.deepEqual(await load(), before);
    assert.ok(await replace.isVisible());
    await replace.click();
    await confirm.click();
    assert.equal(await sel(".badge").innerText(), "Circuito fechado");
    assert.equal((await load()).projects[0].steps.length, 16);
    assert.equal((await load()).projects[0].steps.filter(s => s.guardrail).length, 1);
    assert.equal(await sel("[data-extension]").count(), 1);
    assert.equal(await sel("[data-fitting=cap]").count(), 2);
    assert.equal(await sel("[data-fitting=support]").count(), 4);
    assert.ok((await load()).projects[0].steps.some((s) => s.elevated));
    await sel(".toolStrip > .generateTrack").click();
    assert.equal(await page.getByLabel("Largura").inputValue(), "180");
    await page.keyboard.press("Escape");
    await page.evaluate(() => {
      const key = "trackbuilder.v2";
      const data = JSON.parse(localStorage.getItem(key));
      data.projects[0].line = "Evolution";
      data.projects[0].steps = [];
      data.collection.stock = { 20571: 6, 20509: 2, 20611: 6 };
      localStorage.setItem(key, JSON.stringify(data));
    });
    await page.reload();
    await sel(".toolStrip > .generateTrack").click();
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
    await replace.click();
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
      await page.getByRole("dialog").getByText("Limpar", { exact: true }).click();
      assert.equal(await sel(".usagePercent").innerText(), "0% da coleção");
      await page.getByTitle("Desfazer").click();
      assert.equal(await sel(".usagePercent").innerText(), "85,7% da coleção");
      await page.getByTitle("Refazer").click();
      assert.equal(await sel(".usagePercent").innerText(), "0% da coleção");
      await page.getByTitle("Desfazer").click();
    }
    await page.evaluate(() => {
      const key = "trackbuilder.v2",
        data = JSON.parse(localStorage.getItem(key));
      data.projects[0].line = "Digital 132";
      data.collection.stock = { 30352: 1, 20509: 1, 20571: 3 };
      data.collection.boxes = { 20613: 1 };
      localStorage.setItem(key, JSON.stringify(data));
    });
    await page.reload();
    await sel(".toolStrip > .generateTrack").click();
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
    await replace.click();
    await confirm.click();
    assert.equal(
      (await load()).projects[0].steps.filter((s) => s.id === "20613").length,
      1,
    );
    assert.match(await sel("footer").innerText(), /0 faltam/);
    const original = await load();
    await sel(".generateTrack").click();
    const saveNew = sel(".saveNewTrack");
    await saveNew.waitFor();
    await sel(".toast").waitFor({ state: "hidden" });
    await sel(".planner .actions").screenshot({path: ".verification/save" + width + ".png"});
    await saveNew.click();
    const naming = page.getByRole("dialog", { name: "Salvar como nova pista" });
    const input = naming.getByLabel("Nome da pista");
    const automatic = "Circuito 02";
    assert.equal(await input.inputValue(), automatic);
    assert.equal(await input.evaluate((el) => el.selectionEnd - el.selectionStart), automatic.length);
    await naming.screenshot({ path: ".verification/name" + width + ".png" });
    await input.fill("Teste");
    await page.keyboard.press("Escape");
    await naming.waitFor({ state: "hidden" });
    assert.deepEqual(await load(), original);
    await saveNew.click();
    assert.equal(await input.inputValue(), automatic);
    await naming.getByText("Cancelar").click();
    assert.deepEqual(await load(), original);
    await saveNew.click();
    const chosen = width === 390 ? automatic : "São Paulo 24h";
    if (width === 390) await naming.getByText("Salvar", {exact: true}).click();
    else {
      await input.fill(chosen);
      await input.press("Enter");
    }
    await sel(".planner").waitFor({ state: "hidden" });
    const saved = await load();
    assert.equal(saved.active, original.projects.length);
    assert.equal(saved.projects.length, original.projects.length + 1);
    assert.deepEqual(saved.projects.slice(0, -1), original.projects);
    assert.deepEqual(saved.collection, original.collection);
    assert.equal(saved.projects.at(-1).name, chosen);
    assert.equal(await sel(".badge").innerText(), "Circuito fechado");
    await page.reload();
    await sel(".badge").waitFor();
    assert.deepEqual(await load(), saved);
    console.log(width, "ok");
    await page.close();
  }
} finally {
  await browser.close();
}

