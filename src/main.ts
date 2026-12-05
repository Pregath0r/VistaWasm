import { V86 } from "v86";
import wasmUrl from "v86/build/v86.wasm?url";
import "./style.css";
const get = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const start = get<HTMLButtonElement>("start"), stop = get<HTMLButtonElement>("stop");
const log = get<HTMLElement>("log");
let vm: V86 | undefined;
const write = (s: string) => { log.textContent = (log.textContent + new Date().toISOString() + " " + s + "\n").slice(-16000); };
async function image(id: string) {
  const file = get<HTMLInputElement>(id).files?.[0];
  return file ? { buffer: await file.arrayBuffer() } : undefined;
}
start.onclick = async () => {
  start.disabled = true;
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
    const cdrom = await image("iso");
    vm = new V86({ wasm_path: wasmUrl, bios, vga_bios, cdrom,
      memory_size: Number(get<HTMLSelectElement>("ram").value) * 1024 * 1024,
      vga_memory_size: 8 * 1024 * 1024, screen_container: get("screen"), autostart: false });
    vm.add_listener("emulator-ready", () => { write("Emulator bereit."); vm?.run(); });
    vm.add_listener("emulator-started", () => write("Emulation gestartet."));
    vm.add_listener("download-error", () => write("Fehler beim Laden der Emulator-Ressourcen."));
    stop.disabled = false;
    write("Initialisierung gestartet.");
  } catch (e) { write(String(e)); start.disabled = false; }
};
stop.onclick = async () => {
  stop.disabled = true;
  try { await vm?.destroy(); write("Emulator beendet."); } catch(e) { write(String(e)); }
  finally { vm = undefined; start.disabled = false; }
};
