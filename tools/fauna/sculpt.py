import numpy as np,sys,json,gzip,base64,pickle
from skimage.measure import marching_cubes
from tailor import *
from export import decimate,Bin,ao
v=lambda *a:np.array(a,float)
def cap(P,a,b,ra,rb,sx=1.):
    "tapered capsule, optionally narrowed across the body"
    a,b=v(*a),v(*b); S=v(1/sx,1,1); p=(P-a)*S; d=(b-a)*S; h=np.clip((p@d)/(d@d+1e-9),0,1); h=h*h*(3-2*h)*.4+h*.6; return (np.linalg.norm(p-h[...,None]*d,axis=-1)-(ra+(rb-ra)*h))*min(1,sx)
def ell(P,c,r): 
    q=(P-v(*c))/v(*r); k=np.linalg.norm(q,axis=-1); g=np.linalg.norm(q/v(*r),axis=-1); return k*(k-1)/(g+1e-6)
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b+(a-b)*h-k*h*(1-h)
def U(P,parts,k=.06):
    d=None
    for p in parts:
        kk=p[-1].get('k',k) if isinstance(p[-1],dict) else k; q=p[:-1] if isinstance(p[-1],dict) else p
        for s in ((1,-1) if q[0].endswith('2') else (1,)):
            R=P*v(s,1,1); f=cap(R,*q[1:]) if q[0].startswith('c') else ell(R,*q[1:]); 
            cut=isinstance(p[-1],dict) and p[-1].get('cut'); d=f if d is None else (-smin(-d,f,kk) if cut else smin(d,f,kk))
    return d
def mesh(fn,lo,hi,res,tris,detail=None):
    ax=[np.arange(l,h+res,res) for l,h in zip(lo,hi)]; G=np.stack(np.meshgrid(*ax,indexing='ij'),-1); D=fn(G); V_,F,_,_=marching_cubes(D,0,spacing=(res,)*3); V_=V_+v(*lo)
    T=np.concatenate([F[:,::-1] if False else F,F[:,2:]],1); r=tris/len(F)
    Q,t_,_=decimate(V_,T,min(1,r)); 
    if min(1,r)>=1: t_=F
    e=.004; N=np.stack([fn(Q+v(e,0,0))-fn(Q-v(e,0,0)),fn(Q+v(0,e,0))-fn(Q-v(0,e,0)),fn(Q+v(0,0,e))-fn(Q-v(0,0,e))],-1); N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
    fn_=np.cross(Q[t_[:,1]]-Q[t_[:,0]],Q[t_[:,2]]-Q[t_[:,0]]); 
    if (fn_*N[t_[:,0]]).sum()<0: t_=t_[:,::-1]
    return Q,t_,N
rgb=lambda c:v(c>>16&255,c>>8&255,c&255)/255
def lin(c): return np.where(c<.04045,c/12.92,((c+.055)/1.055)**2.4)
def sm(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def ball(c,r,col,n=9,sq=(1,1,1)):
    th=np.linspace(0,np.pi,n); ph=np.linspace(0,2*np.pi,2*n,endpoint=False); P=np.array([[np.sin(a)*np.cos(b),np.cos(a),np.sin(a)*np.sin(b)] for a in th for b in ph]); m=2*n; F=np.array([[i*m+j,i*m+(j+1)%m,(i+1)*m+(j+1)%m] for i in range(n-1) for j in range(m)]+[[i*m+j,(i+1)*m+(j+1)%m,(i+1)*m+j] for i in range(n-1) for j in range(m)]); return P*r*v(*sq)+v(*c),F,P,np.tile(lin(rgb(col)),(len(P),1))
def horn(pts,r0,r1,col,n=8,ridge=0,m=None):
    pts=np.array(pts,float); m=m or (8 if n==5 and r0>.012 else 12 if n<8 else 24); u=np.linspace(0,1,m); from scipy.interpolate import CubicSpline; C=CubicSpline(np.linspace(0,1,len(pts)),pts)(u); T_=np.gradient(C,axis=0); T_/=np.linalg.norm(T_,axis=1,keepdims=True); A=np.cross(T_,[.1,.2,1]); A/=np.linalg.norm(A,axis=1,keepdims=True); B_=np.cross(T_,A); th=np.linspace(0,2*np.pi,n,endpoint=False); r=r0+(r1-r0)*u**.8; r=r*(1+ridge*np.sin(u*70)*(1-u))
    P=np.concatenate([C[i]+r[i]*(np.outer(np.cos(th),A[i])+np.outer(np.sin(th),B_[i])) for i in range(m)]); N=np.concatenate([np.outer(np.cos(th),A[i])+np.outer(np.sin(th),B_[i]) for i in range(m)]); F=[]; 
    for i in range(m-1):
        for j in range(n): a,b=i*n+j,i*n+(j+1)%n; F+=[[a,b,a+n],[b,b+n,a+n]]
    c=lin(rgb(col))*np.repeat(.62+.5*u,n)[:,None]; return P,np.array(F),N,c
def lock(pts,w,col,out,m=7):
    "A flat tapering lock of hair: three strips across, lighter in the middle, facing outward."
    from scipy.interpolate import CubicSpline
    pts=np.array(pts,float); u=np.linspace(0,1,m); C=CubicSpline(np.linspace(0,1,len(pts)),pts)(u); T_=np.gradient(C,axis=0); T_/=np.linalg.norm(T_,axis=1,keepdims=True); o=np.array(out,float); S_=np.cross(T_,o); S_/=np.linalg.norm(S_,axis=1,keepdims=True)+1e-9; O=np.cross(S_,T_)
    W_=w*np.minimum(1,.55+u*2.2)*(1-u**2.4*.93); k=np.array([-1,-.34,.34,1]); P=np.concatenate([C+S_*(W_*a)[:,None]+O*(W_*.30*(1-a*a))[:,None] for a in k]); N=np.concatenate([O*(1-.45*abs(a))+S_*a*.55 for a in k]); N/=np.linalg.norm(N,axis=1,keepdims=True)
    F=[]
    for j in range(3):
        for i in range(m-1): a,b=j*m+i,(j+1)*m+i; F+=[[a,b,a+1],[b,b+1,a+1]]
    c=lin(rgb(col))*np.concatenate([(.60+.45*u)*(1.12 if abs(a)<.5 else .74) for a in k])[:,None]; return P,np.array(F),N,c
def cat(L):
    o=0;P=[];F=[];N=[];C=[]
    for p,f,n,c in L: P.append(p);F.append(f+o);N.append(n);C.append(c);o+=len(p)
    return [np.concatenate(x) for x in(P,F,N,C)]
def sheet(pts,col):
    "two-sided little leaf (ears)"
    P,F,N,C=pts; return P,F,N,C
# ---------------- horse, forward +z, pivots as in riding.js ----------------
def horse_parts():
    body=[('e',(0,1.33,-.05),(.31,.385,.62)),('e',(0,1.37,.47),(.265,.40,.36)),('e',(0,1.40,-.60),(.30,.37,.38)),('e',(0,1.60,.40),(.10,.16,.34)),('e2',(.17,1.30,.55),(.13,.30,.22)),('e2',(.19,1.33,-.66),(.135,.33,.27)),('c',(0,1.36,.55),(0,1.56,.78),.27,.20,.72),('e',(0,1.62,-.70),(.17,.13,.30)),('e2',(.10,1.12,.72),(.09,.15,.12)),('e',(0,1.10,-.30),(.22,.16,.35))]
    neck=[('c',(0,1.42,.56),(0,1.86,.90),.265,.165,.60),('c',(0,1.80,.86),(0,2.13,1.07),.17,.128,.72),('c',(0,1.28,.68),(0,1.80,.99),.15,.10,.7),('e',(0,2.10,1.15),(.112,.155,.17)),('e2',(.070,2.02,1.19),(.055,.12,.10)),('c',(0,2.08,1.24),(0,1.80,1.52),.106,.074,.86),('e',(0,1.775,1.555),(.078,.080,.088)),('e',(0,1.735,1.50),(.052,.045,.07)),('c2',(.055,2.14,1.23),(.050,1.96,1.40),.030,.020),('e2',(.093,2.125,1.215),(.026,.032,.045)),('e2',(.092,2.108,1.232),(.018,.020,.024),dict(cut=1,k=.012)),('e2',(.050,1.795,1.615),(.020,.028,.018),dict(cut=1,k=.014)),('e',(0,1.742,1.60),(.09,.007,.05),dict(cut=1,k=.012)),
      ('c2',(.062,2.225,1.065),(.080,2.345,1.040),.036,.012,.62),('c2',(.076,2.255,1.092),(.090,2.330,1.058),.020,.008,dict(cut=1,k=.01))]
    upper=lambda e:[('e',(0,.02,0),(.098,.25,.18)),('c',(0,-.12,.0),(0,-.42,-.035*e),.088 if e>0 else .118,.052 if e>0 else .058),('c',(.0,-.38,-.035*e),(0,-.60,-.05*e),.052,.044),('e',(0,-.70,-.045*e),(.043,.085,.050)),('c',(0,-.58,-.05*e),(0,-.74,-.05*e),.044,.041)]
    lower=lambda e:[('e',(0,0,0.004),(.041,.075,.047)),('c',(0,-.04,.0),(0,-.38,.010),.034,.026),('c',(0,-.06,-.024),(0,-.38,-.014),.015,.015),('e',(0,-.40,.012),(.038,.046,.044)),('c',(0,-.40,.014),(0,-.50,.058),.033,.036)]
    hoof=[('c',(0,-.525,.062),(0,-.575,.085),.050,.066),('e',(0,-.61,.09),(.16,.028,.18),dict(cut=1,k=.004))]
    return body,neck,upper,lower,hoof
def build_horse(coat,mane,sock,blaze,muzz):
    body,neck,upper,lower,hoof=horse_parts(); c0,m0=lin(rgb(coat)),lin(rgb(mane)); out={}
    fb=lambda P:U(P,body,.10); Q,F,N=mesh(fb,(-.42,.85,-1.1),(.42,1.85,1.05),.022,3400); dark=1-.34*sm(1.15,.98,Q[:,1])*0-.18*sm(.0,.4,np.abs(np.sin(Q[:,2]*9+Q[:,1]*5))*0); C=np.tile(c0,(len(Q),1))*(1-.22*sm(1.12,.95,Q[:,1]))[:,None]
    L=[(Q,F,N,C)]; strap=lin(rgb(0x3d2417))
    def shell(fn,box,res,tr,col,off):
        a,b,c=mesh(fn,box[0],box[1],res,tr); return a,b,c,np.tile(lin(rgb(col)),(len(a),1))
    bl=lambda P,o,z0,z1,y0:np.maximum.reduce([fb(P)-o,-(fb(P)-o+.022),z0-P[...,2],P[...,2]-z1,y0-P[...,1]])
    L.append(shell(lambda P:bl(P,.022,-.40,.36,1.12),((-.45,1.05,-.45),(.45,1.85,.42)),.016,1500,0x1f5263,0)); L.append(shell(lambda P:bl(P,.030,-.44,.40,1.09)*1. if False else np.maximum(bl(P,.027,-.43,.39,1.09),-np.maximum.reduce([-.395-P[...,2],P[...,2]-.355,1.125-P[...,1]])),((-.45,1.02,-.5),(.45,1.85,.46)),.014,1500,0xc79a4a,0))
    L.append(shell(lambda P:np.maximum.reduce([fb(P)-.026,-(fb(P)-.012+.02),.06-P[...,2],P[...,2]-.15,P[...,1]-1.40]),((-.45,.85,.0),(.45,1.45,.2)),.012,700,0x3d2417,0))
    sad=[('c',(0,1.752,-.20),(0,1.742,.12),.115,.09,1.45),('e',(0,1.835,-.265),(.155,.075,.055)),('c',(0,1.76,.13),(0,1.865,.20),.055,.030,1.3),('e2',(.21,1.62,-.02),(.075,.17,.20))]
    L.append(shell(lambda P:np.maximum(U(P,sad,.05),-(fb(P)-.03)),((-.36,1.4,-.4),(.36,1.95,.3)),.014,1400,0x5b3420,0))
    for s in (1,-1):
        L.append(horn([(s*.335,1.60,.03),(s*.385,1.40,.05),(s*.40,1.20,.06),(s*.40,1.09,.06)],.012,.012,0x3d2417,6)); th=np.linspace(0,2*np.pi,10); L.append(horn([(s*.40+.0*np.sin(a),1.03+.062*np.cos(a),.06+.058*np.sin(a)) for a in th],.009,.009,0xb9c2cc,6)); L.append(horn([(s*.375,.975,.06),(s*.425,.975,.06)],.012,.012,0xb9c2cc,6))
    out['torso']=cat(L)
    fn=lambda P:U(P,neck,.045); Q,F,N=mesh(fn,(-.34,1.05,.25),(.34,2.42,1.72),.0135,4600); C=np.tile(c0,(len(Q),1)); mz=sm(1.44,1.60,Q[:,2])[:,None]; C=C*(1-mz)+lin(rgb(muzz))*mz
    bz=(sm(.040,.020,np.abs(Q[:,0]))*sm(1.18,1.24,Q[:,2])*sm(1.58,1.50,Q[:,2])*(N[:,2]+N[:,1]*.6>.35))[:,None]*blaze; C=C*(1-bz)+.80*bz; ear=(sm(2.24,2.28,Q[:,1])*sm(.35,.7,N[:,2]))[:,None]*.6; C=C*(1-ear)+lin(rgb(0x6b4a40))*ear
    L=[(Q,F,N,C)]
    # Eyes sit in the finished surface, between modelled lids, facing out and a little forward.
    d0=v(.90,.10,.30); d0/=np.linalg.norm(d0); r_=np.linspace(0,.2,600); q=v(.015,2.122,1.212)+np.outer(r_,d0); E=q[np.argmax(fn(q)>0)]; er=.0245
    for s in(1,-1):
        m_=v(s,1,1); e_=(E-d0*er*.50)*m_; d=d0*m_; up=v(0,1,0); fw=np.cross(up,d); fw/=np.linalg.norm(fw); fw*=np.sign(fw[2]); up=np.cross(d,fw); up*=np.sign(up[1])
        def put(g,sx=1.):
            return g
        # iris: dark brown, horizontal pupil, wet highlight
        L.append(ball(tuple(e_),er,0x20130c,14)); L.append(ball(tuple(e_+d*er*.10),er*.955,0x3a2214,14))
        P,F,N,C=ball((0,0,0),1,0x050404,10); B_=np.stack([fw*er*.52,up*er*.24,d*er*.20]); L.append((P@B_+e_+d*er*.90,F,(P@np.stack([fw,up,d])),C))
        P,F,N,C=ball((0,0,0),1,0xffffff,6); L.append((P*er*.13+e_+d*er*.97+up*er*.36+fw*er*.22,F,N,C))
        th=np.linspace(-1.32,1.32,11); lid=lambda k,r,o:[tuple(e_+fw*np.sin(a)*er*1.12+up*k*np.cos(a)*er*r+d*er*(o+.42*np.cos(a))) for a in th]
        dk=int(muzz)
        L.append(horn(lid(1,.72,.28),.0088,.0088,coat,8,0,16)); L.append(horn(lid(1,.60,.44),.0036,.0036,0x17100d,6,0,16)); L.append(horn(lid(-1,.74,.22),.0062,.0062,coat,8,0,16)); L.append(horn(lid(-1,.62,.36),.0028,.0028,0x17100d,6,0,16))
        # lashes angled down and forward from the upper lid
        for a in np.linspace(-.9,1.0,11): o=e_+fw*np.sin(a)*er*1.08+up*np.cos(a)*er*.62+d*er*(.46+.42*np.cos(a)); L.append(horn([o,o+d*.012-up*.002+fw*.003,o+d*.021-up*.009+fw*.006],.0011,.0003,0x14100e,3,0,4))
    # Mane: fine overlapping hair locks in three depths, falling mostly to one side, and a forelock.
    rng=np.random.default_rng(5)
    for i in range(320):
        u=(i+rng.random())/320; a=v(0,1.70+.585*u,.555+.515*u+.05*np.sin(u*3)); w=.088+.022*(i%3)+.008*rng.normal(); l=.34*(1-.38*u)*(.72+.45*rng.random()); s=1 if i%7 else -1; tint=1+.13*rng.normal(); wv=.005*rng.normal()
        q=[a,a+v(s*w*.62,.018,-.010),a+v(s*(w+.052),-l*.42,.012+wv),a+v(s*(w+.040+.01*rng.normal()),-l*.75,.018-wv),a+v(s*(w+.030+.007*rng.normal()),-l,.028+2.4*wv)]; P,F,N,C=lock(q,.0135+.004*rng.random(),mane,(s,.25,.05)); C=np.clip(C*tint,0,1); L.append((P,F,N,C))
    for i in range(60): x=(i-29.5)*.00165; y_=.02*rng.normal(); L.append(lock([(x,2.285,1.055),(x*1.7,2.283,1.14),(x*2.3+.006*rng.normal(),2.18,1.246),(x*2.2+.01*rng.normal(),2.05+y_,1.342)],.0080,mane,(0,.45,1.)))
    # bridle cut from the head's own surface
    for test,tr in ((lambda P:np.abs((P[...,2]-1.43)*.72-(P[...,1]-1.86)*.69)-.012,420),):
        L.append(shell(lambda P,test=test:np.maximum.reduce([fn(P)-.010,-(fn(P)+.008),test(P),1.62-P[...,1],1.02-P[...,2]]),((-.2,1.6,.95),(.2,2.36,1.65)),.0085,tr,0x3d2417,0))
    # The browband follows the forehead below the ears, well clear of the eyes.
    bb=[]
    for a in np.linspace(-1.25,1.25,15):
        d_=v(np.sin(a),.62*np.cos(a)+.30,.78*np.cos(a)); d_/=np.linalg.norm(d_); q_=v(0,2.12,1.09)+np.outer(np.linspace(0,.34,500),d_); h_=np.argmax(fn(q_)>0); bb.append(tuple(q_[h_]+d_*.003))
    L.append(horn(bb,.0065,.0065,0x3d2417,6,0,28))
    for s in(1,-1): L.append(horn([(s*.112,2.21,1.10),(s*.124,2.06,1.21),(s*.112,1.93,1.35),(s*.092,1.83,1.45)],.0085,.0085,0x3d2417,6)); L.append(horn([(s*.095,1.80,1.49),(s*.19,1.72,1.18),(s*.24,1.72,.80),(s*.17,1.80,.40)],.007,.007,0x3d2417,5)); L.append(ball((s*.095,1.812,1.485),.017,0xc79a4a,6,(.5,1,1)))
    out['neck']=cat(L)
    L=[]; 
    for i in range(170):
        a=i*2.4; r=.058*np.sqrt(i/170); x,z=r*np.cos(a),r*np.sin(a)*.7; q=[(x*.4,.02,z*.3),(x*1.2,.0,-.09+z),(x*2.0+.008*rng.normal(),-.35,-.20+z*1.6),(x*2.6+.02*rng.normal(),-.72,-.20+z*2.1+.02*rng.normal()),(x*2.0+.03*rng.normal(),-1.0-.16*rng.random(),-.15+z*1.7+.03*rng.normal())]; P,F,N,C=lock(q,.0130+.004*rng.random(),mane,(x+1e-3,.1,z-.03),8); L.append((P,F,N,np.clip(C*(1+.2*rng.normal()),0,1)))
    out['tail']=cat(L)
    for e,k in((1,'fore'),(-1,'hind')):
        P,F,N=mesh(lambda q:U(q,upper(e),.05),(-.2,-.85,-.26),(.2,.30,.26),.0125,900); C=np.tile(c0,(len(P),1)); d=sm(-.45,-.72,P[:,1])[:,None]; C=C*(1-d*sock[0])+m0*d*sock[0]; out[k]=(P,F,N,C)
    P,F,N=mesh(lambda q:U(q,lower(1),.022),(-.09,-.58,-.11),(.09,.10,.16),.009,800); d=sm(-.22,-.28,P[:,1])[:,None]; b=c0*(1-sock[0])+m0*sock[0]; C=b*(1-d*sock[1])+.72*d*sock[1]; H,G,M=mesh(lambda q:U(q,hoof,.02),(-.10,-.62,-.03),(.10,-.46,.18),.009,320); out['shin']=cat([(P,F,N,C),(H,G,M,np.tile(lin(rgb(0x2a221e)),(len(H),1)))])
    return out
# ---------------- wild quadrupeds in one mesh, matched to the shader's landmarks ----------------
def quad(kind):
    st=kind in('Stag','Dune oryx','Alpine ibex'); h=1.06 if st else .71; hy=h+(.67 if st else .27); x=.145 if st else .160
    if st:
        B=[('e',(0,h+.03,.10),(.185,.235,.42)),('e',(0,h+.06,-.12),(.165,.205,.50)),('e',(0,h+.05,.42),(.165,.265,.25)),('e',(0,h+.06,-.42),(.175,.215,.30)),('e2',(.10,h-.02,.46),(.085,.23,.14)),('e2',(.115,h+.0,-.50),(.09,.26,.17)),('e',(0,h+.13,-.66),(.10,.13,.16)),
           ('c',(0,h+.10,.50),(0,hy-.06,.70),.158,.088,.78),('c',(0,h-.05,.58),(0,hy-.16,.75),.10,.062,.8),('e',(0,hy+.01,.77),(.082,.092,.115)),('c',(0,hy-.005,.82),(0,hy-.075,1.06),.070,.040,.92),('e',(0,hy-.082,1.075),(.040,.040,.045)),('e2',(.070,hy+.028,.845),(.020,.022,.030)),('e2',(.072,hy+.018,.855),(.013,.014,.018),dict(cut=1,k=.008)),('c2',(.075,hy+.075,.735),(.225,hy+.145,.70),.030,.010,.9),('c2',(.105,hy+.098,.752),(.205,hy+.140,.718),.018,.006,dict(cut=1,k=.008)),('e',(0,hy-.115,1.09),(.05,.005,.045),dict(cut=1,k=.008)),('c',(0,h+.10,-.76),(0,h-.02,-.88),.045,.030)]
        for z,e in((.47,1),(-.50,-1)):
            kz=z+(.0 if e>0 else .055); az=z+(-.01 if e>0 else -.115)
            B+=[('c2',(x*.86,h-.10,z),(x,h*.60,kz),.090 if e>0 else .105,.050),('c2',(x,h*.62,kz),(x,h*.385,az),.048,.030),('e2',(x,h*.385,az),(.030,.042,.038)),('c2',(x,h*.385,az),(x,.115,z-.015),.027,.021),('c2',(x,.12,z-.015),(x,.055,z+.03),.026,.026)]
        k,res,tr=.055,.0135,6400
    else:
        w=kind=='Wolf'; bear=kind=='Bear'; f=.92 if w else 1.0
        B=[('e',(0,h+.02,.12),(.185*f,.20*(1.06 if w else 1.1),.40)),('e',(0,h+.05,.42),(.185*f,.235,.25)),('e',(0,h+.02,-.40),(.165*f,.185,.32)),('e',(0,h+.055 if not w else h+.04,-.10),(.180*f,.185 if not w else .195,.52)),('e',(0,h+.10,-.30),(.135*f,.13,.40)),('e2',(.125*f,h+.0,.46),(.082,.23,.15)),('e2',(.12*f,h-.03,-.50),(.085,.24,.18)),('c',(0,h+.12,.50),(0,hy-.01,.72),.175*f,.135*f)]
        if w: B+=[('e',(0,hy+.005,.77),(.112,.100,.125)),('c',(0,hy-.01,.84),(0,hy-.055,1.075),.066,.034,.95),('c',(0,hy-.06,.84),(0,hy-.085,1.03),.045,.022),('e2',(.055,hy-.035,.80),(.055,.075,.09)),('c2',(.062,hy+.07,.73),(.082,hy+.185,.715),.038,.007,.75),('c2',(.066,hy+.09,.758),(.083,hy+.165,.738),.018,.005,dict(cut=1,k=.008)),('e',(0,hy-.040,1.112),(.024,.020,.020)),('e',(0,h+.03,.60),(.155,.25,.17)),('e2',(.085,hy-.05,.70),(.060,.11,.075)),('c',(0,h+.06,-.68),(0,h-.12,-.96),.055,.075),('c',(0,h-.12,-.96),(0,h-.36,-1.10),.075,.030)]
        elif bear: B+=[('e',(0,hy+.0,.79),(.125,.130,.150)),('c',(0,hy-.02,.86),(0,hy-.055,1.02),.070,.050),('e',(0,hy-.028,1.050),(.032,.026,.022)),('e2',(.07,hy-.05,.80),(.060,.085,.09)),('e2',(.082,hy+.120,.735),(.036,.045,.022)),('e2',(.084,hy+.120,.757),(.022,.030,.014),dict(cut=1,k=.01)),('e',(0,h+.02,-.62),(.12,.15,.16)),('e',(0,h+.05,-.80),(.045,.05,.05))]
        else: B+=[('e',(0,hy+.0,.79),(.150,.135,.150)),('e',(0,hy-.03,.90),(.098,.082,.120)),('e2',(.047,hy-.058,.985),(.056,.045,.055)),('e',(0,hy-.10,.955),(.060,.040,.070)),('e2',(.105,hy-.045,.80),(.070,.095,.090)),('e',(0,hy+.018,.985),(.036,.034,.066)),('e2',(.108,hy+.125,.735),(.050,.055,.026)),('e2',(.110,hy+.125,.762),(.032,.036,.016),dict(cut=1,k=.01)),('c',(0,h+.08,-.66),(0,h-.12,-.90),.050,.040),('c',(0,h-.12,-.90),(0,h-.33,-1.10),.040,.038),('c',(0,h-.33,-1.10),(0,h-.28,-1.30),.038,.036)]
        for z,e in((.47,1),(-.49,-1)):
            kz=z+(-.02 if e>0 else .075); az=z+(-.02 if e>0 else -.10); t=.92 if w else 1.12
            B+=[('c2',(x*f*.9,h-.06,z),(x*f,h*.55,kz),.095*t,.058*t),('c2',(x*f,h*.56,kz),(x*f,h*.36,az),.055*t,.037*t),('c2',(x*f,h*.36,az),(x*f,.09,z-.02),.036*t,.034*t),('e2',(x*f,.050,z+.035),(.050*t,.046*t,.078*t))]
            for j in(-1,0,1): B.append(('e2',(x*f+j*.027*t,.036,z+.095*t),(.0175*t,.024*t,.030*t),dict(k=.014)))
        k,res,tr=.055,.0125,7000
    fn=lambda P:U(P,B,k); lo=(-.34,-.005,-1.42 if not st else -1.0); hi=(.34,hy+.26,1.2); Q,F,N=mesh(fn,lo,hi,res,tr); Y,Z=Q[:,1],Q[:,2]; X=np.abs(Q[:,0]); L=[]
    base={'Stag':0x8a5736,'Dune oryx':0xcdb089,'Alpine ibex':0x6f5747,'Wolf':0x6a6561,'Tiger':0xdd7826,'Bear':0x5a3a24}[kind]; C=np.tile(lin(rgb(base)),(len(Q),1)); mixc=lambda m,c:C*(1-m[:,None])+lin(rgb(c))*m[:,None]
    if st:
        C=mixc(sm(h-.10,h-.20,Y)*sm(-.2,-.6,N[:,1])*(np.abs(Z)<.75),0xcdb497 if kind!='Alpine ibex' else 0xb5a48f); C=mixc(sm(h*.62,h*.40,Y)*.55,0x54362a if kind!='Dune oryx' else 0x3a2a22); C=mixc(sm(-.70,-.80,Z)*(Y>h-.15)*.85,0xe4d3b6); C=mixc(sm(.96,1.06,Z)*(Y>hy-.2)*.7,0x4c3428); C=mixc(sm(1.098,1.108,Z),0x17110f); C=mixc(sm(.075,.045,Y),0x1f1815); C=mixc(sm(.60,.75,Z)*sm(-.1,-.6,N[:,1])*(Y<hy-.02)*.7,0xd9c5a8); C=mixc((X>.13)*(Y>hy+.05)*(N[:,2]>.2)*.7,0xd9c0a6); C=mixc(sm(h+.18,h+.27,Y)*(Z<.4)*.35,0x4a2e20)
        if kind=='Dune oryx': C=mixc(sm(.09,.02,np.abs(X-.055))*sm(.84,.90,Z)*(Y>hy-.09)*(Y<hy+.06),0x2c201b)
        if kind=='Stag': 
            for s in(1,-1):
                b=v(s*.045,hy+.085,.735); beam=[b,b+v(s*.09,.14,-.09),b+v(s*.20,.33,-.13),b+v(s*.20,.52,-.02),b+v(s*.13,.66,.06)]; L.append(horn(beam,.020,.006,0xb79a76,8,.07)); L.append(horn([b+v(s*.015,.02,.0),b+v(s*.05,.07,.12),b+v(s*.05,.17,.20)],.013,.004,0xc9ae8b,7)); L.append(horn([b+v(s*.13,.20,-.105),b+v(s*.18,.25,.03),b+v(s*.17,.37,.10)],.012,.003,0xc9ae8b,7)); L.append(horn([b+v(s*.205,.38,-.115),b+v(s*.30,.47,-.10),b+v(s*.33,.60,-.05)],.012,.003,0xd6bf9f,7)); L.append(horn([b+v(s*.20,.50,-.03),b+v(s*.27,.62,.0),b+v(s*.27,.73,.05)],.010,.003,0xd6bf9f,7))
        if kind=='Dune oryx':
            for s in(1,-1): b=v(s*.035,hy+.085,.75); L.append(horn([b,b+v(s*.03,.28,-.13),b+v(s*.05,.55,-.29),b+v(s*.055,.80,-.48)],.019,.004,0x2b2320,8,.12))
        if kind=='Alpine ibex':
            for s in(1,-1): b=v(s*.045,hy+.085,.75); L.append(horn([b,b+v(s*.05,.24,.0),b+v(s*.13,.40,-.18),b+v(s*.20,.38,-.42),b+v(s*.23,.22,-.56)],.036,.007,0x5d4c3e,9,.16))
            L.append(horn([(0,hy-.09,.95),(0,hy-.19,.95),(0,hy-.28,.93)],.030,.006,0x4a392e,7))
        eye=(.0745,hy+.021,.858); er=.0200
    elif kind=='Wolf':
        C=mixc(sm(h+.06,h-.12,Y)*sm(.3,-.4,N[:,1])*.75,0xc9beb0); C=mixc(sm(.86,.98,Z)*sm(hy-.02,hy-.06,Y)*.9,0xe4dccf); C=mixc(sm(h*.6,h*.3,Y)*.5,0xa8998a); C=mixc(sm(1.095,1.105,Z),0x14100f); C=mixc(sm(-.98,-1.08,Z)*.8,0x2b2724); eye=(.050,hy+.028,.868); er=.0165
    elif kind=='Tiger':
        C=mixc(sm(.88,.95,Z)*sm(hy-.0,hy-.05,Y),0xffe8c8); C=mixc(sm(1.035,1.047,Z)*(np.abs(Y-(hy+.012))<.022),0xb0605a); C=mixc((np.abs(X-.108)<.05)*(Y>hy+.10)*sm(.2,-.3,N[:,2]),0x1d1614); C=mixc(((X-.062)**2+(Y-hy-.047)**2<.030**2)*(Z>.88)*.8,0xfff0d8); eye=(.062,hy+.038,.918); er=.0195
    else:
        C=mixc(sm(.88,.98,Z)*(Y>hy-.2)*.8,0x9a7450); C=mixc(sm(h*.5,h*.2,Y)*.45,0x2e1d14); C=mixc(sm(1.058,1.066,Z),0x120d0b); eye=(.052,hy+.032,.902); er=.0135
    col={'Tiger':0xd9a03a,'Wolf':0xc9973f}.get(kind,0x1a110d)
    L=[(Q,F,N,C)]+L
    # seat each eyeball in the finished surface, looking out along its own axis
    d0=v(.80,.10,.42) if st else v(.42,.16,.89) if kind!='Wolf' else v(.50,.20,.84); d0/=np.linalg.norm(d0); c0=v(eye[0]*(.35 if st else .75),eye[1],eye[2]-(.0 if st else .06)); r_=np.linspace(0,.25,400); q=c0+np.outer(r_,d0); f0=fn(q); k0=np.argmax(f0>0); E=q[k0]-d0*er*.42
    for s in(1,-1):
        e_=E*v(s,1,1); d=d0*v(s,1,1); L.append(ball(tuple(e_-d*er*.12),er*1.22,0x15100e)); L.append(ball(tuple(e_+d*er*.12),er,col))
        if col!=0x1a110d: L.append(ball(tuple(e_+d*er*.70),er*.52,0x080605,6))
        L.append(ball(tuple(e_+d*er*1.02+v(0,er*.38,0)),er*.17,0xffffff,5))
    if kind=='Tiger':
        rng=np.random.default_rng(2)
        for s in(1,-1):
            for i in range(6): a=v(s*(.055+.008*i%.03),hy-.055-.008*(i%3),1.015); L.append(horn([a,a+v(s*.09,-.005-.012*(i%3),.02),a+v(s*.19,-.035-.02*(i%3),-.02)],.0012,.0004,0xf7efe2,3))
    if kind=='Bear':
        P,F,N,C=cat(L); z=P[:,2]; P=P*v(1.50,1.33,1.18); P[:,1]+=.10*np.exp(-((z-.40)/.22)**2)*sm(.75,1.0,P[:,1]); N=N/v(1.50,1.33,1.18); N/=np.linalg.norm(N,axis=1,keepdims=True); return P,F,N,C
    return cat(L)
def store(B,g):
    P,F,N,C=g; P0=P[F.reshape(-1)]; bv=BVHTree.FromPolygons([Vector(p) for p in P],F.tolist()); A=ao(P,N,bv,18,.30); C=C*(.35+.65*A)[:,None]; K=np.where(C<=.0031308,C*12.92,1.055*np.clip(C,1e-6,None)**(1/2.4)-.055)
    s=np.abs(P).max()*1.001; return dict(s=float(s),p=B.add(np.round(P/s*32767).astype('<i2')),n=B.add(np.round(N*127).astype('i1')),c=B.add(np.round(np.clip(K,0,1)*255).astype('u1')),i=B.add(F.astype('<u2')),t=len(F))
from mathutils.bvhtree import BVHTree
if __name__=='__main__':
    B=Bin(); out={}
    for k in('Stag','Dune oryx','Alpine ibex','Wolf','Tiger','Bear'): out[k]=store(B,quad(k)); print(k,out[k]['t'],flush=True)
    H={}
    for name,a in dict(grey=(0xb4ada2,0x8f887e,(.45,.15),0,0x4f4540),bay=(0x7a3f22,0x17110f,(.85,.9),1,0x2c1d18),dark=(0x3f2a22,0x120d0c,(.6,.0),0,0x1c1412),cream=(0xd8c19a,0xefe4cd,(.0,.6),1,0x8a6a58),chestnut=(0x86462a,0x6d3a22,(.1,.9),1,0x4a2a20)).items():
        g=build_horse(*a); H[name]={k:store(B,x) for k,x in g.items()}; print(name,sum(x['t'] for x in H[name].values()),flush=True)
    raw=b''.join(B.b); s='// Sculpted wildlife and horses. Built by tools/fauna, see assets/SOURCES.md.\nconst faunaPack={meta:'+json.dumps(dict(wild=out,horse=H),separators=(',',':'))+',data:"'+base64.b64encode(gzip.compress(raw,9)).decode()+'"};\n'; open('/home/claude/game/assets/fauna.js','w').write(s); print('js',len(s))
