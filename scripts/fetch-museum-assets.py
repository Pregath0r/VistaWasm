#!/usr/bin/env python3
"""Download CC0 Poly Haven game assets into the static build, preserving glTF dependencies."""
import json, pathlib, urllib.request, shutil, concurrent.futures
ROOT=pathlib.Path("public/museum-assets")
def fetch(url):
    req=urllib.request.Request(url,headers={"User-Agent":"WindowsHistoryMachine/0.1 (personal museum build)"})
    return urllib.request.urlopen(req,timeout=45)
def download(url,path):
    path.parent.mkdir(parents=True,exist_ok=True)
    with fetch(url) as src, open(path,"wb") as dst: shutil.copyfileobj(src,dst)
def files(name):
    with fetch("https://api.polyhaven.com/files/"+name) as r: return json.load(r)
def model(name):
    data=files(name)["gltf"]["1k"]["gltf"]
    folder=ROOT/name
    download(data["url"],folder/"model.gltf")
    for path,info in data.get("include",{}).items():
        target=(folder/path).resolve()
        if not target.is_relative_to(folder.resolve()): raise ValueError(path)
        download(info["url"],target)
    doc=json.loads((folder/"model.gltf").read_text())
    for item in doc.get("images",[])+doc.get("buffers",[]):
        uri=item.get("uri","")
        if uri and not uri.startswith("data:") and not (folder/uri).exists():
            from urllib.parse import urljoin
            target=(folder/uri).resolve()
            if not target.is_relative_to(folder.resolve()): raise ValueError(uri)
            download(urljoin(data["url"],uri),target)
def texture(name):
    data=files(name)
    data={key.lower():value for key,value in data.items()}
    for channel in ("diff","nor_gl","rough"):
        item=data.get(channel) or data.get({"diff":"diffuse","nor_gl":"normal","rough":"roughness"}[channel])
        if not item:
            # Poly Haven also provides PBR texture sets through the glTF package.
            package=data.get("gltf",{}).get("2k",{}).get("gltf") or data.get("gltf",{}).get("1k",{}).get("gltf")
            if package:
                aliases={"diff":("diff","basecolor","albedo"),"nor_gl":("nor_gl","normal"),"rough":("rough",)}[channel]
                for path,info in package.get("include",{}).items():
                    if any(a in path.lower() for a in aliases) and pathlib.Path(path).suffix.lower() in (".jpg",".png",".jpeg"):
                        download(info["url"],ROOT/name/(channel+pathlib.Path(path).suffix.lower()))
                        break
                else: raise ValueError(f"{name}: no {channel} in {list(data)}")
                continue
            raise ValueError(f"{name}: no {channel} in {list(data)}")
        item=item.get("2k") or item.get("1k")
        fmt=next(f for f in ("jpg","png") if f in item)
        download(item[fmt]["url"],ROOT/name/(channel+"."+fmt))
def hdri():
    download(files("studio_small_03")["hdri"]["1k"]["hdr"]["url"],ROOT/"studio.hdr")
jobs=[(model,n) for n in ("metal_office_desk","modern_arm_chair_01","potted_plant_01","desk_lamp_arm_01")]+[(texture,n) for n in ("wood_floor","wood_table_001","wood_planks")]+[(lambda _:hdri(),"studio")]
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
    futures={pool.submit(fn,n):n for fn,n in jobs}
    for future in concurrent.futures.as_completed(futures):
        try: future.result(); print("Asset ready:",futures[future])
        except Exception as e: print("Asset unavailable:",futures[future],str(e))
