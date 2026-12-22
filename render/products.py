# out/*.png -> ../img/*.webp: лёгкое зерно, чтобы не было полос на градиентах
import os,sys,numpy as np
from PIL import Image
I=sys.argv[1] if len(sys.argv)>1 else '../img/'
for k in('lamp','incense','candle','tea','journal','mask'):
    i=Image.open(f'out/{k}.png').convert('RGB')
    if k=='candle': i=i.crop((0,0,1050,1050))
    a=np.asarray(i).astype('f'); a+=np.random.default_rng(2).normal(0,1.8,a.shape[:2])[...,None]
    Image.fromarray(a.clip(0,255).astype('u1')).save(f'{I}/{k}.webp',quality=86,method=6)
