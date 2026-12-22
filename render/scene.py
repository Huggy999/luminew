import bpy, math, sys, json, random
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
D=bpy.data
def rgb(h):
    h=h.lstrip('#');c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(((x+.055)/1.055)**2.4 if x>.04045 else x/12.92 for x in c)+(1,)
def clear(): bpy.ops.wm.read_factory_settings(use_empty=True)
clear(); S=bpy.context.scene
def link(o): S.collection.objects.link(o); return o
def mat(name,col,rough=.5,bump=0,bscale=20,var=0,sss=0,metal=0,coat=0,speck=None,sheen=0,stretch=None,detail=6):
    m=D.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links
    b=n.get('Principled BSDF'); b.inputs['Base Color'].default_value=rgb(col); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    b.inputs['Coat Weight'].default_value=coat; b.inputs['Coat Roughness'].default_value=.12
    b.inputs['Sheen Weight'].default_value=sheen
    if sss: b.inputs['Subsurface Weight'].default_value=sss; b.inputs['Subsurface Radius'].default_value=(.5,.25,.12); b.inputs['Subsurface Scale'].default_value=.6
    tc=n.new('ShaderNodeTexCoord'); mp=n.new('ShaderNodeMapping'); l.new(tc.outputs['Object'],mp.inputs[0])
    if stretch: mp.inputs['Scale'].default_value=stretch
    if bump or var:
        t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=bscale; t.inputs['Detail'].default_value=detail; l.new(mp.outputs[0],t.inputs['Vector'])
    if bump:
        bp=n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=bump; bp.inputs['Distance'].default_value=.05; l.new(t.outputs[0],bp.inputs['Height']); l.new(bp.outputs[0],b.inputs['Normal'])
    if var:
        r=n.new('ShaderNodeValToRGB'); c=rgb(col); r.color_ramp.elements[0].position=.3; r.color_ramp.elements[1].position=.7
        r.color_ramp.elements[0].color=tuple(x*(1-var) for x in c[:3])+(1,); r.color_ramp.elements[1].color=tuple(min(1,x*(1+var)) for x in c[:3])+(1,)
        l.new(t.outputs[0],r.inputs[0]); l.new(r.outputs[0],b.inputs['Base Color'])
    if speck:
        v=n.new('ShaderNodeTexNoise'); v.inputs['Scale'].default_value=38; v.inputs['Detail'].default_value=2; l.new(mp.outputs[0],v.inputs['Vector'])
        r=n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.70; r.color_ramp.elements[1].position=.73; r.color_ramp.elements[0].color=rgb(col); r.color_ramp.elements[1].color=rgb(speck)
        l.new(v.outputs[0],r.inputs[0]); l.new(r.outputs[0],b.inputs['Base Color'])
    return m
def obj(name,v,f,m,smooth=True):
    me=D.meshes.new(name); me.from_pydata(v,[],f); me.update(); o=link(D.objects.new(name,me)); me.materials.append(m)
    if smooth: me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    return o
def smoothprof(p,k=6):
    # catmull-rom through points; duplicate a point to make a corner
    out=[]
    for i in range(len(p)-1):
        a=p[max(i-1,0)];b=p[i];c=p[i+1];d=p[min(i+2,len(p)-1)]
        if b==c: continue
        for j in range(k):
            t=j/k; out.append(tuple(.5*((2*b[q])+(-a[q]+c[q])*t+(2*a[q]-5*b[q]+4*c[q]-d[q])*t*t+(-a[q]+3*b[q]-3*c[q]+d[q])*t**3) for q in (0,1)))
    return out+[p[-1]]
def lathe(name,prof,m,loc=(0,0,0),seg=96,sm=True,k=6,wob=0):
    p=smoothprof(prof,k) if sm else prof
    p=[(max(r,0.0005),z) for r,z in p]; v=[];f=[]
    for r,z in p:
        for s in range(seg):
            a=2*math.pi*s/seg; rr=r*(1+wob*math.sin(2*a+z*2)+wob*.6*math.sin(3*a+1-z*3)); v.append((rr*math.cos(a),rr*math.sin(a),z))
    for i in range(len(p)-1):
        for s in range(seg):
            t=(s+1)%seg; f.append((i*seg+s,i*seg+t,(i+1)*seg+t,(i+1)*seg+s))
    o=obj(name,v,f,m); o.location=loc; return o
def tube(name,pts,rad,m,loc=(0,0,0),flat=1,res=10):
    c=D.curves.new(name,'CURVE'); c.dimensions='3D'; c.resolution_u=14; c.bevel_depth=1; c.bevel_resolution=res; c.use_fill_caps=True
    s=c.splines.new('NURBS'); s.points.add(len(pts)-1); s.use_endpoint_u=True; s.order_u=4
    for i,p in enumerate(pts):
        s.points[i].co=(*p,1); s.points[i].radius=rad[i] if isinstance(rad,(list,tuple)) else rad
    c.materials.append(m); o=link(D.objects.new(name,c)); o.location=loc; s.use_smooth=True; return o
def box(name,size,m,loc,bev=.03,rot=0,seg=4):
    x,y,z=[s/2 for s in size]
    v=[(a*x,b*y,c*z) for a in(-1,1) for b in(-1,1) for c in(-1,1)]
    f=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]
    o=obj(name,v,f,m,False); o.location=loc; o.rotation_euler[2]=rot
    if bev:
        b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=seg
        o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons)); 
        w=o.modifiers.new('w','WEIGHTED_NORMAL')
    return o
# ---------- materials
WALL=mat('wall','#c79a8c',.9,bump=.35,bscale=1.6,var=.07,detail=10)
TABLE=mat('table','#5a2b27',.34,bump=.06,bscale=3,var=.38,stretch=(.35,5,5),coat=.15,detail=8)
CREAM=mat('cream','#e6d6bd',.42,bump=.04,bscale=7,speck='#8d6a50',coat=.25)
CREAMIN=mat('creamin','#efe3cf',.3,coat=.4)
PLUM=mat('plum','#74304a',.38,bump=.05,bscale=6,var=.2,coat=.35)
OX=mat('ox','#8e2f22',.22,bump=.02,bscale=4,var=.12,coat=.7)
WAX=mat('wax','#f3e3c8',.45,sss=.8)
BRASS=mat('brass','#c9974f',.26,metal=1,bump=.02,bscale=30)
INK=mat('ink','#27364a',.85,bump=.55,bscale=60,var=.18,sheen=.3)
PAPER=mat('paper','#ecdfc8',.9,bump=.5,bscale=8,stretch=(.2,.2,30))
SILK=mat('silk','#d9a58f',.33,bump=.12,bscale=2.2,sheen=.5,coat=.1)
SILKD=mat('silkd','#b67663',.4,sheen=.4)
WOOD=mat('wood','#a8683f',.5,var=.2,bscale=6,stretch=(1,1,8))
DARK=mat('dark','#1b1210',.7)
STICK=mat('stick','#6b4a35',.9,bump=.4,bscale=40)
TEA=mat('tea','#7a3413',.05,coat=1)
def emis(name,col,s):
    m=D.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; n.clear(); e=n.new('ShaderNodeEmission'); o=n.new('ShaderNodeOutputMaterial'); e.inputs[0].default_value=rgb(col); e.inputs[1].default_value=s; m.node_tree.links.new(e.outputs[0],o.inputs[0]); return m
FLAME=emis('flame','#ffb45e',0); EMBER=emis('ember','#ff5a1f',0)
SHADE=D.materials.new('shade'); SHADE.use_nodes=True; n=SHADE.node_tree.nodes; n.clear(); l=SHADE.node_tree.links
df=n.new('ShaderNodeBsdfDiffuse'); df.inputs[0].default_value=rgb('#efdcc0'); tr=n.new('ShaderNodeBsdfTranslucent'); tr.inputs[0].default_value=rgb('#f3cf9e')
gl=n.new('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value=.25; m1=n.new('ShaderNodeMixShader'); m1.inputs[0].default_value=.42; m2=n.new('ShaderNodeMixShader'); fr=n.new('ShaderNodeFresnel'); fr.inputs[0].default_value=1.4
o_=n.new('ShaderNodeOutputMaterial'); l.new(df.outputs[0],m1.inputs[1]); l.new(tr.outputs[0],m1.inputs[2]); l.new(fr.outputs[0],m2.inputs[0]); l.new(m1.outputs[0],m2.inputs[1]); l.new(gl.outputs[0],m2.inputs[2]); l.new(m2.outputs[0],o_.inputs[0])
# ---------- set
WY=3.2
wall=obj('wall',[(-40,WY,-1),(40,WY,-1),(40,WY,30),(-40,WY,30)],[(0,1,2,3)],WALL)
table=obj('table',[(-40,-30,0),(40,-30,0),(40,WY,0),(-40,WY,0)],[(0,1,2,3)],TABLE)
# ---------- lamp
LX,LY=3.35,1.0
lathe('lampbase',[(0,0),(.0,0),(.86,0),(.86,0),(.9,.05),(.86,.12),(.62,.26),(.36,.6),(.27,1.1),(.25,1.7),(.27,2.2),(.33,2.42),(.33,2.42),(0,2.44)],OX,(LX,LY,0))
lathe('lampneck',[(.2,2.42),(.2,2.42),(.2,2.62),(.2,2.62),(0,2.62)],BRASS,(LX,LY,0))
sh=[(1.5,2.42),(1.53,2.5),(1.5,2.75),(1.32,3.15),(.95,3.5),(.5,3.68),(0,3.73)]
o=lathe('shade',sh,SHADE,(LX,LY,0),k=8)
lathe('finial',[(.16,3.66),(.16,3.66),(.16,3.735),(.07,3.745),(.05,3.78),(.05,3.78),(.1,3.84),(.07,3.92),(0,3.94)],BRASS,(LX,LY,0))
# ---------- teapot
TX,TY=.35,.75
lathe('pot',[(0,0),(.5,0),(.5,0),(.55,.04),(.8,.22),(.95,.6),(.88,1.0),(.62,1.27),(.42,1.35),(.42,1.35),(.38,1.33),(.38,1.2),(0,1.2)],CREAM,(TX,TY,0),wob=.004)
lathe('lid',[(.46,1.345),(.46,1.345),(.47,1.37),(.40,1.43),(.2,1.5),(.09,1.52),(.08,1.57),(.15,1.65),(.13,1.75),(0,1.78)],CREAM,(TX,TY,0))
a=math.radians(200); 
def pot(p): return (p[0]*math.cos(a)-p[1]*math.sin(a),p[0]*math.sin(a)+p[1]*math.cos(a),p[2])
tube('spout',[pot(p) for p in [(.7,0,.42),(.95,0,.5),(1.2,0,.72),(1.3,0,1.0),(1.42,0,1.24),(1.52,0,1.3)]],[.26,.23,.17,.125,.105,.1],CREAM,(TX,TY,0))
lathe('spouthole',[(0,0),(.07,0),(0,.004)],DARK,(TX+pot((1.545,0,0))[0],TY+pot((1.545,0,0))[1],1.315),sm=False).rotation_euler=(0,math.radians(62),a)
tube('handle',[pot(p) for p in [(-.55,0,1.12),(-.8,0,1.3),(-1.25,0,1.3),(-1.42,0,.95),(-1.3,0,.5),(-.95,0,.35),(-.78,0,.36)]],[.09,.085,.08,.08,.08,.085,.1],CREAM,(TX,TY,0))
# cup
CX,CY=-.95,-.55
lathe('cup',[(0,0),(.26,0),(.26,0),(.29,.03),(.4,.16),(.46,.4),(.47,.64),(.47,.64),(.455,.66),(.435,.64),(.435,.64),(.42,.4),(.36,.2),(.2,.09),(0,.08)],CREAM,(CX,CY,0),wob=.006)
lathe('tea',[(0,.5),(.429,.5)],TEA,(CX,CY,0),sm=False)
# ---------- candle
KX,KY=-2.45,.35
lathe('vessel',[(0,0),(.46,0),(.46,0),(.52,.05),(.56,.3),(.56,.7),(.53,.92),(.53,.92),(.51,.94),(.48,.92),(.48,.92),(.49,.6),(.48,.4),(0,.4)],PLUM,(KX,KY,0),wob=.005)
lathe('wax',[(0,.70),(.12,.70),(.3,.715),(.44,.735),(.49,.765)],WAX,(KX,KY,0))
tube('wick',[(0,0,.68),(0,0,.76),(.01,0,.82),(.03,0,.87)],.012,DARK,(KX,KY,0))
fl=lathe('flame',[(0,.80),(.03,.82),(.06,.90),(.055,.99),(.028,1.12),(.008,1.22),(0,1.25)],FLAME,(KX+.02,KY,0),seg=24); fl.visible_shadow=False
# ---------- incense
IX,IY=-4.0,.75
lathe('dish',[(0,0),(.4,0),(.4,0),(.5,.03),(.68,.14),(.72,.2),(.72,.2),(.7,.215),(.66,.19),(.45,.08),(0,.06)],CREAM,(IX,IY,0),wob=.008)
lathe('ball',[(0,.05),(.1,.06),(.15,.17),(.1,.28),(0,.31)],BRASS,(IX-.1,IY,0))
st=[(IX-.12,IY,.27),(IX+.75,IY-.1,2.35)]
def lerp(t): return tuple(st[0][i]+(st[1][i]-st[0][i])*t for i in range(3))
tube('stick',[lerp(0),lerp(.1),lerp(.2),lerp(.25)],.011,WOOD); tube('stick2',[lerp(.2),lerp(.4),lerp(.7),lerp(.985)],.021,STICK); tube('ember',[lerp(.985),lerp(.99),lerp(.995),lerp(1)],.022,EMBER)
# ---------- notebook + pencil
NX,NY,NR=1.55,-1.05,math.radians(-14)
from mathutils import Matrix
G=D.objects.new('book',None); link(G); G.location=(NX,NY,0); G.rotation_euler[2]=NR
def par(o,p): o.parent=p; return o
for z in (.03,.33): par(box('cover',(1.6,2.15,.045),INK,(0,0,z),.02),G)
par(box('spine',(.05,2.15,.33),INK,(-.79,0,.18),.02),G); par(box('pages',(1.5,2.05,.26),PAPER,(.02,0,.18),.01),G)
par(tube('ribbon',[(.1,1.0,.2),(.1,-.9,.2),(.1,-1.04,.2),(.12,-1.12,.16),(.15,-1.22,.03),(.18,-1.4,.012),(.24,-1.6,.012)],.018,OX),G)
P=par(D.objects.new('pencil',None),G); link(P); P.location=(.22,.0,.40); P.rotation_euler=(math.pi/2,0,math.radians(28))
def pl(n,pr,m,seg=6):
    o=lathe(n,pr,m,seg=seg,sm=False); o.data.polygons.foreach_set('use_smooth',[seg>6]*len(o.data.polygons)); return par(o,P)
pl('pbody',[(0,.75),(.052,.75),(.052,-.55)],PLUM); pl('pcone',[(.05,-.55),(.016,-.76)],WOOD,24); pl('ptip',[(.016,-.76),(.002,-.82)],DARK,24); pl('pcap',[(.054,.62),(.054,.75),(0,.755)],BRASS,24)
# ---------- sleep mask (leans on the book)
M=link(D.objects.new('mask',None))
W=1.02
def top(x): return .40*(1-abs(x/W)**3.2)**.5+.03*math.cos(x*3)
def bot(x): return -.44*(1-abs(x/W)**2.6)**.55+.33*math.exp(-(x/.2)**2)
nu,nv=90,40;v=[];f=[]
for side in (1,-1):
    b0=len(v)
    for i in range(nu+1):
        u=math.sin((i/nu-.5)*math.pi); x=u*W*.9999
        for j in range(nv+1):
            w=math.sin((j/nv-.5)*math.pi); y=(top(x)+bot(x))/2+w*(top(x)-bot(x))/2
            puff=(max(0,1-w**4)**.5)*(max(0,1-abs(u)**6)**.5)
            wr=.012*math.sin(9*x+4*y)*puff*(1-abs(w))+.010*math.sin(17*x-6*y)*puff*abs(w)
            v.append((x,y,side*(.085*puff)+(wr if side>0 else 0)))
    for i in range(nu):
        for j in range(nv):
            q=[b0+i*(nv+1)+j,b0+(i+1)*(nv+1)+j,b0+(i+1)*(nv+1)+j+1,b0+i*(nv+1)+j+1]; f.append(q if side>0 else q[::-1])
par(obj('maskbody',v,f,SILK),M)
ed=[(math.sin((i/60-.5)*math.pi)*W,1) for i in range(61)]; pts=[(x,top(x*.9999),0) for x,_ in ed]+[(x,bot(x*.9999),0) for x,_ in ed[::-1]]
t=par(tube('piping',pts,.02,PLUM),M)
for sg in (-1,1):
    ap=[]
    for q in range(13):
        k=q/12*2-1; x=sg*.5+k*.21; y=-.02-.11*(1-k*k); w=(y-(top(x)+bot(x))/2)/((top(x)-bot(x))/2); z=.085*(max(0,1-w**4)**.5)*(max(0,1-abs(x/W)**6)**.5)+.012*math.sin(9*x+4*y)*(1-abs(w))
        ap.append((x,y,z+.004))
    par(tube('mstitch',ap,.011,PLUM),M); t.data.splines[0].use_cyclic_u=True
# strap: flat band looping
sv=[];sf=[];N=80
cp=[(-1.0,0,-.02),(-1.35,.05,-.05),(-1.55,.35,-.03),(-1.2,.62,.02),(-.3,.66,.0),(.5,.62,.0),(1.25,.62,.02),(1.55,.35,-.03),(1.35,.05,-.05),(1.0,0,-.02)]
tb=tube('strap',cp,1,SILKD); tb.data.bevel_depth=0; tb.data.extrude=.07; par(tb,M); so=tb.modifiers.new('s','SOLIDIFY'); so.thickness=.02
M.location=(-.42,-2.05,.12); M.rotation_euler=(math.radians(9),0,math.radians(12))
# ---------- window gobo (left/front)
GO=mat('gobo','#000000',1)
sd=Vector((.80,.52,-.235)).normalized()   # sun direction
Z=sd; Xg=Vector((0,0,1)).cross(Z).normalized(); Yg=Z.cross(Xg)
GC=Vector((.6,WY,3.4))-Z*22
def quad(x0,x1,y0,y1):
    vs=[GC+Xg*x+Yg*y for x,y in((x0,y0),(x1,y0),(x1,y1),(x0,y1))]; o=obj('g',[tuple(q) for q in vs],[(0,1,2,3)],GO,False); o.visible_camera=False; o.visible_glossy=False; o.visible_diffuse=False; return o
ww,wh=2.0,4.0
quad(-60,-ww,-60,60);quad(ww,60,-60,60);quad(-ww,ww,wh,60);quad(-ww,ww,-60,-wh)
quad(-.11,.11,-wh,wh); quad(-ww,ww,1.15,1.35); quad(-ww,ww,-1.45,-1.25)
# leaves in the window
random.seed(4)
for k in range(46):
    cx=ww-random.random()**1.6*2.3; cy=wh-random.random()**1.3*4.2; an=random.uniform(-2.4,-.6); L=random.uniform(.35,.6)
    ax=Vector((math.cos(an),math.sin(an))); nx=Vector((-ax.y,ax.x)); pp=[]
    for i in range(12):
        tt=i/11; pp.append((ax*L*tt+nx*.11*math.sin(math.pi*tt**.8)))
    for i in range(10,0,-1):
        tt=i/11; pp.append((ax*L*tt-nx*.11*math.sin(math.pi*tt**.8)))
    vs=[tuple(GC-Z*.5+Xg*(cx+p.x)+Yg*(cy+p.y)) for p in pp]; o=obj('leaf',vs,[tuple(range(len(vs)))],GO,False); o.visible_camera=False;o.visible_glossy=False;o.visible_diffuse=False
# ---------- lights
def light(n,t,col,e,loc=(0,0,0),**k):
    L=D.lights.new(n,t); L.color=rgb(col)[:3]; L.energy=e; o=link(D.objects.new(n,L)); o.location=loc
    for a_,b_ in k.items(): setattr(L,a_,b_)
    return o
sun=light('sun','SUN','#ffb27a',7,angle=math.radians(1.1)); sun.rotation_euler=sd.to_track_quat('-Z','Y').to_euler()
moon=light('moon','SUN','#9fb4e8',1,angle=math.radians(.8)); moon.rotation_euler=sun.rotation_euler
sky=light('sky','AREA','#ffffff',900,(-13,-7,8),shape='RECTANGLE',size=9,size_y=7); sky.rotation_euler=(Vector((1,0,1.5))-sky.location).to_track_quat('-Z','Y').to_euler()
lamp=light('lamp','POINT','#ffae5e',330,(LX,LY,2.98),shadow_soft_size=.22)
cand=light('cand','POINT','#ff9a45',60,(KX+.02,KY,1.03),shadow_soft_size=.06)
W_=D.worlds.new('w'); S.world=W_; W_.use_nodes=True; BG=W_.node_tree.nodes['Background']
def state(sun_=0,sky_=0,skyc='#ffffff',amb=0,ambc='#ffffff',lamp_=0,cand_=0,moon_=0):
    for o,x in ((sun,sun_),(sky,sky_),(lamp,lamp_),(cand,cand_),(moon,moon_)): o.hide_render=(x==0)
    sun.data.energy=7*sun_; sky.data.energy=900*sky_; sky.data.color=rgb(skyc)[:3]; lamp.data.energy=330*lamp_; cand.data.energy=60*cand_; moon.data.energy=moon_
    BG.inputs[0].default_value=rgb(ambc); BG.inputs[1].default_value=amb
    
    for q in D.objects:
        if q.name.startswith('smoke'): q.hide_render=not (lamp_ or cand_)
    FLAME.node_tree.nodes['Emission'].inputs[1].default_value=14*bool(cand_); fl.hide_render=not cand_
    EMBER.node_tree.nodes['Emission'].inputs[1].default_value=9*bool(cand_ or lamp_)
def cam(loc,at,lens,res,fstop=None,focus=None):
    c=D.cameras.new('c'); o=link(D.objects.new('c',c)); o.location=loc; o.rotation_euler=(Vector(at)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); c.lens=lens
    c.sensor_fit='HORIZONTAL'
    if fstop: c.dof.use_dof=True; c.dof.aperture_fstop=fstop; c.dof.focus_distance=(Vector(focus or at)-Vector(loc)).length
    S.camera=o; S.render.resolution_x,S.render.resolution_y=res; bpy.context.view_layer.update(); return o
def setup(spp=96,scale=100):
    S.render.engine='CYCLES'; c=S.cycles; c.samples=spp; c.use_adaptive_sampling=True; c.adaptive_threshold=.02; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.max_bounces=7; c.sample_clamp_indirect=6; c.caustics_reflective=False; c.caustics_refractive=False
    S.render.resolution_percentage=scale; S.view_settings.view_transform='AgX'; S.view_settings.look='None'
def shot(path,exr=False):
    s=S.render.image_settings; s.file_format='OPEN_EXR' if exr else 'PNG'
    if exr: s.color_depth='16'
    S.render.filepath=path; bpy.ops.render.render(write_still=True)
PTS={'lamp':(LX,LY,3.1),'tea':(TX,TY-.6,.75),'candle':(KX,KY-.5,.5),'incense':(IX-.1,IY-.3,.25),'journal':(NX+.35,NY-.4,.38),'mask':(-.75,-2.1,.22)}
def project(o): return {k:[round(100*world_to_camera_view(S,o,Vector(p)).x,2),round(100-100*world_to_camera_view(S,o,Vector(p)).y,2)] for k,p in PTS.items()}
SM=D.materials.new('smoke'); SM.use_nodes=True; n=SM.node_tree.nodes; n.clear(); l=SM.node_tree.links
at=n.new('ShaderNodeAttribute'); at.attribute_name='a'; e=n.new('ShaderNodeEmission'); e.inputs[0].default_value=rgb('#f0c9a8'); e.inputs[1].default_value=.55; tp=n.new('ShaderNodeBsdfTransparent'); mx=n.new('ShaderNodeMixShader'); oo=n.new('ShaderNodeOutputMaterial')
l.new(at.outputs['Fac'],mx.inputs[0]); l.new(tp.outputs[0],mx.inputs[1]); l.new(e.outputs[0],mx.inputs[2]); l.new(mx.outputs[0],oo.inputs[0])
def smoke(name,ph,amp,H,w0,al):
    v=[];f=[];A=[];n_=160;m_=10;x0,y0,z0=lerp(1)
    for i in range(n_+1):
        t=i/n_; cx=x0+amp*t**1.3*math.sin(ph+t*7.5)+.25*t*t-amp*0; w=w0*(.12+t**1.1*(1+.75*math.sin(ph*2+t*10)))
        for j in range(m_+1):
            u=j/m_*2-1; v.append((cx+u*w,y0+.02*ph,z0+H*t)); A.append(al*math.cos(u*math.pi/2)**2*min(1,t*25)*(1-t)**1.2/(1+2.2*t))
    for i in range(n_):
        for j in range(m_): q=i*(m_+1)+j; f.append((q,q+1,q+m_+2,q+m_+1))
    o=obj(name,v,f,SM); a_=o.data.attributes.new('a','FLOAT','POINT'); a_.data.foreach_set('value',A); o.visible_shadow=False; o.visible_diffuse=False; return o
smoke('smoke1',.0,.34,3.3,.11,.55); smoke('smoke2',.7,.42,2.9,.17,.3)
HERO=dict(loc=(-.45,-17,4.6),at=(-.45,0,2.4),lens=49,res=(2200,1238))
MOB=dict(loc=(.75,-17,5.4),at=(.75,0,3.85),lens=74,res=(1000,1667))

GR={'lamp':['lamp','shade','finial'],'pot':['pot','lid','spout','handle','spouthole'],'cup':['cup','tea'],'candle':['vessel','wax','wick','flame','cand'],'inc':['dish','ball','stick','ember','smoke'],'book':['cover','spine','pages','ribbon','pbody','pcone','ptip','pcap'],'mask':['mask','piping','mstitch','strap']}
def hide(*g):
    for o in D.objects:
        for k in g:
            if o.type=='MESH' or o.type=='CURVE' :
                if any(o.name.startswith(p) for p in GR[k]): o.hide_render=True
P45,P32=(1000,1250),(1350,900)
SHOTS={
 'lamp':(dict(loc=(1.6,-10.5,3.3),at=(3.0,.9,2.2),lens=78,res=P45,fstop=.3,focus=(LX,LY-1,2.4)),dict(sun_=.75,sky_=.5,skyc='#d9c0dc',amb=.2,ambc='#c7a6c8',lamp_=.75),('mask','book')),
 'tea':(dict(loc=(-2.6,-8.6,3.2),at=(-.22,.1,.74),lens=84,res=P32,fstop=.3,focus=(-.4,-.1,.7)),dict(sky_=.75,skyc='#a3a4e6',amb=.2,ambc='#9a90c8',lamp_=1.5),('mask','book','candle')),
 'incense':(dict(loc=(-5.2,-8,2.3),at=(-3.62,.6,1.75),lens=80,res=P45,fstop=.3,focus=(-3.8,.6,1.2)),dict(sky_=.55,skyc='#a08fd8',amb=.1,ambc='#8a78b8',lamp_=2.2),('candle',)),
 'candle':(dict(loc=(-3.6,-7.4,2.7),at=(-2.42,.3,.66),lens=112,res=(1100,1100),fstop=.3,focus=(KX,KY-.4,.8)),dict(sky_=1.0,skyc='#c39ac4',amb=.14,ambc='#a07ab0',lamp_=.35,cand_=1.3),('inc','cup')),
 'journal':(dict(loc=(.2,-8.4,6.0),at=(1.62,-1.12,.2),lens=84,res=P32,fstop=.3,focus=(1.6,-1.2,.35)),dict(sky_=.75,skyc='#b7a6e0',amb=.1,ambc='#8a78b8',lamp_=1.5,cand_=1),('mask','cup')),
 'mask':(dict(loc=(-1.35,-7.0,5.6),at=(-.5,-1.78,.1),lens=78,res=P32,fstop=.3,focus=(-.45,-2.15,.2)),dict(sky_=1.7,skyc='#a9b2ee',amb=.3,ambc='#9196d4',moon_=3.2),('cup','pot','lamp','book')),
}
