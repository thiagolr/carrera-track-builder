import { chromium } from "playwright";
import assert from "node:assert/strict";

const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [390, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 840 } });
    page.setDefaultTimeout(3000);
    await page.addInitScript(() =>
      localStorage.setItem("trackbuilder.language", "pt-BR"),
    );
    await page.goto(
      new URL("./dist/CarreraTrackBuilder.html", import.meta.url).href,
    );
    await page.locator(".badge").waitFor();
    await page.evaluate(() => {
      const key = "trackbuilder.v2";
      const data = JSON.parse(localStorage.getItem(key));
      data.projects[0].steps = [];
      Object.assign(data.collection, {
        stock: { 20509: 2, 20516: 3, 20584: 1, 20598: 4 },
        boxes: { 20571: 1 },
      });
      localStorage.setItem(key, JSON.stringify(data));
    });
    const library = async (open) => {
      if (width === 390 && open !== (await page.locator("aside").isVisible()))
        await page
          .getByTitle(open ? "Biblioteca" : "Recolher biblioteca", {
            exact: true,
          })
          .click();
    };
    const card = (id) =>
      page
        .locator(".card")
        .filter({
          has: page.locator("small").filter({ hasText: new RegExp("^#" + id) }),
        });
    for (const free of [false, true]) {
      await page.reload();
      if (free) await page.locator(".mode").click();
      await library(true);
      assert.equal(await card(20598).count(), 0);
      assert.equal(await card(20584).count(), 0);
      assert.equal(await card(30344).count(), 0);
      assert.equal(await card(30352).count(), 1);
      assert.equal(await page.locator(".useFilter, .templates").count(), 0);
      await page.getByLabel("Só peças que sobraram").check();
      assert.equal(
        await page.getByLabel("Só minha coleção").isChecked(),
        false,
      );
      assert.equal(await card(20598).count(), 0);
      assert.equal(await page.locator(".card").count(), 3);
      assert.match(await card(20571).innerText(), /3 disponíveis/);
      assert.match(await card(20509).innerText(), /2 disponíveis/);
      await page.getByPlaceholder("Buscar peça").fill("20516");
      assert.equal(await page.locator(".card").count(), 1);
      await page.getByPlaceholder("Buscar peça").fill("");
      for (const id of [20516, 20509, 20509]) {
        await card(id).click();
        if (free) {
          const box = await page.locator(".canvas").boundingBox();
          await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
        }
        await library(true);
        assert.ok(await card(20516).isDisabled());
      }
      assert.equal(await card(20509).count(), 0);
      await library(false);
      await page.getByTitle("Desfazer").click();
      await library(true);
      assert.match(await card(20509).innerText(), /1 disponível/);
      await page
        .locator("aside")
        .screenshot({ path: ".verification/remaining-" + width + ".png" });
      await library(false);
      await page.getByTitle("Refazer").click();
      await library(true);
      assert.equal(await card(20509).count(), 0);
      await library(false);
      await page.getByTitle("Limpar pista").click();
      await page.getByRole("dialog").getByText("Limpar", { exact: true }).click();
      console.log(width, free ? "free" : "sequential", "ok");
    }
    await page.locator(".collection").click();
    for (const id of [20584, 20598]) {
      await page.locator(".stockItem").filter({ hasText: "#" + id }).first().waitFor();
    }
    await page.locator(".addParts").click();
    for (const id of [20584, 20598]) {
      await page.locator(".stockItem").filter({ hasText: "#" + id }).first().waitFor();
    }
    await page.close();
  }
} finally {
  await browser.close();
}
