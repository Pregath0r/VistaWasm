import { heroModels } from "./hero-pcs";
import { createGallery } from "./gallery3d";
import { exhibits } from "./exhibits";
import "./room.css";
const root=document.getElementById("museum-room")!;
const dialog=document.getElementById("exhibit-dialog") as HTMLDialogElement;
const zones=[
 {name:"Die Pioniere",years:"1985–1992",ids:["1","2","3","31"],kind:"early",color:"#c8b28a",screen:"#304d39"},
 {name:"Der PC für alle",years:"1995–2000",ids:["95","98","me"],kind:"classic",color:"#c5b89c",screen:"#287d77"},
 {name:"Das Büro",years:"1993–2000",ids:["nt31","nt35","nt351","nt4","2000"],kind:"office",color:"#b0ada1",screen:"#36527a"},
 {name:"Die Heimcomputer",years:"2001–2009",ids:["xp","vista","7"],kind:"silver",color:"#a7b6ba",screen:"#4578a9"},
 {name:"Die Gegenwart",years:"2012–2021",ids:["8","81","10","11"],kind:"modern",color:"#424c53",screen:"#345a9d"}
];
type Zone=typeof zones[number];
function computer(z:Zone){
 const crt=["early","classic","office"].includes(z.kind), early=z.kind==="early", modern=z.kind==="modern";
 const body=z.color, bezel=modern?"#202729":"#8c8776";
 return '<svg class="computer-art" viewBox="0 0 260 195" aria-hidden="true" focusable="false"><ellipse cx="130" cy="169" rx="119" ry="15" fill="#100c0a" opacity=".55"/>'+
 (early?'<rect x="45" y="106" width="154" height="43" rx="3" fill="#8f826d"/><path d="M45 106l12 -8h153l-11 8z" fill="#d2c2a1"/><path d="M199 106l11 -8v42l-11 9z" fill="#645c4c"/><rect x="121" y="116" width="64" height="12" rx="2" fill="#3c3933"/><path d="M128 121h48" stroke="#ad9d7e" stroke-width="2"/>':modern?'':'<path d="M184 47l17 -12h37l-15 12z" fill="#b0b0a1"/><rect x="184" y="47" width="42" height="100" rx="4" fill="'+body+'"/><path d="M226 47l12 -12v99l-12 13z" fill="#565650"/><rect x="190" y="58" width="30" height="6" rx="1" fill="#4a4941"/><rect x="190" y="70" width="30" height="5" rx="1" fill="#4a4941"/><circle cx="205" cy="129" r="5" fill="#5c5d54"/><circle cx="205" cy="129" r="2" fill="#b8d586"/>')+
 (crt?'<path d="M39 24l20 -13h111l-13 13z" fill="#e0d2b4"/><path d="M157 24l13 -13 14 82 -27 13z" fill="#857b66"/><rect x="28" y="23" width="139" height="90" rx="9" fill="'+body+'"/><rect x="38" y="33" width="113" height="64" rx="8" fill="'+bezel+'"/><rect x="45" y="39" width="99" height="52" rx="7" fill="'+z.screen+'"/><path d="M50 45h84M50 49h58" stroke="#ffffff" opacity=".13"/><circle cx="154" cy="104" r="2.5" fill="#a5d592"/><path d="M75 113h44l7 11H66z" fill="#8c8069"/>':'<rect x="15" y="18" width="'+(modern?213:157)+'" height="'+(modern?112:91)+'" rx="4" fill="'+body+'"/><rect x="21" y="24" width="'+(modern?201:145)+'" height="'+(modern?99:77)+'" rx="2" fill="'+z.screen+'"/><path d="M'+(modern?108:82)+' 111v22h23v-22" fill="#727e80"/><rect x="'+(modern?76:58)+'" y="133" width="88" height="7" rx="3" fill="'+body+'"/>')+
 '<g opacity=".8" fill="#dbe4c8"><rect x="'+(crt?76:modern?101:70)+'" y="49" width="15" height="12"/><rect x="'+(crt?94:modern?119:88)+'" y="49" width="15" height="12"/><rect x="'+(crt?76:modern?101:70)+'" y="64" width="15" height="12"/><rect x="'+(crt?94:modern?119:88)+'" y="64" width="15" height="12"/></g><path d="M43 149h135l16 15H27z" fill="'+body+'"/><path d="M27 164h167v5H27z" fill="#665f50"/><g stroke="#4d4a43" stroke-width="1.7" opacity=".75"><path d="M48 153h123M44 157h132M39 161h143"/><path d="M56 150l-6 14m17 -14 -5 14m17 -14 -3 14m16 -14 -2 14m15 -14v14m14 -14 2 14m12 -14 4 14m11 -14 6 14m8 -14 8 14"/></g><ellipse cx="220" cy="163" rx="10" ry="14" fill="'+body+'"/><path d="M220 151v10" stroke="#55554d"/><path d="M220 149q-9 -18 -27 -14" stroke="#1b1b19" fill="none"/></svg>';
}
function books(i:number){
 return '<div class="bookcase" aria-hidden="true">'+[0,1,2].map(row=>'<div class="book-row">'+Array.from({length:7},(_,j)=>'<i style="--book:'+["#88704c","#65746c","#a08e61","#9a6651","#b2a380","#4c6267","#72554b"][(j+row+i)%7]+';--h:'+(36+((j*13+row*7+i*4)%31))+'px;--w:'+(11+(j*7%10))+'px"></i>').join("")+'</div>').join("")+'</div>';
}
root.innerHTML='<header class="room-header"><div class="room-sign"><span>WINDOWS HISTORY MACHINE</span><strong>Das Computermuseum</strong><small>1985 — 2021 · Eine Zeitreise</small></div><p>Wähle einen Rechner, um seine Geschichte zu entdecken.</p></header><div class="room-scene"><div class="room-ceiling"></div><div class="room-backwall"></div><div class="room-floor"></div><div class="room-shelves">'+[0,1,2,3,4].map(books).join("")+'</div><div class="room-stations">'+zones.map((z,i)=>'<button type="button" class="room-station station-'+z.kind+'" data-zone="'+i+'"><span class="station-light"></span><span class="station-art">'+computer(z)+'</span><span class="station-desk"><span class="station-plaque"><small>'+z.years+'</small><strong>'+z.name+'</strong><span>Entdecken →</span></span></span></button>').join("")+'</div><div class="room-rope" aria-hidden="true"><i></i><i></i><i></i></div></div><footer class="room-footer"><span>Ständige Ausstellung · 19 Windows-Versionen</span><span>Ein unabhängiges, digitales Museum</span></footer>';
let opener:HTMLButtonElement|null=null;
let enteringGuest=false;
const preview=new URLSearchParams(location.search).get("preview")==="1";
let gallery:ReturnType<typeof createGallery>|undefined;
let digital:import("./digital-babylon").DigitalGallery|undefined;
let digitalLoading=false;
const activeGallery=()=>digital??gallery;
const sceneHost=root.querySelector<HTMLElement>(".room-scene")!;
const stage=document.createElement("div");stage.className="gallery3d-stage";stage.setAttribute("aria-label","Museum in 3D");
const controls=document.createElement("div");controls.className="gallery3d-controls";
controls.innerHTML='<button type="button" id="walk-mode">Museum erkunden</button><span>WASD · Maus · Shift laufen · E am Rechner · Esc löst die Maus</span>';
try {
 sceneHost.append(stage);
 gallery=createGallery(stage,zones.map(z=>({...z,title:z.name})),(i,version)=>approach(i,version));
 sceneHost.classList.add("has-3d");sceneHost.append(controls);
 controls.querySelector("button")!.onclick=()=>gallery?.lock();
} catch(e){stage.remove();console.warn("3D nicht verfügbar; Raumansicht bleibt nutzbar.",e);}
async function enterDigital(version?:string){
 if(digitalLoading||digital)return;digitalLoading=true;
 const layer=document.createElement("div");layer.className="digital-layer";sceneHost.append(layer);const loading=document.createElement("div");loading.className="digital-loading";loading.textContent="The Digital Decade wird geladen …";layer.append(loading);
 try{const {createDigitalGallery}=await import("./digital-babylon");digital=await createDigitalGallery(layer,id=>approach(3,id),()=>{digital?.dispose();digital=undefined;layer.remove();gallery?.back();});loading.remove();if(version){digital.fly(3,()=>{digital?.pause();openZone(zones[3],version);},version);}}
 catch(e){layer.remove();console.warn("Babylon scene unavailable",e);gallery?.back();openZone(zones[3],version);}finally{digitalLoading=false;}
}
function approach(i:number,version?:string){
 if(enteringGuest||dialog.open||digitalLoading||activeGallery()?.isBusy())return;
 if(i===3&&!digital){if(gallery){gallery.fly(3,()=>{gallery?.pause();void enterDigital(version);},version);}else void enterDigital(version);return;}
 const active=activeGallery();if(active){active.fly(i,()=>{active.pause();openZone(zones[i],version);},version);}else openZone(zones[i],version);
}
function openZone(z:Zone,version?:string){
 const available=exhibits.filter(e=>version?e.id===version:z.ids.includes(e.id));
 dialog.innerHTML='<div class="focus-top"><span>EXPOSITION / '+z.years+'</span><button type="button" id="room-back">Zurück zum Museum</button></div><div class="focus-grid"><div class="focus-machine">'+computer(z)+'<p>'+z.name+'</p></div><div class="focus-information"><h2 id="focus-title"></h2><p id="focus-tagline"></p><div class="focus-versions" aria-label="Windows-Version wählen"></div><p id="focus-description"></p><ul id="focus-highlights"></ul><button class="focus-power" type="button" disabled>Einschalten</button><p class="focus-status" role="status"></p></div></div>';
 const versions=dialog.querySelector(".focus-versions")!;
 function select(id:string){
 const e=available.find(x=>x.id===id)!;
 dialog.querySelector("#focus-title")!.textContent=e.name+" · "+e.year;
 dialog.querySelector("#focus-tagline")!.textContent=e.tagline;
 dialog.querySelector("#focus-description")!.textContent=e.description;
 dialog.querySelector("#focus-highlights")!.replaceChildren(...e.highlights.map(h=>{const li=document.createElement("li");li.textContent=h;return li;}));
 dialog.querySelector(".focus-status")!.textContent=e.id==="vista"?"Dieser Rechner wird gerade restauriert. Er kann noch nicht eingeschaltet werden.":"Dieses Exponat wird für die Ausstellung vorbereitet.";
 versions.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.version===id)));
 }
 for(const e of available){const b=document.createElement("button");b.type="button";b.dataset.version=e.id;b.textContent=e.name;b.onclick=()=>select(e.id);versions.append(b);}
 select(version??(z.ids.includes("vista")?"vista":available[0].id));
 const hero=heroModels.find(m=>m.id===version);if(hero){dialog.querySelector(".focus-machine")!.innerHTML="<p>"+hero.model+" · "+hero.year+"</p><small>Rekonstruktion nach historischem Vorbild</small>";dialog.classList.add("hero-focus");}else dialog.classList.remove("hero-focus");
 if(preview&&(version?version==="vista":z.ids.includes("vista"))){
 const demo=document.createElement("button");demo.type="button";demo.textContent="Bildschirm ausprobieren · FreeDOS-Test";demo.className="guest-demo";
 demo.onclick=async()=>{if(enteringGuest)return;enteringGuest=true;demo.disabled=true;
 try{const {openGuest}=await import("./guest-theater");dialog.close();root.hidden=true;
 await openGuest(()=>{enteringGuest=false;root.hidden=false;activeGallery()?.back();opener?.focus();});}
 catch(e){enteringGuest=false;root.hidden=false;activeGallery()?.back();demo.disabled=false;console.error(e);}
 };
 dialog.querySelector(".focus-information")!.append(demo);
 }
 dialog.querySelector("#room-back")!.addEventListener("click",()=>dialog.close());
 dialog.showModal();
}
root.querySelectorAll<HTMLButtonElement>(".room-station").forEach(b=>b.onclick=()=>{opener=b;approach(Number(b.dataset.zone));});
dialog.addEventListener("close",()=>{if(!enteringGuest){gallery?.back();opener?.focus();}});
