import assert from "node:assert/strict";
import { chromium } from "playwright";
import { preview } from "vite";

const server = await preview({ preview: { host: "127.0.0.1" } });
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [390, 1280]) {
    const page = await browser.newPage({
      viewport: { width, height: 840 },
      locale: "pt-BR",
    });
    page.setDefaultTimeout(4000);
    const text = (selector) => page.locator(selector).innerText();
    const library = () =>
      page.evaluate(() => localStorage.getItem("trackbuilder.v2"));
    const fits = async (selector) =>
      assert.ok(
        await page
          .locator(selector)
          .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
        selector,
      );
    await page.goto(
      width === 390
        ? new URL("./dist/CarreraTrackBuilder.html", import.meta.url).href
        : server.resolvedUrls.local[0],
    );
    assert.equal(await text(".badge"), "Closed circuit");
    assert.match(await text("footer"), /Lane 1[\s\S]*\d+\.\d{2} m/);
    await fits("header");
    await page.reload();
    await page.getByTitle("Settings", { exact: true }).click();
    assert.equal(await page.getByTitle("Installation").count(), 0);
    assert.doesNotMatch(await text(".settings"), /Installation/);
    await fits(".settings");
    await page.keyboard.press("Escape");
    await page.locator(".myTracks").click();
    await page.getByRole("button", { name: "Rename", exact: true }).click();
    await page.locator('input[name="rename"]').fill("Minha coleção");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await page.keyboard.press("Escape");
    await page.getByTitle("Settings", { exact: true }).click();
    const before = await library();
    assert.ok(before.includes("Minha coleção"));
    await page.getByLabel("Language", { exact: true }).selectOption("pt-BR");
    assert.equal(await text(".badge"), "Circuito fechado");
    assert.match(await text("footer"), /Trilho 1[\s\S]*\d+,\d{2} m/);
    await fits(".settings");
    await page.reload();
    await page.getByTitle("Configurações").click();
    assert.equal(await page.getByTitle("Instalação").count(), 0);
    assert.doesNotMatch(await text(".settings"), /Instalação/);
    await page.getByLabel("Idioma", { exact: true }).selectOption("en");
    await page.reload();
    assert.equal(await text(".badge"), "Closed circuit");
    assert.deepEqual(JSON.parse(await library()), JSON.parse(before));
    await page
      .getByRole("button", { name: "Generate Track", exact: true })
      .click();
    assert.match(await text("article"), /Required parts/);
    await fits("article");
    await page.close();
    console.log(width, "language switching passed");
  }
} finally {
  await browser.close();
  await server.close();
}
