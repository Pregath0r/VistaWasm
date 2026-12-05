import { V86 } from "v86";
import wasmUrl from "v86/build/v86.wasm?url";
import "./style.css";
import { setupTrackpad } from "./trackpad";
import { openTestDisk } from "./test-disk";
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
    if(file){
      const sector=async(lba:number)=>new Uint8Array(await file.slice(lba*2048,(lba+1)*2048).arrayBuffer());
      const ids=[];
      for(let lba=16;lba<64;lba++){
        const s=await sector(lba);
        const id=new TextDecoder().decode(s.subarray(1,6));
        if(["BEA01","NSR02","NSR03","TEA01"].includes(id))ids.push(lba+":"+id);
      }
      write("UDF VRS: "+(ids.join(", ")||"keine erkannt"));
      for(const lba of [256,Math.floor(file.size/2048)-257,Math.floor(file.size/2048)-1]){
        const s=await sector(lba);
        if(s.length<16)continue;
        const d=new DataView(s.buffer);
        write("UDF Sektor "+lba+": Tag "+d.getUint16(0,true)+", Position "+d.getUint32(12,true));
      }
    }
    // Trace actual backing-file requests without changing the ISO or guest data.
    let reads=0;
    const interesting=new Set<number>([19,20,21,256,file?Math.floor(file.size/2048)-1:0]);
    const hits=new Map<number,number>();
    if(file){
      const original=file.slice.bind(file);
      Object.defineProperty(file,"slice",{configurable:true,value:(start=0,end=file.size,type="")=>{
        const result=original(start,end,type);
        reads++;
        const first=Math.floor(start/2048),last=Math.floor((end-1)/2048);
        const found=[...interesting].filter(lba=>lba>=first&&lba<=last);
        for(const lba of found){
          hits.set(lba,(hits.get(lba)||0)+1);
          if(hits.get(lba)===1)write("DVD-Zugriff UDF LBA "+lba+" (Bytes "+start+"-"+end+")");
        }
        if(reads<=20)write("DVD read #"+reads+": LBA "+first+"-"+last);
        return result;
      }});
    }
    const cdrom = file ? ({ buffer: file, async: true } as unknown as CdromImage) : undefined;
    const diskEnabled = get<HTMLInputElement>("disk-enabled").checked;
    const demo = !file && get<HTMLInputElement>("demo").checked;
    let fda: {buffer: ArrayBuffer} | undefined;
    if (demo) {
      write("Lade FreeDOS-Testdiskette.");
      const response = await fetch(new URL("./demo/freedos.img", document.baseURI));
      if (!response.ok) throw new Error("FreeDOS konnte nicht geladen werden: " + response.status);
      fda = {buffer: await response.arrayBuffer()};
    }
    const diskFile = diskEnabled ? await openTestDisk() : undefined;
    type HdaImage = NonNullable<ConstructorParameters<typeof V86>[0]["hda"]>;
    const hda = diskFile ? ({buffer:diskFile,async:true} as unknown as HdaImage) : undefined;
    if(diskFile) write("32-GiB-Testfestplatte eingebunden. Schreibcache ist flüchtig.");
    const acpi = !!file || diskEnabled;
    write("ACPI/APIC: " + (acpi ? "aktiviert (experimentell)" : "deaktiviert"));
    vm = new V86({ acpi, hda, boot_order: file ? 0x213 : demo ? 0x231 : undefined, wasm_path: wasmUrl, bios, vga_bios, cdrom, fda,
      memory_size: Number(get<HTMLSelectElement>("ram").value) * 1024 * 1024,
      vga_memory_size: 8 * 1024 * 1024, screen_container: get("screen"), autostart: false });
    vm.add_listener("emulator-ready", () => { write("Emulator bereit."); vm?.run(); });
    vm.add_listener("emulator-started", () => { write("Emulation gestartet."); document.documentElement.dataset.vmState="running"; });
    let ideReads=0;
    vm.add_listener("ide-read-end", (event) => { if(++ideReads<=12)write("IDE read-end: "+JSON.stringify(event)); });
    vm.add_listener("download-error", () => write("Fehler beim Laden der Emulator-Ressourcen."));
    stop.disabled = false;
    write("Initialisierung gestartet.");
  } catch (e) { document.documentElement.dataset.vmState="error"; write(String(e)); start.disabled = false; }
};
stop.onclick = async () => {
  stop.disabled = true;
  try { await vm?.stop(); await vm?.destroy(); write("Emulator beendet."); } catch(e) { write(String(e)); }
  finally { document.documentElement.dataset.vmState="idle"; vm = undefined; start.disabled = false; }
};

const keys: Record<string, number> = {Esc:1,Enter:28,Space:57,Backspace:14,Tab:15,F11:87,F12:88,Up:72,Down:80,Left:75,Right:77,Shift:42,Ctrl:29,Alt:56};
for(let i=1;i<=10;i++)keys["F"+i]=58+i;
"1234567890".split("").forEach((k,i)=>keys[k]=i+2);
"QWERTYUIOP".split("").forEach((k,i)=>keys[k]=i+16);
"ASDFGHJKL".split("").forEach((k,i)=>keys[k]=i+30);
"ZXCVBNM".split("").forEach((k,i)=>keys[k]=i+44);
keys["."]=52; keys["/"]=53; keys["-"]=12;
const modifiers=new Set<string>();
const modifierButtons=new Map<string,HTMLButtonElement>();
const resetModifiers=()=>{modifiers.clear();modifierButtons.forEach(b=>b.setAttribute("aria-pressed","false"));};
const sendKeys=(codes:number[])=>{
  if(vm && document.documentElement.dataset.vmState==="running")vm.keyboard_send_scancodes(codes);
};
const chord=(mods:string[],name:string)=>{
 const code=keys[name],ext=["Up","Down","Left","Right"].includes(name);
 const prefix=mods.map(m=>keys[m]);
 sendKeys([...prefix,...(ext?[224,code,224,code|128]:[code,code|128]),...prefix.reverse().map(k=>k|128)]);
 resetModifiers();
};
const keyboard=get("keyboard");
const shortcuts=document.createElement("div");shortcuts.className="key-row shortcuts";
const shortcut=document.createElement("button");shortcut.type="button";shortcut.textContent="Shift + F10 · Setup-Konsole";shortcut.onclick=()=>chord(["Shift"],"F10");shortcuts.append(shortcut);keyboard.append(shortcuts);

const textPanel=document.createElement("div");textPanel.className="guest-text";
textPanel.innerHTML='<label for="guest-input">Text an Windows senden</label><textarea id="guest-input" rows="3" placeholder="Text eingeben oder einfügen…" autocapitalize="off" autocorrect="off" spellcheck="false"></textarea><div class="key-row"><select id="guest-layout" aria-label="Gast-Tastaturlayout"><option value="de">Deutsch</option><option value="us">Englisch (US)</option></select><button id="guest-paste" type="button">Einfügen</button><button id="guest-send" type="button">Senden</button><button id="guest-enter" type="button">Enter</button></div><small id="guest-feedback" role="status">Text wird als Tastatureingabe an das aktive Gastfenster gesendet.</small>';
keyboard.append(textPanel);
const field=get<HTMLTextAreaElement>("guest-input"),layout=get<HTMLSelectElement>("guest-layout"),feedback=get("guest-feedback");
const paste=get<HTMLButtonElement>("guest-paste"),send=get<HTMLButtonElement>("guest-send"),enter=get<HTMLButtonElement>("guest-enter");
let sending=false;
function encodeChar(ch:string,de:boolean):number[]{
 const tap=(k:number)=>[k,k|128];
 const shift=(k:number)=>[42,k,k|128,170];
 const altgr=(k:number)=>[224,56,k,k|128,224,184];
 if(ch===" ")return tap(57);
 if(/^[a-zA-Z]$/.test(ch)){
  let k=ch.toUpperCase();if(de&&k==="Y")k="Z";else if(de&&k==="Z")k="Y";
  return ch===ch.toUpperCase()?shift(keys[k]):tap(keys[k]);
 }
 if(/^[0-9]$/.test(ch))return tap(keys[ch]);
 const plain:Record<string,number>=de?{".":52,",":51,"-":53,"+":27,"#":43,"<":86,"ß":12,"ä":40,"ö":39,"ü":26}:{".":52,",":51,"-":12,"=":13,"[":26,"]":27,"\\":43,";":39,"'":40,"/":53};
 const shifted:Record<string,number>=de?{"!":2,'"':3,"§":4,"$":5,"%":6,"&":7,"/":8,"(":9,")":10,"=":11,"?":12,"*":27,"'":43,">":86,":":52,";":51,"_":53,"Ä":40,"Ö":39,"Ü":26,"°":41}:{"!":2,"@":3,"#":4,"$":5,"%":6,"^":7,"&":8,"*":9,"(":10,")":11,"_":12,"+":13,"{":26,"}":27,"|":43,":":39,'"':40,"<":51,">":52,"?":53,"~":41};
 const alt:Record<string,number>={"@":16,"€":18,"{":8,"[":9,"]":10,"}":11,"\\":12,"|":86};
 if(de&&alt[ch]!==undefined)return altgr(alt[ch]);
 if(shifted[ch]!==undefined)return shift(shifted[ch]);
 if(plain[ch])return tap(plain[ch]);
 if(!de&&ch===String.fromCharCode(96))return tap(41);
 throw new Error("Nicht unterstütztes Zeichen: "+JSON.stringify(ch));
}
async function transmit(withEnter:boolean){
 if(sending)return;
 if(!vm||document.documentElement.dataset.vmState!=="running"){feedback.textContent="Bitte zuerst die VM starten.";return;}
 const current=vm,original=field.value;
 if(/[\r\n]/.test(original)){feedback.textContent="Bitte jeweils nur eine Zeile senden.";return;}
 let sequence:number[][];
 try{sequence=Array.from(original,ch=>encodeChar(ch,layout.value==="de"));}
 catch(e){feedback.textContent=String(e);return;}
 if(!sequence.length&&!withEnter)return;
 sending=true;field.disabled=true;layout.disabled=true;send.disabled=enter.disabled=paste.disabled=true;
 feedback.textContent="Sende Text…";
 try{
  for(const codes of sequence){
   if(vm!==current||document.documentElement.dataset.vmState!=="running")throw new Error("VM wurde beendet.");
   sendKeys(codes);await new Promise(resolve=>setTimeout(resolve,30));
  }
  if(vm!==current||document.documentElement.dataset.vmState!=="running")throw new Error("VM wurde beendet.");
  if(withEnter)sendKeys([28,156]);
  field.value="";feedback.textContent=withEnter?"Text und Enter gesendet.":"Text gesendet. Enter führt den Befehl aus.";
 }catch(e){feedback.textContent=String(e);}
 finally{sending=false;field.disabled=false;layout.disabled=false;send.disabled=enter.disabled=paste.disabled=false;}
}
paste.onclick=async()=>{
 try{const text=await navigator.clipboard.readText();field.setRangeText(text,field.selectionStart,field.selectionEnd,"end");feedback.textContent="Text eingefügt.";}
 catch{field.focus();feedback.textContent="Zum Einfügen im Textfeld lange drücken und Einfügen wählen.";}
};
send.onclick=()=>void transmit(false);
enter.onclick=()=>void transmit(true);
field.addEventListener("keydown",e=>{e.stopPropagation();if(e.key==="Enter"&&!e.isComposing){e.preventDefault();void transmit(true);}});
field.addEventListener("keyup",e=>e.stopPropagation());


const rows=[["Esc","F1","F2","F3","F4","F5","F6"],["F7","F8","F9","F10","F11","F12"],["Shift","Ctrl","Alt","Tab"],[..."1234567890"],[..."QWERTYUIOP"],[..."ASDFGHJKL"],[..."ZXCVBNM",".","/","-"],["Left","Up","Down","Right"],["Space","Backspace","Enter"]];
for(const names of rows){
 const row=document.createElement("div");row.className="key-row";
 for(const name of names){
  const button=document.createElement("button");button.type="button";button.textContent=name;
  if(["Shift","Ctrl","Alt"].includes(name)){
   modifierButtons.set(name,button);button.setAttribute("aria-pressed","false");
   button.onclick=()=>{if(modifiers.has(name))modifiers.delete(name);else modifiers.add(name);button.setAttribute("aria-pressed",String(modifiers.has(name)));};
  }else button.onclick=()=>chord([...modifiers],name);
  row.append(button);
 }
 keyboard.append(row);
}
new MutationObserver(()=>{if(document.documentElement.dataset.vmState!=="running")resetModifiers();}).observe(document.documentElement,{attributes:true,attributeFilter:["data-vm-state"]});
get<HTMLButtonElement>("export-log").onclick=()=>{
  const url=URL.createObjectURL(new Blob([log.textContent??""],{type:"text/plain"}));const a=document.createElement("a");a.href=url;a.download="vistawasm-log.txt";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
};

// v86's internal bus uses PS/2 relative deltas and [left,middle,right] button state.
setupTrackpad((event,data)=>{
 if(!vm || document.documentElement.dataset.vmState!=="running") return;
 const bus=(vm as unknown as {bus?:{send(name:string,data:number[]|boolean[]):void}}).bus;
 bus?.send(event,data);
});
