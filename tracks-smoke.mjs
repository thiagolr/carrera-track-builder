import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [390, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 810 } });
    page.setDefaultTimeout(3500);
    page.on("pageerror", console.error);
    await page.goto(
      new URL("./dist/CarreraTrackBuilder.html", import.meta.url).href,
    );
    const read = () =>
      page.evaluate(() => JSON.parse(localStorage.getItem("trackbuilder.v2")));
    const click = (selector) => page.locator(selector).first().click();
    const footer = await page.locator("footer").innerText();
    await click(".myTracks");
    const create = await page.locator(".createTrack button").boundingBox();
    const line = await page.locator(".createTrack select").boundingBox();
    assert.ok(create.x >= line.x + line.width && Math.abs(line.y - create.y) < 5);
    assert.ok(line.width < 160);
    const form = await page.locator(".createTrack").boundingBox();
    const name = await page.locator(".createTrack input").boundingBox();
    assert.ok(Math.abs(create.x + create.width - form.x - form.width) < 1);
    const nameEnd = width > 760 ? line.x - 10 : form.x + form.width;
    assert.ok(Math.abs(name.x + name.width - nameEnd) < 1);
    const stats = page.locator(".trackStats").first();
    const values = await stats.locator("b").allTextContents();
    assert.equal(values.length, 4);
    for (const value of values.slice(0, 3)) assert.ok(footer.includes(value));
    assert.equal(values[3], "18 pieces");
    await click(".collection");
    await click(".addParts");
    await page
      .locator(".stockItem")
      .filter({ has: page.getByText("#30352", { exact: true }) })
      .first()
      .locator(".qty button")
      .last()
      .click();
    assert.equal((await read()).collection.stock[30352], 1);
    await click(".myTracks");
    assert.equal(
      await stats.locator(".cardMissing b").innerText(),
      "17 pieces",
    );
    await page.evaluate(() => {
      const data = JSON.parse(localStorage.getItem("trackbuilder.v2"));
      data.collection.boxes = { 20571: 1 };
      localStorage.setItem("trackbuilder.v2", JSON.stringify(data));
    });
    await page.reload();
    await click(".myTracks");
    const first = await read();
    await click('[title="Duplicate"]');
    const copy = page.locator(".trackCard").nth(1);
    await copy.getByTitle("Rename").click();
    await copy.locator("input").fill("Interlagos");
    await copy.getByText("Save").click();
    assert.deepEqual((await read()).projects[0], first.projects[0]);
    await page.locator(".createTrack input").fill("Monza");
    await page.locator("[name=line]").selectOption("Digital 124");
    await click(".createTrack button");
    await page.reload();
    await click(".myTracks");
    assert.equal(await page.locator(".trackCard").count(), 3);
    assert.equal(await page.locator(".projectName").innerText(), "Monza");
    await click(".line");
    const search = page.getByRole("textbox", {name:"Search tracks"});
    await search.fill("no such track");
    assert.equal(await page.locator(".pickerResults button").count(), 0);
    await search.fill("INTERLAGOS");
    assert.equal(await page.locator(".pickerResults button").count(), 1);
    await search.press("Escape");
    assert.equal((await read()).active, 2);
    assert.deepEqual(await page.locator(".cardMissing b").allTextContents(), [
      "14 pieces",
      "14 pieces",
      "0 pieces",
    ]);
    await page.screenshot({ path: ".verification/tracks-" + width + ".png" });
    const beforeDetails = await read();
    await copy.locator(".cardMissing b").click();
    const rows = copy.locator(".cardMissing li");
    await rows.first().waitFor();
    assert.equal(await rows.locator(".partImage svg").count(), 2);
    assert.equal(
      await rows.filter({ hasText: "#20571" }).locator("em").innerText(),
      "3",
    );
    assert.equal(
      await rows.filter({ hasText: "#20509" }).locator("em").innerText(),
      "0",
    );
    const codes = await rows.locator("small").allTextContents();
    assert.ok(codes.includes("#20509"));
    assert.ok(!codes.includes("#30352"));
    assert.equal(new Set(codes).size, codes.length);
    const quantities = await rows.locator("strong").allTextContents();
    assert.equal(
      quantities.reduce(
        (sum, value) => sum + Number(value.replace("×", "")),
        0,
      ),
      14,
    );
    assert.deepEqual(await read(), beforeDetails);
    await copy.locator(".cardMissing").scrollIntoViewIfNeeded();
    await page.screenshot({ path: ".verification/missing-" + width + ".png" });
    await copy.locator("summary").press("Enter");
    await rows.first().waitFor({ state: "hidden" });
    await copy.locator(".openTrack").click();
    assert.equal((await read()).active, 1);
    await click(".collection");
    await page.locator(".line").click();
    await page.locator(".pickerResults button").first().click();
    assert.equal((await read()).active, 0);
    await click(".myTracks");
    const beforeDelete = await read();
    const dialog = page.getByRole("dialog", { name: "Delete this track?" });
    await page.locator('[title="Delete"]').nth(1).click();
    await dialog.waitFor();
    assert.ok((await dialog.innerText()).includes(beforeDelete.projects[1].name));
    await dialog.screenshot({ path: ".verification/delete" + width + ".png" });
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    assert.deepEqual(await read(), beforeDelete);
    await click('[title="Delete"]');
    await dialog.getByText("Cancel").click();
    assert.deepEqual(await read(), beforeDelete);
    for (const index of [1, 0, 0]) {
      const before = await read();
      await page.locator('[title="Delete"]').nth(index).click();
      assert.ok((await dialog.innerText()).includes(before.projects[index].name));
      await dialog.getByRole("button", { name: "Delete", exact: true }).click();
      assert.deepEqual((await read()).projects, before.projects.filter((_, i) => i !== index));
    }
    await page.reload();
    await page.locator(".createTrack").waitFor();
    const saved = await read();
    assert.equal(saved.projects.length, 0);
    assert.equal(await page.locator(".trackCard").count(), 0);
    await click(".collection");
    await click(".myTracks");
    await click(".createTrack button");
    await page.locator(".line").waitFor();
    assert.equal((await read()).projects.length, 1);
    assert.deepEqual(saved.collection, first.collection);
    await page.close();
    console.log(width, "track management passed");
  }
} finally {
  await browser.close();
}
