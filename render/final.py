exec(open('scene.py').read())
setup(56); S.cycles.adaptive_threshold=.035
import os; os.makedirs('out',exist_ok=True)
part=sys.argv[1]
if part=='products':
    S.view_settings.exposure=.35
    for k,(c,s,h) in SHOTS.items():
        for q in D.objects: q.hide_render=False
        cam(**c); state(**s); hide(*h); shot(f'out/{k}.png')
else:
    pts={}
    for nm,C in (('hero',HERO),('mob',MOB)):
        o=cam(**C); pts[nm]=project(o); json.dump(pts,open('out/pts.json','w'))
        for p,s in dict(sun=dict(sun_=1),sky=dict(sky_=1,amb=.5),lamp=dict(lamp_=1),cand=dict(cand_=1),moon=dict(moon_=1)).items():
            state(**s)
            if p=='cand':
                for q in D.objects:
                    if q.name.startswith('smoke') or q.name.startswith('ember'): q.hide_render=True
            else:
                for q in D.objects:
                    if q.name.startswith('ember'): q.hide_render=(p!='lamp')
            shot(f'out/{nm}_{p}.exr',True)
