import sys,pickle,time
from wardrobe import *
C='caucasian';A='african';E='asian'
def neckerchief(f,c): cowl(f,c,LINEN,.15,'kerchief',neckr=.078,frames=35)
def base(f): return f.j('spine')[1]+.05
def hat(f,kind,color):
    c=(f.j('head')+0); top=f.V[:13380,1].max(); y=top-.088; z=f.j('head')[2]+.012; n=48; P=[]
    if kind=='straw': prof=[(.200,-.012),(.17,-.002),(.135,.006),(.108,.012),(.101,.03),(.096,.07),(.078,.102),(.04,.115),(.0,.118)]
    if kind=='felt': prof=[(.165,.022),(.15,.002),(.125,-.002),(.106,.004),(.1,.02),(.094,.08),(.088,.115),(.05,.12),(.0,.108)]
    if kind=='wizard': prof=[(.215,-.03),(.18,-.006),(.14,.004),(.108,.01),(.1,.03),(.084,.12),(.06,.22),(.034,.32),(.0,.40)]
    if kind=='coif': prof=[(.099,-.045),(.103,-.01),(.101,.03),(.09,.07),(.06,.098),(.0,.11)]
    pr=np.array(prof); u=np.linspace(0,len(pr)-1,30); r=np.interp(u,np.arange(len(pr)),pr[:,0]); h=np.interp(u,np.arange(len(pr)),pr[:,1])
    th=np.linspace(0,2*np.pi,n,endpoint=False)
    for a,b in zip(r,h):
        wob=(.010*np.sin(2*th+.6)+.006*np.sin(3*th+2))*np.clip((a-.11)/.08,0,1); lean=.10*np.clip((b-.12)/.28,0,1)**1.5 if kind=='wizard' else 0
        P.append(np.stack([a*np.sin(th)*.93,np.full(n,y+b)+wob+.012*np.clip((b-.12)/.2,0,1)*np.sin(th*2+b*20),z+a*np.cos(th)*1.14-lean],1))
    P=np.concatenate(P);F=np.array([[i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j] for i in range(29) for j in range(n)]); P=smooth(P,F,3,.4,np.arange(len(P))>=len(P)-n)
    w=np.zeros((len(P),len(S)));w[:,IDX['head']]=1; Q,G=solid(P,F,.004); w=np.zeros((len(Q),len(S)));w[:,IDX['head']]=1
    f.add('hat',Q,G,w,{'straw':FUR,'felt':WOOL,'wizard':VELVET,'coif':LINEN}[kind],color)
    if kind!='coif':
        i=11 if kind!='wizard' else 13; b=P[i*n:(i+1)*n]; b2=P[(i+4)*n:(i+5)*n]; c0=np.array([0,0,z]); R=np.concatenate([x+(x-c0)*[.035,0,.035] for x in (b,b2)]); G=np.array([[j,(j+1)%n,n+(j+1)%n,n+j] for j in range(n)]); w=np.zeros((2*n,len(S)));w[:,IDX['head']]=1; f.add('hatband',R,G,w,LEATHER,0x3a2118)
def belt(f,color,w,ref,off=.004,buckle=0xc9984c,wide=.045):
    band(f,'hips',0,color,w-wide*.6,w+wide*.4,off,'belt',ref=ref,bw='spine',n=48)
    P=[p for p in f.pieces if p['name']=='belt'][-1]['P']; z=P[np.abs(P[:,0])<.02][:,2].max(); y=w-wide*.1
    for a,b,c,d in [(0,.021,.052,.006),(0,-.021,.052,.006),(.023,0,.006,.046),(-.023,0,.006,.046),(.004,0,.036,.004)]: block(f,'buckle',np.array([a,y+b,z+.003]),(c,d,.006),buckle,BRASS,1,'spine',bevel=.002)
    return z
def pouch(f,x,w,color,ref='belt'):
    P=[p for p in f.pieces if p['name']==ref][-1]['P']; q=P[np.abs(P[:,0]-x)<.02]; q=q[q[:,2]>0] ; z=q[:,2].max()+.012; a=np.arctan2(x,z)*.9
    block(f,'pouch',np.array([x,w-.065,z]),(.095,.105,.045),color,LEATHER,0,'hips',a,.014); block(f,'flap',np.array([x,w-.035,z+.004]),(.1,.055,.048),color,LEATHER,0,'hips',a,.012)
    knob(f,'stud',np.array([x+np.sin(a)*.03,w-.055,z+.004+np.cos(a)*.026]),.007,0xd9b064,bone='hips')
def jerk(f,color,w,layer=LEATHER,edge=0xc9984c,metal=0,ref=('shirt',),wide=.155,top=.05,off=.014,thick=.006,name='jerkin',smo=14):
    shellplate(f,name,lambda P,d:(P[:,1]>w-.03)&(P[:,1]<f.j('neck')[1]-top)&isin(d,'hips','spine','chest','upchest',*SIDES('clav','arm','thigh'))&(np.abs(P[:,0])<wide+(.03 if metal else 0)*(P[:,1]<f.j('armL')[1]-.08)),off,color,layer,metal,thick,smo,ref=list(ref),edge=edge)
def cap(f,s,color,layer,metal,edge=0xc9984c,big=1.,drop=.42):
    "layered shoulder defence"
    sg=1 if s=='L' else -1; A=f.j('arm'+s); D=f.T[IDX['arm'+s]]-A; D/=np.linalg.norm(D); out=np.array([sg,.55,0]);out/=np.linalg.norm(out)
    Zv=np.array([0,0,1.]); Xv=np.cross(Zv,D)*sg; Xv/=np.linalg.norm(Xv); 
    if Xv[1]<0: Xv=-Xv
    for k in range(3):
        n,m=22,7; P=[]
        for i in range(m):
            u=i/(m-1); a0=-.055+.052*k; t=a0+u*(.078 if k else .098); r=(.086+.005*k)*big*np.sin(np.clip((t+.085)/.12,0,1)*np.pi/2)**.6+.004*u
            th=np.linspace(-1.95,1.95,n); P.append(A+D*t+np.outer(r*np.cos(th),Xv)+np.outer(r*np.sin(th),Zv))
        P=np.concatenate(P);F=np.array([[i*n+j,i*n+j+1,(i+1)*n+j+1,(i+1)*n+j] for i in range(m-1) for j in range(n-1)])
        nn=vnorm(P,F); 
        if ((nn*(P-A)).sum()<0): F=F[:,::-1]
        w=np.zeros((len(P),len(S))); w[:,IDX['clav'+s]]=.5-.2*k; w[:,IDX['arm'+s]]=.5+.2*k
        piping(f,f'cap{s}{k}_e',P,F,w,edge,.0035,1); Q,G=solid(P,F,.004,.001); W_=np.tile(w[0],(len(Q),1)); f.add(f'cap{s}{k}',Q,G,W_,layer,color,metal)
def ranger():
    f=Fig(person(sex='male',race={C:1},age=.1,muscle=.68,weight=.44,height=.6,prop=.7,extra={'chin/chin-prominent-incr':.3,'head/head-rectangular':.35,'nose/nose-hump-incr':.25})); w=base(f)
    trousers(f,0x35302f); shirt(f,0x23405e,WOOL,brac=1,hem=w-.05); skirt(f,0x23405e,w+.02,.54,.10,split=.07); boots(f,0x4a2c1c,.40,0x70462a)
    jerk(f,0x5a3520,w); z=belt(f,0x3f2417,w,['shirt','skirt','jerkin']); pouch(f,.12,w,0x5b3821); pouch(f,-.13,w,0x4a2c1b)
    for s in 'LR':
        band(f,'fore'+s,0,0x54301c,.42,.93,.005,'bracer'+s,ref=['shirt'],rows=7)
        for u in (.5,.68,.86): band(f,'fore'+s,0,0x2d1a11,u-.02,u+.02,.011,'strap'+s,ref=['shirt'],rows=3)
        cap(f,s,0x4e2f1e,LEATHER,0)
    cowl(f,0x1c4c58,refs=('shirt','jerkin')); cloak(f,0x115866,.98,('skirt',)); c=f.j('neck'); P=[p for p in f.pieces if p['name']=='cowl'][0]['P']; q=P[(np.abs(P[:,0])<.02)]; y=c[1]-.065; z=q[np.abs(q[:,1]-y)<.03][:,2].max(initial=.12); knob(f,'clasp',np.array([0,y,z+.004]),.026,0xd8ac58); knob(f,'gem',np.array([0,y,z+.012]),.015,0x1c9a98,STEEL,0)
    return f,dict(skin='young_caucasian_male2',eyes='grey',hair='short02',haircol=0x5a3d28,stubble=.55,tint=['none'])
def maid():
    f=Fig(person(sex='female',race={C:1},age=.05,muscle=.5,weight=.48,height=.55,prop=.6)); w=base(f)+.01
    shirt(f,0xcfc4ad,LINEN,.018,cuff=.72,hem=w-.05,neck=f.j('neck')[1]-.018); skirt(f,0x5a3a48,w+.02,.12,.20,WOOL,.014,16,rows=34,col=(),hipkeep=.2); jerk(f,0x3d5a50,w-.02,WOOL,0x2a1a12,wide=.13,top=.115,off=.008,thick=.004,name='bodice')
    skirt(f,0xd8cfba,w+.02,.24,.21,LINEN,.008,9,rows=24,split=2.25,name='apron_',col=('skirt',)); p=f.pieces.pop(); 
    # apron covers the front: rebuild as an arc centred on +z
    ys=np.linspace(w+.015,.26,24); P,F=f.tube(ys,lambda y,t:.030+.20*((w-y)/(w-.26)+.01 if y<w else .01)**.9+.008*np.cos(9*t),40,(-.72,.72),False); W_=f.skirtW(P,w,f.j('shinL')[1],.2); sk=[p for p in f.pieces if p['name']=='skirt'][0]; pin=sm(w-.03,w,P[:,1]); Q=drape(P,F,[(sk['P'],sk['F'])],pin,45,-.02,mass=.25); f.add('apron',Q,F,W_,LINEN,0xd8cfba)
    belt(f,0x4a2c1c,w,['shirt','skirt','bodice','apron'],wide=.03); boots(f,0x3a241a,.24)
    return f,dict(skin='young_caucasian_female',eyes='brown',hair='braid01',haircol=0x6b4526,tint=['skirt','bodice'])
def smith():
    f=Fig(person(sex='male',race={C:1},age=.45,muscle=.75,weight=.66,height=.45,prop=.1,extra={'head/head-square':.5,'nose/nose-volume-incr':.4})); w=base(f)
    trousers(f,0x3b332b); shirt(f,0x7c6a4c,LINEN,brac=1,hem=w-.05); skirt(f,0x7c6a4c,w+.02,.58,.085,LINEN,col=('trousers',)); boots(f,0x40281b,.36,0x5b3923)
    jerk(f,0x6b4a30,w-.01,LEATHER,0x2c1a10); belt(f,0x2f1b11,w,['shirt','skirt','jerkin'],wide=.055); pouch(f,-.13,w,0x51321e)
    for s in 'LR': band(f,'fore'+s,0,0x3f2517,.5,.93,.005,'bracer'+s,ref=['shirt'],rows=6)
    neckerchief(f,0x7a3126)
    return f,dict(skin='middleage_caucasian_male',eyes='blue',hair='short04',haircol=0x6a5642,stubble=1.,tint=['shirt','skirt'])
def lady():
    f=Fig(person(sex='female',race={C:.75,E:.25},age=.12,muscle=.45,weight=.42,height=.6,prop=.7)); w=base(f)+.02
    shirt(f,0x5b2438,VELVET,.010,cuff=.95,hem=w-.05,neck=f.j('neck')[1]-.022); skirt(f,0x5b2438,w+.02,.085,.20,VELVET,.018,13,rows=38,col=(),hipkeep=.2)
    jerk(f,0x6d2c43,w-.02,VELVET,0xcaa25a,wide=.13,top=.11,off=.007,thick=.003,name='bodice'); belt(f,0xb68b45,w,['shirt','skirt','bodice'],wide=.028)
    for s in 'LR': band(f,'fore'+s,0,0xc09a55,.86,.95,.006,'cuff'+s,ref=['shirt'],rows=4,layer=VELVET)
    boots(f,0x2c1b16,.2)
    c=f.j('upchest'); q=f.V[:13380]; y=f.j('neck')[1]-.075; z=q[(np.abs(q[:,0])<.02)&(np.abs(q[:,1]-y)<.015)][:,2].max(); knob(f,'pendant',np.array([0,y,z+.005]),.012,0xe0b75f)
    return f,dict(skin='young_caucasian_female2',eyes='green',hair='rehmanpolanski_hair_bun_brown',haircol=0x5a2f1c,tint=['shirt','skirt','bodice'])
def captain():
    f=Fig(person(sex='male',race={C:1},age=.35,muscle=.6,weight=.5,height=.65,prop=.5)); w=base(f)
    trousers(f,0x51483c); shirt(f,0xcfc6b2,LINEN,hem=w-.05); jerk(f,0x7a5a2e,w-.03,WOOL,0xc9984c,name='waistcoat',off=.006,thick=.003); 
    f.pieces[-2]['name']+=''; shirt(f,0x2a3350,WOOL,.030,name='coat',cuff=.86,hem=w-.05,frames=40,shr=-.03,neck=f.j('neck')[1]-.02)
    p=f.pieces[-1]; cc=p['P'][p['F']].mean(1); gap=np.where(cc[:,1]>w,.028+.055*np.clip((cc[:,1]-w)/.3,0,1),.04); p['F']=p['F'][~((np.abs(cc[:,0])<gap)&(cc[:,2]>.02))]
    skirt(f,0x2a3350,w+.02,.42,.13,split=.26,col=('trousers',),name='tails',base=.028); boots(f,0x2a1c16,.42,0x4a3020); belt(f,0x3a2217,w,['waistcoat'],.006)
    for s in 'LR': band(f,'fore'+s,0,0x1f2740,.62,.88,.008,'cuffc'+s,ref=['coat'],rows=5,layer=WOOL,flare=.012); band(f,'fore'+s,0,0xc9984c,.60,.63,.010,'braid'+s,ref=['coat'],rows=2,layer=BRASS)
    cp=[p for p in f.pieces if p['name']=='coat'][0]['P']
    for s in (-1,1):
        for i in range(5):
            y=w+.05+i*.06; x=s*(.05+.055*np.clip((y-w)/.3,0,1)+.018); q=cp[(np.abs(cp[:,0]-x)<.02)&(np.abs(cp[:,1]-y)<.02)]; 
            if len(q): knob(f,'button',np.array([x,y,q[:,2].max()+.004]),.009,0xd9b064,bone='chest')
    neckerchief(f,0x8d2f2c)
    return f,dict(skin='young_caucasian_male',eyes='brown',hair='short01',haircol=0x3a2a1e,stubble=.5,tint=['coat','tails'])
def knight():
    f=Fig(person(sex='male',race={C:1},age=.2,muscle=.8,weight=.52,height=.7,prop=.5,extra={'chin/chin-width-incr':.4})); w=base(f)
    trousers(f,0x2f3036); shirt(f,0x8d939c,MAIL,.012,brac=1,hem=w-.05); f.pieces[-1]['metal']=1; skirt(f,0x8d939c,w+.02,.62,.07,MAIL,col=('trousers',),name='mailskirt',mass=.9); f.pieces[-1]['metal']=1
    skirt(f,0x7a2028,w+.02,.52,.10,WOOL,split=.10,col=('trousers','mailskirt'),name='skirt',base=.02)
    jerk(f,0xaeb6c0,w-.01,STEEL,0xc9984c,1,off=.022,thick=.004,name='cuirass',smo=26); belt(f,0x3a2116,w,['shirt','skirt','cuirass'])
    for s in 'LR': cap(f,s,0xaeb6c0,STEEL,1,big=1.12); band(f,'fore'+s,0,0xa8b0ba,.38,.95,.007,'vambrace'+s,ref=['shirt'],rows=7,layer=STEEL,metal=1,flare=-.004)
    boots(f,0x3a2519,.42)
    for s in 'LR': band(f,'shin'+s,0,0xa8b0ba,.14,.415,.006,'greave'+s,ref=['boot'+s],rows=8,layer=STEEL,metal=1)
    cowl(f,0x8d939c,MAIL,.20,'aventail',neckr=.085); f.pieces[-1]['metal']=1
    # open-faced helm: skull bowl, brim band, nasal and cheek plates from the head surface
    V=f.V; top=V[:13380,1].max(); hz=f.j('head')[2]+.012; n=48; m=16; P=[]; th=np.linspace(0,2*np.pi,n,endpoint=False)
    for i in range(m):
        a=i/(m-1)*np.pi/2; y=top-.105+.128*np.sin(a); r=np.cos(a)**.82; back=np.clip(-np.cos(th),0,1); fr=np.clip(np.cos(th),0,1)
        yy=np.full(n,y); 
        if i==0: yy=yy-.075*back**.5*(1)+.0*fr
        if i==1: yy=yy-.045*back**.5
        if i==2: yy=yy-.018*back**.5
        ridge=1+.05*np.exp(-(np.sin(th)/.12)**2)*np.sin(a)
        P.append(np.stack([.099*r*np.sin(th),yy+.012*np.exp(-(np.sin(th)/.10)**2)*np.sin(a),hz+.122*r*np.cos(th)*ridge],1))
    P=np.concatenate(P);F=np.array([[i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j] for i in range(m-1) for j in range(n)]); hw=lambda k:np.eye(len(S))[[IDX['head']]*k]
    piping(f,'helmrim',P,F,hw(len(P)),0xc9984c,.0045,1); Q,G=solid(P,F,.003); f.add('helm',Q,G,hw(len(Q)),STEEL,0xb4bcc6,1)
    block(f,'nasal',np.array([0,top-.125,hz+.128]),(.016,.075,.004),0xb4bcc6,STEEL,1,'head',bevel=.0018); 
    return f,dict(skin='young_caucasian_male',eyes='lightblue',hair=None,haircol=0x4a3524,stubble=.6,tint=['skirt'])
def monk():
    f=Fig(person(sex='male',race={C:.8,E:.2},age=.75,muscle=.4,weight=.55,height=.45,prop=.1)); w=base(f)
    shirt(f,0x54402f,WOOL,.030,cuff=.9,shr=-.12,hem=w-.05); skirt(f,0x54402f,w+.02,.06,.14,WOOL,.012,12,rows=36,col=(),base=.028); boots(f,0x36241a,.2)
    band(f,'hips',0,0xb9a071,w-.014,w+.014,.006,'rope',ref=['shirt','skirt'],bw='spine',layer=LINEN,bulge=.006); cowl(f,0x463424,WOOL,.25)
    P=[p for p in f.pieces if p['name']=='rope'][0]['P']; z=P[np.abs(P[:,0]-.05)<.02][:,2].max()
    for dx,l in ((.045,.34),(.062,.28)):
        ys=np.linspace(w,w-l,14); C_=np.stack([np.full(14,dx)+.004*np.sin(ys*30),ys,z+.012+.09*(w-ys)],1); th=np.linspace(0,2*np.pi,8,endpoint=False); R=np.concatenate([c+.0065*np.stack([np.sin(th),0*th,np.cos(th)],1) for c in C_]); G=np.array([[i*8+j,(i+1)*8+j,(i+1)*8+(j+1)%8,i*8+(j+1)%8] for i in range(13) for j in range(8)]); f.add('cord',R,G,f.skirtW(R,w,.42),LINEN,0xb9a071)
    return f,dict(skin='old_caucasian_male',eyes='grey',hair=None,haircol=0xb0a698,stubble=1.2,tint=['none'])
def robed(sex,skin,hair,col):
    f=Fig(person(sex=sex,race={E:1},age=.12 if sex=='female' else .3,muscle=.5,weight=.45,height=.5,prop=.5)); w=base(f)+.02
    p=proxy('proxies/outfit_mindfront_kimono.pack',f.V*10); K=p['P']*.1 if False else None
    V=f.V; P=(V[p['refs']]*p['w'][:,:,None]).sum(1); s0=proxy('proxies/outfit_mindfront_kimono.pack',V*10)['P']/10
    s0=smooth(s0,p['faces'],1,.3); W_=(W[p['refs']]*p['w'][:,:,None]).sum(1); W_=np.clip(W_,0,None); W_/=W_.sum(1,keepdims=True)
    low=s0[:,1]<w-.06; bl=sm(w-.02,w-.16,s0[:,1])[:,None]*(np.abs(s0[:,0])<.42)[:,None]; W_=W_*(1-bl)+f.skirtW(s0,w,f.j('shinL')[1],.2)*bl
    f.add('robe',s0,p['faces'],W_,LINEN,col); f.pieces[-1]['proxy']='outfit_mindfront_kimono'
    band(f,'hips',0,0x2b3f4a,w-.045,w+.06,.008,'sash',ref=['robe'],bw='spine',layer=VELVET,rows=6); band(f,'hips',0,0xc09a55,w-.004,w+.014,.015,'sashcord',ref=['robe'],bw='spine',layer=LINEN,rows=3)
    cowl(f,0x2b3f4a if sex=='male' else 0xd9d0c0,VELVET,.15,'collar',neckr=.07,frames=35); boots(f,0x24201f,.12)
    return f,dict(skin=skin,eyes='blackbrown',hair=hair,haircol=0x17120f,stubble=0,tint=['robe'])
def wrap(f,color,trim):
    top=f.V[:13380,1].max(); z=f.j('head')[2]+.010; n=64; m=30; P=[]; th=np.linspace(0,2*np.pi,n,endpoint=False)
    for i in range(m):
        u=i/(m-1); r=.103+.034*np.sin(np.clip(u*1.35,0,1)*np.pi)**.8 if u<.74 else (.103+.034*np.sin(np.pi*1.0)*0)+.0*u
        r=np.interp(u,[0,.12,.35,.6,.78,.92,1],[.100,.121,.131,.122,.090,.042,0]); y=top-.098+np.interp(u,[0,.12,.35,.6,.78,.92,1],[0,.010,.045,.087,.112,.123,.125])
        fold=.0055*np.abs(np.sin((u*7+.9*np.sin(th)+.35*np.cos(th*2))*np.pi))*np.clip(1-u,0,1)**.4*np.clip(u*8,0,1)
        P.append(np.stack([(r+fold)*np.sin(th)*.95,np.full(n,y)+.013*np.cos(th)*(1-u),z+(r+fold)*np.cos(th)*1.13],1))
    P=np.concatenate(P);F=np.array([[i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j] for i in range(m-1) for j in range(n)]); w=np.eye(len(S))[[IDX['head']]*len(P)]
    f.add('hat',P,F,w,LINEN,color); 
def dune(sex):
    fem=sex=='female'; f=Fig(person(sex=sex,race={A:1},age=.1 if fem else .3,muscle=.5 if fem else .62,weight=.46,height=.6,prop=.6)); w=base(f)+(.01 if fem else 0)
    robe=0xb4602c if fem else 0xd9c9a2; over=0x7d2f3a if fem else 0x35576a; gold=0xd2a24c
    trousers(f,0xc7b48e,LINEN,loose=.02,shr=-.12); shirt(f,robe,LINEN,.026,cuff=.9,hem=w-.05,shr=-.13,neck=f.j('neck')[1]-.018)
    skirt(f,robe,w+.02,.12 if fem else .16,.17 if fem else .13,LINEN,.013,13,rows=34,col=(),base=.024,hipkeep=.2)
    skirt(f,over,w+.03,.30,.17,VELVET,.008,9,rows=26,split=.55,col=('skirt',),name='tails',base=.042); boots(f,0x6b4226,.16)
    band(f,'hips',0,over,w-.05,w+.055,.008,'sash',ref=['shirt','skirt','tails'],bw='spine',layer=VELVET,rows=6,n=48); band(f,'hips',0,gold,w-.006,w+.012,.015,'sashcord',ref=['shirt','skirt','tails'],bw='spine',layer=LINEN,rows=3,n=48)
    for s in 'LR': band(f,'fore'+s,0,gold,.82,.93,.006,'cuff'+s,ref=['shirt'],rows=4,layer=VELVET)
    cowl(f,over,VELVET,.24 if fem else .21,refs=('shirt',)); wrap(f,0xb98a3e if fem else over,gold)
    c=f.j('neck'); P=[p for p in f.pieces if p['name']=='cowl'][0]['P']; q=P[np.abs(P[:,0])<.02]; y=c[1]-.07; z=q[np.abs(q[:,1]-y)<.03][:,2].max(initial=.12); knob(f,'clasp',np.array([0,y,z+.004]),.02,gold)
    return f,dict(skin='young_african_female' if fem else 'middleage_african_male',eyes='darkbrown',hair=None,haircol=0x1a1310,stubble=0 if fem else .5,tint=['none'])

def suit():
    f=Fig(person(sex='male',race={C:1},age=.78,muscle=.68,weight=.60,height=.68,prop=.6,extra={'chin/chin-prominent-incr':.3,'chin/chin-width-incr':.3,'head/head-square':.35})); w=base(f)
    trousers(f,0x1b1d23,low=.05,tuck=.05,shr=-.03); shirt(f,0xe9e4d8,LINEN,hem=w-.05); jerk(f,0xcfc3a4,w-.03,VELVET,0xb08a45,name='waistcoat',off=.006,thick=.003)
    shirt(f,0x17191f,WOOL,.024,name='coat',cuff=.90,hem=w-.05,frames=40,shr=-.03,neck=f.j('neck')[1]-.02)
    p=f.pieces[-1]; cc=p['P'][p['F']].mean(1); gap=np.where(cc[:,1]>w,.020+.075*np.clip((cc[:,1]-w)/.3,0,1),.05); p['F']=p['F'][~((np.abs(cc[:,0])<gap)&(cc[:,2]>.02))]
    skirt(f,0x17191f,w+.02,.40,.07,split=1.15,col=('trousers',),name='tails',base=.022); boots(f,0x0f0f11,.13)
    cp=[p for p in f.pieces if p['name']=='coat'][0]['P']
    for s in (-1,1):
        for i in range(3):
            y=w+.06+i*.07; x=s*(.075+.05*np.clip((y-w)/.3,0,1)); q=cp[(np.abs(cp[:,0]-x)<.02)&(np.abs(cp[:,1]-y)<.02)]
            if len(q): knob(f,'button',np.array([x,y,q[:,2].max()+.004]),.007,0xb8b2a0,bone='chest')
    neckerchief(f,0xf2eee4)
    return f,dict(skin='middleage_caucasian_male',eyes='blue',hair='short04',haircol=0x6b6157,stubble=1.,tint=['none'])
def gown():
    f=Fig(person(sex='female',race={C:1},age=.60,muscle=.50,weight=.54,height=.62,prop=.7)); w=base(f)+.02
    shirt(f,0x1f5a4c,VELVET,.006,hem=w-.05,neck=f.j('neck')[1]-.045,sleeve=False); skirt(f,0x1f5a4c,w+.02,.045,.27,VELVET,.022,15,rows=40,col=(),hipkeep=.2,back=.25)
    jerk(f,0x2a6e5d,w-.02,VELVET,0xd2b06a,wide=.13,top=.12,off=.006,thick=.003,name='bodice'); band(f,'hips',0,0xd2b06a,w-.012,w+.016,.006,'sash',ref=['shirt','skirt','bodice'],bw='spine',layer=VELVET,rows=4)
    boots(f,0x1c1614,.12); c=f.j('neck'); q=f.V[:13380]; y=c[1]-.055; z=q[(np.abs(q[:,0])<.02)&(np.abs(q[:,1]-y)<.015)][:,2].max(); knob(f,'pendant',np.array([0,y,z+.005]),.011,0xe0b75f)
    return f,dict(skin='middleage_caucasian_female',eyes='blue',hair='rehmanpolanski_hair_bun_brown',haircol=0x8a5f34,tint=['shirt','skirt','bodice'])
def trunks(f,color,low,top,name='trunks',off=.007,layer=LINEN,trim=None):
    P,F,N,w_=f.select(lambda P,d:(P[:,1]<top)&(P[:,1]>low)&~isin(d,*SIDES('arm','fore','twist','hand','clav')))
    bd=np.zeros(len(P),bool)
    for L in loops(F): bd[L]=True
    # Straight hems: the cut edge follows a level line, not the mesh.
    P[bd&(P[:,1]>top-.05),1]=top-.004; P[bd&(P[:,1]<low+.05),1]=low+.006
    P=smooth(P,F,4,.4,bd); P=P+vnorm(P,F)*(off+.010*sm(top-.12,low,P[:,1]))[:,None]; P,F=subdiv(P,F); W_=f.weights(P); f.add(name,P,F,W_,layer,color)
    if trim is not None: band(f,'hips',0,trim,top-.03,top+.004,off+.003,'belt',ref=[name],bw='hips',layer=LINEN,rows=4)
def swimM():
    f=Fig(person(sex='male',race={C:1},age=.62,muscle=.74,weight=.56,height=.66,prop=.5,extra={'chin/chin-prominent-incr':.3,'head/head-square':.35})); k=f.j('shinL')[1]; h=f.j('hips')[1]
    trunks(f,0x24476a,k+.16,h+.075,off=.010,trim=0xe4dcc8)
    return f,dict(skin='middleage_caucasian_male',eyes='brown',hair='short01',haircol=0x5a4a3c,stubble=1.,tint=['trunks'])
def swimF():
    # A bathing costume of the 1910s: a sleeveless tunic, belted, over drawers to the thigh.
    f=Fig(person(sex='female',race={C:1},age=.80,muscle=.55,weight=.60,height=.64,prop=.5)); h=f.j('hips')[1]; w=base(f)+.01; k=f.j('shinL')[1]
    trunks(f,0x7a2733,k+.17,h+.075,off=.012,trim=None); shirt(f,0x8c2f3b,LINEN,.012,hem=w-.17,sleeve=False,neck=f.j('neck')[1]-.035); band(f,'hips',0,0xefe6d2,w-.004,w+.034,.013,'belt',ref=['trunks','shirt'],bw='hips',layer=LINEN,rows=4)
    return f,dict(skin='middleage_caucasian_female',eyes='green',hair='rehmanpolanski_hair_bun_brown',haircol=0x7a4a28,tint=['trunks','shirt'])

def nightM():
    # What a man of the time slept in: a linen vest and long drawers to the knee.
    f=Fig(person(sex='male',race={C:1},age=.78,muscle=.68,weight=.60,height=.68,prop=.6,extra={'chin/chin-prominent-incr':.3,'chin/chin-width-incr':.3,'head/head-square':.35})); k=f.j('shinL')[1]; h=f.j('hips')[1]; w=base(f)
    trunks(f,0xcfc8b6,k+.05,h+.085,name='drawers',off=.013); shirt(f,0xe6dfcd,LINEN,hem=w-.11,sleeve=False,neck=f.j('neck')[1]-.03); band(f,'hips',0,0xd8d0bc,h+.045,h+.088,.012,'waistband',ref=['drawers','shirt'],bw='hips',layer=LINEN,rows=4)
    return f,dict(skin='middleage_caucasian_male',eyes='blue',hair='short04',haircol=0x6b6157,stubble=1.,tint=['none'])
def nightF():
    # A plain linen nightdress: long sleeves, high neck, hem at mid shin.
    f=Fig(person(sex='female',race={C:1},age=.60,muscle=.50,weight=.54,height=.62,prop=.7)); w=base(f)+.05
    shirt(f,0xe4dccb,LINEN,.020,cuff=.84,hem=w-.05,neck=f.j('neck')[1]-.012); skirt(f,0xe4dccb,w+.02,.27,.17,LINEN,.012,14,rows=34,col=(),hipkeep=.15)
    return f,dict(skin='middleage_caucasian_female',eyes='blue',hair='braid01',haircol=0x8a5f34,tint=['none'])
def underM():
    # Cotton undershorts with a button waistband, on a grown man.
    f=Fig(person(sex='male',race={C:1},age=.80,muscle=.70,weight=.62,height=.68,prop=.6,extra={'chin/chin-prominent-incr':.3,'chin/chin-width-incr':.35,'head/head-square':.4})); k=f.j('shinL')[1]; h=f.j('hips')[1]
    trunks(f,0x8fa3b5,k+.19,h+.070,off=.012,trim=0xe6e0d0)
    return f,dict(skin='middleage_caucasian_male',eyes='brown',hair='short04',haircol=0x57483c,stubble=1.,tint=['trunks'])
def underF():
    # A cotton camisole over drawers to the knee, on a grown woman.
    f=Fig(person(sex='female',race={C:1},age=.80,muscle=.52,weight=.60,height=.64,prop=.5)); w=base(f)+.01; h=f.j('hips')[1]; k=f.j('shinL')[1]
    trunks(f,0xe7dfd0,k+.10,h+.075,name='drawers',off=.013); shirt(f,0xe7dfd0,LINEN,.012,hem=w-.09,sleeve=False,neck=f.j('neck')[1]-.035); band(f,'hips',0,0x9fb0a4,h+.040,h+.075,.011,'waistband',ref=['drawers','shirt'],bw='hips',layer=LINEN,rows=4)
    return f,dict(skin='middleage_caucasian_female',eyes='brown',hair='rehmanpolanski_hair_bun_brown',haircol=0x5d4636,tint=['none'])
CAST=dict(underM=underM,underF=underF,nightM=nightM,nightF=nightF,suit=suit,gown=gown,swimM=swimM,swimF=swimF,duneF=lambda:dune('female'),duneM=lambda:dune('male'),ranger=ranger,maid=maid,smith=smith,lady=lady,captain=captain,knight=knight,monk=monk,hanF=lambda:robed('female','young_asian_female','elvs_reverse_french_braid_bun',0x9c5a56),hanM=lambda:robed('male','middleage_asian_male','rehmanpolanski_hair_bun_brown',0x44615f))
if __name__=='__main__':
    for n in sys.argv[1:]:
        t=time.time(); reset(); f,i=CAST[n](); pickle.dump(dict(V=f.V,H=f.H,T=f.T,pieces=f.pieces,info=i),open(f'c_{n}.pkl','wb')); print(n,round(time.time()-t),'s',sum(len(tri(p['F'])) for p in f.pieces),flush=True)
