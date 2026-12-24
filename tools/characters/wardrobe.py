from tailor import *
WOOL,LINEN,LEATHER,MAIL,STEEL,VELVET,BRASS,FUR=range(8)
def sm(a,b,x): 
    t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def isin(d,*n): return np.isin(d,n)
SIDES=lambda *n:[a+s for a in n for s in 'LR']
def allcol(f,extra=()): return f.col+[(p['P'],p['F']) for p in f.pieces if p['name'] in extra]
def trousers(f,color,layer=WOOL,loose=.012,low=.06,shr=-.07,tuck=.36):
    top=f.j('spine')[1]+.045
    P,F,N,w=f.select(lambda P,d:(P[:,1]<top)&(P[:,1]>low)&~isin(d,*SIDES('arm','fore','twist','hand','clav')))
    N=vnorm(P,F); P=P+N*(.004+(.003+loose)*sm(tuck,tuck+.12,P[:,1]))[:,None]
    P,F=subdiv(P,F); W=f.weights(P); pin=np.maximum(sm(top-.05,top-.02,P[:,1]),sm(tuck+.05,tuck-.02,P[:,1]))
    Q=drape(P,F,f.col,pin,40,shr,bend=.8,mass=.4); f.add('trousers',Q,F,W,layer,color)
def shirt(f,color,layer=LINEN,loose=.014,hem=None,cuff=.93,neck=None,shr=-.1,name='shirt',sleeve=True,frames=45,brac=0):
    hem=hem or f.j('hips')[1]-.02; neck=neck or f.j('neck')[1]-.005
    def sel(P,d):
        m=(P[:,1]>hem)&isin(d,'hips','spine','chest','upchest','neck',*SIDES('clav','arm','thigh'))&((P[:,1]<neck)|(np.abs(P[:,0])>.10))
        if sleeve:
            for s in 'LR': m|=isin(d,'fore'+s,'twist'+s,'hand'+s)&(f.along('fore'+s,P)<cuff)
        else:
            for s in 'LR': m&=~(isin(d,'arm'+s)&(f.along('arm'+s,P)>.22))
        return m
    P,F,N,w=f.select(sel); N=vnorm(P,F); P=P+N*(.008+loose)
    P,F=subdiv(P,F); W=f.weights(P)
    pin=np.maximum(sm(neck-.05,neck-.02,P[:,1]),sm(hem+.075,hem+.05,P[:,1])); P=P-vnorm(P,F)*(sm(hem+.09,hem+.05,P[:,1])*loose*.9)[:,None]
    if sleeve:
        for s in 'LR':
            a=f.along('fore'+s,P); arm=W[:,[IDX['fore'+s],IDX['twist'+s],IDX['hand'+s]]].sum(1)>.5
            pin=np.maximum(pin,np.where(arm,sm(cuff-.12,cuff-.04,a),0))
            
            if brac: 
                pin=np.maximum(pin,np.where(arm,sm(.28,.40,a),0)); P=P-vnorm(P,F)*np.where(arm,sm(.24,.42,a)*loose*.95,0)[:,None]
            else: P=P+vnorm(P,F)*np.where(arm,np.exp(-((a-(cuff-.2))/.16)**2)*.010,0)[:,None]
    Q=drape(P,F,f.col,pin,frames,shr,bend=.7,mass=.3); f.add(name,Q,F,W,layer,color)
def skirt(f,color,waist,hem,flare=.12,layer=WOOL,pleat=0,npl=14,n=96,rows=26,shr=-.02,name='skirt',split=None,base=.014,frames=55,col=('trousers',),mass=.35,hipkeep=.25,back=0,bend=.5):
    ys=np.linspace(waist,hem,rows); L=waist-hem
    def rad(y,t):
        u=(waist-y)/L; r=base+flare*u**.9*(1+back*max(0,-np.cos(t))); return r+pleat*(.25+.75*u)*np.cos(npl*t+1.3*np.sin(3*t))
    arc=(0,2*np.pi); closed=True
    if split: arc=(split,2*np.pi-split); closed=False
    P,F=f.tube(ys,rad,n,arc,closed); pin=sm(waist-.04,waist-.01,P[:,1])
    W=f.skirtW(P,waist,f.j('shinL')[1],hipkeep)
    Q=drape(P,F,allcol(f,col),pin,frames,shr,bend=bend,mass=mass); f.add(name,Q,F,W,layer,color)
def boots(f,color,top=.40,cuffc=None,layer=LEATHER,sole=0x1c1512):
    for s in 'LR':
        P,F,N,w=f.select(lambda P,d:isin(d,'shin'+s,'foot'+s,'toe'+s)&(P[:,1]<top+.03))
        # vamp: smooth the toes into a single last, flatten below into a welt and sole
        N=vnorm(P,F); toe=f.j('toe'+s); 
        keep=P[:,1]>.2; P0=P.copy(); P=smooth(P,F,22,.5,keep)
        P=P+vnorm(P,F)*(.012+.004*sm(.12,.04,P[:,1])+.006*sm(.2,top,P[:,1]))[:,None]
        for _ in range(3): P=pushout(P,F,f.V[:13380],f.bodyF,.009); P=smooth(P,F,2,.5)
        P[:,1]=np.maximum(P[:,1],.006)
        P,F=subdiv(P,F); W=f.weights(P)
        c=f.j('foot'+s); a=np.arctan2(P[:,0]-c[0],P[:,2]-c[2])
        wr=.0035*np.sin(P[:,1]*150+1.7*np.sin(a*2))*np.exp(-((P[:,1]-.135)/.045)**2)+.002*np.sin(P[:,1]*70+a*2)*sm(.12,.2,P[:,1])
        P=P+vnorm(P,F)*wr[:,None]; P[P[:,1]>top,1]=top+(P[P[:,1]>top,1]-top)*.1
        f.add('boot'+s,P,F,W,layer,color)
        # sole outline
        q=P[P[:,1]<.05]; cen=q[:,[0,2]].mean(0); th=np.linspace(0,2*np.pi,44,endpoint=False); v=q[:,[0,2]]-cen
        ang=np.arctan2(v[:,0],v[:,1]); r=np.hypot(v[:,0],v[:,1]); R=np.array([r[np.abs(np.angle(np.exp(1j*(ang-t))))<.12].max(initial=.03) for t in th])
        for _ in range(3): R=(np.roll(R,1)+R*2+np.roll(R,-1))/4
        ring=lambda y,o:np.stack([cen[0]+(R+o)*np.sin(th),np.full(44,y),cen[1]+(R+o)*np.cos(th)],1)
        heel=lambda y:np.where(cen[1]+R*np.cos(th)<c[2]+.03,0,.008)
        A=[ring(.026,.001),ring(.024,.006),ring(.012,.006),ring(0,.003)]; A[3][:,1]=heel(0); A.append(np.tile([[cen[0],.006,cen[1]]],(44,1)))
        SP=np.concatenate(A); SF=np.array([[i*44+j,(i+1)*44+j,(i+1)*44+(j+1)%44,i*44+(j+1)%44] for i in range(4) for j in range(44)])
        f.add('sole'+s,SP,SF,f.weights(SP),LEATHER,sole)
        if cuffc is not None: band(f,'shin'+s,None,cuffc,top-.06,top+.006,.006,name='cuff'+s,ref=['boot'+s],layer=LEATHER,flare=.006)
def band(f,bone,_,color,y0,y1,off,name='band',layer=LEATHER,flare=0,n=40,rows=5,metal=0,tilt=None,ref=None,bulge=0,bw=None):
    "strap around a limb or torso following the body profile, y or along-bone coordinates"
    B=[p for p in f.pieces if p['name'] in (ref or [])]; src=np.concatenate([p['P'] for p in B]) if B else None
    if src is None:
        m=f.tW[:,IDX[bone]]>.25; src=f.tP[m]
    if bone in('hips','spine','chest'): A,Dv=np.array([0,0,0.]),np.array([0,1.,0]); src=src[np.abs(src[:,0])<.24]
    elif bone.startswith('shin'): A,Dv=np.array([0,0,0.]),np.array([0,1.,0]); s=np.sign(f.H[IDX[bone]][0]); src=src[src[:,0]*s>0]
    else:
        A=f.H[IDX[bone]]; Dv=f.T[IDX[bone]]-A; Lb=np.linalg.norm(Dv); Dv/=Lb; y0*=Lb; y1*=Lb
    
    if bone[:-1] in('fore','arm'): e=(src-A)-np.outer((src-A)@Dv,Dv); src=src[np.linalg.norm(e,axis=1)<.13]
    X=np.cross(Dv,[0,0,1.]); X/=np.linalg.norm(X); Z=np.cross(X,Dv); h=(src-A)@Dv; x=(src-A)@X; z=(src-A)@Z
    th=np.linspace(0,2*np.pi,n,endpoint=False); P=[]
    for k in range(rows):
        u=k/(rows-1); y=y0+(y1-y0)*u; tol=max(.02,abs(y1-y0)/3); q=np.abs(h-y)<tol
        while q.sum()<12: tol*=1.4; q=np.abs(h-y)<tol
        
        cx,cz=(x[q].max()+x[q].min())/2,(z[q].max()+z[q].min())/2; vx,vz=x[q]-cx,z[q]-cz; an=np.arctan2(vx,vz); r=np.hypot(vx,vz)
        Rr=np.array([np.percentile(r[np.abs(np.angle(np.exp(1j*(an-t))))<.3],85) if (np.abs(np.angle(np.exp(1j*(an-t))))<.3).any() else r.mean() for t in th])
        for _ in range(5): Rr=(np.roll(Rr,1)+Rr*2+np.roll(Rr,-1))/4
        Rr=Rr+off+flare*u+bulge*np.sin(np.pi*u); P.append(A+Dv*y+np.outer(cx+Rr*np.sin(th),X)+np.outer(cz+Rr*np.cos(th),Z)+(np.outer(np.cos(th)*tilt,[0,1,0]) if tilt else 0))
    P=np.concatenate(P); F=np.array([[i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j] for i in range(rows-1) for j in range(n)])
    if (np.cross(P[F[0,1]]-P[F[0,0]],P[F[0,3]]-P[F[0,0]])@(P[F[0,0]]-P.mean(0)))<0: F=F[:,::-1]
    P,F=solid(P,F,.005,.0015); 
    if bw is None: W=f.weights(P)
    else: W=np.zeros((len(P),len(S))); W[:,IDX[bw]]=1
    f.add(name,P,F,W,layer,color,metal); return P,F
def block(f,name,c,size,color,layer,metal=0,bone='hips',rot=0,bevel=.006,seg=3,W=None):
    bm_=bmesh.new(); bmesh.ops.create_cube(bm_,size=1); m=bpy.data.meshes.new('b'); bm_.to_mesh(m); o=bpy.data.objects.new('b',m); bpy.context.collection.objects.link(o)
    for v in m.vertices: v.co=[v.co[i]*size[i] for i in range(3)]
    mod(o,'BEVEL',width=bevel,segments=seg); P,F=baked(o); a=rot; P=P@np.array([[np.cos(a),0,-np.sin(a)],[0,1,0],[np.sin(a),0,np.cos(a)]])+c
    if W is None: W=np.zeros((len(P),len(S))); W[:,IDX[bone]]=1
    else: W=f.weights(P)
    f.add(name,P,F,W,layer,color,metal)
def knob(f,name,c,r,color,layer=BRASS,metal=1,bone='upchest',scale=(1,1,.5),W=None):
    bm_=bmesh.new(); bmesh.ops.create_uvsphere(bm_,u_segments=12,v_segments=8,radius=1); m=bpy.data.meshes.new('b'); bm_.to_mesh(m); o=bpy.data.objects.new('b',m); bpy.context.collection.objects.link(o); P,F=baked(o); P=P*r*np.array(scale)+c
    w=np.zeros((len(P),len(S))); w[:,IDX[bone]]=1; 
    if W is not None: w[:]=W
    f.add(name,P,F,w,layer,color,metal)
def shellplate(f,name,sel,off,color,layer,metal=0,thick=.006,smo=14,sub=1,bevel=.0015,edge=None,ref=None,post=None):
    P,F,N,w=f.select(sel); bd=np.zeros(len(P),bool)
    for L in loops(F): bd[L]=True
    P=smooth(P,F,smo,.5,bd); P=smooth(P,F,5,.5); P=P+vnorm(P,F)*off; P=smooth(P,F,2,.4,bd); 
    if sub: P,F=subdiv(P,F,sub)
    cols=[c for c in f.pieces if c['name'] in (ref or [])]
    for it in range(4):
        for c in cols: P=pushout(P,F,c['P'],c['F'],.013)
        P=smooth(P,F,5-it,.5)
    for c in cols: P=pushout(P,F,c['P'],c['F'],.009)
    if post: P=post(P)
    W=f.weights(P); 
    if edge is not None: piping(f,name+'_edge',P,F,W,edge,.0045,metal)
    Q,G=solid(P,F,thick,bevel); f.add(name,Q,G,f.weights(Q),layer,color,metal)
def loops(F):
    E={}
    for q in F:
        q=list(dict.fromkeys(q))
        for a,b in zip(q,q[1:]+q[:1]): E[(a,b)]=1
    nxt={a:b for (a,b) in E if (b,a) not in E}; out=[]
    while nxt:
        a=next(iter(nxt)); L=[a]
        while a in nxt:
            a=nxt.pop(a)
            if a==L[0]: break
            L.append(a)
        if len(L)>5: out.append(L)
    return out
def piping(f,name,P,F,W,color,r=.004,metal=1,layer=None,minlen=.1):
    for li,L in enumerate(loops(F)):
        C=P[L]; 
        for _ in range(4): C=(np.roll(C,1,0)+2*C+np.roll(C,-1,0))/4
        if np.linalg.norm(np.diff(C,axis=0),axis=1).sum()<minlen: continue
        n=len(C); t=np.roll(C,-1,0)-np.roll(C,1,0); t/=np.linalg.norm(t,axis=1,keepdims=True)+1e-9
        a=np.cross(t,[.13,.97,.2]); a/=np.linalg.norm(a,axis=1,keepdims=True)+1e-9; b=np.cross(t,a); K=6
        R=np.concatenate([C+r*(np.cos(k*2*np.pi/K)*a+np.sin(k*2*np.pi/K)*b) for k in range(K)])
        G=np.array([[k*n+i,k*n+(i+1)%n,((k+1)%K)*n+(i+1)%n,((k+1)%K)*n+i] for k in range(K) for i in range(n)])
        f.add(name,R,G,np.concatenate([W[L]]*K),layer if layer is not None else (BRASS if metal else LEATHER),color,metal)
def coarse(f,off=.03,low=None):
    P,F,N,w=f.select(lambda P,d:isin(d,'hips','spine','chest','upchest',*SIDES('clav','arm','fore','twist','thigh','shin'))&(P[:,1]>(low or .2))); P=smooth(P,F,5,.5); return P+vnorm(P,F)*off,F
def cowl(f,color,layer=WOOL,r=.23,name='cowl',refs=(),hood=False,neckr=.075,frames=60):
    c=f.j('neck'); n=80; rows=16; top=c[1]-.012; P=[]
    for i in range(rows):
        u=i/(rows-1); th=np.linspace(0,2*np.pi,n,endpoint=False); q=neckr+(r-neckr)*u
        P.append(np.stack([q*np.sin(th)*1.12,np.full(n,top+.03-.03*u)+.010*np.sin(u*9)*(1-u),c[2]-.005+q*np.cos(th)],1))
    P=np.concatenate(P); F=np.array([[i*n+j,(i+1)*n+j,(i+1)*n+(j+1)%n,i*n+(j+1)%n] for i in range(rows-1) for j in range(n)])
    pin=np.zeros(len(P)); pin[:n]=1
    Q=drape(P,F,f.col+[coarse(f,.034,.9)],pin,frames,-.05,bend=.5,mass=.45,thick=.004); W=f.weights(Q); f.add(name,Q,F,W,layer,color)
def cloak(f,color,length,refs,layer=VELVET,name='cloak',width=2.35,flare=.32,frames=80,pl=.022):
    c=f.j('upchest'); y0=f.j('neck')[1]-.03; n=72; rows=44; hem=y0-length; P=[];uv=[]
    for i in range(rows):
        u=i/(rows-1); a=np.linspace(-width/2,width/2,n)*(1-.12*u); r=.175+.05*sm(0,.12,u)+flare*u; y=y0+.02-length*u
        rr=r+pl*sm(.02,.4,u)*np.cos(a*13)
        P.append(np.stack([rr*np.sin(a)*1.25,np.full(n,y),c[2]+.0-rr*np.cos(a)*1.0],1)); uv.append(np.stack([np.linspace(0,1,n),np.full(n,u)],1))
    P=np.concatenate(P); F=np.array([[i*n+j,i*n+j+1,(i+1)*n+j+1,(i+1)*n+j] for i in range(rows-1) for j in range(n-1)])
    pin=np.zeros(len(P)); pin[:n]=1
    Q=drape(P,F,[coarse(f,.045)]+allcol(f,refs)[1:],pin,frames,-.03,bend=.9,mass=.5,thick=.006,air=2.5)
    drop=np.repeat(np.arange(rows)/(rows-1),n); W=f.weights(Q); g=sm(.02,.2,drop)[:,None]; c_=np.zeros(len(S)); c_[IDX['chest']]=.45; c_[IDX['upchest']]=.55; W=W*(1-g)+c_*g
    f.add(name,Q,F,W,layer,color,sway=drop); f.pieces[-1]['cape']=np.concatenate(uv)
    # rolled edge
    o=Q
def showpieces(f,skin,names=None,**k):
    from view import part
    COL=dict()
    ps=[]
    for p in f.pieces:
        if names and p['name'] not in names: continue
        T=tri(p['F']); q=part(p['P'],T,mat=dict(color=p['color'],roughness=.35 if p['metal'] else .85,metalness=.8*p['metal']),N=vnorm(p['P'],p['F'])); ps.append(q)
    return ps
