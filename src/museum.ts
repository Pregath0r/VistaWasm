type Exhibit = { id:string; year:number; name:string; era:string; tagline:string; description:string; highlights:string[]; color:string };
const exhibits:Exhibit[] = [
{id:"1",year:1985,name:"Windows 1.0",era:"DOS · 16 Bit",tagline:"Die ersten Fenster",description:"Microsofts erste grafische Arbeitsumgebung für MS-DOS. Fenster lagen nebeneinander, die Maus wurde zum zentralen Eingabegerät.",highlights:["Grafische Oberfläche","Paint und Notepad","Kachelartige Fenster"],color:"#8c9fb0"},
{id:"2",year:1987,name:"Windows 2.0",era:"DOS · 16 Bit",tagline:"Fenster lernen zu überlappen",description:"Überlappende Fenster und eine flexiblere Bedienung prägen die zweite Generation.",highlights:["Überlappende Fenster","Tastaturkürzel","Verbesserte Grafik"],color:"#a1a99a"},
{id:"3",year:1990,name:"Windows 3.0",era:"DOS · 16 Bit",tagline:"Der grafische Durchbruch",description:"Program Manager und File Manager verändern den Alltag am PC.",highlights:["Program Manager","File Manager","Solitaire"],color:"#d5ac71"},
{id:"31",year:1992,name:"Windows 3.1",era:"DOS · 16 Bit",tagline:"Der Desktop wird erwachsen",description:"TrueType-Schriften und Multimedia prägen die verbreitete Windows-Generation.",highlights:["TrueType","Multimedia","Drag and Drop"],color:"#bd8c76"},
{id:"nt31",year:1993,name:"Windows NT 3.1",era:"NT · 32 Bit",tagline:"Eine neue Architektur",description:"Die NT-Familie bringt eine eigenständige, auf Stabilität und Sicherheit ausgerichtete Systemarchitektur.",highlights:["32-Bit-Kernel","NTFS","Geschützter Speicher"],color:"#8da2bf"},
{id:"nt35",year:1994,name:"Windows NT 3.5",era:"NT · 32 Bit",tagline:"Die professionelle Linie",description:"Eine überarbeitete NT-Generation für Arbeitsstationen und Server.",highlights:["Netzwerkfunktionen","NTFS","Workstation und Server"],color:"#8da2bf"},
{id:"95",year:1995,name:"Windows 95",era:"Windows 9x",tagline:"Start me up",description:"Startmenü, Taskleiste und Explorer definieren den klassischen Windows-Desktop.",highlights:["Startmenü","Taskleiste","Plug and Play"],color:"#58b8a7"},
{id:"nt351",year:1995,name:"Windows NT 3.51",era:"NT · 32 Bit",tagline:"Die NT-Linie wächst",description:"Eine Weiterentwicklung der professionellen NT-Plattform.",highlights:["NTFS","Netzwerk","Win32"],color:"#8da2bf"},
{id:"nt4",year:1996,name:"Windows NT 4.0",era:"NT · 32 Bit",tagline:"Zwei Welten treffen sich",description:"Die Oberfläche von Windows 95 trifft auf den NT-Kernel.",highlights:["Explorer-Shell","NT-Architektur","Workstation"],color:"#7fa8bd"},
{id:"98",year:1998,name:"Windows 98",era:"Windows 9x",tagline:"Willkommen im Web",description:"Internet und USB werden zu wichtigen Bestandteilen des Heimcomputers.",highlights:["Internet Explorer","USB-Unterstützung","Windows Update"],color:"#6bb7c8"},
{id:"2000",year:2000,name:"Windows 2000",era:"NT 5.0",tagline:"Die professionelle Ära",description:"Die NT-Plattform wird zur Grundlage moderner Unternehmens-PCs.",highlights:["Active Directory","Plug and Play","NTFS"],color:"#7fa8bd"},
{id:"me",year:2000,name:"Windows ME",era:"Windows 9x",tagline:"Das letzte DOS-Erbe",description:"Die letzte Windows-9x-Generation richtet sich an private Multimedia-PCs.",highlights:["Systemwiederherstellung","Movie Maker","Multimedia"],color:"#9dbb72"},
{id:"xp",year:2001,name:"Windows XP",era:"NT 5.1",tagline:"Die Luna-Ära",description:"Heim- und Arbeitsplatz-PCs finden auf der NT-Plattform zusammen.",highlights:["Luna-Oberfläche","Willkommensbildschirm","NT-Kernel"],color:"#9cc65c"},
{id:"vista",year:2007,name:"Windows Vista",era:"NT 6.0",tagline:"Das Zeitalter von Aero",description:"Glasartige Fenster, Desktop-Komposition und neue Sicherheitsmechanismen verändern Windows grundlegend.",highlights:["Aero Glass","Benutzerkontensteuerung","Windows Sidebar"],color:"#6bc4df"},
{id:"7",year:2009,name:"Windows 7",era:"NT 6.1",tagline:"Aero weitergedacht",description:"Die Vista-Architektur wird weiterentwickelt, mit einer neu gestalteten Taskleiste.",highlights:["Neue Taskleiste","Aero Snap","Bibliotheken"],color:"#82b4ef"},
{id:"8",year:2012,name:"Windows 8",era:"NT 6.2",tagline:"Die Kachel-Revolution",description:"Eine berührungsorientierte Startoberfläche ergänzt den klassischen Desktop.",highlights:["Startbildschirm","Live Tiles","Windows Store"],color:"#50b7dd"},
{id:"81",year:2013,name:"Windows 8.1",era:"NT 6.3",tagline:"Zwischen Desktop und Touch",description:"Die Kacheloberfläche wird überarbeitet und der Startknopf kehrt zurück.",highlights:["Startknopf","Neue Kachelgrößen","Desktop-Integration"],color:"#6bb8d7"},
{id:"10",year:2015,name:"Windows 10",era:"NT 10.0",tagline:"Das Startmenü kehrt zurück",description:"Desktop und moderne Apps werden in einer gemeinsamen Bedienoberfläche vereint.",highlights:["Startmenü","Virtuelle Desktops","Microsoft Edge"],color:"#659ce6"},
{id:"11",year:2021,name:"Windows 11",era:"NT 10.0",tagline:"Eine neue Formsprache",description:"Zentrierte Taskleiste, abgerundete Fenster und neue Möglichkeiten zur Fensterorganisation.",highlights:["Snap Layouts","Neues Startmenü","Modernes Design"],color:"#a7a5ed"}
];
const el=(id:string)=>document.getElementById(id)!;
const list=el("exhibit-list"), search=el("exhibit-search") as HTMLInputElement;
let selected=exhibits.find(e=>e.id==="vista")!;
const busy=()=> (el("start") as HTMLButtonElement).disabled;
function renderList(){
 const q=search.value.toLowerCase().trim();
 list.replaceChildren();
 for(const e of exhibits.filter(e=>[e.name,e.year,e.era,e.tagline].join(" ").toLowerCase().includes(q))){
 const b=document.createElement("button");b.type="button";b.className="exhibit-card";b.dataset.exhibit=e.id;b.style.setProperty("--era-color",e.color);b.setAttribute("aria-pressed",String(e===selected));b.disabled=busy();
 const year=document.createElement("span");year.className="card-year";year.textContent=String(e.year);
 const label=document.createElement("span");label.className="card-label";const name=document.createElement("strong");name.textContent=e.name;const info=document.createElement("small");info.textContent=e.id==="vista"?"Labor · Setup-Preview":"Archiv · geplant";label.append(name,info);
 b.append(year,label);b.onclick=()=>{if(!busy()){selected=e;render();}};list.append(b);
 }
 if(!list.children.length){const p=document.createElement("p");p.textContent="Keine passenden Exponate.";list.append(p);}
}
function render(){
 const e=selected;document.documentElement.style.setProperty("--exhibit-accent",e.color);
 el("exhibit-index").textContent="EXPONAT / "+String(exhibits.indexOf(e)+1).padStart(2,"0")+" / "+exhibits.length;
 el("exhibit-title").textContent=el("curator-title").textContent=e.name;
 el("exhibit-year").textContent=el("curator-year").textContent=String(e.year);
 el("exhibit-tagline").textContent=e.tagline;el("exhibit-era").textContent=e.era;el("exhibit-description").textContent=e.description;
 el("exhibit-status").textContent=e.id==="vista"?"Im Labor":"Archiv · geplant";
 el("exhibit-note").textContent=e.id==="vista"?"Vista x86: Setup startet, Installation noch nicht abgeschlossen. Eigene ISO erforderlich.":"Historischer Katalogeintrag. Noch kein eigenes Maschinenprofil oder geprüftes bootfähiges Exponat verfügbar.";
 const ul=el("exhibit-highlights");ul.replaceChildren(...e.highlights.map(h=>{const li=document.createElement("li");li.textContent=h;return li;}));
 // The experimental console remains independent of the historical catalogue.
 el("museum-console").setAttribute("aria-label","Experimentelle v86-Werkstatt, unabhängig vom gewählten Exponat");
 renderList();
}
search.addEventListener("input",renderList);
new MutationObserver(renderList).observe(el("start"),{attributes:true,attributeFilter:["disabled"]});
render();
export {};
