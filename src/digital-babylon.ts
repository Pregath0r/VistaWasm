import {
 Engine,Scene,UniversalCamera,Vector3,Color3,Color4,MeshBuilder,Mesh,TransformNode,
 PBRMaterial,StandardMaterial,DynamicTexture,Texture,HemisphericLight,SpotLight,PointLight,
 ShadowGenerator,DefaultRenderingPipeline,SceneLoader,HDRCubeTexture,Ray,VertexBuffer,Matrix,Quaternion
} from "@babylonjs/core";
import "@babylonjs/loaders/glTF";
import { heroModels } from "./hero-pcs";
const base=import.meta.env.BASE_URL+"museum-assets/";
export type DigitalGallery={fly:(i:number,done:()=>void,version?:string)=>boolean;pause:()=>void;back:()=>void;lock:()=>void;isBusy:()=>boolean;dispose:()=>void};
export async function createDigitalGallery(host:HTMLElement,onSelect:(version:string)=>void,onExit:()=>void):Promise<DigitalGallery>{
 const canvas=document.createElement("canvas");canvas.className="digital-canvas";canvas.tabIndex=0;host.append(canvas);
 const engine=new Engine(canvas,true,{preserveDrawingBuffer:false,stencil:true,adaptToDeviceRatio:false});
 const mobile=matchMedia("(any-pointer:coarse)").matches;engine.setHardwareScalingLevel(1/Math.min(devicePixelRatio,mobile?2:2.5));
 const scene=new Scene(engine);scene.useRightHandedSystem=true;scene.clearColor=new Color4(.025,.027,.028,1);scene.collisionsEnabled=true;
 const camera=new UniversalCamera("visitor",new Vector3(0,1.66,5.4),scene);camera.setTarget(new Vector3(0,1.55,-2));camera.minZ=.04;camera.maxZ=45;camera.fov=1.02;camera.inertia=.55;camera.angularSensibility=3000;
 camera.speed=.20;camera.checkCollisions=true;camera.ellipsoid=new Vector3(.28,.76,.28);camera.ellipsoidOffset=new Vector3(0,-.8,0);camera.keysUp=[87,38];camera.keysDown=[83,40];camera.keysLeft=[65,37];camera.keysRight=[68,39];camera.attachControl(canvas,true);
 const col=(s:string)=>Color3.FromHexString(s);
 function pbr(n:string,c:string,rough=.7,metal=0){const m=new PBRMaterial(n,scene);m.albedoColor=col(c);m.roughness=rough;m.metallic=metal;return m;}
 const plaster=pbr("plaster","#bbb2a1",.94),oak=pbr("walnut","#795435",.48),dark=pbr("dark wood","#332a24",.6),black=pbr("black polymer","#22252a",.32),silver=pbr("brushed aluminium","#a6a7a5",.36,.78),bronze=pbr("bronze","#a48856",.35,.72),carpet=pbr("woven carpet","#364849",.96),ceiling=pbr("ceiling","#343630",.9);
 const white=pbr("off white","#dbd1bf",.78);
 const staticMeshes:Mesh[]=[];
 const importedMeshes=new Set<import("@babylonjs/core").AbstractMesh>();
 let bakedRoom=false;
 try {
  const response=await fetch(base+"digital-decade/room.glb",{method:"HEAD"});
  if(response.ok&&!(response.headers.get("content-type")||"").includes("text/html")){
   const loaded=await SceneLoader.ImportMeshAsync("",base+"digital-decade/","room.glb",scene);
   for(const mesh of loaded.meshes){importedMeshes.add(mesh);mesh.receiveShadows=false;}
   for(const material of scene.materials){if(material instanceof PBRMaterial&&material.name.startsWith("Baked ")){material.unlit=true;}}
   bakedRoom=loaded.meshes.some(m=>m.name.startsWith("BAKED_architecture"))&&loaded.meshes.some(m=>m.name.startsWith("BAKED_furniture"));
   if(!bakedRoom){for(const m of loaded.meshes)m.dispose();importedMeshes.clear();}
  }
 }catch(e){console.warn("Baked room unavailable",e);}
 host.dataset.renderSource=bakedRoom?"blender-baked":"procedural-fallback";
 function box(n:string,w:number,h:number,d:number,x:number,y:number,z:number,m:PBRMaterial,parent?:TransformNode,collision=false){
  const mesh=MeshBuilder.CreateBox(n,{width:w,height:h,depth:d},scene);mesh.position.set(x,y,z);mesh.material=m;if(parent)mesh.parent=parent;mesh.checkCollisions=collision;mesh.receiveShadows=!bakedRoom;if(bakedRoom){mesh.isVisible=false;mesh.isPickable=false;if(!collision)mesh.setEnabled(false);}else staticMeshes.push(mesh);return mesh;
 }
 function art(n:string,w:number,h:number,x:number,y:number,z:number,draw:(c:CanvasRenderingContext2D)=>void,parent?:TransformNode){
  const t=new DynamicTexture(n,{width:1024,height:512},scene,true);draw(t.getContext() as unknown as CanvasRenderingContext2D);t.update();const m=new StandardMaterial(n,scene);m.diffuseTexture=t;m.emissiveTexture=t;m.emissiveColor=new Color3(.45,.45,.45);m.specularColor=Color3.Black();m.backFaceCulling=false;
  const mesh=MeshBuilder.CreatePlane(n,{width:w,height:h,sideOrientation:Mesh.DOUBLESIDE},scene);mesh.position.set(x,y,z);mesh.material=m;if(parent)mesh.parent=parent;if(bakedRoom)mesh.setEnabled(false);return mesh;
 }
 function textArt(n:string,w:number,h:number,x:number,y:number,z:number,title:string,sub:string,parent?:TransformNode){
 return art(n,w,h,x,y,z,c=>{c.fillStyle="#ede5d3";c.fillRect(0,0,1024,512);c.fillStyle="#31474d";c.fillRect(0,0,1024,145);c.fillStyle="#f1eadb";c.font="31px Arial";c.fillText("WINDOWS HISTORY MACHINE",40,50);c.font="bold 60px Arial";c.fillText(title,40,120);c.fillStyle="#293a40";c.font="42px Georgia";c.fillText(sub,40,240);c.font="24px Arial";c.fillText("THE DIGITAL DECADE  /  PERMANENT COLLECTION",40,460);},parent);
 }
 function generatedWood(){
  const t=new DynamicTexture("walnut boards",{width:1024,height:1024},scene,true);const c=t.getContext() as unknown as CanvasRenderingContext2D;let seed=52;const rand=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
  for(let row=0;row<8;row++){for(let j=-1;j<5;j++){const x=j*256+(row%2)*128,y=row*128,n=rand()*25;c.fillStyle="rgb("+(108+n)+","+(73+n)+","+(45+n)+")";c.fillRect(x,y,254,126);c.save();c.beginPath();c.rect(x,y,254,126);c.clip();for(let i=0;i<150;i++){const yy=y+rand()*128;c.strokeStyle=rand()>.5?"rgba(255,230,190,.09)":"rgba(0,0,0,.13)";c.beginPath();c.moveTo(x,yy);c.bezierCurveTo(x+65,yy+4*rand(),x+180,yy-5*rand(),x+256,yy+3*rand());c.stroke();}c.restore();}}
  t.update();t.uScale=3;t.vScale=3;t.anisotropicFilteringLevel=8;return t;
 }
 oak.albedoTexture=generatedWood();oak.albedoColor=Color3.White();
 async function loadPbr(m:PBRMaterial,name:string,repeat:number){
  const get=async(channel:string)=>{for(const ext of ["jpg","png"]){const url=base+name+"/"+channel+"."+ext;try{const r=await fetch(url,{method:"HEAD"});if(r.ok&&!(r.headers.get("content-type")||"").includes("text/html"))return new Texture(url,scene);}catch{}}return null;};
  const [a,n,r]=await Promise.all([get("diff"),get("nor_gl"),get("rough")]);if(scene.isDisposed)return;
  for(const t of [a,n,r])if(t){t.uScale=repeat;t.vScale=repeat;t.anisotropicFilteringLevel=8;}
  if(a){m.albedoTexture=a;m.albedoColor=Color3.White();}if(n){m.bumpTexture=n;n.level=.65;}if(r){r.gammaSpace=false;m.metallicTexture=r;m.useRoughnessFromMetallicTextureGreen=true;m.useRoughnessFromMetallicTextureAlpha=false;m.useMetallnessFromMetallicTextureBlue=false;}
 }
 if(!bakedRoom)void loadPbr(oak,"wood_floor",4);
 // Enclosed, layered architecture: wood floor, deep display niches, ceiling coffers.
 box("floor",12,.18,12,0,-.09,0,oak,undefined,true);box("ceiling",12,.15,12,0,3.8,0,ceiling);
 for(const x of [-6,6])box("wall",.24,3.8,12,x,1.9,0,plaster,undefined,true);
 box("rear wall",12,3.8,.24,0,1.9,-6,plaster,undefined,true);box("entry wall",12,3.8,.24,0,1.9,6,plaster,undefined,true);
 for(const x of [-5.8,5.8]){box("dado",.10,1.05,11.8,x,.54,0,dark);box("trim",.16,.09,11.8,x,1.08,0,bronze);box("baseboard",.15,.12,11.8,x,.07,0,dark);}
 box("back dado",11.8,1.06,.1,0,.54,-5.80,dark);box("base trim",11.8,.12,.17,0,.07,-5.72,bronze);
 for(const x of [-4.6,-1.55,1.55,4.6])box("pilaster",.18,3.3,.24,x,1.65,-5.68,dark);
 for(const z of [-4.7,0,4.7])box("ceiling beam",11.7,.16,.28,0,3.53,z,dark);
 box("rug",9.6,.025,5.2,0,.018,-.7,carpet);
 for(const x of [-4.6,4.6])box("rug binding",.035,.028,5.05,x,.026,-.7,bronze);
 for(const z of [-3.15,1.75])box("rug binding",9.2,.028,.035,0,.026,z,bronze);
 const env=new HemisphericLight("soft ambient",new Vector3(0,1,0),scene);env.intensity=bakedRoom?.65:.42;env.groundColor=col("#685445");env.diffuse=col("#e8e7df");
 // HDR image-based lighting (fallback remains usable when the optional download is absent).
 fetch(base+"studio.hdr",{method:"HEAD"}).then(r=>{if(r.ok&&!scene.isDisposed){scene.environmentTexture=new HDRCubeTexture(base+"studio.hdr",scene,256,false,true,false);scene.environmentIntensity=bakedRoom?.45:.65;}}).catch(()=>{});
 const pipeline=new DefaultRenderingPipeline("museum film",true,scene,[camera]);pipeline.fxaaEnabled=true;pipeline.samples=mobile?1:4;pipeline.bloomEnabled=true;pipeline.bloomThreshold=.83;pipeline.bloomWeight=bakedRoom?.06:.15;pipeline.bloomKernel=48;pipeline.bloomScale=.5;pipeline.imageProcessingEnabled=true;pipeline.imageProcessing.toneMappingEnabled=true;pipeline.imageProcessing.toneMappingType=1;pipeline.imageProcessing.exposure=bakedRoom?1:1.1;pipeline.imageProcessing.contrast=bakedRoom?1:1.12;
 const glow=pbr("warm luminous panels","#fff2d6",.35);glow.emissiveColor=col("#fff1d2").scale(1.7);
 for(const z of [-3.7,2.8]){box("track light",9,.07,.07,0,3.43,z,glow);const l=new PointLight("fill",new Vector3(0,3.15,z),scene);l.diffuse=col("#ffe3c3");l.intensity=bakedRoom?1.2:8;l.range=10;}
 const hits:{id:string;group:TransformNode;target:Vector3;approach:Vector3}[]=[];
 const shadows:ShadowGenerator[]=[];
 function spotlight(x:number,z:number){const l=new SpotLight("display light",new Vector3(x,3.37,z+1.35),new Vector3(0,-2,-1.3),Math.PI*.50,2,scene);l.diffuse=col("#fff0db");l.intensity=bakedRoom?4:24;l.range=9;
 if(bakedRoom)return;
 const shadow=new ShadowGenerator(mobile?512:1024,l);shadow.useBlurExponentialShadowMap=true;shadow.blurKernel=24;shadow.bias=.0008;shadow.normalBias=.025;shadows.push(shadow);box("light housing",.3,.13,.32,x,3.49,z+1.35,black);}
 async function asset(name:string,parent:TransformNode,x:number,y:number,z:number,w:number,h:number,rotation=0){
  if(bakedRoom)return true;
  try{const result=await SceneLoader.ImportMeshAsync("",base+name+"/","model.gltf",scene);if(scene.isDisposed)return false;
   const node=new TransformNode(name,scene);result.meshes.filter(m=>!m.parent).forEach(m=>m.parent=node);
   node.computeWorldMatrix(true);const bounds=node.getHierarchyBoundingVectors(true);const size=bounds.max.subtract(bounds.min);if(size.x<.001||size.y<.001){node.dispose();return false;}
   const s=w/size.x;node.scaling.set(s,h/size.y,s);const center=bounds.min.add(bounds.max).scale(.5);
   node.position.set(-center.x*s,-bounds.min.y*node.scaling.y,-center.z*s);const pivot=new TransformNode(name+" placement",scene);pivot.parent=parent;pivot.position.set(x,y,z);pivot.rotation.y=rotation;node.parent=pivot;
   for(const m of result.meshes){m.receiveShadows=true;for(const sh of shadows)sh.addShadowCaster(m,false);}return true;
  }catch{return false;}
 }
 const brandNames=["Dimension 8300","XPS 420","Studio XPS 8000"];
 for(let i=0;i<3;i++){
  const x=-3.6+i*3.6,z=-3.25,g=new TransformNode(heroModels[i].name,scene);g.position.set(x,0,z);
  const wood=i===0?oak:i===1?silver:dark;
  box("desk top",2.85,.10,1.6,0,.94,0,wood,g,true);
  for(const dx of [-1.25,1.25])for(const dz of [-.61,.61])box("desk leg",.11,.89,.11,dx,.445,dz,i===0?dark:silver,g,true);
  box("desk apron",2.7,.17,.10,0,.80,-.55,dark,g);
  const monitorX=-.32,monitorY=1.63,mw=i===0?1.12:i===1?1.36:1.55,mh=i===0?.86:.80;
  box("monitor body",mw,mh,i===0?.65:.12,monitorX,monitorY,0,i===1?silver:black,g);
  box("screen glass",mw-.10,mh-.14,.035,monitorX,monitorY,i===0?.342:.075,black,g);
  if(i===0)box("CRT stand",.65,.10,.55,monitorX,1.03,0,black,g);else{box("monitor neck",.13,.37,.11,monitorX,1.19,0,silver,g);box("monitor foot",.62,.06,.36,monitorX,1.02,.03,black,g);}
  art("standby",mw-.15,mh-.19,monitorX,monitorY,i===0?.365:.10,c=>{const grad=c.createLinearGradient(0,0,1024,512);grad.addColorStop(0,["#215391","#153c4c","#173b70"][i]);grad.addColorStop(1,["#78a5df","#68bca7","#5da6d4"][i]);c.fillStyle=grad;c.fillRect(0,0,1024,512);const cs=["#e4613c","#90b948","#5caddc","#e7c652"];for(let k=0;k<4;k++){c.fillStyle=cs[k];c.fillRect(450+k%2*65,112+Math.floor(k/2)*65,58,58);}c.fillStyle="white";c.textAlign="center";c.font="bold 56px Arial";c.fillText(heroModels[i].name,512,330);c.font="24px Arial";c.fillText("MUSEUM • STANDBY",512,390);},g);
  const tx=.92,th=i===1?1.09:.94;
  box("tower body",.49,th,.82,tx,1+th/2,-.02,i===1?silver:black,g);
  box("front bezel",.44,th-.045,.06,tx,1+th/2,.416,black,g);
  for(let k=0;k<3;k++)box("drive bay",.35,.092,.03,tx,1+th-.15-k*.11,.46,i===0?dark:silver,g);
  for(let k=0;k<9;k++)box("air vent",.32,.014,.025,tx,1.09+k*.024,.461,dark,g);
  if(i===1){box("MiniView",.25,.12,.16,tx,2.12,.23,black,g);box("MiniView display",.19,.065,.01,tx,2.12,.317,glow,g);}
  art("Dell badge",.15,.07,tx,1.43,.467,c=>{c.fillStyle="#191d20";c.fillRect(0,0,1024,512);c.fillStyle="#d6d8d6";c.font="bold 270px Arial";c.textAlign="center";c.fillText("DELL",512,350);},g);
  box("keyboard",1.24,.058,.36,monitorX,1.01,.52,black,g);
  for(let row=0;row<5;row++)for(let k=0;k<15;k++)box("key",.064,.025,.048,monitorX-.54+k*.076,1.052,.38+row*.058,i===0?silver:dark,g);
  box("mouse",.13,.07,.2,.52,1.04,.55,black,g);
  for(const sx of [-1.15,.36]){box("speaker",.16,.34,.18,sx,1.15,-.26,black,g);for(let n=0;n<6;n++)box("grille",.12,.012,.008,sx,1.05+n*.032,-.164,silver,g);}
  textArt("desktop placard",1.95,.36,0,.76,.83,heroModels[i].name,"Dell "+brandNames[i],g);
  box("wall frame",2.8,1.35,.09,x,2.55,-5.49,dark);textArt("history panel",2.62,1.17,x,2.55,-5.43,heroModels[i].name,heroModels[i].year+"  /  "+brandNames[i]);
  spotlight(x,z);hits.push({id:heroModels[i].id,group:g,target:new Vector3(x+monitorX,monitorY,z+(bakedRoom?(i===0?.39:.12):.30)),approach:new Vector3(x,1.66,z+2)});
  void asset("desk_lamp_arm_01",g,-1.08,.99,-.48,.42,.60,.35);
 }
 const furniture=new TransformNode("furniture",scene);
 void asset("modern_arm_chair_01",furniture,4.55,0,3.3,1.05,.94,-.5);
 void asset("potted_plant_01",furniture,5.0,0,1.4,.85,1.45);
 for(const x of [-5.25,5.25]){
  box("bookcase back",.5,2.7,2.4,x,1.35,0,dark,undefined,true);
  for(let row=0;row<5;row++){box("shelf",.78,.075,2.5,x,.24+row*.51,0,oak);for(let n=0;n<11;n++){box("archive book",.27,.31+(n%4)*.03,.15,x+(x<0?.29:-.29),.43+row*.51,-1+n*.19,[white,bronze,black,silver][(n+row)%4]);}}
 }
 textArt("welcome",3.9,.85,0,2.65,5.86,"THE DIGITAL DECADE","2001 – 2009");
 for(const m of staticMeshes)for(const sh of shadows)sh.addShadowCaster(m,false);
 // Interaction and mobile controls, isolated from the emulator.
 const hud=document.createElement("div");hud.className="digital-hud";hud.innerHTML='<button class="digital-exit">← Museum</button><span>THE DIGITAL DECADE</span><button class="digital-lock">Erkunden</button><div class="digital-hint"></div><div class="digital-stick"><i></i></div><button class="digital-use">Ansehen</button>';host.append(hud);
 const hint=hud.querySelector<HTMLElement>(".digital-hint")!,stick=hud.querySelector<HTMLElement>(".digital-stick")!,knob=stick.querySelector<HTMLElement>("i")!,use=hud.querySelector<HTMLButtonElement>(".digital-use")!;
 stick.hidden=!mobile;use.hidden=!mobile;(hud.querySelector(".digital-lock") as HTMLButtonElement).hidden=mobile;
 let paused=false,busy=false,disposed=false,saved:{p:Vector3;r:Vector3}|undefined,moveId:number|null=null,lookId:number|null=null,lx=0,ly=0,sx=0,sy=0;
 const near=()=>{let best=1.7,id="";const forward=camera.getForwardRay().direction;for(const h of hits){const d=Vector3.Distance(camera.position,h.approach);const facing=Vector3.Dot(forward,h.target.subtract(camera.position).normalize());if(d<best&&facing>.35){best=d;id=h.id;}}return id;};
 function reset(){moveId=lookId=null;sx=sy=0;knob.style.transform="translate(-50%,-50%)";}
 function interact(){if(paused||busy)return;const id=near();if(id)onSelect(id);}
 function stickMove(e:PointerEvent){const r=stick.getBoundingClientRect(),radius=r.width*.33;sx=(e.clientX-r.left-r.width/2)/radius;sy=(e.clientY-r.top-r.height/2)/radius;const d=Math.hypot(sx,sy);if(d>1){sx/=d;sy/=d;}knob.style.transform="translate(calc(-50% + "+sx*radius+"px),calc(-50% + "+sy*radius+"px))";}
 stick.onpointerdown=e=>{if(paused||busy)return;moveId=e.pointerId;stick.setPointerCapture(e.pointerId);stickMove(e);};stick.onpointermove=e=>{if(e.pointerId===moveId)stickMove(e);};stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=e=>{if(e.pointerId===moveId){moveId=null;sx=sy=0;knob.style.transform="translate(-50%,-50%)";}};
 if(mobile){camera.detachControl();canvas.onpointerdown=e=>{if(paused||busy)return;lookId=e.pointerId;lx=e.clientX;ly=e.clientY;canvas.setPointerCapture(e.pointerId);};canvas.onpointermove=e=>{if(e.pointerId===lookId&&!paused&&!busy){camera.rotation.y-=(e.clientX-lx)*.004;camera.rotation.x=Math.max(-1.1,Math.min(1.1,camera.rotation.x-(e.clientY-ly)*.004));lx=e.clientX;ly=e.clientY;}};canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(e.pointerId===lookId)lookId=null;};}
 const lock=()=>{canvas.focus();if(!mobile)try{const p=canvas.requestPointerLock();if(p)void p.catch(()=>{});}catch{}};
 (hud.querySelector(".digital-lock") as HTMLButtonElement).onclick=lock;(hud.querySelector(".digital-exit") as HTMLButtonElement).onclick=onExit;use.onclick=interact;
 const key=(e:KeyboardEvent)=>{if(e.code==="KeyE"&&!e.repeat)interact();};window.addEventListener("keydown",key);window.addEventListener("blur",reset);
 let flight:{from:Vector3;to:Vector3;r0:Quaternion;r1:Quaternion;start:number;done:()=>void}|undefined;
 function travel(to:Vector3,rotation:Vector3,done:()=>void){busy=true;reset();camera.detachControl();if(document.pointerLockElement===canvas)document.exitPointerLock();flight={from:camera.position.clone(),to,r0:Quaternion.FromEulerVector(camera.rotation),r1:Quaternion.FromEulerVector(rotation),start:performance.now(),done};}
 function fly(_i:number,done:()=>void,version="vista"){if(busy||paused)return false;const h=hits.find(x=>x.id===version);if(!h)return false;saved={p:camera.position.clone(),r:camera.rotation.clone()};const dest=h.target.add(new Vector3(0,0,1.7));if(Vector3.Distance(camera.position,h.approach)>3.5)camera.position.copyFrom(h.approach);const dir=h.target.subtract(dest);travel(dest,new Vector3(-Math.atan2(dir.y,Math.hypot(dir.x,dir.z)),Math.atan2(-dir.x,-dir.z),0),done);return true;}
 function render(){if(disposed||paused)return;const dt=Math.min(.05,engine.getDeltaTime()/1000);
  if(flight){const f=flight,t=Math.min(1,(performance.now()-f.start)/850),u=t*t*(3-2*t);camera.position.copyFrom(Vector3.Lerp(f.from,f.to,u));camera.rotation.copyFrom(Quaternion.Slerp(f.r0,f.r1,u).toEulerAngles());if(t===1){flight=undefined;busy=false;f.done();}}
  else if(mobile&&(sx||sy)){const v=Vector3.TransformNormal(new Vector3(sx,0,sy),Matrix.RotationY(camera.rotation.y));camera.cameraDirection.addInPlace(v.scale(dt*2.7));}
  if(!flight)camera.position.y=1.66;const id=near();hint.textContent=id?(mobile?"":"E · ")+heroModels.find(m=>m.id===id)?.name+" ansehen":"";use.disabled=!id||busy;scene.render();
 }
 engine.runRenderLoop(render);const resize=()=>engine.resize();window.addEventListener("resize",resize);const observer=new ResizeObserver(resize);observer.observe(host);
 function pause(){paused=true;reset();camera.detachControl();hud.hidden=true;if(document.pointerLockElement===canvas)document.exitPointerLock();}
 function back(){if(!saved)return;const s=saved;saved=undefined;paused=false;hud.hidden=false;travel(s.p,s.r,()=>{if(!mobile)camera.attachControl(canvas,true);});}
 function dispose(){disposed=true;reset();window.removeEventListener("keydown",key);window.removeEventListener("blur",reset);window.removeEventListener("resize",resize);observer.disconnect();engine.stopRenderLoop();scene.dispose();engine.dispose();host.replaceChildren();}
 return {fly,pause,back,lock,isBusy:()=>busy||paused,dispose};
}
