import { V86 } from "v86";
import wasmUrl from "v86/build/v86.wasm?url";
import "./style.css";
import { PersistentDisk } from "./disk";
const get = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const start = get<HTMLButtonElement>("start"), stop = get<HTMLButtonElement>("stop");
const log = get<HTMLElement>("log");
let vm: V86 | undefined;
let disk: PersistentDisk | undefined;
const write = (s: string) => { log.textContent = (log.textContent + new Date().toISOString() + " " + s + "\n").slice(-16000); };
async function image(id: string) {
  const file = get<HTMLInputElement>(id).files?.[0];
  return file ? { buffer: await file.arrayBuffer() } : undefined;
}
start.onclick = async () => {
  start.disabled = true;
  document.documentElement.dataset.vmState="starting";
  try {
    const firmware = async (id: string, filename: string) => {
      const local = await image(id);
      if (local) return local;
      write("Lade " + filename + " von v86 (GitHub).");
      const response = await fetch("https://raw.githubusercontent.com/copy/v86/master/bios/" + filename, { credentials: "omit", referrerPolicy: "no-referrer" });
      if (!response.ok) throw new Error("Firmware konnte nicht geladen werden: " + response.status);
      return { buffer: await response.arrayBuffer() };
    };
    const [bios, vga_bios] = await Promise.all([firmware("bios", "seabios.bin"), firmware("vga", "vgabios.bin")]);
    const file = get<HTMLInputElement>("iso").files?.[0];
    // Upstream buffer_from_object supports File + async at runtime; v86.d.ts omits this browser-only variant.
    type CdromImage = NonNullable<ConstructorParameters<typeof V86>[0]["cdrom"]>;
    if (file) {
      write("ISO: " + file.name + " (" + file.size + " Bytes)");
      if (file.size < 65536) throw new Error("ISO ist zu klein oder nicht vollständig heruntergeladen.");
      const header = new Uint8Array(await file.slice(16*2048, 48*2048).arrayBuffer());
      let catalog = -1;
      for(let i=0;i+2048<=header.length;i+=2048) {
        const sig = new TextDecoder().decode(header.subarray(i+1,i+6));
        if(sig !== "CD001") continue;
        if(header[i]===0 && new TextDecoder().decode(header.subarray(i+7,i+39)).includes("EL TORITO")) {
          catalog = new DataView(header.buffer).getUint32(i+71,true); break;
        }
        if(header[i]===255) break;
      }
      if(catalog<0) throw new Error("Kein El-Torito-Bootkatalog gefunden (ISO unvollständig oder nicht bootfähig).");
      const data = await file.slice(catalog*2048,(catalog+1)*2048).arrayBuffer();
      if(data.byteLength!==2048) throw new Error("ISO-Bootkatalog nicht lesbar.");
      const b=new Uint8Array(data);
      write("El Torito: Katalog LBA "+catalog+", Signatur "+b[30].toString(16)+" "+b[31].toString(16)+", Bootindikator "+b[32].toString(16));
      if(b[30]!==85 || b[31]!==170) throw new Error("Ungültige Bootkatalog-Signatur.");
      const lba=new DataView(data).getUint32(40,true);
      const boot=await file.slice(lba*2048,lba*2048+2048).arrayBuffer();
      if(boot.byteLength!==2048) throw new Error("Bootimage nicht lesbar.");
      write("Bootimage LBA "+lba+" erfolgreich gelesen.");
    }
    const cdrom = file ? ({ buffer: file, async: true } as unknown as CdromImage) : undefined;
    const diskEnabled = get<HTMLInputElement>("disk-enabled").checked;
    const demo = !file && !diskEnabled && get<HTMLInputElement>("demo").checked;
    let fda: {buffer: ArrayBuffer} | undefined;
    if (demo) {
      write("Lade FreeDOS-Testdiskette.");
      const response = await fetch(new URL("./demo/freedos.img", document.baseURI));
      if (!response.ok) throw new Error("FreeDOS konnte nicht geladen werden: " + response.status);
      fda = {buffer: await response.arrayBuffer()};
    }
    if (diskEnabled) {
      disk = new PersistentDisk(32 * 1024 ** 3, error => { write("Festplattenfehler: " + error); void vm?.stop(); });
      try { await disk.open(); } catch(error) { disk.abort(); disk=undefined; throw error; }
      write("Lokale 32-GiB-Festplatte geöffnet (OPFS).");
    }
    // Custom OPFS adapter is not accepted by upstream buffer_from_object yet.
    // Fail explicitly instead of leaving the VM stuck during initialization.
    const hda = undefined;
    if(diskEnabled) throw new Error("Persistente Festplatte noch nicht kompatibel mit der v86-Ladeschnittstelle. Bitte für den Boot-Test deaktivieren.");
    const acpi = !!file || diskEnabled;
    write("ACPI/APIC: " + (acpi ? "aktiviert (experimentell)" : "deaktiviert"));
    vm = new V86({ acpi, hda, boot_order: file ? 0x213 : undefined, wasm_path: wasmUrl, bios, vga_bios, cdrom, fda,
      memory_size: Number(get<HTMLSelectElement>("ram").value) * 1024 * 1024,
      vga_memory_size: 8 * 1024 * 1024, screen_container: get("screen"), autostart: false });
    vm.add_listener("emulator-ready", () => { write("Emulator bereit."); vm?.run(); });
    vm.add_listener("emulator-started", () => { write("Emulation gestartet."); document.documentElement.dataset.vmState="running"; });
    vm.add_listener("download-error", () => write("Fehler beim Laden der Emulator-Ressourcen."));
    stop.disabled = false;
    write("Initialisierung gestartet.");
  } catch (e) { document.documentElement.dataset.vmState="error"; write(String(e)); if(disk){await disk.close().catch(()=>disk?.abort()); disk=undefined;} start.disabled = false; }
};
stop.onclick = async () => {
  stop.disabled = true;
  try { await vm?.stop(); await vm?.destroy(); if(disk){await disk.close(); disk=undefined; write("Festplatte geschlossen.");} write("Emulator beendet."); } catch(e) { write(String(e)); }
  finally { document.documentElement.dataset.vmState="idle"; disk?.abort(); disk=undefined; vm = undefined; start.disabled = false; }
};

const keys: Record<string, number> = {Esc:1,Enter:28,Space:57,Backspace:14,Tab:15,F1:59,F2:60,F8:66,F12:88,Up:72,Down:80,Left:75,Right:77};
"1234567890".split("").forEach((k,i)=>keys[k]=i+2);
"QWERTYUIOP".split("").forEach((k,i)=>keys[k]=i+16);
"ASDFGHJKL".split("").forEach((k,i)=>keys[k]=i+30);
"ZXCVBNM".split("").forEach((k,i)=>keys[k]=i+44);
keys["."]=52; keys["/"]=53; keys["-"]=12;
for(const name of ["Esc","F1","F2","F8","F12","Up","Down","Left","Right",..."1234567890",..."QWERTYUIOP",..."ASDFGHJKL",..."ZXCVBNM",".","/","-","Tab","Space","Backspace","Enter"]) {
  const button=document.createElement("button");button.type="button";button.textContent=name;
  button.onclick=()=>{const code=keys[name];const ext=["Up","Down","Left","Right"].includes(name);vm?.keyboard_send_scancodes(ext?[224,code,224,code|128]:[code,code|128]);};
  get("keyboard").append(button);
}
get<HTMLButtonElement>("export-log").onclick=()=>{
  const url=URL.createObjectURL(new Blob([log.textContent??""],{type:"text/plain"}));const a=document.createElement("a");a.href=url;a.download="vistawasm-log.txt";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
};
