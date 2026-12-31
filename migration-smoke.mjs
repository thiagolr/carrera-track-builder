import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [390, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 840 } });
    page.setDefaultTimeout(4000);
    await page.addInitScript(() => localStorage.setItem("trackbuilder.language", "pt-BR"));
    await page.goto(
      new URL("./dist/CarreraTrackBuilder.html", import.meta.url).href,
    );
    const read = () =>
      page.evaluate(() => JSON.parse(localStorage.getItem("trackbuilder.v1")));
    await page.locator(".badge").waitFor();
    const data = await read();
    const p = data.projects[0];
    delete p.equipmentUpdated;
    p.steps[0].id = "20509";
    p.stock = { 30355: 1, 30360: 1, 30357: 1, 30353: 1 };
    data.projects.push({
      ...p,
      name: "Sem retas",
      steps: Array.from({ length: 6 }, () => ({ id: "20571", dir: 1 })),
    });
    await page.evaluate(
      (d) => localStorage.setItem("trackbuilder.v1", JSON.stringify(d)),
      data,
    );
    await page.reload();
    await page.locator(".badge").waitFor();
    const upgraded = await read();
    const steps = upgraded.projects[0].steps;
    assert.equal(steps.length, p.steps.length);
    assert.deepEqual(steps.find((s) => s.id === "30352").attachments, [
      "30355",
    ]);
    assert.deepEqual(
      steps.find((s) => s.id === "30360").attachments.toSorted(),
      ["30353", "30357"],
    );
    assert.equal(await page.locator(".badge").innerText(), "Circuito fechado");
    await page.reload();
    await page.locator(".badge").waitFor();
    assert.deepEqual(await read(), upgraded);
    await page.getByTitle("Configurações").click();
    page.once("dialog", (d) => d.accept());
    data.active = 1;
    await page.locator('input[type="file"]').setInputFiles({
      name: "old.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(data)),
    });
    await page.getByText(/Sem espaço para/).waitFor();
    assert.equal(await page.locator(".badge").innerText(), "Circuito fechado");
    assert.deepEqual((await read()).projects, upgraded.projects);
    console.log(width, "ok");
    await page.close();
  }
} finally {
  await browser.close();
}
