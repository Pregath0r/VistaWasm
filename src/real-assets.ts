import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RGBELoader } from "three/addons/loaders/RGBELoader.js";
const base=import.meta.env.BASE_URL+"museum-assets/";
const loader=new GLTFLoader(),textures=new T.TextureLoader();
export async function applyWood(material:T.MeshStandardMaterial,name:string,repeat:number){
 try{
 const get=async(channel:string)=>{try{return await textures.loadAsync(base+name+"/"+channel+".jpg");}catch{return textures.loadAsync(base+name+"/"+channel+".png");}};
 const [diff,normal,rough]=await Promise.all([get("diff"),get("nor_gl"),get("rough")]);
 diff.colorSpace=T.SRGBColorSpace;
 for(const t of [diff,normal,rough]){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(repeat,repeat);t.anisotropy=8;}
 material.color.set("#ffffff");material.map=diff;material.normalMap=normal;material.normalScale.set(.65,.65);material.roughnessMap=rough;material.roughness=1;material.needsUpdate=true;
 }catch(e){console.warn("PBR fallback",name,e);}
}
export async function addAsset(parent:T.Object3D,name:string,x:number,y:number,z:number,width:number,rotation=0,height?:number){
 try{
 const gltf=await loader.loadAsync(base+name+"/model.gltf");const model=gltf.scene;
 model.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(model),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
 if(size.x<.001||size.y<.001)throw Error("Invalid model bounds");
 const scale=width/size.x;model.scale.set(scale,height?height/size.y:scale,scale);
 model.position.set(-center.x*scale,-bounds.min.y*model.scale.y,-center.z*scale);
 const pivot=new T.Group();pivot.position.set(x,y,z);pivot.rotation.y=rotation;pivot.add(model);
 model.traverse(o=>{if(o instanceof T.Mesh){o.castShadow=true;o.receiveShadow=true;}});
 parent.add(pivot);return pivot;
 }catch(e){console.warn("Model fallback",name,e);return undefined;}
}
export async function applyStudio(scene:T.Scene,renderer:T.WebGLRenderer){
 try{const hdr=await new RGBELoader().loadAsync(base+"studio.hdr");const pmrem=new T.PMREMGenerator(renderer);const env=pmrem.fromEquirectangular(hdr);const old=scene.environment;scene.environment=env.texture;scene.environmentIntensity=.65;old?.dispose();hdr.dispose();pmrem.dispose();}
 catch(e){console.warn("HDR fallback",e);}
}
