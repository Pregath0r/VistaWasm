// Adapter for v86's custom get/set/load disk interface.
export class PersistentDisk {
  readonly byteLength: number;
  onload?: (e: object)=>void;
  private worker = new Worker(new URL("./disk-worker.ts",import.meta.url),{type:"module"});
  private seq=0;
  private pending=new Map<number,{resolve:(data?:ArrayBuffer)=>void;reject:(e:Error)=>void}>();
  constructor(size:number,private fatal:(error:unknown)=>void) {
    this.byteLength=size;
    this.worker.onmessage=e=>{
      const p=this.pending.get(e.data.id);if(!p)return;
      this.pending.delete(e.data.id);
      if(e.data.error)p.reject(new Error(e.data.error));else p.resolve(e.data.data);
    };
    this.worker.onerror=e=>{for(const p of this.pending.values())p.reject(new Error(e.message));this.pending.clear();};
  }
  private request(op:string,fields:object={},transfer:Transferable[]=[]):Promise<ArrayBuffer|undefined>{
    return new Promise((resolve,reject)=>{
      const id=++this.seq;this.pending.set(id,{resolve,reject});
      this.worker.postMessage({id,op,...fields},transfer);
    });
  }
  async open(){await this.request("open",{size:this.byteLength});}
  load(){this.onload?.({});}
  get(offset:number,length:number,done:(data:Uint8Array)=>void){
    void this.request("read",{offset,length}).then(data=>done(new Uint8Array(data!))).catch(this.fatal);
  }
  set(offset:number,data:Uint8Array,done:()=>void){
    const copy=new Uint8Array(data).buffer;
    void this.request("write",{offset,data:copy},[copy]).then(()=>done()).catch(this.fatal);
  }
  get_buffer(done:()=>void){done();}
  get_state(){throw new Error("Disk snapshots are not yet supported");}
  set_state(){throw new Error("Disk snapshots are not yet supported");}
  async close(){try{await this.request("close");}finally{this.worker.terminate();}}
  abort(){this.worker.terminate();}
}
