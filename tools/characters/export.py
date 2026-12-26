import sys,pickle,json,cv2,gzip,base64,time
from tailor import *
from mathutils.bvhtree import BVHTree
TX=R+'textures/'
DOM=np.array(NAMES)[W.argmax(1)]
def loopverts(F):
    E={}
    for q in F:
        q=list(dict.fromkeys(q))
        for a,b in zip(q,q[1:]+q[:1]): E[(a,b)]=1
    return np.unique([a for a,b in E if (b,a) not in E]).astype(int)
COVER={'trunks':['BODY'],'top':['BODY'],'jerkin':['shirt','trousers'],'bodice':['shirt'],'waistcoat':['shirt'],'cuirass':['shirt'],'coat':['shirt','waistcoat','jerkin'],'cowl':['shirt','jerkin'],'aventail':['shirt','cuirass','cuirass_edge'],'kerchief':['shirt','waistcoat','jerkin'],'collar':['robe'],
 'helm':['BODY'],'hat':['BODY'],'tails':['trousers','skirt','bootL','bootR'],'robe':['BODY','bootL','bootR','soleL','soleR','trousers'],'shirt':['BODY','trousers'],'skirt':['trousers','mailskirt','bootL','bootR'],'mailskirt':['trousers'],'cloak':['shirt'],'belt':['jerkin','bodice','cuirass','shirt','skirt','waistcoat','apron','coat','tails','cuirass_edge','jerkin_edge','bodice_edge'],'sash':['robe','shirt','skirt','tails'],'rope':['shirt','skirt']}
for s in 'LR':
    COVER['boot'+s]=['trousers']; COVER['greave'+s]=['boot'+s,'trousers']; COVER['bracer'+s]=['shirt','BODY']; COVER['vambrace'+s]=['shirt','BODY']; COVER['cuff'+s]=['boot'+s,'shirt']; COVER['cuffc'+s]=['coat']
SOLID={'cuirass','jerkin','bodice','greaveL','greaveR','vambraceL','vambraceR','waistcoat','coat'}|{'cowl','kerchief','collar','aventail'}
def bvh(P,F): return BVHTree.FromPolygons([Vector(p) for p in P],[tuple(dict.fromkeys(f)) for f in F.tolist()])
def covered(P,op,near=.026,edge=.065,gap=.010,skin=None,solid=False):
    """Tuck an inner layer behind an outer one. Only surfaces well away from the
    outer garment's opening are reported as removable, so no cut edge shows."""
    b=bvh(op['P'],op['F']); ring=op['name'] in('helm','belt','sash','rope','hat') or op['name'].startswith(('bracer','vamb','greave')); lv=np.array([],int) if ring else loopverts(op['F']); ring=ring or not len(lv)
    t=cKDTree(op['P'][lv]) if len(lv) else None; m=np.zeros(len(P),bool); Q=P.copy(); r_=.012 if ring else .018
    for i,p in enumerate(P):
        c,n,_,d=b.find_nearest(Vector(p),near)
        if c is None: continue
        c=np.array(c); e=9 if t is None else t.query(c)[0]
        if e<.0015: continue
        n=np.array(n); o_=skin[1][skin[0].query(c)[1]]
        if n@o_<0: n=-n
        s_=(p-c)@n
        # Under it means under it: a line outward from this point, and from a boot-lace's width
        # around it, must meet the outer piece. Being beside a belt is not being beneath it.
        u_=np.cross(o_,[0,1.,0]); u_=u_/(np.linalg.norm(u_)+1e-9) if np.linalg.norm(u_)>.2 else np.array([1.,0,0]); v_=np.cross(o_,u_)
        def over(w): return b.ray_cast(Vector(p+w-o_*.03),Vector(o_),near+.06)[0]
        h0=over(np.zeros(3))
        if ring:
            # Slide straight in beneath a belt or strap; never sideways onto its rim.
            if h0 is None: continue
            q_=np.array(h0)-o_*.004
            if (p-q_)@o_>0 and not solid: Q[i]=q_
        elif s_>-gap and not solid: Q[i]=c-n*gap*min(1,e/.01)
        if h0 is None: continue
        m[i]=(ring or e>edge) and all(over(w) is not None for w in (u_*r_,-u_*r_,v_*r_,-v_*r_))
    return m,Q
def decimate(P,F,ratio,uv=None,fu=None,hem=False):
    if ratio>=1: return P,F,(None if uv is None else (uv,fu))
    o=obj(P,F,'d')
    if hem:
        # Hems, cuffs and necklines keep every vertex: a collapsed edge reads as torn cloth.
        lv=loopverts(F)
        if len(lv):
            d=cKDTree(P[lv]).query(P)[0]; g=o.vertex_groups.new(name='soft'); n_=len(P); free=d>.012
            for i in np.where(free)[0]: g.add([int(i)],1.,'REPLACE')
            T0=tri(F); k=(~free)[T0].all(1).mean(); ratio=min(.95,max(ratio,k+ratio*(1-k)))
    if uv is not None:
        l=o.data.uv_layers.new(name='u'); k=0
        for pi,p in enumerate(o.data.polygons):
            for j,li in enumerate(p.loop_indices): l.data[li].uv=uv[fu[pi][j]]
    mod(o,'TRIANGULATE'); dm=mod(o,'DECIMATE',ratio=ratio,use_collapse_triangulate=True)
    if hem and o.vertex_groups: dm.vertex_group='soft'; dm.vertex_group_factor=1000.
    m=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); Q=np.empty(len(m.vertices)*3); m.vertices.foreach_get('co',Q); Q=Q.reshape(-1,3); T=np.array([list(p.vertices)[:3] for p in m.polygons]); U=None
    if uv is not None:
        l=m.uv_layers[0]; U=np.array([[l.data[i].uv[:] for i in list(p.loop_indices)[:3]] for p in m.polygons])
    bpy.data.objects.remove(o); return Q,T,U
def charts(P,T,Wt,H,Tl,name):
    "world-scale texture coordinates per corner, wrapped around the dominant limb"
    C=P[T].mean(1); lab=Wt[T].mean(1); grp={}; 
    trunk=[IDX[k] for k in('hips','spine','chest','upchest','neck','head','clavL','clavR')]; out=np.zeros((len(T),3,2)); ch=np.zeros(len(T),int)
    skirtish=name in('skirt','tails','mailskirt','apron','robe','cloak') or name.startswith('cord')
    G=[(0,trunk,.15)]+[(k+1,[IDX[a+s] for a in b],r) for k,(b,s,r) in enumerate([(('arm',),'L',.055),(('arm',),'R',.055),(('fore','twist','hand'),'L',.045),(('fore','twist','hand'),'R',.045),(('thigh',),'L',.08),(('thigh',),'R',.08),(('shin',),'L',.055),(('shin',),'R',.055),(('foot','toe'),'L',.05),(('foot','toe'),'R',.05)])]
    S_=np.stack([lab[:,g].sum(1) for _,g,_ in G],1); 
    if skirtish and name!='robe': S_[:,0]=9
    if name=='robe': S_[:,0]+=S_[:,5:].sum(1); 
    ch=S_.argmax(1)
    for k,(_,g,r) in enumerate(G):
        m=ch==k
        if not m.any(): continue
        if k==0 or k>=9: A=np.array([0,0,.0]); D=np.array([0,1.,0]) if k==0 else np.array([0,0,1.]); 
        else: A=H[g[0]]; D=Tl[g[0]]-A; D=D/np.linalg.norm(D)
        if k==0: X=np.array([1.,0,0]);Z=np.array([0,0,1.])
        elif k>=9: X=np.array([1.,0,0]);Z=np.array([0,1.,0]); A=H[g[0]]
        else: X=np.cross(D,[0,0,1.]);X/=np.linalg.norm(X);Z=np.cross(X,D)
        if skirtish and k==0: r=.24
        q=P[T[m]]-A; a=np.arctan2(q@X,q@Z); cc=C[m]-A; a0=np.arctan2(cc@X,cc@Z)[:,None]; a=a0+np.angle(np.exp(1j*(a-a0))); out[m]=np.stack([a*r+k*.37,q@D],-1)
    return out,ch
def boxmap(P,T):
    p=P[T]; n=np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0]); a=np.abs(n).argmax(1); I=np.array([[2,1],[0,2],[0,1]])[a]; return np.stack([np.take_along_axis(p[:,k],I,1) for k in range(3)],1),a
def srgb(c): return np.array([c>>16&255,c>>8&255,c&255])
def weld(*cols):
    "cols: list of per-corner arrays -> unique vertices and indices"
    K=np.concatenate([np.round(c.reshape(len(c),-1).astype(float)*s).astype(np.int64) for c,s in cols],1); _,i,inv=np.unique(K,axis=0,return_index=True,return_inverse=True); return i,inv.reshape(-1)
def topw(Wt):
    o=np.argsort(-Wt,1)[:,:4]; w=np.take_along_axis(Wt,o,1); w=w/w.sum(1,keepdims=True); q=np.floor(w*255).astype(int); q[:,0]+=255-q.sum(1); return o.astype(np.uint8),q.astype(np.uint8)
def ao(P,N,B,rays=26,far=.24):
    r=np.random.default_rng(1); d=r.normal(size=(rays*3,3)); d/=np.linalg.norm(d,axis=1,keepdims=True); out=np.ones(len(P))
    for i,(p,n) in enumerate(zip(P,N)):
        s=0;c=0;o=Vector(p+n*.004)
        for v in d[(i*7)%3::3]:
            k=v@n
            if k<0: v=v-2*k*n;k=-k
            h=B.ray_cast(o,Vector(v),far); c+=k; s+=k*(1 if h[0] is None else (h[3]/far)**.7)
        out[i]=s/max(c,1e-6)
    return out
BARE=('swimM','swimF','nightM','nightF','underM','underF','vestM','longsM','bathM','setF','topF','slipF','tankF')
RECT=[((.632,.175,1.0,.860),(0,0,560,1024)),((.352,.800,.772,1.0),(560,0,464,226)),((.10,.0,.66,.32),(560,226,464,222)),((.745,.85,.94,1.0),(560,448,176,140)),((0,.355,.16,.465),(736,448,150,104))]
FULL=False
def skinuv(uv,eye=False):
    if FULL:
        # Bare arms and legs need the whole skin, not just face and hands.
        x,y=uv[...,0],1-uv[...,1]
        return np.stack([.002+.110*x,.888+.110*y],-1) if eye else np.stack([np.clip(x,0,1),np.clip(y,0,1)*.88],-1)
    x,y=uv[...,0],1-uv[...,1]; cx,cy=x.mean(1),y.mean(1); o=np.zeros_like(uv)
    if eye:
        return np.stack([(560+232*x)/1024,(592+232*y)/1024],-1)
    best=np.zeros(len(uv),int)-1
    for k,((a,b,c,d),_) in enumerate(RECT):
        m=(cx>=a)&(cx<=c)&(cy>=b)&(cy<=d)&(best<0)
        if k==0: m&=~((cx<.665)&(cy>.8))
        best[m]=k
    best[best<0]=2
    for k,((a,b,c,d),(X,Yy,w,h)) in enumerate(RECT):
        m=best==k; o[m]=np.stack([(X+np.clip((x[m]-a)/(c-a),0,1)*w)/1024,(Yy+np.clip((y[m]-b)/(d-b),0,1)*h)/1024],-1)
    return o
def skinatlas(info):
    im=cv2.imread(TX+'skin_'+info['skin']+'.jpg'); im=cv2.resize(im,(2048,2048))
    if FULL:
        A=np.zeros((2048,2048,3),np.uint8); A[:]=im[300:340,700:740].mean((0,1)); A[:1802]=cv2.resize(im,(2048,1802),interpolation=cv2.INTER_AREA); e=cv2.imread(TX+'eyes_'+info['eyes']+'.png',1); A[1818:2044,4:230]=cv2.resize(e,(226,226),interpolation=cv2.INTER_AREA); return A
    A=np.zeros((1024,1024,3),np.uint8); A[:]=im[300:340,700:740].mean((0,1))
    for (a,b,c,d),(X,Y,w,h) in RECT: A[Y:Y+h,X:X+w]=cv2.resize(im[int(b*2048):int(d*2048),int(a*2048):int(c*2048)],(w,h),interpolation=cv2.INTER_AREA)
    e=cv2.imread(TX+'eyes_'+info['eyes']+'.png',1); A[592:824,560:792]=cv2.resize(e,(232,232),interpolation=cv2.INTER_AREA); return A
def hairatlas(info):
    A=np.zeros((1024,1024,4),np.uint8); A[...,:3]=128
    def put(f,x,y,w,h,g):
        i=cv2.imread(TX+f,-1); 
        if i.shape[2]==3: i=np.dstack([i,np.full(i.shape[:2],255,np.uint8)])
        a=i[...,3:]/255.; l=cv2.cvtColor(i[...,:3],cv2.COLOR_BGR2GRAY)[...,None].astype(float); mean=(l*a).sum()/a.sum(); l=np.clip(128+(l-mean)*g,10,250)
        # bleed colour under the transparent border
        b=cv2.blur((l*a).astype(np.float32),(25,25)).reshape(l.shape)/np.maximum(cv2.blur(a.astype(np.float32),(25,25)).reshape(l.shape),1e-3); l=l*a+(1-a)*np.where(b>1,b,128)
        A[y:y+h,x:x+w]=cv2.resize(np.dstack([l,l,l,a*255]).astype(np.uint8),(w,h),interpolation=cv2.INTER_AREA)
    if info['hair']:
        f='hair_'+info['hair']+'.png'; put(f,0,0,1024,768,1.25)
    put('eyebrows_eyebrow%s.png'%info.get('brow','001'),0,768,256,256,1); put('eyelashes_eyelashes01.png',256,768,256,256,.3); return A
class Bin:
    def __init__(s): s.b=[];s.n=0
    def add(s,a):
        a=np.ascontiguousarray(a); r=[s.n,int(a.size),a.dtype.str]; d=a.tobytes(); d+=b'\0'*(-len(d)%8); s.b.append(d); s.n+=len(d); return r
def relaxed(P,Wt,H):
    "arms lowered, for the distant model"
    M=np.tile(np.eye(4),(len(S),1,1))
    for s,g in(('L',1),('R',-1)):
        k=IDX['arm'+s]; a=-g*np.radians(44); c,sn=np.cos(a),np.sin(a); Rz=np.array([[c,-sn,0],[sn,c,0],[0,0,1]]); m=np.eye(4); m[:3,:3]=Rz; m[:3,3]=H[k]-Rz@H[k]
        for i in range(len(S)):
            j=i
            while j>=0 and j!=k: j=PAR[j]
            if j==k: M[i]=m
    Q=np.concatenate([P,np.ones((len(P),1))],1); return np.einsum('vb,bij,vj->vi',Wt,M,Q)[:,:3]
def build(name,Bn,budget,hero=False):
    global FULL; FULL=name=='gown' or name in BARE
    t0=time.time(); reset(); d=pickle.load(open(f'c_{name}.pkl','rb')); V=d['V'];H=d['H'];info=d['info'];pcs=d['pieces']; k_=1.78/1.67 if hero else 1.0
    for p in pcs:
        if p['name'] in('robe','skirt','cloak'): lo=.022; q=p['P'][:,1]; p['P'][:,1]=np.where(q<.10,lo+(np.clip(q,-.06,.10)+.06)/.16*(.10-lo),q)
    for p in pcs:
        # Closed pieces (piping, plates, belts) must face outward or they light as black lines.
        F0=p['F']
        if not len(loopverts(F0)):
            T0=tri(F0); a,b,c=p['P'][T0[:,0]],p['P'][T0[:,1]],p['P'][T0[:,2]]
            if (np.cross(a-p['P'].mean(0),b-p['P'].mean(0))*(c-p['P'].mean(0))).sum()<0:
                t3=F0[:,2]==F0[:,3]; G=F0[:,[0,3,2,1]].copy(); G[t3]=F0[t3][:,[0,2,1,1]]; p['F']=G
    sk0=(cKDTree(V[:13380].copy()),vnorm(V,FV[(FV<13380).all(1)])[:13380])
    for p in pcs:
        # A thin double shell folds through itself at the waist. Keep its outer face and iron that.
        if p['name'] not in('cuirass','jerkin','bodice','waistcoat','coat'): continue
        F0=p['F']; C0=p['P'][F0].mean(1); fn=np.cross(p['P'][F0[:,1]]-p['P'][F0[:,0]],p['P'][F0[:,2]]-p['P'][F0[:,0]]); fn/=np.linalg.norm(fn,axis=1,keepdims=True)+1e-12
        o0=sk0[1][sk0[0].query(C0)[1]]; F1=F0[(fn*o0).sum(1)>.15]
        # largest connected sheets only
        lab=np.arange(len(p['P']))
        while True:
            m0=lab[F1].min(1); l2=lab.copy()
            for k in range(4): np.minimum.at(l2,F1[:,k],m0)
            if (l2==lab).all(): break
            lab=l2
        ids,ct=np.unique(lab[F1[:,0]],return_counts=True); F1=F1[np.isin(lab[F1[:,0]],ids[ct>.12*ct.max()])]
        P1=smooth(p['P'],F1,7,.5)
        for q in pcs:
            if q['name']=='shirt' or q['name']=='skirt': P1=pushout(P1,F1,q['P'],q['F'],.007)
        p['shell']=(p['P'],p['F']); p['P']=smooth(P1,F1,3,.4); p['F']=F1; print(' ',p['name'],len(F0),'->',len(F1))
    by0={}
    for p in pcs: by0.setdefault(p['name'],[]).append(p)
    for p in pcs:
        # Collars crumple where the cloth solver folds them on the shoulders: iron them, then lay them on.
        under={'cowl':['shirt','jerkin'],'kerchief':['shirt','waistcoat','jerkin','coat'],'collar':['robe'],'aventail':['cuirass','shirt'],'tails':['skirt']}.get(p['name'])
        if not under: continue
        n_=2 if p['name']=='tails' else 16
        for k in range(3):
            p['P']=smooth(p['P'],p['F'],n_ if k==0 else 3,.5)
            for u in under:
                for q in by0.get(u,[]): p['P']=pushout(p['P'],p['F'],*q.get('shell',(q['P'],q['F'])),.012 if p['name']=='tails' else .009)
    # body
    T4=FV; keep=np.isin(DOM,['head','neck','jaw','eyeL','eyeR','handL','handR'])|np.array([x[0]=='f' and x[1].isdigit() for x in DOM]); neckline=.15 if name in('lady','maid') else .10
    keep|=(V[:,1]>H[IDX['neck']][1]-neckline)&np.isin(DOM,['upchest','clavL','clavR','armL','armR','chest']); 
    for s in 'LR':
        a=((V-H[IDX['fore'+s]])@(H[IDX['hand'+s]]-H[IDX['fore'+s]]))/np.sum((H[IDX['hand'+s]]-H[IDX['fore'+s]])**2); keep|=np.isin(DOM,['twist'+s,'fore'+s])&(a>(.5 if name in('maid','hanF','hanM') else .74))
    if name in BARE: keep[:]=True
    if name=='gown': keep|=np.isin(DOM,['armL','armR','foreL','foreR','twistL','twistR','clavL','clavR','upchest'])
    keep[13380:]=False; hide=np.zeros(len(V),bool); byname={}; skin=(cKDTree(V[:13380].copy()),vnorm(V,FV[(FV<13380).all(1)])[:13380])
    for p in pcs: byname.setdefault(p['name'],[]).append(p)
    kill={}
    if name in BARE: COVER.update(drawers=['BODY'],shirt=['BODY','drawers'],skirt=['BODY','shirt','drawers'],trunks=['BODY'],top=['BODY'],waistband=['BODY'])
    if name=='vestM': COVER.update(shirt=['BODY','trunks','waistband'])
    if name=='slipF': COVER.update(shirt=['BODY','skirt'],skirt=['BODY'])
    for on,un in COVER.items():
        for op in byname.get(on,[]):
            for u in un:
                near=.06 if on in('skirt','robe','tails') and u in('trousers','bootL','bootR','soleL','soleR','mailskirt','skirt') else .026
                if u=='BODY':
                    ix=np.where(keep&~hide)[0]; m,Q=covered(V[ix],op,.03,skin=skin); 
                    if on in('helm','hat'): up_=V[ix][:,1]>H[IDX['eyeL']][1]+.032; Q=np.where(up_[:,None],Q,V[ix]); m&=up_
                    if on[:-1] in('bracer','vambrace'):
                        sd=on[-1]; h0,h1=H[IDX['fore'+sd]],H[IDX['hand'+sd]]; al=((V[ix]-h0)@(h1-h0))/((h1-h0)@(h1-h0)); m&=al<.74; Q=np.where((al<.80)[:,None],Q,V[ix])
                    V[ix]=Q
                    hide[ix[m]]=True
                else:
                    for up in byname.get(u,[]):
                        if not len(loopverts(up['F'])) or 'shell' in up and on!='coat': continue  # plates and trims stay whole
                        m,Q=covered(up['P'],op,near,skin=skin,solid=not len(loopverts(up['F']))); up['P']=Q; kill[id(up)]=kill.get(id(up),np.zeros(len(up['P']),bool))|m
    ok=(FV<13380).all(1)&keep[FV].any(1)&~hide[FV].all(1); F=FV[ok];Fu=FU[ok]; f,u=tris(F,Fu)
    hands=np.array([x.startswith('hand') or (x[0]=='f' and x[1].isdigit()) for x in DOM]); eyes=proxy('proxies/eyes_'+('high' if hero else 'low')+'-poly.pack',V*10)
    parts=[]
    for sel,ratio in((hands[f].any(1),1 if hero else .42),(~hands[f].any(1),1 if hero else .62)):
        P0,ff,ui=compact(V,f[sel]); Q,T_,U_=decimate(P0,ff if ff.shape[1]==4 else np.concatenate([ff,ff[:,2:]],1),ratio,UV,u[sel])
        if ratio>=1: T_=ff;U_=UV[u[sel]]
        n0=vnorm(V,FV[(FV<13380).all(1)]); tr=cKDTree(P0); _,i=tr.query(Q); src=ui[i]; parts.append((Q,T_,n0[src],W[src],skinuv(U_),src))
    n0=None; ef,eu=tris(eyes['faces'],eyes['fuv']); eP=eyes['P']*.1; ew=np.zeros((len(eP),len(S))); L=eP[:,0]>0; ew[L,IDX['eyeL']]=1; ew[~L,IDX['eyeR']]=1
    parts.append((eP,ef,vnorm(eP,np.concatenate([ef,ef[:,2:]],1)),ew,skinuv(eyes['uv'][eu],True),None))
    bl=np.zeros_like(V); 
    for s in('left','right'): i_,dl=target(f'expression/units/caucasian/eye-{s}-closure'); bl[i_]+=dl*.1
    mo=np.zeros_like(V); i_,dl=target('expression/units/caucasian/mouth-open'); mo[i_]+=dl*.1
    # clothing: cull, decimate, unwrap
    tot=0; cl=[]
    for p in pcs:
        F_=p['F']; 
        if id(p) in kill: F_=F_[~kill[id(p)][F_].all(1)]
        if not len(F_): continue
        P1,F1,ui=compact(p['P'],F_); N1=vnorm(p['P'],p['F'])[ui]; p.update(cP=P1,cF=F1,cN=N1,cW=p['W'][ui],cU=ui); tot+=len(tri(F1)); cl.append(p)
    allP=[p['cP'] for p in cl]+[V[:13380]]; off=np.cumsum([0]+[len(a) for a in allP]); allF=[tuple(int(x)+off[i] for x in dict.fromkeys(q)) for i,p in enumerate(cl) for q in p['cF'].tolist()]+[tuple(int(x)+off[-2] for x in dict.fromkeys(q)) for q in F.tolist()]
    B=BVHTree.FromPolygons([Vector(p) for p in np.concatenate(allP)],allF); big=[p for p in cl if len(tri(p['cF']))>700]; small=tot-sum(len(tri(p['cF'])) for p in big); rat=max(.06,min(1,(budget-small)/(tot-small)))
    CP=[];CN=[];CW=[];CU=[];CC=[];CX=[];far=[]
    for p in cl:
        r=rat if any(p is q for q in big) else 1
        if r<1 and p['name'] in SOLID: r=1 if p['name'][:-1] in('greave','vambrace') else max(r,.72)
        tP,tT,_=decimate(p['cP'],p['cF'],r,hem=True); 
        if r>=1: tT=tri(p['cF'])
        _,i=cKDTree(p['cP']).query(tP); N_=p['cN'][i];W_=p['cW'][i]; 
        # keep collapsed facets facing with the smooth normals
        if p['name'][:-1] in('bracer','strap','vambrace','cuffc','braid','cuff') :
            sd=p['name'][-1]; W_=W_.copy(); k=[IDX['hand'+sd]]+[IDX[f'f{a}{b}{sd}'] for a in range(1,6) for b in range(1,4)]
            if 'fore'+sd in NAMES: W_[:,IDX['twist'+sd]]+=W_[:,k].sum(1); W_[:,k]=0
        cape='cape' in p; rigid=p['name'] in('buckle','pouch','flap','stud','button','clasp','gem','pendant','nasal','hatband') 
        if cape: q=p['cape'][p['cU']][i]; uv=np.stack([.004+.492*q[:,0],.996-.492*q[:,1]],1)[tT]; ch=np.zeros(len(tT),int)
        elif rigid: uv,ch=boxmap(tP,tT)
        else: uv,ch=charts(tP,tT,W_,H,d['T'],p['name'])
        tint=1 if p['name'] in info['tint'] else 0; c=srgb(p['color']); n=len(tT)*3; g=tT.reshape(-1)
        CP.append(tP[g]);CN.append(N_[g]);CW.append(W_[g]);CU.append(uv.reshape(-1,2));CC.append(np.tile(c,(n,1))); sw=p['sway'][p['cU']][i][g] if cape else np.clip((H[0,1]-.05-tP[g][:,1])/.8,0,1)*(p['name'] in('skirt','tails','apron','robe'))*.5
        CX.append(np.stack([np.full(n,8 if cape else p['layer']),np.full(n,tint*255),np.full(n,p['metal']*255),np.floor(np.clip(sw,0,1)*127)*2+(p['name'] in('tails','apron'))*(sw>0)],1))  # odd sway marks an outer layer; far.append((tP,tT,W_,c,tint))
    P_=np.concatenate(CP);N_=np.concatenate(CN);W_=np.concatenate(CW);U_=np.concatenate(CU);C_=np.concatenate(CC);X_=np.concatenate(CX)
    i,inv=weld((P_,2e4),(U_,2e3),(N_,30),(C_,1),(X_,1)); bi,bw=topw(W_[i]); A_=ao(P_[i],N_[i],B); A_=np.maximum(A_,.5*(name in BARE))
    J=dict(name=name,hair=info['haircol'],stubble=info.get('stubble',0),scale=k_)
    def mesh(P,N,uv,bi,bw,inv,extra,us):
        q=np.round(P/2.2*32767); assert np.abs(q).max()<32767
        o=dict(pos=Bn.add(np.concatenate([q,np.zeros((len(P),1))],1).astype('<i2')),nor=Bn.add(np.round(np.concatenate([N,np.zeros((len(P),1))],1)*127).astype('i1')),uv=Bn.add(np.round(np.clip(uv*us,-32767,32767)).astype('<i2')),bi=Bn.add(bi),bw=Bn.add(bw),ix=Bn.add(inv.astype('<u2' if len(P)<65536 else '<u4')))
        for k,v in extra.items(): o[k]=Bn.add(v)
        return o
    J['cloth']=mesh(P_[i],N_[i],U_[i],bi,bw,inv,dict(col=np.concatenate([C_[i],A_[:,None]*255],1).round().astype('u1'),aux=X_[i].round().astype('u1')),8000)
    # skin
    P_=[];N_=[];W_=[];U_=[];M_=[]
    for Q,T_,n,w,uv,src in parts:
        g=T_.reshape(-1); P_.append(Q[g]);N_.append(n[g]);W_.append(w[g]);U_.append(uv.reshape(-1,2))
        if src is None: M_.append(np.tile([0,0,0,2.],(len(g),1)))
        else:
            a,b=bl[src][g],mo[src][g]; mm=np.linalg.norm(b,axis=1)>np.linalg.norm(a,axis=1); M_.append(np.concatenate([np.where(mm[:,None],b,a),mm[:,None]],1))
    P_,N_,W_,U_,M_=[np.concatenate(a) for a in(P_,N_,W_,U_,M_)]; i,inv=weld((P_,4e4),(U_,4e3),(N_,30)); bi,bw=topw(W_[i]); A_=ao(P_[i],N_[i],B,20,.12); ml=float(np.abs(M_[:,:3]).max()); mq=np.concatenate([M_[i][:,:3]/ml*127,M_[i][:,3:]*50],1)
    J['skin']=mesh(P_[i],N_[i],U_[i],bi,bw,inv,dict(mor=np.round(mq).astype('i1'),ao=np.round(np.clip(np.stack([A_]*4,1),0,1)*255).astype('u1')),32767); J['mscale']=ml
    sktri=len(inv)//3; 
    # hair, brows and lashes
    hs=[]; 
    if info['hair']: hs.append(('proxies/hair_'+info['hair']+'.pack',(0,0,1,.75),0))
    hs+=[('proxies/eyebrows_eyebrow%s.pack'%info.get('brow','001'),(0,.75,.25,.25),1),('proxies/eyelashes_eyelashes01.pack',(.25,.75,.25,.25),2)]; P_=[];N_=[];W_=[];U_=[];G_=[]
    for fl,(x,y,w,h),kd in hs:
        q=proxy(fl,V*10); f_,u_=tris(q['faces'],q['fuv']); hp=q['P']*.1; n=vnorm(hp,np.concatenate([f_,f_[:,2:]],1)); c=H[IDX['head']]+[0,.07,.02]; o=hp-c; o/=np.linalg.norm(o,axis=1,keepdims=True); n=np.where((n*o).sum(1,keepdims=True)<0,-n,n); n=n*.45+o*.55; n/=np.linalg.norm(n,axis=1,keepdims=True)
        ww=np.zeros((len(hp),len(S))); ww[:,IDX['head']]=1
        if kd==0:
            dn=np.clip((H[IDX['head']][1]-.02-hp[:,1])/.16,0,1); ww[:,IDX['head']]=1-dn*.75; ww[:,IDX['neck']]=dn*.35; ww[:,IDX['upchest']]=dn*.4
        g=f_.reshape(-1); uu=q['uv'][u_].reshape(-1,2); mz=np.zeros((len(hp),4)); 
        if kd==2: mz[:,:3]=(bl[q['refs']]*q['w'][:,:,None]).sum(1); 
        P_.append(hp[g]);N_.append(n[g]);W_.append(ww[g]);U_.append(np.stack([x+np.clip(uu[:,0],0,1)*w,y+(1-np.clip(uu[:,1],0,1))*h],1)); G_.append(np.concatenate([mz[g][:,:3],np.full((len(g),1),kd)],1))
        if kd==0: far.append((hp,f_,ww,srgb(info['haircol']),0))
    P_,N_,W_,U_,G_=[np.concatenate(a) for a in(P_,N_,W_,U_,G_)]; i,inv=weld((P_,4e4),(U_,4e3),(N_,30)); bi,bw=topw(W_[i]); mq=np.concatenate([np.clip(G_[i][:,:3]/ml,-1,1)*127,G_[i][:,3:]*50],1); J['hairm']=mesh(P_[i],N_[i],U_[i],bi,bw,inv,dict(mor=np.round(mq).astype('i1')),32767)
    J['H']=[round(float(v),5) for v in H.reshape(-1)]
    # distant model: everything merged, arms lowered, vertex colours
    sk=skinatlas(info); sc=np.array([np.median(sk[700:760,100:200].reshape(-1,3),0)[::-1]])[0]; fp=[];ft=[];fw=[];fc=[];o=0
    face=skinatlas(info); 
    for Q,T_,n,w,uv,src in parts[:2]: fp.append(Q);ft.append(T_+o);fw.append(w);fc.append(np.tile(np.append(np.median(face[300:700,250:420].reshape(-1,3),0)[::-1],0),(len(Q),1)));o+=len(Q)
    for tP,tT,w,c,ti in far: fp.append(tP);ft.append(tT+o);fw.append(w);fc.append(np.tile(np.append(c,ti),(len(tP),1)));o+=len(tP)
    fp,ft,fw,fc=[np.concatenate(a) for a in(fp,ft,fw,fc)]; rp=relaxed(fp,fw,H); Q,T_,_=decimate(rp,np.concatenate([ft,ft[:,2:]],1),min(1,1500/len(ft))); _,i=cKDTree(rp).query(Q); 
    J['far']=dict(pos=Bn.add(np.round(Q/2.2*32767).astype('<i2')),col=Bn.add(fc[i].astype('u1')),ix=Bn.add(T_.astype('<u2')))
    cv2.imwrite(f'o_{name}_skin.webp',sk,[cv2.IMWRITE_WEBP_QUALITY,88]); cv2.imwrite(f'o_{name}_hair.webp',hairatlas(info),[cv2.IMWRITE_WEBP_QUALITY,82])
    print(name,'cloth',tot,'->',len(J and CP and np.concatenate(CP))//3,'skin',sktri,'hair',len(inv)//3,'far',len(T_),round(time.time()-t0),'s',flush=True); return J
if __name__=='__main__':
    B=Bin(); out=[]
    for n in sys.argv[2:]: out.append(build(n,B,26000 if n=='ranger' else 19000,n=='ranger'))
    pickle.dump((out,B.b),open(sys.argv[1],'wb'))
