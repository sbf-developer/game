import bpy,bmesh,sys
from skel import *
from scipy.spatial import cKDTree
from mathutils import Vector
rng=np.random.default_rng(4)
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.context.scene.gravity=(0,-9.81,0)
def obj(P,F,name='o'):
    m=bpy.data.meshes.new(name); m.from_pydata(P.tolist(),[],[tuple(dict.fromkeys(f)) for f in F.tolist()]); m.update()
    o=bpy.data.objects.new(name,m); bpy.context.collection.objects.link(o); return o
def data(o,ev=False):
    m=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh() if ev else o.data
    P=np.empty(len(m.vertices)*3); m.vertices.foreach_get('co',P); P=P.reshape(-1,3)
    m.calc_loop_triangles(); f=np.empty(len(m.loop_triangles)*3,int); m.loop_triangles.foreach_get('vertices',f); return P,f.reshape(-1,3)
def quads(o,ev=False):
    m=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh() if ev else o.data
    P=np.empty(len(m.vertices)*3); m.vertices.foreach_get('co',P)
    F=[(list(p.vertices)+[p.vertices[-1]])[:4] for p in m.polygons]; return P.reshape(-1,3),np.array(F)
def mod(o,t,**k):
    m=o.modifiers.new(t,t)
    for a,b in k.items(): setattr(m,a,b)
    return m
def baked(o):
    P,F=quads(o,True); bpy.data.objects.remove(o); return P,F
def compact(P,F):
    u,i=np.unique(F,return_inverse=True); return P[u],i.reshape(F.shape),u
def tri(F): 
    a=F[:,[0,1,2]]; b=F[F[:,2]!=F[:,3]][:,[0,2,3]]; return np.concatenate([a,b])
def vnorm(P,F):
    T=tri(F); n=np.zeros_like(P); f=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]])
    for i in range(3): np.add.at(n,T[:,i],f)
    return n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-12)
def subdiv(P,F,n=1): 
    o=obj(P,F); mod(o,'SUBSURF',levels=n,render_levels=n); return baked(o)
def smooth(P,F,n=6,f=.5,keep=None):
    E=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,3]],F[:,[3,0]]]); E=E[E[:,0]!=E[:,1]]; E=np.concatenate([E,E[:,::-1]])
    c=np.bincount(E[:,0],minlength=len(P))[:,None]
    P=P.copy()
    # boundary vertices only average along the boundary
    k,ct=np.unique(np.sort(E,1),axis=0,return_counts=True); b=k[ct<=2]; bv=np.zeros(len(P),bool); bv[b]=True
    EB=np.concatenate([b,b[:,::-1]]); cb=np.maximum(1,np.bincount(EB[:,0],minlength=len(P)))[:,None]
    for _ in range(n):
        s=np.zeros_like(P); np.add.at(s,E[:,0],P[E[:,1]]); a=s/np.maximum(c,1)
        s=np.zeros_like(P); np.add.at(s,EB[:,0],P[EB[:,1]]); a[bv]=(s/cb)[bv]
        Q=P+f*(a-P); 
        if keep is not None: Q[keep]=P[keep]
        P=Q
    return P
def drape(P,F,colliders,pin,frames=45,shrink=-.08,bend=.6,mass=.35,tension=18,thick=.004,air=1.2,selfc=False,push=None):
    o=obj(P,F,'cloth'); g=o.vertex_groups.new(name='pin')
    for i,w in enumerate(pin):
        if w>0: g.add([i],float(w),'REPLACE')
    cs=[]
    for (CP,CF) in colliders:
        c=obj(CP,CF,'col'); m=mod(c,'COLLISION'); c.collision.thickness_outer=thick; c.collision.cloth_friction=18; c.collision.damping=.6; cs.append(c)
    m=mod(o,'CLOTH'); s=m.settings; s.quality=7; s.mass=mass; s.tension_stiffness=tension; s.compression_stiffness=tension; s.shear_stiffness=6; s.bending_stiffness=bend; s.air_damping=air
    s.vertex_group_mass='pin'; s.pin_stiffness=1; s.shrink_min=shrink; s.shrink_max=shrink
    k=m.collision_settings; k.distance_min=thick; k.collision_quality=3; k.use_self_collision=selfc; k.self_distance_min=.004
    sc=bpy.context.scene; sc.frame_start=1; sc.frame_end=frames; m.point_cache.frame_end=frames
    for f in range(1,frames+1): sc.frame_set(f)
    Q,_=quads(o,True); bpy.data.objects.remove(o); [bpy.data.objects.remove(c) for c in cs]
    sc.frame_set(1); return Q
def rim(P,F,t=.006):
    o=obj(P,F); mod(o,'SOLIDIFY',thickness=t,offset=-1,use_rim=True,use_rim_only=True); return baked(o)
def solid(P,F,t=.005,bevel=0):
    o=obj(P,F); mod(o,'SOLIDIFY',thickness=t,offset=-1)
    if bevel: mod(o,'BEVEL',width=bevel,segments=2,limit_method='ANGLE',angle_limit=.9)
    return baked(o)
def pushout(P,F,CP,CF,d):
    "keep P at least d outside the collider"
    from mathutils.bvhtree import BVHTree
    b=BVHTree.FromPolygons([Vector(p) for p in CP],[tuple(dict.fromkeys(f)) for f in CF.tolist()]); Q=P.copy()
    for i,p in enumerate(P):
        c,n,_,dist=b.find_nearest(Vector(p))
        if c is None: continue
        s=(Vector(p)-c).dot(n)
        if s<d: Q[i]=np.array(c+n*d) if s<0 or dist<d else P[i]
    return Q
class Fig:
    def __init__(s,V):
        s.V=V; s.H,s.T=bones(V); s.pieces=[]; s.bodyF=FV[(FV<13380).all(1)]; s.tP,s.tF,s.tu=compact(V,GF['helper-tights']); s.tN=vnorm(s.tP,s.tF); s.tW=W[s.tu]
        s.dom=s.tW.argmax(1); s.tree=cKDTree(s.tP); s.col=[(V[:13380],s.bodyF)]
    def j(s,n): return s.H[IDX[n]]
    def along(s,bone,P):
        a,b=s.H[IDX[bone]],s.T[IDX[bone]]; d=b-a; return ((P-a)@d)/(d@d)
    def weights(s,P,ref=None):
        d,i=(ref or s.tree).query(P,k=4); w=1/(d+.002)**2; w/=w.sum(1,keepdims=True); return (s.tW[i]*w[:,:,None]).sum(1)
    def select(s,fn):
        "fn(P,dom-name,weights)->mask on tights vertices; keep faces fully inside"
        m=fn(s.tP,np.array(NAMES)[s.dom]); F=s.tF[m[s.tF].all(1)]; P,f,u=compact(s.tP,F); return P,f,s.tN[u],s.tW[u]
    def skirtW(s,P,waist,knee,hipkeep=.25,front=0):
        f=np.clip((waist-P[:,1])/(waist-knee),0,1); f=f*f*(3-2*f)*(1-hipkeep)
        r=np.clip(P[:,0]/.16*.5+.5,0,1); r=r*r*(3-2*r); w=np.zeros((len(P),len(S)))
        low=np.clip((knee-P[:,1])/.35,0,1)*.45
        w[:,0]=1-f; w[:,IDX['thighL']]=f*r*(1-low); w[:,IDX['thighR']]=f*(1-r)*(1-low); w[:,IDX['shinL']]=f*r*low; w[:,IDX['shinR']]=f*(1-r)*low
        return w
    def tube(s,ys,rad,n=72,arc=(0,2*np.pi),closed=True,c=None):
        "rings around the body: radius from the hull of hips and legs plus rad(y,theta)"
        cx,cz=(0,s.j('hips')[2]) if c is None else c; B=s.V[:13380]; B=B[np.abs(B[:,0])<.26]
        th=np.linspace(arc[0],arc[1],n,endpoint=not closed); P=[]
        for y in ys:
            q=B[np.abs(B[:,1]-y)<.03][:,[0,2]]-[cx,cz]; sup=np.array([(q@[np.sin(a),np.cos(a)]).max() for a in th])
            # support function to radial distance of an approximate ellipse
            a=max(np.abs(q[:,0]).max(),.05); bf=q[:,1].max(); bb=-q[:,1].min()
            r=np.array([1/np.sqrt((np.sin(t)/a)**2+(np.cos(t)/(bf if np.cos(t)>0 else bb))**2) for t in th])
            r=np.maximum(r,0)+np.array([rad(y,t) for t in th])
            P.append(np.stack([cx+r*np.sin(th),np.full(n,y),cz+r*np.cos(th)],1))
        P=np.concatenate(P); m=n if closed else n-1
        F=np.array([[i*n+j,(i+1)*n+j,(i+1)*n+(j+1)%n,i*n+(j+1)%n] for i in range(len(ys)-1) for j in range(m)]); return P,F
    def add(s,name,P,F,Wt,layer,color,metal=0,target=None,two=True,sway=None,uvs=1.,shade=None):
        s.pieces.append(dict(name=name,P=P,F=F,W=Wt,layer=layer,color=color,metal=metal,target=target,two=two,sway=np.zeros(len(P)) if sway is None else sway,uvs=uvs,shade=shade))
