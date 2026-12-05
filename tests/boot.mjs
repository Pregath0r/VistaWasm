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
  // Boot a tiny real-mode floppy program that writes and reads HDD sector 2.
  const floppy=Buffer.alloc(1440*1024);
  const code=Buffer.from([0xfa,0x31,0xc0,0x8e,0xd8,0x8e,0xc0,0x8e,0xd0,0xbc,0x00,0x7c,0xfb,0xfc,0xbb,0x00,0x06,0xc6,0x06,0x00,0x06,0x5a,0xb8,0x01,0x03,0xb9,0x02,0x00,0xba,0x80,0x00,0xcd,0x13,0x72,30,0xc6,0x06,0x00,0x06,0x00,0xb8,0x01,0x02,0xb9,0x02,0x00,0xba,0x80,0x00,0xcd,0x13,0x72,12,0x80,0x3e,0x00,0x06,0x5a,0x75,5,0xbe,86,0x7c,0xeb,3,0xbe,96,0x7c,0xac,0x84,0xc0,0x74,9,0xb4,0x0e,0xbb,0x07,0x00,0xcd,0x10,0xeb,242,0xfa,0xf4,0xeb,0xfd]);
  code.copy(floppy);
  floppy.write("DISK PASS\0",86,"ascii");
  floppy.write("DISK FAIL\0",96,"ascii");
  floppy[510]=0x55;floppy[511]=0xaa;
  await page.route("**/demo/freedos.img",route=>route.fulfill({status:200,contentType:"application/octet-stream",body:floppy}));
  await page.locator("#disk-enabled").check();
  await page.locator("#start").click();
  await page.waitForFunction(()=>/DISK PASS|DISK FAIL/.test(document.querySelector("#screen").innerText),{}, {timeout:60000});
  const result=await page.locator("#screen").innerText();
  if(!result.includes("DISK PASS")) throw new Error(result);
  await page.screenshot({path:"test-results/disk-io.png"});
  await page.locator("#stop").click();
  await page.waitForFunction(()=>!document.querySelector("#start").disabled);
  if(errors.length) throw new Error(errors.join("\n"));
  console.log("Firmware boot and shutdown passed.");
} finally {
  await browser.close();
}
