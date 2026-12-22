import bpy,numpy as np,json,os,sys
from PIL import Image
O='../img/'
S=bpy.context.scene; S.view_settings.view_transform='AgX'; S.render.image_settings.file_format='PNG'
def load(p):
    i=bpy.data.images.load(os.path.abspath(p)); w,h=i.size; a=np.empty(w*h*4,'f'); i.pixels.foreach_get(a); return a.reshape(h,w,4)
MIX={19:dict(sun=(.62,.56,.52),sky=(.2,.155,.165)),
 20:dict(sun=(.08,.035,.03),sky=(.135,.14,.29),lamp=.8),
 21:dict(sky=(.075,.08,.19),lamp=1.0,cand=1.0),
 22:dict(sky=(.045,.05,.11),lamp=.05,cand=2.1),
 23:dict(sky=(.03,.042,.10),moon=(.8,.9,1.1))}
EX={19:.25,20:.25,21:.3,22:.45,23:.5}
for nm in sys.argv[1:]:
    P={k:load(f'out/{nm}_{k}.exr') for k in('sun','sky','lamp','cand','moon')}
    h,w=P['sun'].shape[:2]
    for hr,m in MIX.items():
        a=np.zeros((h,w,4),'f'); a[...,3]=1
        for k,g in m.items(): a[...,:3]+=P[k][...,:3]*np.array(g,'f')
        i=bpy.data.images.new('x',w,h,float_buffer=True); i.pixels.foreach_set(a.ravel()); i.update()
        S.view_settings.exposure=EX[hr]; i.save_render(f'out/{nm}-{hr}.png',scene=S)
        im=np.asarray(Image.open(f'out/{nm}-{hr}.png').convert('RGB')).astype('f')
        im+=np.random.default_rng(1).normal(0,1.6,im.shape[:2])[...,None]   # grain against banding
        Image.fromarray(im.clip(0,255).astype('u1')).save(O+f'hero-{hr}{"-m" if nm=="mob" else ""}.webp',quality=88,method=6)
