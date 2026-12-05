"""Build the offline Digital Decade room with Blender 4.x.
Coordinates: Blender Z-up, exported glTF Y-up, entrance at negative Y.
"""
import bpy, math, random, pathlib
from mathutils import Vector, Matrix
ROOT=pathlib.Path("public/museum-assets")
OUT=ROOT/"digital-decade";OUT.mkdir(parents=True,exist_ok=True)
random.seed(72)
bpy.ops.object.select_all(action="SELECT");bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene
scene.render.engine="CYCLES";scene.cycles.samples=64;scene.cycles.use_denoising=True
scene.world.color=(.10,.10,.10)
scene.view_settings.view_transform="AgX"
scene.render.resolution_x=1440;scene.render.resolution_y=900;scene.render.resolution_percentage=100
def material(name,color,rough=.6,metal=0):
    m=bpy.data.materials.new(name);m.use_nodes=True;p=m.node_tree.nodes.get("Principled BSDF")
    p.inputs["Base Color"].default_value=(*color,1);p.inputs["Roughness"].default_value=rough;p.inputs["Metallic"].default_value=metal
    return m
def image_material(name,color,path,repeat=1):
    m=material(name,color);nodes=m.node_tree.nodes;links=m.node_tree.links;p=nodes.get("Principled BSDF")
    coord=nodes.new("ShaderNodeTexCoord");mapping=nodes.new("ShaderNodeMapping");mapping.inputs["Scale"].default_value=(repeat,repeat,repeat);links.new(coord.outputs["UV"],mapping.inputs["Vector"])
    for channel in ("diff","nor_gl","rough"):
        files=list((ROOT/path).glob(channel+".*"))
        if not files:
            for alternative in ("wood_floor_001","wood_planks"):
                files=list((ROOT/alternative).glob(channel+".*"))
                if files:break
        if not files:continue
        n=nodes.new("ShaderNodeTexImage");n.image=bpy.data.images.load(str(files[0].resolve()),check_existing=True);links.new(mapping.outputs["Vector"],n.inputs["Vector"])
        if channel=="diff":links.new(n.outputs["Color"],p.inputs["Base Color"])
        elif channel=="rough":n.image.colorspace_settings.name="Non-Color";links.new(n.outputs["Color"],p.inputs["Roughness"])
        else:
            n.image.colorspace_settings.name="Non-Color";normal=nodes.new("ShaderNodeNormalMap");normal.inputs["Strength"].default_value=.55;links.new(n.outputs["Color"],normal.inputs["Color"]);links.new(normal.outputs["Normal"],p.inputs["Normal"])
    return m
oak=image_material("Photographic walnut",(.25,.13,.06),"wood_table_001")
floor=image_material("Photographic parquet",(.33,.21,.10),"wood_floor",4)
plaster=material("Warm mineral plaster",(.53,.46,.36),.94)
dark=material("Smoked oak",(.055,.032,.018),.72)
black=material("Moulded charcoal ABS",(.028,.033,.039),.38)
silver=material("Brushed aluminium",(.43,.45,.46),.32,.78)
rubber=material("Rubber",(.012,.014,.017),.85)
cream=material("Ivory",(.77,.69,.53),.72)
brass=material("Aged brass",(.43,.30,.12),.36,.74)
teal=material("Deep petrol wool",(.035,.095,.105),.97)
white=material("Paper",(.85,.82,.72),.8)
def emission(name,color,strength):
    m=material(name,color,.5);p=m.node_tree.nodes.get("Principled BSDF");p.inputs["Emission Color"].default_value=(*color,1);p.inputs["Emission Strength"].default_value=strength;return m
lampmat=emission("Warm diffuser",(1,.76,.44),3)
screens=[emission("XP standby",(.045,.20,.55),.65),emission("Vista standby",(.055,.24,.25),.65),emission("7 standby",(.045,.18,.42),.65)]
def cube(name,loc,dim,mat,bevel=.025,rot=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.name=name;o.dimensions=dim;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.rotation_euler.z=rot;o.data.materials.append(mat)
    if bevel:
        b=o.modifiers.new("Manufactured edge radius","BEVEL");b.width=bevel;b.segments=3
        o.modifiers.new("Weighted corner normals","WEIGHTED_NORMAL")
    return o
def cylinder(name,loc,r,depth,mat,rot=(0,0,0)):
    bpy.ops.mesh.primitive_cylinder_add(vertices=32,radius=r,depth=depth,location=loc,rotation=rot);o=bpy.context.object;o.name=name;o.data.materials.append(mat)
    b=o.modifiers.new("Edge radius","BEVEL");b.width=.006;b.segments=2
    for p in o.data.polygons:p.use_smooth=True
    return o
def text(name,body,loc,size,mat):
    cu=bpy.data.curves.new(name,"FONT");cu.body=body;cu.align_x="CENTER";cu.size=size;cu.extrude=.0004
    o=bpy.data.objects.new(name,cu);scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(math.pi/2,0,0);cu.materials.append(mat)
    bpy.ops.object.select_all(action="DESELECT");bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.ops.object.convert(target="MESH");return bpy.context.object
def area(name,loc,target,power,size,color=(1,.83,.65),shape="DISK",size_y=None):
    d=bpy.data.lights.new(name,"AREA");d.energy=power;d.shape=shape;d.size=size;d.color=color
    if size_y is not None:d.size_y=size_y
    o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(target)-o.location).to_track_quat("-Z","Y").to_euler();return o
def import_asset(name,loc,width,height=None,angle=0):
    path=ROOT/name/"model.gltf"
    if not path.exists():return False
    before=set(bpy.data.objects)
    try:bpy.ops.import_scene.gltf(filepath=str(path.resolve()))
    except Exception as e:print("Asset import failed",name,e);return False
    objects=[o for o in bpy.data.objects if o not in before]
    bpy.context.view_layer.update()
    points=[o.matrix_world@Vector(v) for o in objects if o.type=="MESH" for v in o.bound_box]
    if not points:return False
    lo=Vector(tuple(min(v[i] for v in points) for i in range(3)));hi=Vector(tuple(max(v[i] for v in points) for i in range(3)));size=hi-lo
    if size.x<.001 or size.z<.001:return False
    parent=bpy.data.objects.new("CC0 "+name,None);scene.collection.objects.link(parent)
    for o in objects:
        if o.parent not in objects:o.parent=parent
    scale=width/size.x;parent.scale=(scale,scale,height/size.z if height else scale);parent.rotation_euler.z=angle
    center=Vector(((lo.x+hi.x)/2*scale,(lo.y+hi.y)/2*scale,lo.z*parent.scale.z))
    parent.location=Vector(loc)-Matrix.Rotation(angle,3,"Z")@center
    return True
# Architectural shell. A deliberately smaller, gallery-like space.
cube("COL_floor",(0,0,-.09),(12,12,.18),floor,.005)
cube("COL_rear",(0,5.91,1.9),(12,.18,3.8),plaster)
cube("COL_front",(0,-5.91,1.9),(12,.18,3.8),plaster)
for x in (-5.91,5.91):
    cube("COL_side",(x,0,1.9),(.18,12,3.8),plaster)
    cube("Walnut dado",(x*.975,0,.53),(.12,11.8,1.06),oak)
    cube("Dado rail",(x*.975,0,1.08),(.20,11.8,.075),dark)
cube("Ceiling",(0,0,3.88),(12,12,.18),dark)
for y in (-5.75,5.75):
    cube("Back dado",(0,y,.53),(11.8,.12,1.06),oak)
    cube("Back rail",(0,y,1.08),(11.8,.20,.075),dark)
for x in (-5.1,-1.8,1.8,5.1):
    cube("Architectural pilaster",(x,5.65,1.9),(.22,.24,3.6),dark)
for y in (-4.2,0,4.2):
    cube("Ceiling coffer",(0,y,3.62),(11.7,.25,.22),dark)
    cube("Recessed linear luminaire",(0,y-.12,3.48),(9.5,.055,.035),lampmat,.008)
    area("Large bounced ceiling light",(0,y-.25,3.38),(0,y,0),330,6,(1,.85,.69),"RECTANGLE",.45)
cube("Woven gallery rug",(0,.55,.018),(9.8,5.4,.036),teal,.015)
for x in (-4.78,4.78):cube("Rug border",(x,.55,.04),(.035,5.18,.006),brass,.001)
for y in (-1.99,3.09):cube("Rug border",(0,y,.04),(9.55,.035,.006),brass,.001)
names=["Windows XP","Windows Vista","Windows 7"];models=["Dell Dimension 8300","Dell XPS 420","Dell Studio XPS 8000"];years=[2001,2007,2009]
for i,x in enumerate((-3.6,0,3.6)):
    y=3.25;mx=x-.32;tx=x+.94
    # Visually distinct furniture and individual collision objects.
    deskmat=[oak,silver,dark][i]
    cube("COL_desk_top",(x,y,.94),(2.85,1.6,.12),deskmat,.035)
    for dx in (-1.24,1.24):
        for dy in (-.62,.62):cube("Desk leg",(x+dx,y+dy,.44),(.12,.12,.88),dark if i==0 else silver,.018)
    cube("Desk apron",(x,y+.57,.80),(2.7,.10,.17),dark)
    mw=[1.10,1.34,1.54][i];mh=[.86,.80,.80][i];depth=.66 if i==0 else .12;front=y-depth/2
    cube("Monitor chassis",(mx,y,1.63),(mw,depth,mh),black if i!=1 else silver,.055 if i==0 else .025)
    cube("Monitor inner bezel",(mx,front-.012,1.63),(mw-.075,.06,mh-.09),black,.025)
    cube("SCREEN_"+str(i),(mx,front-.047,1.63),(mw-.16,.015,mh-.18),screens[i],.023)
    text("Screen title",names[i],(mx,front-.058,1.62),.095,white)
    if i==0:cube("CRT foot",(mx,y,1.05),(.64,.54,.11),black,.035)
    else:
        cube("Monitor pedestal",(mx,y,1.22),(.14,.12,.39),silver,.015)
        cube("Monitor foot",(mx,y,1.01),(.65,.40,.05),black,.025)
    th=1.09 if i==1 else .94;face=y-.42
    cube("Dell chassis",(tx,y,1+th/2),(.48,.82,th),silver if i==1 else black,.044)
    cube("Moulded fascia",(tx,face,1+th/2),(.43,.075,th-.045),black,.031)
    for k in range(3):
        cube("Optical drive",(tx,face-.042,1+th-.15-k*.11),(.34,.035,.085),dark,.008)
        cube("Drive slot",(tx,face-.063,1+th-.15-k*.11),(.24,.008,.009),rubber,.001)
    for k in range(10):cube("Intake grille",(tx,face-.045,1.08+k*.022),(.31,.008,.009),rubber,.002)
    cylinder("Dell medallion",(tx,face-.048,1.42),.065,.014,silver,(math.pi/2,0,0))
    text("Dell logo","DELL",(tx,face-.059,1.40),.043,black)
    if i==1:
        cube("MiniView housing",(tx,y-.12,2.13),(.26,.17,.12),black,.016)
        cube("MiniView LCD",(tx,y-.212,2.13),(.19,.012,.07),screens[i],.004)
    if i==2:cube("Studio XPS chrome feature",(tx,face-.05,1.20),(.07,.025,.27),silver,.016)
    cube("Keyboard shell",(mx,y-.51,1.025),(1.24,.36,.065),black,.02)
    for row in range(5):
        for k in range(15):
            cube("Keyboard key",(mx-.54+k*.077,y-.40-row*.058,1.067),(.064,.048,.025),black,.004)
    cube("Mouse mat",(x+.53,y-.52,1.009),(.25,.29,.012),rubber,.01)
    cube("Mouse",(x+.53,y-.52,1.055),(.12,.19,.075),silver if i==0 else black,.032)
    for sx in (x-1.10,x+.35):
        cube("Speaker cabinet",(sx,y+.3,1.18),(.16,.18,.36),black,.025)
        for h in (1.11,1.24):cylinder("Speaker cone",(sx,y+.202,h),.055,.012,rubber,(math.pi/2,0,0))
    cube("Exhibit plaque",(x,y-.825,.76),(2.0,.045,.36),dark,.012)
    text("Exhibit title",names[i],(x,y-.854,.78),.115,cream)
    text("Model inscription",models[i],(x,y-.854,.65),.058,cream)
    cube("Framed history card",(x,5.55,2.55),(2.65,.12,1.33),dark,.025)
    cube("Printed panel",(x,5.48,2.55),(2.47,.018,1.15),cream,.004)
    text("Panel year",str(years[i]),(x,5.46,2.85),.20,dark)
    text("Panel title",names[i],(x,5.46,2.52),.19,dark)
    text("Panel collection","THE DIGITAL DECADE",(x,5.46,2.18),.085,dark)
    area("Exhibit key "+str(i),(x,1.6,3.34),(x,y,1.1),165,1.25)
    import_asset("desk_lamp_arm_01",(x-1.03,y+.4,1.0),.40,.63,.4)
# Deep shelves, with actual varied book spines and media cases.
bookmats=[material("Book linen "+str(i),c,.85) for i,c in enumerate([(.24,.12,.06),(.08,.15,.19),(.17,.22,.11),(.30,.25,.12),(.25,.07,.045)])]
for side in (-1,1):
    x=side*5.38
    cube("COL_archive_back",(x,0,1.48),(.47,3.1,2.96),dark)
    for y in (-1.6,1.6):cube("Bookcase side",(x,y,1.48),(.68,.08,2.96),oak)
    for row in range(6):
        z=.17+row*.48;cube("Shelf",(x,0,z),(.72,3.15,.064),oak,.009)
        for k in range(13):
            h=random.uniform(.27,.40);y=-1.42+k*.22
            cube("Bound software manual",(x-side*.19,y,z+.04+h/2),(.28,random.uniform(.13,.19),h),random.choice(bookmats),.007)
    cube("Bookcase crown",(x,0,2.94),(.82,3.27,.13),oak,.022)
import_asset("modern_arm_chair_01",(4.35,-3.85,0),1.13,.97,-.45)
import_asset("potted_plant_01",(5,-2.70,0),.85,1.45)
text("Room title","THE DIGITAL DECADE",(0,5.48,3.45),.22,cream)
# Camera markers and visual reference render.
bpy.ops.object.camera_add(location=(0,-4.75,1.68))
cam=bpy.context.object;cam.name="PreviewCamera";cam.rotation_euler=(Vector((0,3.1,1.5))-cam.location).to_track_quat("-Z","Y").to_euler();cam.data.lens=25;scene.camera=cam
# Save editable source plus runtime-ready GLB. Area lights are rendered offline, not exported.
bpy.ops.wm.save_as_mainfile(filepath=str((OUT/"digital-decade.blend").resolve()))
scene.render.filepath=str((OUT/"preview.png").resolve());bpy.ops.render.render(write_still=True)
# Bake static diffuse color plus direct and bounced light into UV atlases.
# Keep reflective hardware and emissive displays as PBR; their runtime lights
# are supplied separately. The original .blend remains editable.
def bake_atlas(label,objects,resolution):
    if not objects:return
    bpy.ops.object.select_all(action="DESELECT")
    for o in objects:
        o.hide_set(False);o.select_set(True);bpy.context.view_layer.objects.active=o
        # Apply manufactured bevels before generating non-overlapping UV islands.
        for mod in list(o.modifiers):
            try:bpy.ops.object.modifier_apply(modifier=mod.name)
            except RuntimeError:pass
    bpy.context.view_layer.objects.active=objects[0]
    bpy.ops.object.join();o=bpy.context.object;o.name="BAKED_"+label
    # Preserve material UVs while generating the separate bake UV channel.
    if not o.data.uv_layers: o.data.uv_layers.new(name="UVMap")
    uv=o.data.uv_layers.new(name="BakedUV");o.data.uv_layers.active=uv
    bpy.ops.object.mode_set(mode="EDIT");bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66),island_margin=.008)
    bpy.ops.object.mode_set(mode="OBJECT")
    image=bpy.data.images.new("Baked "+label,width=resolution,height=resolution,alpha=False)
    # Copy shared materials so the bake image target doesn't affect other geometry.
    copies={}
    for slot in o.material_slots:
        m=slot.material
        if not m:continue
        if m.name not in copies:
            copy=m.copy();copies[m.name]=copy
            nodes=copy.node_tree.nodes;links=copy.node_tree.links
            for node in list(nodes):
                if node.type=="TEX_COORD":
                    # Preserve the source texture coordinates when bake UVs are active.
                    uvnode=nodes.new("ShaderNodeUVMap");uvnode.uv_map=o.data.uv_layers[0].name
                    for link in list(node.outputs["UV"].links):links.new(uvnode.outputs["UV"],link.to_socket)
            target=nodes.new("ShaderNodeTexImage");target.image=image;nodes.active=target
        slot.material=copies[m.name]
    scene.cycles.samples=32
    scene.render.bake.margin=12;scene.render.bake.use_clear=True
    bpy.ops.object.bake(type="DIFFUSE",pass_filter={"COLOR","DIRECT","INDIRECT"},uv_layer=uv.name)
    image.filepath_raw=str((OUT/("baked-"+label+".png")).resolve());image.file_format="PNG";image.save();image.pack()
    # glTF unlit material via an emission shader: avoid illuminating baked surfaces twice.
    baked=bpy.data.materials.new("Baked "+label);baked.use_nodes=True
    nodes=baked.node_tree.nodes;nodes.clear();links=baked.node_tree.links
    out=nodes.new("ShaderNodeOutputMaterial");em=nodes.new("ShaderNodeEmission");tex=nodes.new("ShaderNodeTexImage");tex.image=image
    uvnode=nodes.new("ShaderNodeUVMap");uvnode.uv_map=uv.name
    links.new(uvnode.outputs["UV"],tex.inputs["Vector"]);links.new(tex.outputs["Color"],em.inputs["Color"]);links.new(em.outputs[0],out.inputs["Surface"])
    o.data.materials.clear();o.data.materials.append(baked)
    for poly in o.data.polygons:poly.material_index=0
    print("Baked atlas",label,resolution)
# Partition by surface type so large architectural surfaces receive sufficient texels.
mesh_objects=[o for o in scene.objects if o.type=="MESH"]
architecture=[o for o in mesh_objects if o.name.startswith(("COL_floor","COL_rear","COL_front","COL_side","Ceiling","Walnut dado","Dado rail","Back dado","Back rail","Architectural pilaster","Woven gallery rug"))]
furniture=[o for o in mesh_objects if o.name.startswith(("COL_desk_top","Desk leg","Desk apron","COL_archive_back","Bookcase side","Shelf","Bookcase crown","Bound software manual","Framed history card","Printed panel","Exhibit plaque"))]
bake_atlas("architecture",architecture,2048)
bake_atlas("furniture",furniture,2048)
bpy.ops.export_scene.gltf(filepath=str((OUT/"room.glb").resolve()),export_format="GLB",export_apply=True,export_lights=False)
bpy.ops.wm.save_as_mainfile(filepath=str((OUT/"digital-decade-baked.blend").resolve()))
print("Museum art production complete",OUT)
