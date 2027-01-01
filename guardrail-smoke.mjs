import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({channel:"chrome"});
try {
  for (const width of [390,1280]) {
    const page = await browser.newPage({viewport:{width,height:840}});
    page.setDefaultTimeout(3000);
    await page.goto(new URL("./dist/CarreraTrackBuilder.html",import.meta.url).href);
    await page.locator('[data-index="1"]').click();
    const select = page.getByLabel("Guard rail", {exact:true});
    for (const [value,count] of [["left",1],["right",1],["",0],["both",2]]) {
      await select.selectOption(value);
      assert.equal(await page.locator("[data-guardrail]").count(),count);
    }
    const box = await select.boundingBox();
    assert.ok(box.x >= 0 && box.x + box.width <= width);
    await page.screenshot({path:".verification/rails"+width+".png"});
    await page.waitForTimeout(500);
    await page.reload();
    await page.locator('[data-guardrail="1"]').waitFor({state:"attached"});
    assert.equal(await page.locator("[data-guardrail]").count(),2);
    assert.equal(await page.locator("[data-fitting=support]").count(),0);
    await page.locator('[title="Parts used and remaining stock"]').click();
    const report = page.locator(".railReport");
    assert.match(await report.innerText(), /0.69 m/);
    assert.equal(await report.locator("tbody tr").nth(1).locator("td").last().innerText(),"6");
    await report.screenshot({path:".verification/report"+width+".png"});
    await page.keyboard.press("Escape");
    await page.locator(".myTracks").click();
    await page.locator(".cardMissing summary").click();
    const caps = page.locator(".cardMissing li").filter({hasText:"Guardrail End Piece"});
    assert.equal(await caps.locator("strong").innerText(),"× 4");
    await page.evaluate(() => {
      const key = "trackbuilder.v2";
      const data = JSON.parse(localStorage.getItem(key));
      data.collection.boxes = {"85509":1,"85219":1};
      localStorage.setItem(key, JSON.stringify(data));
    });
    await page.reload();
    assert.equal(await page.locator("[data-fitting=support]").count(),6);
    await page.screenshot({path:".verification/supports"+width+".png"});
    await page.locator('[title="Parts used and remaining stock"]').click();
    assert.deepEqual(await report.locator("tbody td").allInnerTexts(), ["0.69 m","20.00 m","0.00 m","6","16","0","4","4","0","0","2","0"]);
    assert.equal(await page.locator("[data-fitting=cap]").count(),4);
    console.log(width,"passed");
  }
} finally { await browser.close(); }







