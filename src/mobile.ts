const el=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T;
const start=el<HTMLButtonElement>("start"),stop=el<HTMLButtonElement>("stop"),iso=el<HTMLInputElement>("iso"),clear=el<HTMLButtonElement>("clear-iso"),expand=el<HTMLButtonElement>("expand"),display=el("display"),screen=el("screen"),status=el("vm-status");
const controls=Array.from(document.querySelectorAll<HTMLInputElement|HTMLSelectElement>(".settings input,.settings select"));
function sync(){
 const state=document.documentElement.dataset.vmState;
 const running=state==="running" && start.disabled;
 const busy=start.disabled;
 status.textContent=running?"VM aktiv":busy?"Startet…":state==="error"?"Fehler":"Bereit";
 if(state==="error") (document.querySelector(".diagnostics") as HTMLDetailsElement).open=true;
 display.classList.toggle("active",busy);
 controls.forEach(c=>c.disabled=busy);
 clear.disabled=busy || !iso.files?.length;
 document.documentElement.classList.toggle("vm-active",running);
}
new MutationObserver(sync).observe(start,{attributes:true,attributeFilter:["disabled"]});
new MutationObserver(sync).observe(stop,{attributes:true,attributeFilter:["disabled"]});
iso.addEventListener("change",()=>{if(iso.files?.length && el<HTMLSelectElement>("ram").value==="64")el<HTMLSelectElement>("ram").value="1024";sync();});
clear.onclick=()=>{iso.value="";sync();};
function resize(){
 const text=screen.firstElementChild as HTMLElement;
 if(!text)return;
 const natural=text.scrollWidth;
 if(natural>0){
   const ratio=Math.min(1,screen.clientWidth/natural);
   text.style.zoom=String(ratio);
 }
}
let expanded=false;
function setExpanded(v:boolean){
 expanded=v;document.body.classList.toggle("expanded",v);
 expand.textContent=v?"Verkleinern":"Vergrößern";expand.setAttribute("aria-pressed",String(v));
}
expand.onclick=()=>setExpanded(!expanded);
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&expanded)setExpanded(false);});
new MutationObserver(sync).observe(document.documentElement,{attributes:true,attributeFilter:["data-vm-state"]});
window.addEventListener("resize",resize);
sync();
export {};
