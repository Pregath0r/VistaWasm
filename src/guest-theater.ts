import { V86 } from "v86";
import wasmUrl from "v86/build/v86.wasm?url";
export async function openGuest(onReturn:()=>void){
 const overlay=document.createElement("section");overlay.className="guest-theater";overlay.setAttribute("aria-label","Vollbild-Testsystem");
 overlay.innerHTML='<div class="guest-theater-bar"><button type="button" class="guest-return">← Zurück zum Museum</button><span>FreeDOS · Technikvorschau</span><button type="button" class="guest-fullscreen">Vollbild</button></div><div class="guest-theater-screen"><div style="white-space:pre;font:16px monospace;line-height:16px"></div><canvas style="display:none"></canvas></div><p class="guest-theater-status" role="status">Rechner wird eingeschaltet …</p>';
 document.body.append(overlay);
 const screen=overlay.querySelector<HTMLElement>(".guest-theater-screen")!,status=overlay.querySelector<HTMLElement>(".guest-theater-status")!;
 let vm:V86|undefined,closed=false;
 const abort=new AbortController();
 const close=async()=>{if(closed)return;closed=true;abort.abort();if(document.pointerLockElement)document.exitPointerLock();if(document.fullscreenElement===overlay)await document.exitFullscreen().catch(()=>{});try{await vm?.stop();await vm?.destroy();}finally{overlay.remove();onReturn();}};
 overlay.querySelector("button")!.onclick=()=>void close();
 (overlay.querySelector(".guest-fullscreen") as HTMLButtonElement).onclick=()=>{if(document.fullscreenElement===overlay)void document.exitFullscreen().catch(()=>{});else if(overlay.requestFullscreen)void overlay.requestFullscreen().catch(()=>{});};
 const get=async(url:string)=>{const response=await fetch(url,{signal:abort.signal,credentials:"omit"});if(!response.ok)throw Error("Medium konnte nicht geladen werden");return {buffer:await response.arrayBuffer()};};
 try{
  const [bios,vga_bios,fda]=await Promise.all([get("https://raw.githubusercontent.com/copy/v86/master/bios/seabios.bin"),get("https://raw.githubusercontent.com/copy/v86/master/bios/vgabios.bin"),get(new URL("./demo/freedos.img",document.baseURI).href)]);
  if(closed)return;
  vm=new V86({wasm_path:wasmUrl,bios,vga_bios,fda,boot_order:0x231,memory_size:64*1024*1024,vga_memory_size:8*1024*1024,screen_container:screen,autostart:false});
  vm.add_listener("emulator-ready",()=>{if(!closed)vm?.run();});
  vm.add_listener("emulator-started",()=>{if(!closed){status.textContent="Klick in den Bildschirm, um den Rechner zu bedienen.";screen.tabIndex=0;screen.focus();}});
  vm.add_listener("download-error",()=>{status.textContent="Der Rechner konnte nicht gestartet werden.";});
 }catch(e){if(!closed)status.textContent="Der Rechner konnte nicht gestartet werden: "+String(e);}
}
