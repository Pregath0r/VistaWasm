import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
const mat=(color:string,roughness=.8,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
function texture(w:number,h:number,paint:(c:CanvasRenderingContext2D)=>void){
 const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;paint(canvas.getContext("2d")!);
 const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;
}
let seed=175;function rnd(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;}
function timber(){
 const t=texture(1024,1024,c=>{
  for(let row=0;row<8;row++){const y=row*128;for(let j=-1;j<5;j++){const x=j*256+(row%2)*128;const n=65+Math.floor(rnd()*30);c.fillStyle="rgb("+ (n+49)+","+(n+10)+","+(n-17)+")";c.fillRect(x,y,254,126);
   c.save();c.beginPath();c.rect(x,y,254,126);c.clip();for(let i=0;i<190;i++){const yy=y+rnd()*128;c.strokeStyle=rnd()>.5?"rgba(255,218,162,.12)":"rgba(32,18,8,.13)";c.lineWidth=.4+rnd()*1.7;c.beginPath();c.moveTo(x,yy);c.bezierCurveTo(x+65,yy+5*rnd(),x+180,yy-5*rnd(),x+256,yy+3*rnd());c.stroke();}c.restore();
  }}
 });t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(3,3);return t;
}
function cloth(color:string){
 const t=texture(512,512,c=>{c.fillStyle=color;c.fillRect(0,0,512,512);for(let i=0;i<24000;i++){c.fillStyle=rnd()>.5?"#ffffff12":"#0000001c";c.fillRect(rnd()*512,rnd()*512,1+rnd()*3,1+rnd()*2);}c.strokeStyle="#b7a283";c.lineWidth=4;c.strokeRect(12,12,488,488);c.lineWidth=1;c.strokeRect(20,20,472,472);});return t;
}
const wood=mat("#b08c65"),trim=mat("#49392c"),bronze=mat("#a68a54",.38,.55),dark=mat("#252c2e"),wall=mat("#d1c5ae"),blue=mat("#314b53"),paper=mat("#ede4ce"),glass=new T.MeshPhysicalMaterial({color:"#c8e0de",transparent:true,opacity:.12,roughness:.08,metalness:.1,depthWrite:false});
function box(p:T.Object3D,w:number,h:number,d:number,x:number,y:number,z:number,m:T.Material,round=0){
 const o=new T.Mesh(round?new RoundedBoxGeometry(w,h,d,2,round):new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;p.add(o);return o;
}
function panel(p:T.Object3D,w:number,h:number,x:number,y:number,z:number,paint:(c:CanvasRenderingContext2D)=>void,rotation=0){
 const t=texture(w<.5?256:768,w<.5?256:512,c=>{if(w<.5)c.scale(1/3,1/2);paint(c);});const o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t}));o.position.set(x,y,z);o.rotation.y=rotation;p.add(o);return o;
}
function heading(c:CanvasRenderingContext2D,year:string,title:string,lines:string[],color:string){
 c.fillStyle="#e9e1d1";c.fillRect(0,0,768,512);c.fillStyle=color;c.fillRect(0,0,768,115);c.fillStyle="#f8f2e7";c.font="28px Arial";c.fillText("WINDOWS HISTORY MACHINE",40,45);c.font="bold 44px Arial";c.fillText(year,40,95);c.fillStyle="#253033";c.font="bold 55px Arial";c.fillText(title,40,192);c.font="27px Arial";lines.forEach((s,i)=>c.fillText(s,42,255+i*41));c.fillStyle=color;c.fillRect(40,440,688,4);c.font="20px Arial";c.fillText("THE DIGITAL DECADE  /  PERMANENT COLLECTION",40,480);
}
export function decorateDigitalRoom(scene:T.Scene,solid:(x:number,z:number,w:number,d:number)=>void){
 const g=new T.Group();scene.add(g);const floor=mat("#ffffff",.72);floor.map=timber();box(g,9.52,.045,7.72,7,.035,-2,floor);
 // Continuous dado, crown moulding and framed acoustic wall bays.
 box(g,9.45,3.55,.09,7,1.77,-5.80,wall);box(g,.09,3.55,7.7,11.63,1.77,-2,wall);
 box(g,9.45,.95,.12,7,.52,-5.73,blue);box(g,.12,.95,7.7,11.56,.52,-2,blue);
 for(const y of [.13,1.04,3.40]){box(g,9.45,.095,.15,7,y,-5.65,trim);box(g,.15,.095,7.7,11.48,y,-2,trim);}
 for(const x of [2.4,5.5,8.35,11.52])box(g,.09,2.25,.13,x,2.18,-5.64,trim);
 for(const z of [-5.7,-3.15,-.55,1.7])box(g,.13,2.25,.09,11.47,2.18,z,trim);
 // Recessed ceiling raft and track fixtures.
 box(g,8.9,.13,6.6,7,3.48,-2,dark);
 const glow=new T.MeshBasicMaterial({color:"#f8ddb1"});
 for(const z of [-4.6,.6]){box(g,8.4,.035,.07,7,3.39,z,glow);box(g,8.7,.06,.12,7,3.44,z,bronze);}
 // A large continuous woven rug grounds the entire exhibition.
 const carpet=mat("#ffffff",.98);carpet.map=cloth("#37494b");box(g,8.25,.015,3.15,7,.066,-1.47,carpet);
 const runner=mat("#ffffff");runner.map=cloth("#76634b");box(g,3.1,.015,1.65,8.95,.067,1.01,runner);
 // Three editorial wall displays with framed artwork.
 const info:[string,string,string[],string][]=[["2001","Windows XP",["Ein Desktop für alle.","Luna · Multimedia · NT-Kernel","Die Ära der Heimcomputer."],"#3b6586"],["2007","Windows Vista",["Eine neue Formsprache.","Aero Glass · SideShow · UAC","Der Desktop wird transparent."],"#35685e"],["2009","Windows 7",["Zurück zum Wesentlichen.","Aero Snap · Bibliotheken","Die moderne Taskleiste."],"#415780"]];
 for(let i=0;i<3;i++){const x=4.1+i*2.85;box(g,2.28,1.48,.085,x,2.40,-5.56,trim,.025);box(g,2.15,1.35,.04,x,2.40,-5.50,paper);panel(g,2.06,1.27,x,2.40,-5.475,c=>heading(c,info[i][0],info[i][1],info[i][2],info[i][3]));}
 // Right wall: genuine museum-style archive cabinet, with media boxes and glass front.
 const cabinet=new T.Group();cabinet.position.set(11.02,0,-1.0);cabinet.rotation.y=-Math.PI/2;g.add(cabinet);
 box(cabinet,3.25,2.62,.45,0,1.31,0,trim,.025);box(cabinet,3.10,2.48,.46,0,1.31,.04,dark);
 for(const x of [-1.57,0,1.57])box(cabinet,.07,2.55,.60,x,1.31,.10,wood);
 for(let row=0;row<4;row++){box(cabinet,3.18,.06,.64,0,.24+row*.65,.12,wood);
 for(let j=0;j<10;j++){const w=.20+(.035*(j%3)),h=.33+.04*(j%4),x=-1.42+j*.29;const m=mat(["#5d7c9b","#6b886c","#b4a07b","#6d5957","#4b6170"][(j+row)%5]);box(cabinet,w,h,.23,x,.28+row*.65+h/2,.20,m,.005);panel(cabinet,w*.85,h*.85,x,.28+row*.65+h/2,.322,c=>{c.fillStyle="#d8d1bd";c.fillRect(0,0,768,512);c.fillStyle=["#32638b","#4c7861","#77643d"][(j+row)%3];c.fillRect(0,0,768,185);c.fillStyle="#fff";c.font="bold 80px Arial";c.fillText(["WINDOWS","OFFICE","PC WORLD","DIRECTX","GAMES"][(j+row)%5],30,120);c.fillStyle="#33414a";c.font="46px Arial";c.fillText("ARCHIVE",30,310);c.font="28px Arial";c.fillText(String(2001+(j+row)%9),30,400);});}}
 box(cabinet,3.28,.13,.69,0,2.64,.10,wood,.025);box(cabinet,3.06,2.35,.012,0,1.35,.454,glass);solid(11.02,-1,.85,3.25);
 // Low display island near the entrance, not in the primary walking lane.
 box(g,1.6,.70,.65,3.55,1*.35,1.05,trim,.035);box(g,1.68,.06,.72,3.55,.73,1.05,bronze,.015);solid(3.55,1.05,1.68,.72);
 const caseMat=new T.MeshPhysicalMaterial({color:"#b8d7dc",transparent:true,opacity:.14,roughness:.08,depthWrite:false});
 box(g,1.60,.36,.65,3.55,.94,1.05,caseMat,.012);
 for(let i=0;i<3;i++){const m=mat(["#346da4","#547c69","#4e6483"][i]);box(g,.36,.035,.39,3.10+i*.44,.79,1.05,m,.006);}
 // Soft contact shadows work without expensive mobile SSAO.
 const shadow=texture(128,128,c=>{const r=c.createRadialGradient(64,64,5,64,64,63);r.addColorStop(0,"rgba(0,0,0,.42)");r.addColorStop(.55,"rgba(0,0,0,.22)");r.addColorStop(1,"rgba(0,0,0,0)");c.fillStyle=r;c.fillRect(0,0,128,128);});
 function contact(x:number,z:number,w:number,d:number){const o=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false}));o.rotation.x=-Math.PI/2;o.position.set(x,.087,z);g.add(o);}
 for(let i=0;i<3;i++)contact(4.1+i*2.85,-3.48,2.9,1.9);contact(9.4,.95,1.65,1.6);contact(10.65,1.1,1.1,1.1);
 return g;
}
