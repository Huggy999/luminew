import bpy, math, sys, random
from mathutils import Vector
args=sys.argv[1:]
SHOT=args[0]; W=int(args[1]); H=int(args[2]); SMP=int(args[3]); OUT=args[4]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene; col=sc.collection
P=2.35; R=.86
def srgb(h):
    c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple((x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4) for x in c)+(1,)
def mat(name,color,rough=.5,metal=0,**k):
    m=bpy.data.materials.new(name); m.use_nodes=True
    b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=srgb(color)
    b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    for a,v in k.items(): b.inputs[a].default_value=v
    return m
def glass(name,color,shadow):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree; n.nodes.clear()
    o=n.nodes.new('ShaderNodeOutputMaterial'); b=n.nodes.new('ShaderNodeBsdfPrincipled')
    b.inputs['Base Color'].default_value=srgb(color); b.inputs['Roughness'].default_value=.03
    b.inputs['Transmission Weight'].default_value=1; b.inputs['IOR'].default_value=1.42
    t=n.nodes.new('ShaderNodeBsdfTransparent'); t.inputs[0].default_value=srgb(shadow)
    x=n.nodes.new('ShaderNodeMixShader'); l=n.nodes.new('ShaderNodeLightPath')
    n.links.new(l.outputs['Is Shadow Ray'],x.inputs[0]); n.links.new(b.outputs[0],x.inputs[1]); n.links.new(t.outputs[0],x.inputs[2]); n.links.new(x.outputs[0],o.inputs[0]); return m
M=dict(
 day=glass('day','F7F68E','F3F47E'), eve=glass('eve','CE8CC6','C78CC2'),
 alu=mat('alu','CFCBD6',.33,1), well=mat('well','B9B3C4',.5,.6),
 capw=mat('capw','FBF9F2',.3,0), capd=mat('capd','F2C93A',.3), cape=mat('cape','7A2A6E',.3),
 plug=mat('plug','E9E2F1',.45),
 paper=mat('paper','F4F1F7',.85))
def obj(name,me,m,loc=(0,0,0)):
    o=bpy.data.objects.new(name,me); o.location=loc; col.objects.link(o)
    if m: me.materials.append(m)
    return o
def lathe(name,prof,seg=64):
    v=[];f=[]
    n=len(prof)
    for i in range(seg):
        a=2*math.pi*i/seg
        for r,z in prof: v.append((r*math.cos(a),r*math.sin(a),z))
    for i in range(seg):
        j=(i+1)%seg
        for k in range(n-1): f.append((i*n+k,j*n+k,j*n+k+1,i*n+k+1))
    me=bpy.data.meshes.new(name); me.from_pydata(v,[],f)
    me.validate(); 
    import bmesh; b=bmesh.new(); b.from_mesh(me); bmesh.ops.remove_doubles(b,verts=b.verts,dist=1e-4); bmesh.ops.recalc_face_normals(b,faces=b.faces); b.to_mesh(me); b.free()
    for p in me.polygons: p.use_smooth=True
    return me
# стеклянная колба-купол, закрытая оболочка
def dome(r,h,t=.09):
    p=[(r-t,0),(r-t,.02),(r-t,.06),(r-t,h-r)]
    ri=r-t
    p+=[(ri*math.cos(a),h-r+ri*math.sin(a)) for a in [math.pi/2*i/14 for i in range(1,15)]]
    q=[(r*math.cos(a),h-r+r*math.sin(a)) for a in [math.pi/2*i/14 for i in range(14,-1,-1)]]+[(r,.06),(r,.02),(r,0),(r-t,0)]
    return p+q
VH=3.3
VIAL=lathe('vial',dome(R,VH))
import bmesh as _b
_m=_b.new(); _m.from_mesh(VIAL); print('VOL',_m.calc_volume(signed=True),'nonmanifold',sum(not e.is_manifold for e in _m.edges))
if _m.calc_volume(signed=True)<0: _b.ops.reverse_faces(_m,faces=_m.faces); _m.to_mesh(VIAL)
PLUG=lathe('plug',[(0,.42),(R-.1,.42),(R-.1,.0),(R-.02,-.03),(R-.02,-.12),(0,-.12)],48)
def capsule_half(r,l):
    return [(0,l+r)]+[(r*math.sin(a),l+r*math.cos(a)) for a in [math.pi/2*i/10 for i in range(1,11)]]+[(r,0),(0,0)]
HA=lathe('ha',capsule_half(.29,.6),32); HB=lathe('hb',capsule_half(.282,.6),32)
def meshes(kind):
    a=HA.copy(); b=HB.copy(); a.materials.append(M['capw']); b.materials.append(M['capd' if kind=='day' else 'cape']); return a,b
KM={k:meshes(k) for k in('day','eve')}; VM={}
for k in('day','eve'):
    m=VIAL.copy(); m.materials.append(M[k]); VM[k]=m
def vial(kind,x,y,z=0,rot=None,parent=None,seed=0):
    random.seed(seed); e=bpy.data.objects.new('v',None); col.objects.link(e); e.location=(x,y,z)
    if rot: e.rotation_euler=rot
    if parent: e.parent=parent
    pg=obj('pl',PLUG,None); pg.parent=e
    if not PLUG.materials: PLUG.materials.append(M['plug'])
    v=obj('g',VM[kind].copy() if False else VM[kind],None); v.parent=e
    n=2 if kind=='day' else 3
    spin=random.random()*6.28
    lying=bool(rot)
    for i in range(n):
        a=(-math.pi/2+(.72 if i else -.72)) if lying else spin+2*math.pi*i/n; rr=.46 if lying else (.40 if n==2 else .43)
        for k,me in enumerate(KM[kind]):
            c=obj('c',me,None,(rr*math.cos(a),rr*math.sin(a),1.33+(.22*i if lying else 0)))
            c.rotation_euler=((math.pi if k else 0)+(0 if lying else .07*math.cos(a*2)),0 if lying else .07*math.sin(a),0); c.parent=e
    return e
def rbox(name,sx,sy,sz,m,loc,bev=.35,seg=6,edgebev=.06):
    import bmesh; b=bmesh.new(); bmesh.ops.create_cube(b,size=1)
    bmesh.ops.scale(b,vec=(sx,sy,sz),verts=b.verts)
    ed=[e for e in b.edges if abs(e.verts[0].co.z-e.verts[1].co.z)>.01]
    bmesh.ops.bevel(b,geom=ed,offset=bev,segments=seg*2,affect='EDGES',profile=.5)
    me=bpy.data.meshes.new(name); b.to_mesh(me); b.free()
    return obj(name,me,m,loc)
def soft(o,w=.06):
    d=o.modifiers.new('b','BEVEL'); d.width=w; d.segments=3; d.limit_method='ANGLE'; d.angle_limit=.6
    for p in o.data.polygons: p.use_smooth=True
    s=o.modifiers.new('w','WEIGHTED_NORMAL')
def tray(cx,cy,rows=4,cols=7,h=1.5,m='alu',pad=.55):
    sx=cols*P+pad; sy=rows*P+pad
    t=rbox('tray',sx,sy,h,M[m],(cx,cy,h/2),bev=.7)
    t.data.materials.append(M['well'])
    import bmesh; b=bmesh.new()
    for i in range(cols):
        for j in range(rows):
            from mathutils import Matrix
            bmesh.ops.create_cone(b,cap_ends=True,segments=64,radius1=R+.1,radius2=R+.1,depth=2,matrix=Matrix.Translation(((i-(cols-1)/2)*P,(j-(rows-1)/2)*P,h/2+.3)))
    me=bpy.data.meshes.new('cut'); b.to_mesh(me); b.free(); c=obj('cut',me,M['well'],(cx,cy,h/2)); c.hide_render=True; c.hide_set(True)
    bo=t.modifiers.new('bo','BOOLEAN'); bo.object=c; bo.operation='DIFFERENCE'; bo.solver='EXACT'
    soft(t,.05); return t
def fill(kind,cx,cy,empty=()):
    for j in range(4):
        for i in range(7):
            if j*7+i in empty: continue
            vial(kind,cx+(i-3)*P,cy+(1.5-j)*P,.32,seed=j*7+i)
def text(s,size,m,loc,rot=(0,0,0),ext=.012):
    c=bpy.data.curves.new('t','FONT'); c.body=s; c.size=size; c.extrude=ext; c.align_x='CENTER'; c.align_y='CENTER'
    try: c.font=bpy.data.fonts.load(FONT)
    except Exception as e: print('font',e)
    o=bpy.data.objects.new('t',c); o.location=loc; o.rotation_euler=rot; col.objects.link(o); c.materials.append(m); return o
FONT=__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'font.ttf')
def lid(cx,cy,ang=100):
    sx=7*P+.55; sy=4*P+.55; e=bpy.data.objects.new('hinge',None); col.objects.link(e); e.location=(cx,cy+sy/2+.12,1.5)
    l=rbox('lid',sx,sy,.42,M['alu'],(0,-sy/2,.21),bev=.7); soft(l,.05); l.parent=e
    i=rbox('lin',sx-.5,sy-.5,.05,M['well'],(0,-sy/2,-.0),bev=.5); i.parent=e
    t=text('Luminew',1.5,M['alu'],(0,-sy/2,-.03),(math.pi,0,0),.02); t.parent=e
    e.rotation_euler=(-math.radians(ang),0,0); return e
def ground(c,size=200):
    me=bpy.data.meshes.new('g'); s=size; me.from_pydata([(-s,-s,0),(s,-s,0),(s,s,0),(-s,s,0)],[],[(0,1,2,3)]); return obj('ground',me,mat('gr',c,.75))
def sun(el,az,st,c,ang=1.2):
    l=bpy.data.lights.new('s','SUN'); l.energy=st; l.angle=math.radians(ang); l.color=srgb(c)[:3]
    o=bpy.data.objects.new('s',l); col.objects.link(o); d=Vector((math.cos(math.radians(el))*math.cos(math.radians(az)),math.cos(math.radians(el))*math.sin(math.radians(az)),math.sin(math.radians(el))))
    o.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler(); return d
def area(loc,tgt,size,e,c='FFFFFF'):
    l=bpy.data.lights.new('a','AREA'); l.size=size; l.energy=e; l.color=srgb(c)[:3]; o=bpy.data.objects.new('a',l); col.objects.link(o); o.location=loc
    o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
def world(c,s):
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; b=w.node_tree.nodes['Background']; b.inputs[0].default_value=srgb(c); b.inputs[1].default_value=s
def cam(loc,tgt,lens=60,ortho=None,shift=(0,0),dof=None):
    c=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',c); col.objects.link(o); sc.camera=o; o.location=loc; c.lens=lens; c.clip_end=1000
    o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); c.shift_x,c.shift_y=shift
    if ortho: c.type='ORTHO'; c.ortho_scale=ortho; o.rotation_euler=(0,0,0)
    if dof: c.dof.use_dof=True; c.dof.focus_distance=(Vector(dof[0])-Vector(loc)).length; c.dof.aperture_fstop=dof[1]
def gobo(d,ctr,w,h,bars):
    # окно: свет только через проём, переплёт даёт тени
    from mathutils import Matrix
    q=d.to_track_quat('Z','Y').to_matrix().to_4x4(); base=Vector(ctr)+d*60
    def pl(x0,x1,y0,y1):
        me=bpy.data.meshes.new('b'); me.from_pydata([(x0,y0,0),(x1,y0,0),(x1,y1,0),(x0,y1,0)],[],[(0,1,2,3)]); o=obj('gb',me,M['paper']); o.matrix_world=Matrix.Translation(base)@q; o.visible_camera=False; o.visible_glossy=False; o.visible_transmission=False;o.visible_diffuse=False
    B=300
    pl(-B,-w/2,-B,B); pl(w/2,B,-B,B); pl(-w/2,w/2,h/2,B); pl(-w/2,w/2,-B,-h/2)
    for t,v,k in bars:
        if t=='v': pl(v-k/2,v+k/2,-h/2,h/2)
        else: pl(-w/2,w/2,v-k/2,v+k/2)
exec(open(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'shots.py')).read())
r=sc.render; r.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=SMP; sc.cycles.use_adaptive_sampling=True; sc.cycles.adaptive_threshold=.02
sc.cycles.use_denoising=True; sc.cycles.denoiser='OPENIMAGEDENOISE'; sc.cycles.max_bounces=14; sc.cycles.transmission_bounces=14; sc.cycles.transparent_max_bounces=24
sc.cycles.caustics_reflective=False; sc.cycles.caustics_refractive=False; sc.cycles.sample_clamp_indirect=6
r.resolution_x=W; r.resolution_y=H; r.resolution_percentage=100
sc.view_settings.view_transform=VT if 'VT' in globals() else 'Khronos PBR Neutral'; sc.view_settings.exposure=EXP if 'EXP' in globals() else 0
r.image_settings.file_format='PNG'; r.filepath=OUT; r.film_transparent=globals().get('TR',False)
if TR if 'TR' in globals() else False: r.image_settings.color_mode='RGBA'
bpy.ops.render.render(write_still=True)
