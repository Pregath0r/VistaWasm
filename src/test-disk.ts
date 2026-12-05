// A File subclass supplies zero-filled sectors on demand. Upstream AsyncFileBuffer
// reads slices with FileReader and holds guest writes in its in-memory block cache.
// This is an explicitly volatile compatibility test, not a persistent disk.
class BlankDiskFile extends File {
  constructor(private readonly capacity:number) { super([], "vista-test.img"); }
  override get size():number { return this.capacity; }
  override slice(start=0,end=this.capacity,contentType=""):Blob {
    const normalize=(n:number)=>Math.max(0,Math.min(this.capacity,n<0?this.capacity+n:n));
    const length=Math.max(0,normalize(end)-normalize(start));
    if(length>64*1024*1024) throw new RangeError("Unexpected large disk read");
    return new Blob([new ArrayBuffer(length)],{type:contentType});
  }
}
export async function openTestDisk():Promise<File> {
  const file=new BlankDiskFile(32*1024**3);
  const bytes=new Uint8Array(await file.slice(0,512).arrayBuffer());
  if(file.size!==32*1024**3 || bytes.length!==512 || bytes.some(Boolean))
    throw new Error("Browser unterstützt die virtuelle Testdatei nicht.");
  return file;
}
