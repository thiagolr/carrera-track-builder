import { chromium } from "playwright";
import { createServer, preview } from "vite";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
// Keep a known straight span available for the manual lane-change test.
const fixtures = await createServer({ server: { middlewareMode: true, hmr: false } });
const { digitalDemo } = await fixtures.ssrLoadModule("/src/data.ts");
const { stock, extras, ...digitalTrack } = digitalDemo();
await fixtures.close();
const server = await preview({ preview: { host: "127.0.0.1" } });
try {
  const browser = await chromium.launch({
    channel: process.env.CHROME_CHANNEL || "chrome",
  });
  try {
    for (const width of [1280, 390]) {
      const page = await browser.newPage({ viewport: { width, height: 840 } });
      async function replaceTrack() {
        await page.getByText("Substituir pista", { exact: true }).click();
        const dialog = page.getByRole("dialog");
        if (await dialog.isVisible())
          await dialog.getByText("Substituir", { exact: true }).click();
      }
      page.setDefaultTimeout(3500);
      await page.route(/^https:\/\//, (route) =>
        route.fulfill({
          contentType: "image/svg+xml",
          body: '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="100"><rect width="120" height="100"/></svg>',
        }),
      );
      page.on("pageerror", (e) => console.error(e));
      await page.addInitScript(() =>
        localStorage.setItem("trackbuilder.language", "pt-BR"),
      );
      await page.goto(
        width === 390
          ? new URL("./dist/CarreraTrackBuilder.html", import.meta.url).href
          : server.resolvedUrls.local[0],
      );
      await page.locator(".badge").waitFor();
      await page.screenshot({ path: ".verification/" + width + ".png" });
      console.log(width, await page.locator("footer").innerText());
      assert.equal(
        await page.locator(".badge").innerText(),
        "Circuito fechado",
      );
      await page.locator(".collection").click();
      const openCars = () =>
        page.locator(".collectionNav nav button").nth(1).click();
      for (const tab of await page.locator(".collectionNav nav button").all()) {
        await tab.click();
        await page.getByText("Ainda não há itens nesta aba.").waitFor();
        await page
          .getByPlaceholder("Buscar por nome ou código")
          .fill("unknown-xyz");
        await page
          .getByText("Nenhum resultado. Tente outro nome ou código.")
          .waitFor();
      }
      for (const add of await page.locator(".stockActions button").all()) {
        await add.click();
        const field = await page
          .locator(".collectionSearch .search")
          .boundingBox();
        const line = await page.locator(".catalogLine").boundingBox();
        assert.equal(line.height, field.height);
        assert.ok(line.x >= field.x + field.width);
      }
      await page.locator(".addCars").click();
      await page.getByPlaceholder("Buscar por nome ou código").fill("30793");
      await page.locator(".carCard button").click();
      await page.waitForFunction(
        () => document.querySelector(".carCard img")?.naturalWidth > 0,
      );
      await openCars();
      await page.locator(".stockItem .carPhoto").waitFor();
      await page.locator(".garage [aria-label^='Excluir']").click();
      await page.locator(".addCars").click();
      await page.locator(".garage summary").click();
      await page.getByLabel("Modelo do carro").fill("GT teste");
      await page.getByLabel("Código do carro").fill("0012");
      await page.getByLabel("Quantidade de carros").fill("2");
      await page.getByText("Adicionar carro").click();
      await openCars();
      await page.getByPlaceholder("Buscar por nome ou código").fill("GT #0012");
      await page.getByText("#0012").waitFor();
      await page.reload();
      await page.locator(".collection").click();
      await openCars();

      assert.equal(await page.locator(".qty input").inputValue(), "2");
      assert.ok(
        await page
          .locator(".garage")
          .evaluate((el) => el.scrollWidth <= el.clientWidth),
      );
      await page.getByLabel("Excluir GT teste").click();
      await page.locator(".stockActions button").first().click();
      assert.deepEqual(
        (await page.locator(".stockRows h4").allTextContents()).slice(0, 2),
        ["Retas", "Curvas"],
      );
      assert.ok(
        await page.locator(".stockItem .partImage svg").first().isVisible(),
      );
      await page.locator(".stockRows .qty button").nth(1).click();
      await page.keyboard.press("Escape");
      await page.reload();
      assert.equal(await page.locator(".collection b").textContent(), "1");
      await page.locator(".toolStrip > .generateTrack").click();
      await replaceTrack();
      await page.locator('[title="Limpar pista"]').click();
      await page.getByRole("dialog").getByText("Limpar", { exact: true }).click();
      const redo = page.locator('[title="Refazer"]');
      for (const shortcut of ["Control+y", "Control+Shift+z"]) {
        await page.keyboard.press("Control+z");
        assert.equal(
          await page.locator(".badge").innerText(),
          "Circuito fechado",
        );
        assert.ok(await redo.isEnabled());
        await page.keyboard.press(shortcut);
        assert.ok(await redo.isDisabled());
      }
      if (width < 760) await page.getByText("Abrir biblioteca").click();
      await page.locator(".card").first().click();
      assert.equal(await page.locator(".badge").innerText(), "Pista aberta");
      await page.locator(".myTracks").click();
      assert.deepEqual(
        await page.locator("[name=line] option").allTextContents(),
        ["Digital 132", "Digital 124", "Evolution"],
      );
      for (const line of ["Digital 132", "Digital 124"]) {
        await page.locator("[name=line]").selectOption(line);
        await page.getByText("Criar", { exact: true }).click();
        await page.locator(".collection").click();
        await page.locator(".stockActions button").first().click();
        for (const id of [
          "30368",
          "30371",
          "20596",
          line === "Digital 132" ? "30326" : "20768",
        ]) {
          await page
            .locator(".stockItem")
            .filter({ hasText: id })
            .first()
            .waitFor();
        }
        await page.keyboard.press("Escape");
        await page.locator(".myTracks").click();
      }
      await page.locator("[name=line]").selectOption("Evolution");
      await page.getByText("Criar", { exact: true }).click();
      await page.locator(".collection").click();
      await page.locator(".stockActions button").first().click();
      for (const id of ["20518", "20515", "20568", "20579", "20587"]) {
        await page
          .locator(".stockItem")
          .filter({ hasText: id })
          .first()
          .waitFor();
      }
      assert.equal(
        await page.locator(".stockItem").filter({ hasText: "30352" }).count(),
        0,
      );
      await page.keyboard.press("Escape");
      await page.locator(".toolStrip > .generateTrack").click();
      await replaceTrack();
      assert.equal(
        await page.locator(".badge").innerText(),
        "Circuito fechado",
      );
      await page.locator(".line").click();
      await page.locator(".pickerResults button").first().click();
      await page.evaluate((track) => {
        const key = "trackbuilder.v2";
        const data = JSON.parse(localStorage.getItem(key));
        data.active = data.projects.push(track) - 1;
        localStorage.setItem(key, JSON.stringify(data));
      }, digitalTrack);
      await page.reload();
      await page.locator(".routes").waitFor();
      assert.equal(
        await page.locator(".badge").innerText(),
        "Circuito fechado",
      );
      if (width > 760) await page.getByText("Trocas", { exact: true }).click();
      await page.screenshot({ path: ".verification/digital" + width + ".png" });
      await page.locator(".routes").click();
      const route = page.locator("article button.row").first();
      const wasDirect = (await route.innerText()).includes("Direta");
      await route.click();
      await page.reload();
      await page.locator(".routes").click();
      assert.match(
        await page.locator("article button.row").first().innerText(),
        wasDirect ? /Desvio ativo/ : /Direta/,
      );
      await page.keyboard.press("Escape");
      if (width < 760) await page.locator('[title="Biblioteca"]').click();
      await page.getByText("Digitais", { exact: true }).click();
      await page.getByText("AppConnect", { exact: true }).click();
      await page.locator("article button.row").first().click();
      await page.getByText("Trocas", { exact: true }).click();
      await page.getByText("Double Lane Change", { exact: true }).click();
      await page.locator("article button.row").first().click();
      assert.equal(
        await page.locator(".badge").innerText(),
        "Circuito fechado",
      );
      await page.locator(".toolStrip > .generateTrack").click();
      await page.getByText("Incluir módulos digitais").click();
      await replaceTrack();
      assert.equal(await page.locator(".routes").count(), 1);
      assert.equal(
        await page.locator(".badge").innerText(),
        "Circuito fechado",
      );
      await page.locator(".collection").click();
      assert.equal(await page.locator(".packPane").count(), 0);
      await page.locator(".addSets").click();
      await page.getByPlaceholder("Buscar por nome ou código").fill("20030367");
      await page.locator(".boxCard .qty button").last().click();
      assert.equal(await page.locator("article").count(), 0);
      assert.equal(await page.locator(".stockRows").count(), 0);
      await page.locator(".collectionNav nav button").nth(2).click();
      assert.equal(await page.locator(".boxCard").count(), 1);
      await page.getByPlaceholder("Buscar por nome ou código").fill("#30367");
      assert.equal(await page.locator(".boxCard").count(), 1);
      assert.ok(
        await page
          .locator(".packPane")
          .evaluate((el) => el.scrollWidth <= el.clientWidth),
      );
      await page.reload();
      assert.equal(await page.locator(".collection b").textContent(), "8");
      await page.locator(".collection").click();
      assert.equal(await page.locator(".packPane").count(), 0);
      await page.locator(".addSets").click();
      assert.equal(
        await page.getByText("+ Cadastrar caixa personalizada").count(),
        0,
      );
      await page.locator(".addParts").click();
      await page.locator(".stockRows .qty button").nth(1).click();
      assert.equal(await page.locator(".collection b").textContent(), "9");
      await page.keyboard.press("Escape");
      await page.locator('[title="Configurações"]').click();
      const saved = () =>
        page.evaluate(() =>
          JSON.parse(localStorage.getItem("trackbuilder.v2")),
        );
      const before = await saved();
      assert.ok(before.projects.length > 1);
      const [download] = await Promise.all([
        page.waitForEvent("download"),
        page.getByText("Exportar backup").click(),
      ]);
      const file = await download.path();
      assert.deepEqual(JSON.parse(await readFile(file, "utf8")), before);
      await page.keyboard.press("Escape");
      await page.locator(".collection").click();
      await page.locator(".stockActions button").first().click();
      assert.deepEqual(
        (await page.locator(".stockRows h4").allTextContents()).slice(0, 2),
        ["Retas", "Curvas"],
      );
      assert.ok(
        await page.locator(".stockItem .partImage svg").first().isVisible(),
      );
      await page.locator(".stockRows .qty button").nth(1).click();
      assert.notDeepEqual(await saved(), before);
      await page.keyboard.press("Escape");
      await page.locator('[title="Configurações"]').click();
      await page.locator('input[type="file"]').setInputFiles(file);
      await page.getByRole("dialog").getByText("Importar", { exact: true }).click();
      await page.waitForSelector("article", { state: "hidden" });
      assert.deepEqual(await saved(), before);
      await page.locator(".collection").click();
      assert.equal(await page.locator(".packPane").count(), 0);
      await page.locator(".addSets").click();
      const setSearch = page.getByPlaceholder("Buscar por nome ou código");
      for (const code of [
        "30021",
        "30052",
        "90986",
        "30127",
        "30130",
        "30137",
        "30168",
        "30176",
      ]) {
        await setSearch.fill(code);
        const card = page.locator(".boxCard");
        assert.equal(await card.count(), 1);
        assert.match(
          await card.locator("img.boxPhoto").getAttribute("src"),
          /^https:/,
        );
        const image = card.locator("img.boxPhoto");
        await image.scrollIntoViewIfNeeded();
        await image.evaluate((img) => img.decode());
        assert.ok(await image.isVisible());
        assert.ok(
          await page
            .locator(".packPane")
            .evaluate((el) => el.scrollWidth <= el.clientWidth),
        );
      }
      await setSearch.fill("2007");
      await page
        .locator(".boxCard")
        .filter({ hasText: "Speed Champs" })
        .locator(".qty button")
        .last()
        .click();
      await page.getByText("Só minhas caixas").click();
      assert.equal(await page.locator(".boxCard").count(), 1);
      await page.reload();
      assert.equal(await page.locator(".collection b").textContent(), "38");
      await page.locator(".collection").click();
      await openCars();
      assert.equal(await page.locator("article").count(), 0);
      assert.equal(await page.locator(".stockItem .carPhoto").count(), 2);
      assert.ok(
        await page
          .locator(".garage")
          .evaluate((el) => el.scrollWidth <= el.clientWidth),
      );
      await page.close();
    }
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
}
