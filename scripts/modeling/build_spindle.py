import trimesh as t, numpy as np
from trimesh.transformations import rotation_matrix
s=t.Scene(); steel=[156,160,160,255]; cover=[192,191,181,255]; dark=[35,38,40,255]; silver=[190,194,198,255]; blue=[15,113,210,255]; yellow=[237,187,12,255]
def add(m,n,c,p=(0,0,0)):
 m.visual.face_colors=c; m.apply_translation(p); s.add_geometry(m,node_name=n,geom_name=n)
def box(n,d,p,c=steel): add(t.creation.box(d),n,c,p)
def cyl(n,r,h,p,c=dark,axis='z'):
 m=t.creation.cylinder(r,h,sections=32)
 if axis=='x':m.apply_transform(rotation_matrix(np.pi/2,[0,1,0]))
 if axis=='y':m.apply_transform(rotation_matrix(np.pi/2,[1,0,0]))
 add(m,n,c,p)
def tube(n,pts,r,c):
 for i,(a,b) in enumerate(zip(pts[:-1],pts[1:])):
  a,b=np.array(a),np.array(b); m=t.creation.cylinder(r,np.linalg.norm(b-a),sections=10); m.apply_transform(t.geometry.align_vectors([0,0,1],b-a)); add(m,f'{n}_{i}',c,(a+b)/2)
 for i,p in enumerate(pts[1:-1]): add(t.creation.icosphere(1,r),f'{n}_joint{i}',c,p)
# x length, y width, z up; front +x
box('base',(1,.5,.045),(0,0,.0475));
for x in [-.43,.43]:
 for y in [-.19,.19]:
  box(f'foot{x}{y}',(.09,.085,.025),(x,y,.0125)); cyl(f'eye_base{x}{y}',.026,.012,(x,y,.076),silver)
  m=t.creation.torus(.024,.006,major_sections=24,minor_sections=10);m.apply_transform(rotation_matrix(np.pi/2,[1,0,0]));add(m,f'eye{x}{y}',silver,(x,y,.105))
box('rear_panel',(.035,.32,.66),(-.32,0,.40));
for y in [-.145,.145]:box(f'column{y}',(.36,.035,.66),(-.13,y,.40))
box('top_plate',(.43,.34,.04),(-.13,0,.67));box('lower_plate',(.43,.34,.04),(-.13,0,.11));
box('hood_top',(.57,.37,.012),(-.14,0,.844),cover)
for y in [-.179,.179]:box(f'hood_side{y}',(.57,.012,.17),(-.14,y,.765),cover)
box('hood_back',(.012,.346,.17),(-.419,0,.765),cover)
cyl('spindle_barrel',.072,.42,(-.08,0,.39),silver);cyl('spindle_lower',.049,.09,(-.08,0,.15),dark);cyl('pulley',.092,.085,(-.08,0,.735),dark);cyl('pulley_top',.075,.013,(-.08,0,.784),silver)
box('motor_mount',(.31,.26,.12),(.29,0,.13));box('motor_body',(.18,.19,.25),(.28,0,.315),dark)
for i in range(10):
 x=.199+i*.018
 for y in [-.104,.104]:box(f'fin{i}_{y}',(.008,.018,.224),(x,y,.315),dark)
for i in range(8):box(f'front_fin{i}',(.018,.008,.224),(.379,-.078+i*.022,.315),dark)
box('motor_flange',(.22,.23,.018),(.28,0,.19),dark);box('motor_cap',(.205,.215,.023),(.28,0,.45),dark);cyl('encoder_cap',.081,.045,(.28,0,.481),dark)
for z in [.415,.33]:
 cyl(f'connector{z}',.028,.065,(.405,.04,z),dark,'x');cyl(f'connector_ring{z}',.032,.015,(.435,.04,z),silver,'x')
box('utility_box',(.19,.075,.26),(.09,.19,.20),dark)
for x in [-.32,.045]:
 for z in [.22,.52,.70,.79]:cyl(f'bolt{x}{z}',.009,.009,(x,-.186 if z>.68 else -.165,z),silver,'y')
tube('blue_air',[(.08,.21,.32),(.20,.225,.22),(.41,.224,.12),(.45,.13,.085),(.30,-.16,.085),(.12,-.20,.16)],.008,blue)
tube('yellow_cable',[(-.36,-.16,.18),(-.30,-.21,.09),(.05,-.22,.085),(.35,-.20,.085),(.43,-.10,.10),(.42,.01,.31)],.008,yellow)
tube('black_cable',[(.465,.04,.415),(.46,.09,.34),(.45,.16,.13),(.35,.20,.085),(.02,.20,.085),(-.24,.18,.18)],.013,dark)
tube('sensor_cable',[(-.30,-.18,.69),(-.40,-.21,.50),(-.42,-.21,.25),(-.34,-.20,.10),(-.12,-.18,.09)],.005,dark)
# glTF y-up, front +z
s.apply_transform(rotation_matrix(-np.pi/2,[1,0,0]));s.export('/mnt/data/spindle_test_rig_v01.glb'); print(s.bounds, len(s.geometry))
