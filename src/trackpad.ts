type Send=(event:string,data:number[]|boolean[])=>void;
export function setupTrackpad(send:Send){
 const pad=document.getElementById("trackpad")!;
 const drag=document.getElementById("mouse-drag") as HTMLButtonElement;
 const speed=document.getElementById("mouse-speed") as HTMLSelectElement;
 let pointer:number|null=null,x=0,y=0,distance=0,started=0,locked=false,rx=0,ry=0;
 const active=()=>document.documentElement.dataset.vmState==="running";
 const buttons=(left=false,right=false)=>send("mouse-click",[left,false,right]);
 function release(){locked=false;drag.setAttribute("aria-pressed","false");buttons();}
 function click(right=false){if(!active()||locked)return;buttons(!right,right);buttons();}
 pad.addEventListener("pointerdown",e=>{
  if(!active()||pointer!==null)return;
  e.preventDefault();pointer=e.pointerId;pad.setPointerCapture(pointer);
  x=e.clientX;y=e.clientY;distance=0;started=performance.now();rx=ry=0;
 });
 pad.addEventListener("pointermove",e=>{
  if(e.pointerId!==pointer||!active())return;e.preventDefault();
  const dx=e.clientX-x,dy=e.clientY-y;x=e.clientX;y=e.clientY;distance+=Math.abs(dx)+Math.abs(dy);
  const gain=Number(speed.value);rx+=dx*gain;ry+=dy*gain;
  const ix=Math.trunc(rx),iy=Math.trunc(ry);rx-=ix;ry-=iy;
  if(ix||iy)send("mouse-delta",[ix,-iy]);
 });
 pad.addEventListener("pointerup",e=>{
  if(e.pointerId!==pointer)return;e.preventDefault();pointer=null;
  if(distance<7&&performance.now()-started<350)click();
 });
 pad.addEventListener("pointercancel",()=>{pointer=null;release();});
 pad.addEventListener("lostpointercapture",()=>{if(pointer!==null){pointer=null;release();}});
 pad.addEventListener("contextmenu",e=>e.preventDefault());
 document.getElementById("mouse-left")!.addEventListener("click",()=>click());
 document.getElementById("mouse-right")!.addEventListener("click",()=>click(true));
 drag.onclick=()=>{if(!active())return;if(locked)release();else{locked=true;buttons(true);drag.setAttribute("aria-pressed","true");}};
 window.addEventListener("blur",release);
 document.addEventListener("visibilitychange",()=>{if(document.hidden)release();});
 new MutationObserver(()=>{if(!active()){pointer=null;release();}}).observe(document.documentElement,{attributes:true,attributeFilter:["data-vm-state"]});
}
