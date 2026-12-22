if SHOT in('hero','herom'):
    ground('C9BBDD'); world('CFC4E6',.55); tray(0,0); lid(0,0,104); fill('day',0,0,empty=(26,27))
    d=sun(30,-132,5.6,'FFF1D6',.7)
    gobo(d,(-9,8,3),150,140,[('v',19,1.0),('h',-17,1.0)])
    vial('day',2.2,-8.6,R,rot=(math.pi/2,0,math.radians(62)),seed=5)
    if SHOT=='hero': cam((-13,-42,25),(-5.6,1.6,3.6),50)
    else: cam((-9,-42,27),(0.6,.6,3.0),64)
if SHOT in('t_day','t_eve','t_empty'):
    ground('C9BBDD'); world('E6E0F2',.8); tray(0,0)
    if SHOT!='t_empty': fill(SHOT[2:],0,0)
    d=sun(62,130,3.2,'FFF6E6',3); area((-14,16,22),(0,0,0),12,1500)
    cam((0,0,50),(0,0,0),ortho=7*P+.55)
if SHOT=='k_day':
    ground('DDE34A'); world('EEF0C8',.7); tray(0,0); fill('day',0,0)
    d=sun(30,-150,4.6,'FFF3D8',1); cam((-19,-25,19.5),(.2,.2,1.0),55)
if SHOT=='k_eve':
    ground('5A3566'); world('8068A0',.75); tray(0,0); fill('eve',0,0)
    sun(26,160,8.5,'FFDCC8',2); area((16,-10,16),(0,0,0),12,2200,'C9B4FF'); cam((-19,-25,19.5),(.2,.2,1.0),55)
if SHOT in('k_24','k_24w'):
    ground('C9BBDD'); world('D6CCEA',.6); tray(0,5.4); fill('day',0,5.4); tray(0,-5.6); fill('eve',0,-5.6)
    sun(30,-150,4.8,'FFF1DC',1); cam((-23,-30,25),(1.2,.4,1),56 if SHOT=='k_24' else 38,shift=(0,0) if SHOT=='k_24' else (-.2,-.012))
if SHOT=='macro':
    ground('C9BBDD'); world('D6CCEA',.6)
    for i,(k,x,y) in enumerate([('day',-3.4,0),('day',-1.1,.7),('eve',1.6,-.3),('eve',4.0,.9)]): vial(k,x,y,0.02,seed=40+i)
    vial('day',-2.2,-3.2,R,rot=(math.pi/2,0,math.radians(74)),seed=3)
    sun(24,-160,5,'FFF1D6',.8); cam((-1.5,-19,6.2),(.6,0,1.5),62,dof=((-1,0,1.5),1.2))
