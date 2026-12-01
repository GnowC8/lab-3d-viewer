import numpy as np, trimesh as tm
from pathlib import Path
from PIL import Image, ImageDraw
out=Path(__file__).parent
scene=tm.Scene(); parts=[]
black=[32,35,43,255]; dark=[48,53,64,255]; wire=[47,50,57,255]; orange=[231,69,22,255]; silver=[185,192,199,255]
# shared helpers from previous version
exec((out/'build_vinawind.py').read_text().split('def add(')[1].split('# Y up')[0].join(['def add(', '']))
def lathe(name, profile,c):
 a=np.linspace(0,2*np.pi,97)[:-1]; v=np.array([[r*np.cos(t),y,r*np.sin(t)] for r,y in profile for t in a]); f=[]; n=len(a)
 for i in range(len(profile)-1):
  for j in range(n):
   k=(j+1)%n; p=i*n+j; q=i*n+k; f.extend([[p,q,q+n],[p,q+n,p+n]])
 return add(tm.Trimesh(v,f,process=False),name,c)
# open ring base, sculpted spokes
lathe('base_outer_ring',[(.170,.009),(.199,.009),(.200,.025),(.193,.040),(.180,.053),(.162,.057),(.157,.040),(.170,.009)],black)
lathe('base_center',[(.001,.01),(.050,.01),(.050,.048),(.035,.065),(.029,.082),(.001,.082)],dark)
for j in range(10):
 a=j*2*np.pi/10; v=[]
 for r,y,w in [(.035,.060,.010),(.075,.056,.012),(.13,.044,.012),(.177,.029,.013)]:
  for yy in [.012,y]:
   for s in [-1,1]: v.append([r*np.cos(a)-s*w*np.sin(a),yy,r*np.sin(a)+s*w*np.cos(a)])
 f=[]
 for i in range(3):
  for p,q in [(0,1),(1,3),(3,2),(2,0)]: f.extend([[4*i+p,4*i+q,4*(i+1)+q],[4*i+p,4*(i+1)+q,4*(i+1)+p]])
 add(tm.Trimesh(v,f,process=False),f'base_spoke_{j}',dark)
cyl('lower_post',.020,.345,(0,.2475,0),black)
lathe('height_lock',[(.021,.402),(.028,.402),(.028,.438),(.021,.465),(.015,.465)],dark)
cyl('chrome_post',.012,.130,(0,.512,0),silver)
cy=1.075; cz=.025
# reference proportions: head occupies ~48% of height; maintain prior 450mm cage, so stem longer than photo
cy=1.075
# lower stem extension to neck; control pod behind lower cage
cyl('upper_post',.018,.285,(0,.705,0),black)
ell('control_pod',(.031,.115,.033),(0,.925,-.018),black)
for i in range(4): ell(f'button_{i}',(.012,.008,.005),(0,.925-i*.022,.016),silver if i else orange)
ell('motor_housing',(.068,.068,.079),(0,cy,-.077),black)
cyl('motor_front',.064,.038,(0,cy,-.036),dark,(0,0,1))
cyl('oscillation_knob',.009,.025,(0,cy+.075,-.105),dark)
cyl('blade_hub',.043,.035,(0,cy,cz),orange,(0,0,1))
# swept curved blades: rounded tip and root, width defined by tangent offset
for j in range(3):
 v=[]; f=[]; nr=25; nw=11
 for side in [-1,1]:
  for i in range(nr):
   t=i/(nr-1); r=.032+.166*t; a=j*2*np.pi/3+np.pi/2-.52*(1-t)**1.1
   w=.008*(1-t)+.035*np.sin(np.pi*t)**.65+.001
   for k in range(nw):
    u=2*k/(nw-1)-1; v.append([r*np.cos(a)-u*w*np.sin(a),cy+r*np.sin(a)+u*w*np.cos(a),cz+.014*u+.012*np.sin(np.pi*t)+side*.0014])
 N=nr*nw
 for s in range(2):
  for i in range(nr-1):
   for k in range(nw-1):
    p=s*N+i*nw+k; f.extend([[p,p+1,p+nw+1],[p,p+nw+1,p+nw]] if s else [[p,p+nw+1,p+1],[p,p+nw,p+nw+1]])
 edge=list(range(nw))+[i*nw+nw-1 for i in range(1,nr)]+list(range(N-2,N-nw-1,-1))+[i*nw for i in range(nr-2,0,-1)]
 for p,q in zip(edge,edge[1:]+edge[:1]): f.extend([[p,q,q+N],[p,q+N,p+N]])
 add(tm.Trimesh(v,f,process=False),f'blade_{j}',orange)
# cage fine wires, single thick rim, two interior rings
for side in [-1,1]:
 def z(r): return cz+side*(.013+.052*(1-(r/.223)**2))
 for j in range(112):
  a=j*2*np.pi/112; rr=np.linspace(.052,.222,9); aa=a+side*.09*(1-rr/.222); tube(f'wire_{side}_{j}',np.c_[rr*np.cos(aa),cy+rr*np.sin(aa),[z(r) for r in rr]],.00062,wire)
 for r in [.095,.168,.222]:
  a=np.linspace(0,2*np.pi,129); tube(f'ring_{side}_{r}',np.c_[r*np.cos(a),cy+r*np.sin(a),np.full_like(a,z(r))],.0011 if r<.22 else .0023,wire)
cyl('front_badge',.054,.012,(0,cy,cz+.067),black,(0,0,1),64)
# normalize exact envelope
b=scene.bounds; center=b.mean(axis=0); center[1]=b[0,1]; scale=np.array([.45,1.30,.40])/(b[1]-b[0]);
for m,c in parts: m.apply_translation(-center); m.apply_scale(scale)
scene.export(out/'vinawind_fan_v02.glb'); print(scene.bounds)
# preview reuse previous renderer, fewer frames for speed
code=(out/'build_vinawind.py').read_text().split('# software preview')[1]; code=code[code.index('from PIL'):].split('frames=')[0]; exec(code)
frames=[render(a) for a in np.linspace(0,2*np.pi,16,endpoint=False)]; frames[0].save(out/'vinawind_preview_v02.png'); frames[0].save(out/'vinawind_rotation_v02.gif',save_all=True,append_images=frames[1:],duration=130,loop=0)
