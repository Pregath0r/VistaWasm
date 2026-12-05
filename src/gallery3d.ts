import * as T from "three";
import { addAsset, applyWood, applyStudio } from "./real-assets";
import { buildHero, heroModels, woodTexture } from "./hero-pcs";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
export type Station={title:string; years:string; kind:string; color:string; screen:string; ids:string[]};
type Hit={group:T.Group; target:T.Vector3; approach:T.Vector3; room:number; version?:string};
export function createGallery(host:HTMLElement,zones:Station[],onSelect:(index:number,version?:string)=>void){
 const scene=new T.Scene();scene.background=new T.Color("#292620");scene.fog=new T.Fog("#292620",19,34);
 const camera=new T.PerspectiveCamera(60,1,.05,60);
 camera.position.set(0,1.66,10.5);
 const renderer=new T.WebGLRenderer({antialias:true,powerPreference:"high-performance"});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.6));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.35;
 const pmrem=new T.PMREMGenerator(renderer);const env=new RoomEnvironment();scene.environment=pmrem.fromScene(env,.04).texture;scene.environmentIntensity=.6;env.dispose();pmrem.dispose();
 host.prepend(renderer.domElement);renderer.domElement.tabIndex=0;renderer.domElement.setAttribute("aria-label","Dreidimensionaler Museumsraum");
 const solids:{x:number;z:number;w:number;d:number}[]=[];
 const solid=(x:number,z:number,w:number,d:number)=>solids.push({x,z,w,d});
 const mat=(color:string,roughness=.8,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
 const wood=mat("#69442b"),edge=mat("#98623d"),darkWood=mat("#35241c"),brass=mat("#b69759",.36,.62),black=mat("#212221"),wall=mat("#8b795f"),floor=mat("#7b573b");
 const grain=woodTexture();wood.map=grain;edge.map=grain;floor.map=grain;
 void applyWood(floor,"wood_floor",8);void applyWood(wood,"wood_table_001",1);void applyStudio(scene,renderer);
 function box(p:T.Object3D,w:number,h:number,d:number,x:number,y:number,z:number,m:T.Material,shadow=true){
  const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=shadow;o.receiveShadow=true;p.add(o);return o;
 }
 function cyl(p:T.Object3D,r:number,h:number,x:number,y:number,z:number,m:T.Material,r2=r){
  const o=new T.Mesh(new T.CylinderGeometry(r,r2,h,20),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;p.add(o);return o;
 }
 function sign(text:string,sub:string,w:number,h:number){
  const c=document.createElement("canvas");c.width=1024;c.height=256;const ctx=c.getContext("2d")!;
  ctx.fillStyle="#292a23";ctx.fillRect(0,0,1024,256);ctx.strokeStyle="#c1a477";ctx.lineWidth=7;ctx.strokeRect(12,12,1000,232);ctx.textAlign="center";ctx.fillStyle="#e7d5af";ctx.font="bold 60px Georgia";ctx.fillText(text,512,112);ctx.fillStyle="#c2a678";ctx.font="32px monospace";ctx.fillText(sub,512,183);
  const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;
  return new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture}));
 }
 scene.add(new T.HemisphereLight("#eee0c0","#382719",1.65));
 const overhead=new T.DirectionalLight("#ffdfae",2.0);overhead.position.set(-5,7,5);overhead.castShadow=true;overhead.shadow.mapSize.set(2048,2048);overhead.shadow.camera.left=-13;overhead.shadow.camera.right=13;overhead.shadow.camera.top=10;overhead.shadow.camera.bottom=-10;overhead.shadow.bias=-.0003;scene.add(overhead);
 // A connected building: a central north-south corridor with six rooms.
 const roomCenters=[[-7,6], [7,6], [-7,-2], [7,-2], [-7,-10], [7,-10]];
 const wallHeight=3.65, corridorHalf=2.1, outside=11.8;
 const plaster=[mat("#9b8870"),mat("#79877c"),mat("#887f95"),mat("#607c85"),mat("#777e83"),mat("#ad967b")];
 function wallBox(x:number,z:number,w:number,d:number,m:T.Material=wall,h=wallHeight,y=wallHeight/2){
  box(scene,w,h,d,x,y,z,m);if(y-h/2<1.8)solid(x,z,w,d);
 }
 box(scene,24,.15,28,0,-.08,-1,floor,false);
 box(scene,24,.12,28,0,wallHeight+.06,-1,mat("#65594a"),false);
 wallBox(0,13,24,.24);wallBox(0,-15,24,.24);wallBox(-outside,-1,.24,28);wallBox(outside,-1,.24,28);
 for(const side of [-1,1]){wallBox(side*corridorHalf,11.5,.22,3);wallBox(side*corridorHalf,-14.5,.22,1);}
 for(const side of [-1,1])wallBox(side*6.95,10,9.7,.22);
 // Each room has a 2.6 metre doorway facing the corridor.
 for(let row=0;row<3;row++){
  const z=6-row*8;
  for(const side of [-1,1]){
   const x=side*corridorHalf,m=plaster[row*2+(side===1?1:0)];
   for(const dz of [-2.65,2.65])wallBox(x,z+dz,.22,2.7,m);
   wallBox(x,z,.22,2.6,m,1.05,3.125);
   for(const dz of [-1.34,1.34])box(scene,.32,2.62,.15,x,1.31,z+dz,edge);
   box(scene,.32,.16,2.85,x,2.68,z,edge);
   const name=row*2+(side===1?1:0);
   const plaque=sign(name<5?zones[name].title:"Lesesaal",name<5?zones[name].years:"ARCHIV",2.5,.6);
   plaque.rotation.y=side===1?-Math.PI/2:Math.PI/2;plaque.position.set(x-side*.13,3.05,z);scene.add(plaque);
  }
  if(row<2){for(const side of [-1,1])wallBox(side*6.95,z-4,9.7,.22,plaster[row*2+(side===1?1:0)]);}
 }
 const title=sign("WINDOWS HISTORY MACHINE","DAS COMPUTERMUSEUM",3.7,.9);title.position.set(0,2.6,-14.86);scene.add(title);
 const entry=sign("WILLKOMMEN","WASD · MAUS · ENTDECKEN",3.6,.9);entry.rotation.y=Math.PI;entry.position.set(0,2.7,12.85);scene.add(entry);
 const corridorRug=mat("#713b31");box(scene,2.7,.018,24,0,.016,0,corridorRug,false);
 for(const x of [-1.28,1.28])box(scene,.045,.02,23.9,x,.027,0,brass,false);
 // Repeated ceiling fixtures establish visual rhythm down the hall.
 for(let z=-10;z<=10;z+=4){cyl(scene,.25,.12,0,3.48,z,brass,.36);const l=new T.PointLight("#ffe1b3",15,8,2);l.position.set(0,3.2,z);scene.add(l);}
 for(let i=0;i<roomCenters.length;i++){const [x,z]=roomCenters[i];box(scene,8.9,.015,7.6,x,.012,z,plaster[i],false);const l=new T.PointLight("#ffdfb4",24,9,2);l.position.set(x,3.2,z);scene.add(l);cyl(scene,.35,.15,x,3.46,z,brass,.46);}
 const palette=["#89754f","#56706a","#965b49","#b5a375","#424d67","#774c40","#7c8251"].map(c=>mat(c));
 function shelf(x:number,z:number,w:number){
  const g=new T.Group();g.position.set(x,0,z);scene.add(g);
  box(g,w,3.15,.42,0,1.58,0,darkWood);
  for(const s of [-1,1])box(g,.12,3.35,.67,s*(w/2),1.68,.04,wood);
  for(let row=0;row<5;row++){
   box(g,w,.11,.73,0,.32+row*.65,.12,edge);
   let pos=-w/2+.12;
   for(let j=0;j<13;j++){const bw=.10+(j*17%8)*.012;const h=.31+(j*13%9)*.022;if(pos+bw>w/2-.07)break;
    const b=box(g,bw,h,.31,pos+bw/2,.38+row*.65+h/2,.36,palette[(j+row)%palette.length],false);b.rotation.z=(j%4===0?.08:0);
    box(g,bw*.65,.018,.006,pos+bw/2,.38+row*.65+h*.75,.52,brass,false);pos+=bw+.025;
   }
  }
  box(g,w+.18,.13,.8,0,3.37,.1,edge);
 }
 for(const [x,z] of roomCenters){shelf(x-2.7,z-3.15,2.7);shelf(x+2.7,z-3.15,2.7);solid(x-2.7,z-3,2.9,.9);solid(x+2.7,z-3,2.9,.9);}
 const rug=mat("#713b31");
 for(const [x,z] of roomCenters){box(scene,4.5,.02,3.1,x,.031,z+1.3,rug,false);for(const dx of [-2.15,2.15])box(scene,.045,.023,3,x+dx,.044,z+1.3,brass,false);}

 const hits:Hit[]=[];
 const positions=roomCenters.slice(0,5).map(([x,z])=>[x,z-1.6]);
 zones.forEach((zone,i)=>{
 if(i===3)return;
  const g=new T.Group();g.position.set(positions[i][0],0,positions[i][1]);scene.add(g);solid(g.position.x,g.position.z,3.15,1.48);
  const casing=mat(zone.color,.55),bezel=mat(i>2?"#333b3d":"#a59a80",.65);
  box(g,3.15,.13,1.48,0,.94,0,edge);
  box(g,3.03,.22,1.34,0,.79,0,wood);
  for(const x of [-1.34,1.34])for(const z of [-.54,.54])box(g,.16,.75,.16,x,.38,z,darkWood);
  box(g,2.8,.12,.13,0,.22,-.48,wood);
  const crt=i<3, early=i===0, wide=i===4, mx=wide?0:-.34, mh=crt?.88:wide?.79:.69,mw=crt?1.12:wide?1.64:1.26;
  const my=early?1.74:1.62;
  if(early){box(g,1.54,.25,.84,mx,1.13,-.04,casing);box(g,.54,.055,.025,.02,1.17,.39,black);box(g,.48,.013,.028,.02,1.17,.41,brass);}
  else if(!wide){box(g,.48,1.02,.83,.88,1.51,-.08,casing);for(let n=0;n<3;n++)box(g,.35,.052,.025,.88,1.87-n*.11,.349,black);box(g,.31,.05,.025,.88,1.31,.35,bezel);const led=mat("#9fc476");led.emissive.set("#60933d");box(g,.035,.035,.026,.99,1.13,.35,led);}
  else {box(g,.37,.57,.6,1.14,1.33,-.1,casing);box(g,.3,.46,.02,1.14,1.34,.21,black);}
  if(crt){box(g,mw,mh,.74,mx,my,-.12,casing);box(g,mw-.12,mh-.12,.06,mx,my,.28,bezel);box(g,.57,.10,.53,mx,my-mh/2-.04,-.03,casing);}
  else {box(g,mw,mh,.1,mx,my,.02,casing);box(g,.12,.37,.12,mx,1.22,-.04,casing);box(g,.60,.055,.4,mx,1.025,.06,casing);}
  const sw=mw-.16,sh=mh-.17,sz=crt?.325:.079;
  const screenMat=new T.MeshStandardMaterial({color:zone.screen,emissive:zone.screen,emissiveIntensity:.7,roughness:.27});
  box(g,sw,sh,.021,mx,my,sz,screenMat);
  const screenLabel=sign(zone.years,"WINDOWS",sw*.77,sh*.55);screenLabel.position.set(mx,my,sz+.014);g.add(screenLabel);
  const keymat=mat(crt?"#e0d3b8":"#3f4444");box(g,1.13,.075,.36,mx,1.045,.48,casing);
  for(let row=0;row<4;row++)for(let k=0;k<14;k++)box(g,.065,.025,.062,mx-.49+k*.075,1.095,.34+row*.083,keymat,false);
  box(g,.16,.07,.23,mx+.86,1.05,.51,casing);box(g,.012,.008,.15,mx+.86,1.09,.51,black,false);
  for(let n=0;n<3;n++)box(g,.18,.27,.15,-1.24+n*.19,1.14,-.38,palette[(i+n)%7]);
  const plaque=sign(zone.title,zone.years,2.48,.61);plaque.position.set(0,.66,.76);plaque.rotation.x=-.12;g.add(plaque);
  const lamp=new T.SpotLight("#ffd6a0",12,7,.55,.65,1.3);lamp.position.set(0,3.35,.75);lamp.target=g;scene.add(lamp);
  lamp.position.x+=g.position.x;lamp.position.z+=g.position.z;
  cyl(scene,.17,.13,g.position.x,3.47,g.position.z+.3,black,.24);
  hits.push({room:i,group:g,target:new T.Vector3(g.position.x+mx,my,g.position.z+sz),approach:new T.Vector3(g.position.x,1.66,g.position.z+2.6)});
 });
 // The 2000s gallery: three separate, branded, walk-up exhibits.
 const heroRoom=roomCenters[3];
 const cool=new T.MeshStandardMaterial({color:"#345d70",roughness:.7,metalness:.1});
 const lightStrip=new T.MeshStandardMaterial({color:"#94d7e8",emissive:"#74cce8",emissiveIntensity:2});
 box(scene,8.9,.05,7.6,heroRoom[0],.025,heroRoom[1],mat("#303c40"),false);
 box(scene,.055,2.1,7.4,11.64,1.35,-2,cool);
 box(scene,8.9,.055,.05,7,2.8,-5.78,lightStrip,false);
 const heroTitle=sign("THE DIGITAL DECADE","2001 — 2009",4.1,.85);heroTitle.position.set(7,3.04,-5.75);scene.add(heroTitle);
 heroModels.forEach((model,j)=>{
  const g=new T.Group();const x=4.1+j*2.85,z=-3.48;g.position.set(x,0,z);scene.add(g);solid(x,z,2.55,1.50);
  // Individual furniture: walnut, silver/black and glass-look black.
  const tableMaterial=j===0?wood:j===1?mat("#5d6468",.32,.52):mat("#272b2c",.24,.2);
  box(g,2.55,.11,1.50,0,.96,0,tableMaterial);box(g,2.40,.12,1.30,0,.87,0,tableMaterial);
  for(const dx of [-1.12,1.12])for(const dz of [-.56,.56])box(g,.11,.85,.11,dx,.425,dz,j===0?darkWood:brass);
  const target=buildHero(g,j).add(g.position);
  if(j===1){const fallback=g.children.slice(0,6);void addAsset(g,"metal_office_desk",0,0,0,2.55,0,1.015).then(model=>{if(model)fallback.forEach(o=>g.remove(o));});}
  void addAsset(g,"desk_lamp_arm_01",-1.02,1.015,-.42,.42,Math.PI/5,.63);
  const plaque=sign(model.name,model.model+" · "+model.year,2.30,.53);plaque.position.set(0,.70,.79);g.add(plaque);
  const poster=sign(model.name,model.year+" · "+model.model,2.35,.65);poster.position.set(x,2.62,-5.72);scene.add(poster);
  box(scene,2.35,.017,1.35,x,.067,-1.7,mat(["#455f75","#3c6b6d","#4a566c"][j]),false);
  const spot=new T.SpotLight("#ffe1ba",32,7,.55,.72,1.5);spot.position.set(x,3.43,-1.7);spot.target=g;scene.add(spot);if(j===1&&!matchMedia("(any-pointer: coarse)").matches){spot.castShadow=true;spot.shadow.mapSize.set(1024,1024);spot.shadow.bias=-.0002;spot.shadow.normalBias=.018;spot.shadow.radius=3;}
  cyl(scene,.12,.13,x,3.49,-1.7,black,.19);
  hits.push({room:3,version:model.id,group:g,target,approach:new T.Vector3(x,1.66,-.88)});
 });
 void addAsset(scene,"potted_plant_01",10.9,0,1.05,.8,0,1.35);solid(10.9,1.05,.8,.8);
 void addAsset(scene,"modern_arm_chair_01",9.6,0,1.02,1.05,Math.PI,.90);solid(9.6,1.02,1.05,1);
 // Reading room, benches and a small information desk.
 const reading=roomCenters[5];box(scene,3,.14,.8,reading[0],.85,reading[1]-1,edge);solid(reading[0],reading[1]-1,3,.8);
 for(const dx of [-1.3,1.3])box(scene,.15,.8,.65,reading[0]+dx,.4,reading[1]-1,wood);
 for(const x of [-8,8]){box(scene,2.2,.14,.65,x,.45,10.8,edge);solid(x,10.8,2.2,.65);for(const dx of [-.9,.9])box(scene,.14,.45,.5,x+dx,.22,10.8,darkWood);}
 function clearAt(x:number,z:number){const r=.32;return Math.abs(x)<11.45&&z>-14.55&&z<12.55&&!solids.some(b=>Math.abs(x-b.x)<b.w/2+r&&Math.abs(z-b.z)<b.d/2+r);}
 function move(v:T.Vector3){const p=camera.position;if(clearAt(p.x+v.x,p.z))p.x+=v.x;if(clearAt(p.x,p.z+v.z))p.z+=v.z;}
 function roomAt(p:T.Vector3){if(Math.abs(p.x)<corridorHalf)return -1;const row=p.z>2?0:p.z>-6?1:2;return row*2+(p.x>0?1:0);}
 const locationLabel=document.createElement("div");locationLabel.className="world-location";host.append(locationLabel);
 const interaction=document.createElement("div");interaction.className="world-interaction";host.append(interaction);
 const ray=new T.Raycaster(),pointer=new T.Vector2(),keys=new Set<string>();
 let yaw=0,pitch=0,locked=false,paused=false,frame=0,last=0;
 let velocity=new T.Vector3();
 let flight:{from:T.Vector3;to:T.Vector3;q0:T.Quaternion;q1:T.Quaternion;start:number;done:()=>void}|undefined;
 let saved:{position:T.Vector3;quaternion:T.Quaternion;yaw:number;pitch:number}|undefined;
 const canvas=renderer.domElement;
 const touchMode=matchMedia("(any-pointer: coarse)").matches;
 const touchMove=new T.Vector2();
 let moveId:number|null=null,lookId:number|null=null,lookX=0,lookY=0,lookDistance=0;
 const touchUI=document.createElement("div");touchUI.className="touch-game-controls";touchUI.hidden=!touchMode;
 touchUI.innerHTML='<div class="touch-joystick" aria-label="Virtueller Joystick"><div class="touch-knob"></div></div><div class="touch-look-hint">Wischen zum Umsehen</div><button type="button" class="touch-use" disabled>Ansehen</button>';
 host.append(touchUI);
 const stick=touchUI.querySelector<HTMLElement>(".touch-joystick")!,knob=touchUI.querySelector<HTMLElement>(".touch-knob")!,use=touchUI.querySelector<HTMLButtonElement>(".touch-use")!;
 function resetTouch(){moveId=null;lookId=null;touchMove.set(0,0);velocity.set(0,0,0);knob.style.transform="translate(-50%, -50%)";}
 function updateStick(e:PointerEvent){const r=stick.getBoundingClientRect(),radius=r.width*.34;touchMove.set((e.clientX-r.left-r.width/2)/radius,(e.clientY-r.top-r.height/2)/radius);if(touchMove.length()>1)touchMove.normalize();knob.style.transform="translate(calc(-50% + "+touchMove.x*radius+"px), calc(-50% + "+touchMove.y*radius+"px))";}
 stick.addEventListener("pointerdown",e=>{if(paused||flight||moveId!==null)return;e.preventDefault();moveId=e.pointerId;stick.setPointerCapture(e.pointerId);updateStick(e);});
 stick.addEventListener("pointermove",e=>{if(e.pointerId===moveId)updateStick(e);});
 function stopStick(e:PointerEvent){if(e.pointerId!==moveId)return;moveId=null;touchMove.set(0,0);velocity.set(0,0,0);knob.style.transform="translate(-50%, -50%)";}
 for(const event of ["pointerup","pointercancel","lostpointercapture"] as const)stick.addEventListener(event,stopStick);
 canvas.addEventListener("pointerdown",e=>{if(e.pointerType!=="touch"||paused||flight||lookId!==null)return;e.preventDefault();lookId=e.pointerId;lookX=e.clientX;lookY=e.clientY;lookDistance=0;canvas.setPointerCapture(e.pointerId);});
 canvas.addEventListener("pointermove",e=>{if(e.pointerId!==lookId||paused||flight)return;const dx=e.clientX-lookX,dy=e.clientY-lookY;lookX=e.clientX;lookY=e.clientY;lookDistance+=Math.hypot(dx,dy);yaw-=dx*.0045;pitch=T.MathUtils.clamp(pitch-dy*.0045,-1.1,1.1);aim();});
 canvas.addEventListener("pointerup",e=>{if(e.pointerId!==lookId)return;lookId=null;if(lookDistance<9&&!paused&&!flight)pick(e);});
 for(const event of ["pointercancel","lostpointercapture"] as const)canvas.addEventListener(event,e=>{if(e.pointerId===lookId)lookId=null;});
 use.addEventListener("click",()=>{if(!paused&&!flight){const n=nearest();if(n>=0)selectHit(n);}});
 window.addEventListener("blur",resetTouch);document.addEventListener("visibilitychange",()=>{if(document.hidden)resetTouch();});

 function resize(){const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);}
 const ro=new ResizeObserver(resize);ro.observe(host);resize();
 function aim(){camera.rotation.set(pitch,yaw,0,"YXZ");}
 function nearest(){let best=-1,dist=2.0;hits.forEach((h,i)=>{const d=camera.position.distanceTo(h.approach);if(d<dist&&roomAt(camera.position)===h.room){dist=d;best=i;}});return best;}
 function selectHit(i:number){const h=hits[i];if(h)onSelect(h.room,h.version);}
 function pick(e:MouseEvent){const r=canvas.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);if(locked)pointer.set(0,0);ray.setFromCamera(pointer,camera);const objects=ray.intersectObjects(hits.map(h=>h.group),true);if(objects.length){let o:T.Object3D|null=objects[0].object;while(o){const i=hits.findIndex(h=>h.group===o);if(i>=0){if(roomAt(camera.position)===hits[i].room&&camera.position.distanceTo(hits[i].approach)<3.5)selectHit(i);return;}o=o.parent;}}}
 canvas.addEventListener("click",e=>{if((e as PointerEvent).pointerType!=="touch"&&!touchMode&&!paused&&!flight)pick(e);});
 document.addEventListener("pointerlockchange",()=>{locked=document.pointerLockElement===canvas;keys.clear();host.classList.toggle("pointer-locked",locked);});
 document.addEventListener("mousemove",e=>{if(locked&&!paused&&!flight){yaw-=e.movementX*.002;pitch=T.MathUtils.clamp(pitch-e.movementY*.002,-1.1,1.1);aim();}});
 window.addEventListener("keydown",e=>{if(paused||flight||e.target instanceof HTMLButtonElement||e.target instanceof HTMLInputElement)return;if(["KeyW","KeyA","KeyS","KeyD","ArrowUp","ArrowDown","ArrowLeft","ArrowRight","KeyE","ShiftLeft","ShiftRight"].includes(e.code)){e.preventDefault();keys.add(e.code);if(e.code==="KeyE"&&!e.repeat){const n=nearest();if(n>=0)selectHit(n);}}});
 window.addEventListener("keyup",e=>keys.delete(e.code));window.addEventListener("blur",()=>keys.clear());
 function animate(now:number){frame=0;if(paused)return;const dt=Math.min(.05,(now-last)/1000||.016);last=now;
  if(flight){const f=flight;const raw=Math.min(1,(now-f.start)/950),t=raw*raw*(3-2*raw);camera.position.lerpVectors(f.from,f.to,t);camera.quaternion.slerpQuaternions(f.q0,f.q1,t);if(raw===1){flight=undefined;f.done();}}
  else {if(keys.has("ArrowLeft"))yaw+=dt*1.5;if(keys.has("ArrowRight"))yaw-=dt*1.5;aim();const f=Number(keys.has("KeyW")||keys.has("ArrowUp"))-Number(keys.has("KeyS")||keys.has("ArrowDown"));const s=Number(keys.has("KeyD"))-Number(keys.has("KeyA"));const v=new T.Vector3(s+touchMove.x,0,-f+touchMove.y);if(v.lengthSq()){if(v.length()>1)v.normalize();v.applyAxisAngle(new T.Vector3(0,1,0),yaw).multiplyScalar(dt*(keys.has("ShiftLeft")||keys.has("ShiftRight")?5:2.7));velocity.lerp(v,Math.min(1,dt*14));move(velocity);}}
  const ri=roomAt(camera.position);locationLabel.textContent=ri<0?"Eingangshalle · Zeitreise":ri===5?"Lesesaal":zones[ri].title;const n=nearest();interaction.textContent=n>=0?(touchMode?"Ansehen":"E · Ansehen")+(hits[n].version?" · "+heroModels.find(m=>m.id===hits[n].version)?.name:""):"";interaction.hidden=n<0||!!flight;use.disabled=n<0||!!flight;touchUI.hidden=!touchMode||!!flight||paused;renderer.render(scene,camera);if(!paused)frame=requestAnimationFrame(animate);
 }
 frame=requestAnimationFrame(animate);
 function fly(i:number,done:()=>void,version?:string){if(flight||paused)return false;const h=hits.find(h=>h.room===i&&(version?h.version===version:i===3?h.version==="vista":true));if(!h)return false;keys.clear();resetTouch();if(locked)document.exitPointerLock();saved={position:camera.position.clone(),quaternion:camera.quaternion.clone(),yaw,pitch};if(roomAt(camera.position)!==i){camera.position.copy(h.approach);camera.lookAt(h.target);}const to=h.target.clone().add(new T.Vector3(0,0,1.65));const view=camera.clone();view.position.copy(to);view.lookAt(h.target);flight={from:camera.position.clone(),to,q0:camera.quaternion.clone(),q1:view.quaternion.clone(),start:performance.now(),done};return true;}
 function pause(){paused=true;keys.clear();resetTouch();touchUI.hidden=true;if(locked)document.exitPointerLock();cancelAnimationFrame(frame);frame=0;}
 function back(){if(!saved)return;const s=saved;saved=undefined;paused=false;last=performance.now();if(roomAt(s.position)!==roomAt(camera.position)){camera.position.copy(s.position);camera.quaternion.copy(s.quaternion);yaw=s.yaw;pitch=s.pitch;aim();if(!frame)frame=requestAnimationFrame(animate);return;}flight={from:camera.position.clone(),to:s.position,q0:camera.quaternion.clone(),q1:s.quaternion,start:performance.now(),done:()=>{yaw=s.yaw;pitch=s.pitch;aim();}};if(!frame)frame=requestAnimationFrame(animate);}
 return {fly,pause,back,lock:()=>{canvas.focus();if(touchMode)return;try{const p=canvas.requestPointerLock();if(p)void p.catch(()=>{});}catch{}},isBusy:()=>!!flight||paused};
}
