// Sparse 4 MiB OPFS chunks; a sync handle is held only inside this worker.
const CHUNK = 4 * 1024 * 1024;
let dir: FileSystemDirectoryHandle;
let lock: FileSystemSyncAccessHandle;
let capacity = 0;
let chain = Promise.resolve();
async function execute(m: {op:string; size:number; offset:number; length:number; data:ArrayBuffer}) {
  if(m.op === "open") {
    const root = await navigator.storage.getDirectory();
    dir = await root.getDirectoryHandle("vistawasm-disk-"+m.size, {create:true});
    lock = await (await dir.getFileHandle("session.lock",{create:true})).createSyncAccessHandle();
    capacity=m.size;
    return;
  }
  if(m.op === "close") { lock?.close(); return; }
  const len=m.op==="write"?m.data.byteLength:m.length;
  if(!Number.isSafeInteger(m.offset)||!Number.isSafeInteger(len)||m.offset<0||len<0||m.offset+len>capacity) throw new Error("Disk access outside capacity");
  const data=m.op==="write"?new Uint8Array(m.data):new Uint8Array(len);
  for(let pos=0;pos<len;) {
    const at=m.offset+pos, index=Math.floor(at/CHUNK), offset=at%CHUNK;
    const count=Math.min(len-pos,CHUNK-offset);
    let file: FileSystemFileHandle;
    try { file=await dir.getFileHandle("block-"+index,{create:m.op==="write"}); }
    catch(e) { if(m.op==="read" && e instanceof DOMException && e.name==="NotFoundError"){pos+=count;continue;} throw e; }
    const handle=await file.createSyncAccessHandle();
    try {
      const part=data.subarray(pos,pos+count);
      if(m.op==="write") {
        if(handle.write(part,{at:offset})!==count) throw new Error("Short disk write");
        handle.flush();
      } else handle.read(part,{at:offset});
    } finally { handle.close(); }
    pos+=count;
  }
  if(m.op==="read") return data.buffer;
}
self.onmessage = e => {
  const m=e.data;
  chain=chain.then(async()=>{
    try {
      const data=await execute(m);
      if(data) self.postMessage({id:m.id,data}, {transfer:[data]});
      else self.postMessage({id:m.id});
    } catch(err) {self.postMessage({id:m.id,error:String(err)});}
  });
};
export {};
