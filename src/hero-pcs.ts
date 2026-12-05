import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
export const heroModels=[
 {id:"xp",name:"Windows XP",model:"Dell Dimension 8300",year:"2003",color:"#6da5df"},
 {id:"vista",name:"Windows Vista",model:"Dell XPS 420",year:"2007",color:"#6ec5c8"},
 {id:"7",name:"Windows 7",model:"Dell Studio XPS 8000",year:"2009",color:"#91b5e5"}
] as const;
const material=(color:string,roughness=.65,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
const charcoal=material("#23272b"),rubber=material("#101214",.95),silver=material("#a7aaad",.34,.72),black=material("#16191c",.27,.1),gloss=new T.MeshPhysicalMaterial({color:"#141719",roughness:.19,metalness:.15,clearcoat:1,clearcoatRoughness:.16}),plastic=material("#41464b",.45);
function mesh(p:T.Object3D,w:number,h:number,d:number,x:number,y:number,z:number,m:T.Material,r=0){
 const geometry=r?new RoundedBoxGeometry(w,h,d,3,r):new T.BoxGeometry(w,h,d);
 const o=new T.Mesh(geometry,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;p.add(o);return o;
}
function decal(p:T.Object3D,w:number,h:number,x:number,y:number,z:number,draw:(c:CanvasRenderingContext2D)=>void){
 const c=document.createElement("canvas");c.width=1024;c.height=512;const ctx=c.getContext("2d")!;draw(ctx);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
 const o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}));o.position.set(x,y,z);p.add(o);return o;
}
function logo(p:T.Object3D,x:number,y:number,z:number){
 decal(p,.115,.115,x,y,z,c=>{c.scale(1,2);c.strokeStyle="#c7cbd0";c.lineWidth=28;c.beginPath();c.arc(512,256,216,0,Math.PI*2);c.stroke();c.fillStyle="#e1e4e6";c.font="bold 145px Arial";c.textAlign="center";c.fillText("DELL",512,306);});
}
function label(p:T.Object3D,text:string,x:number,y:number,z:number,w=.33,h=.06){
 decal(p,w,h,x,y,z,c=>{c.fillStyle="#d8dce2";c.font="bold 108px Arial";c.textAlign="center";c.fillText(text,512,300);});
}
function light(p:T.Object3D,x:number,y:number,z:number,color:string,w=.025){
 const m=new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:2});mesh(p,w,w,.009,x,y,z,m,.004);
}
function tower(p:T.Group,index:number){
 const g=new T.Group();g.position.set(.82,1.02,0);p.add(g);
 const w=index===0?.48:index===1?.51:.46,h=index===0?.91:index===1?1.06:.93,d=.78;
 const face=d/2;
 mesh(g,w,h,d,0,h/2,0,index===1?silver:charcoal,.055);
 mesh(g,w-.045,h-.025,.082,0,h/2,face-.012,index===0?plastic:gloss,.035);
 if(index===0){
  mesh(g,w-.10,h*.43,.065,0,h*.25,face+.012,black,.06);
  mesh(g,w-.13,.15,.035,0,h*.20,face+.046,plastic,.025);
  for(let i=0;i<3;i++){mesh(g,w-.13,.092,.032,0,h-.14-i*.105,face+.042,rubber,.006);mesh(g,.23,.012,.007,-.035,h-.14-i*.105,face+.061,plastic);light(g,.13,h-.17-i*.105,face+.063,"#648c45",.012);}
  logo(g,0,.33,face+.05);label(g,"Dimension 8300",0,.18,face+.068);
  mesh(g,.095,.075,.025,0,.45,face+.06,silver,.018);light(g,0,.45,face+.078,"#98c66e",.025);
 }else{
  const side=index===1?.045:.024;
  for(const s of [-1,1])mesh(g,side,h-.065,.094,s*(w/2-side/2),h/2,face-.004,silver,.016);
  for(let i=0;i<3;i++){mesh(g,w-.13,.095,.028,0,h-.13-i*.102,face+.043,gloss,.008);mesh(g,w-.16,.008,.005,0,h-.172-i*.102,face+.061,rubber);}
  for(let j=0;j<4;j++)mesh(g,.035,.048,.009,-.11+j*.061,h*.57,face+.05,rubber,.005);
  logo(g,0,h*.35,face+.059);
  if(index===1){
   mesh(g,.27,.11,.14,0,h+.025,.23,black,.015);
   mesh(g,.20,.067,.012,0,h+.03,.305,material("#22486d"),.004);label(g,"12:00",0,h+.03,.313,.17,.045);
   mesh(g,.10,.045,.02,0,h*.46,face+.06,silver,.012);light(g,0,h*.46,face+.075,"#75caff");
   label(g,"XPS 420",0,h*.415,face+.06);
   for(let j=0;j<6;j++)mesh(g,w-.14,.016,.009,0,.09+j*.027,face+.05,rubber);
  }else{
   mesh(g,.075,.26,.018,0,.205,face+.06,silver,.025);
   mesh(g,.046,.22,.022,0,.205,face+.073,rubber,.015);
   light(g,0,.29,face+.09,"#8edbff");for(let j=0;j<5;j++)mesh(g,.036,.008,.006,0,.12+j*.026,face+.09,plastic);
   label(g,"studio XPS",.105,.075,face+.061,.17,.035);
  }
 }
 for(let row=0;row<8;row++)for(let col=0;col<5;col++)mesh(g,.009,.019,.035,-w/2-.002,.11+row*.025,-.18+col*.045,rubber);
 for(const x of [-.16,.16])for(const z of [-.27,.27])mesh(g,.09,.045,.12,x,.015,z,rubber,.013);
}
function screenArt(c:CanvasRenderingContext2D,index:number){
 const grad=c.createLinearGradient(0,0,1024,512);grad.addColorStop(0,["#174f9d","#173749","#123969"][index]);grad.addColorStop(1,["#73a8ef","#76c9ac","#68b2dc"][index]);c.fillStyle=grad;c.fillRect(0,0,1024,512);
 if(index===0){c.fillStyle="#62a445";c.beginPath();c.moveTo(0,380);c.bezierCurveTo(270,210,540,330,1024,240);c.lineTo(1024,512);c.lineTo(0,512);c.fill();}
 else for(let j=0;j<5;j++){c.strokeStyle="rgba(220,255,255,.16)";c.lineWidth=10+j*3;c.beginPath();c.moveTo(-50,420+j*25);c.bezierCurveTo(260,50+j*25,620,600-j*30,1100,100+j*30);c.stroke();}
 const colors=["#e95c36","#8eb83d","#50a1dd","#edc346"];for(let i=0;i<4;i++){c.fillStyle=colors[i];c.fillRect(455+(i%2)*61,143+Math.floor(i/2)*61,55,55);}
 c.fillStyle="#fff";c.textAlign="center";c.font="bold 54px Arial";c.fillText(heroModels[index].name,512,335);c.font="23px Arial";c.fillText("MUSEUM · STANDBY",512,377);
}
export function buildHero(p:T.Group,index:number){
 tower(p,index);
 const crt=index===0,sw=crt?.92:index===1?1.08:1.28,sh=crt?.67:index===1?.68:.72,mx=-.31,my=1.61,sz=.27;
 if(crt){mesh(p,sw+.19,sh+.19,.66,mx,my,-.12,charcoal,.075);mesh(p,sw+.095,sh+.095,.10,mx,my,.232,plastic,.037);mesh(p,.62,.10,.50,mx,1.10,-.04,black,.035);}
 else{mesh(p,sw+.12,sh+.12,.105,mx,my,.21,index===1?silver:black,.027);mesh(p,.13,.43,.13,mx,1.27,.13,silver,.014);mesh(p,.56,.05,.38,mx,1.035,.13,black,.025);}
 mesh(p,sw,sh,.02,mx,my,sz+.02,rubber,.025);
 decal(p,sw-.026,sh-.025,mx,my,sz+.034,c=>screenArt(c,index));label(p,"DELL",mx,my-sh/2-.041,sz+.031,.13,.034);light(p,mx+sw/2-.04,my-sh/2-.04,sz+.034,"#91c76c",.014);
 // Full-sized keyboard with separate key groups and a wired mouse.
 mesh(p,1.22,.065,.37,mx,1.055,.46,charcoal,.022);
 for(let row=0;row<5;row++)for(let col=0;col<15;col++){if(row===4&&col>=4&&col<=9)continue;mesh(p,.061,.027,.049,mx-.54+col*.077,1.101,.32+row*.058,plastic,.005);}
 mesh(p,.45,.027,.05,mx-.04,1.101,.552,plastic,.005);
 mesh(p,.18,.025,.25,.46,1.035,.50,rubber,.012);mesh(p,.115,.06,.18,.46,1.08,.50,index===0?plastic:black,.03);mesh(p,.018,.022,.035,.46,1.117,.46,silver,.006);
 for(const x of [-1.12,.35]){mesh(p,.15,.35,.17,x,1.2,-.25,charcoal,.025);for(let n=0;n<7;n++)mesh(p,.10,.013,.008,x,1.11+n*.029,-.158,rubber);light(p,x,1.05,-.156,"#80b35f",.012);}
 const book=material(["#527cac","#508a75","#436da6"][index]);mesh(p,.24,.31,.05,-1.06,1.18,.13,book,.007);
 decal(p,.22,.29,-1.06,1.18,.158,c=>{c.fillStyle="#fff";c.font="bold 90px Arial";c.textAlign="center";c.fillText(heroModels[index].name,512,190);c.font="48px Arial";c.fillText("Benutzerhandbuch",512,315);});
 return new T.Vector3(mx,my,sz+.035);
}
export function woodTexture(){
 const c=document.createElement("canvas");c.width=1024;c.height=512;const ctx=c.getContext("2d")!;
 let seed=43;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 ctx.fillStyle="#a17b51";ctx.fillRect(0,0,1024,512);
 for(let j=0;j<1400;j++){const y=rand()*512;ctx.strokeStyle=rand()>.5?"rgba(65,35,16,.09)":"rgba(244,214,158,.09)";ctx.lineWidth=rand()*2+.3;ctx.beginPath();ctx.moveTo(0,y);ctx.bezierCurveTo(300,y+rand()*12,700,y-rand()*12,1024,y+rand()*7);ctx.stroke();}
 for(let j=0;j<8;j++){ctx.fillStyle="#593820";ctx.fillRect(0,j*64,1024,1.5);}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(3,3);t.anisotropy=8;return t;
}
