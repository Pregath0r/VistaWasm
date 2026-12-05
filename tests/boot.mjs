import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.goto("http://127.0.0.1:4173/");
  await page.locator("#bios").setInputFiles("test-media/seabios.bin");
  await page.locator("#vga").setInputFiles("test-media/vgabios.bin");
  await page.locator("#demo").uncheck();
  await page.locator("#start").click();
  await page.waitForFunction(() => document.querySelector("#log").textContent.includes("Emulation gestartet."), { }, {timeout: 30000});
  await page.waitForFunction(() => /boot|seabios/i.test(document.querySelector("#screen").innerText), {}, {timeout: 30000});
  await mkdir("test-results", {recursive:true});
  await page.screenshot({path:"test-results/firmware.png"});
  console.log("Firmware screen:", await page.locator("#screen").innerText());
  await page.locator("#stop").click();
  await page.waitForFunction(() => !document.querySelector("#start").disabled);
  await page.locator("#demo").check();
  await page.locator("#start").click();
  await page.waitForFunction(() => /FreeDOS|[AC]:\\\\>/i.test(document.querySelector("#screen").innerText), {}, {timeout:60000});
  await page.screenshot({path:"test-results/freedos.png"});
  await page.locator("summary").filter({hasText:"Bildschirmtastatur"}).click();
  await page.locator("#keyboard button").filter({hasText:/^Enter$/}).click();
  await page.locator("#stop").click();
  await page.waitForFunction(() => !document.querySelector("#start").disabled);
  if(errors.length) throw new Error(errors.join("\n"));
  console.log("Firmware boot and shutdown passed.");
} finally {
  await browser.close();
}
