"""Sculpts the jungle and savannah animals into assets/jungle_fauna.js.
Smooth unions of capsules and ellipsoids, meshed, reduced and coloured. No outside data.
Needs numpy, scipy, scikit-image and fast-simplification. Quadrupeds share the leg
landmarks of the tiger or the stag, so systems/gaits.js moves them."""
import numpy as np, json, gzip, base64, sys, os
from skimage.measure import marching_cubes
from scipy.interpolate import CubicSpline
import fast_simplification
v=lambda *a:np.array(a,float)
def cap(P,a,b,ra,rb,sx=1.):
    a,b=v(*a),v(*b); S=v(1/sx,1,1); p=(P-a)*S; d=(b-a)*S; h=np.clip((p@d)/(d@d+1e-9),0,1); return (np.linalg.norm(p-h[...,None]*d,axis=-1)-(ra+(rb-ra)*h))*min(1,sx)
def ell(P,c,r):
    q=(P-v(*c))/v(*r); k=np.linalg.norm(q,axis=-1); g=np.linalg.norm(q/v(*r),axis=-1); return k*(k-1)/(g+1e-6)
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b+(a-b)*h-k*h*(1-h)
def U(P,parts,k=.06):
    d=None
    for p in parts:
        o=p[-1] if isinstance(p[-1],dict) else {}; q=p[:-1] if o else p; kk=o.get('k',k)
        for s in ((1,-1) if q[0].endswith('2') else (1,)):
            R=P*v(s,1,1); f=cap(R,*q[1:]) if q[0][0]=='c' else ell(R,*q[1:]); d=f if d is None else (-smin(-d,f,kk) if o.get('cut') else smin(d,f,kk))
    return d
def mesh(fn,lo,hi,res,tris):
    ax=[np.arange(l,h+res,res) for l,h in zip(lo,hi)]; G=np.stack(np.meshgrid(*ax,indexing='ij'),-1); D=fn(G); A,F,_,_=marching_cubes(D,0,spacing=(res,)*3); A=A+v(*lo)
    if len(F)>tris: A,F=fast_simplification.simplify(A.astype('f4'),F.astype('i4'),1-tris/len(F)); A=A.astype(float)
    e=.004; N=np.stack([fn(A+v(*(e if j==i else 0 for j in range(3))))-fn(A-v(*(e if j==i else 0 for j in range(3)))) for i in range(3)],-1); N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
    c=np.cross(A[F[:,1]]-A[F[:,0]],A[F[:,2]]-A[F[:,0]])
    if (c*N[F[:,0]]).sum()<0: F=F[:,::-1]
    ao=np.ones(len(A))
    for h,w in ((.03,.30),(.07,.25),(.14,.25)): ao-=w*np.clip(1-fn(A+N*h)/h,0,1)
    return A,F,N,np.clip(ao,.25,1)
rgb=lambda c:v(c>>16&255,c>>8&255,c&255)/255
lin=lambda c:np.where(c<.04045,c/12.92,((c+.055)/1.055)**2.4)
def sm(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def vnoise(P,s):
    q=P/s; i=np.floor(q).astype(int); f=q-i; f=f*f*(3-2*f); h=lambda a:np.modf(np.abs(np.sin(a@v(127.1,311.7,74.7))*43758.5453))[0]; r=0
    for a in(0,1):
        for b in(0,1):
            for c in(0,1): r=r+h(i+np.array([a,b,c]))*np.prod(np.where([a,b,c],f,1-f),axis=1)
    return r
def ball(c,r,col,n=9,sq=(1,1,1)):
    th=np.linspace(0,np.pi,n); m=2*n; ph=np.linspace(0,2*np.pi,m,endpoint=False); P=np.array([[np.sin(a)*np.cos(b),np.cos(a),np.sin(a)*np.sin(b)] for a in th for b in ph]); F=np.array([[i*m+j,(i+1)*m+(j+1)%m,i*m+(j+1)%m] for i in range(n-1) for j in range(m)]+[[i*m+j,(i+1)*m+j,(i+1)*m+(j+1)%m] for i in range(n-1) for j in range(m)]); return P*r*v(*sq)+v(*c),F,P,np.tile(lin(rgb(col)),(len(P),1))
def horn(pts,r0,r1,col,n=8,ridge=0,m=18):
    pts=np.array(pts,float); u=np.linspace(0,1,m); C=CubicSpline(np.linspace(0,1,len(pts)),pts)(u); T_=np.gradient(C,axis=0); T_/=np.linalg.norm(T_,axis=1,keepdims=True); A=np.cross(T_,[.1,.2,1]); A/=np.linalg.norm(A,axis=1,keepdims=True); B=np.cross(T_,A); th=np.linspace(0,2*np.pi,n,endpoint=False); r=(r0+(r1-r0)*u**.8)*(1+ridge*(np.arange(m)%2)); c_=np.cos(th); s_=np.sin(th)
    P=np.concatenate([C[i]+r[i]*(np.outer(c_,A[i])+np.outer(s_,B[i])) for i in range(m)]); N=np.concatenate([np.outer(c_,A[i])+np.outer(s_,B[i]) for i in range(m)]); F=[]
    for i in range(m-1):
        for j in range(n): a,b=i*n+j,i*n+(j+1)%n; F+=[[a,b,a+n],[b,b+n,a+n]]
    return P,np.array(F),N,lin(rgb(col))*np.repeat(.62+.5*u,n)[:,None]
def lock(pts,w,col,out,m=6,tip=None):
    "A flat tapering lock of hair or a feather, slightly cupped, facing outward."
    pts=np.array(pts,float); u=np.linspace(0,1,m); C=CubicSpline(np.linspace(0,1,len(pts)),pts)(u); T_=np.gradient(C,axis=0); T_/=np.linalg.norm(T_,axis=1,keepdims=True); o=v(*out); S=np.cross(T_,o); S/=np.linalg.norm(S,axis=1,keepdims=True)+1e-9; O=np.cross(S,T_); W=w*np.minimum(1,.5+u*2.2)*(1-u**4*.8 if tip else 1-u**2.4*.93); k=np.array([-1,0,1])
    P=np.concatenate([C+S*(W*a)[:,None]+O*(W*.22*(1-a*a))[:,None] for a in k]); N=np.concatenate([O*(1-.4*abs(a))+S*a*.5 for a in k]); N/=np.linalg.norm(N,axis=1,keepdims=True); F=[]
    for j in range(2):
        for i in range(m-1): a,b=j*m+i,(j+1)*m+i; F+=[[a,b,a+1],[b,b+1,a+1]]
    c0=lin(rgb(col)); c1=c0 if tip is None else lin(rgb(tip)); g=(c0*(1-sm(.35,.75,u))[:,None]+c1*sm(.35,.75,u)[:,None])*(.75+.35*u)[:,None]; return P,np.array(F),N,np.concatenate([g*(1.12 if a==0 else .85) for a in k])
def cat(L):
    o=0;P=[];F=[];N=[];C=[]
    for p,f,n,c in L: P.append(p);F.append(f+o);N.append(n);C.append(c);o+=len(p)
    return [np.concatenate(x) for x in(P,F,N,C)]
def eyes(L,fn,at,d0,er,col,slit=.5):
    d0=v(*d0); d0/=np.linalg.norm(d0); q=v(*at)+np.outer(np.linspace(0,.3,500),d0); E=q[np.argmax(fn(q)>0)]-d0*er*.42
    for s in(1,-1):
        e=E*v(s,1,1); d=d0*v(s,1,1); L.append(ball(e-d*er*.12,er*1.22,0x120d0b)); L.append(ball(e+d*er*.12,er,col)); L.append(ball(e+d*er*.70,er*slit,0x060403,6)); L.append(ball(e+d*er*1.02+v(0,er*.38,0),er*.17,0xffffff,5))
class Paint:
    def __init__(s,n,c): s.C=np.tile(lin(rgb(c)),(n,1))
    def __call__(s,m,c): m=np.clip(m,0,1)[:,None]; s.C=s.C*(1-m)+lin(rgb(c))*m
# ---- Quadrupeds that share the tiger's or the stag's landmarks ----
def paw_legs(h,x,f,t,toes=True,ft=1.):
    B=[]
    for z,e in((.47,1),(-.49,-1)):
        kz=z+(-.02 if e>0 else .075); az=z+(-.02 if e>0 else -.10)
        B+=[('c2',(x*f*.9,h-.06,z),(x*f,h*.55,kz),.095*t,.060*t),('c2',(x*f,h*.56,kz),(x*f,h*.36,az),.057*t,.039*t),('c2',(x*f,h*.36,az),(x*f,.09,z-.02),.038*t,.036*t),('e2',(x*f,.050,z+.035),(.050*t*ft,.046*t,.078*t))]
        if toes:
            for j in(-1,0,1): B.append(('e2',(x*f+j*.027*t,.036,z+.095*t),(.0175*t,.024*t,.030*t),dict(k=.014)))
    return B
def lion(male):
    h=.71; hy=h+.27; B=[('e',(0,h+.02,.12),(.185,.215,.40)),('e',(0,h+.05,.42),(.185,.235,.25)),('e',(0,h+.02,-.40),(.160,.180,.32)),('e',(0,h+.05,-.10),(.172,.178,.52)),('e2',(.125,h,.46),(.082,.23,.15)),('e2',(.12,h-.03,-.50),(.085,.24,.18)),('c',(0,h+.12,.50),(0,hy-.01,.72),.175,.135),
      ('e',(0,hy,.79),(.140,.130,.155)),('e',(0,hy-.035,.92),(.088,.078,.130)),('e2',(.044,hy-.060,1.005),(.052,.044,.055)),('e',(0,hy-.108,.97),(.054,.040,.070)),('e2',(.100,hy-.045,.80),(.062,.085,.085)),('e',(0,hy+.014,1.0),(.040,.034,.070)),('e2',(.108,hy+.112,.735),(.046,.050,.026)),('e2',(.110,hy+.112,.762),(.030,.032,.016),dict(cut=1,k=.01)),
      ('c',(0,h+.08,-.66),(0,h-.12,-.90),.045,.030),('c',(0,h-.12,-.90),(0,h-.34,-1.06),.030,.024),('c',(0,h-.34,-1.06),(0,h-.30,-1.24),.024,.022)]+paw_legs(h,.160,1.,1.10)
    fn=lambda P:U(P,B,.055); P,F,N,A=mesh(fn,(-.34,-.005,-1.42),(.34,hy+.3,1.2),.0125,7000); Y,Z=P[:,1],P[:,2]; X=np.abs(P[:,0]); c=Paint(len(P),0xc08a4c); c(sm(h-.05,h-.18,Y)*sm(.2,-.5,N[:,1])*.8,0xe2c79c); c(sm(.0,1.,vnoise(P,.05))*.18,0x8d5f31); c(sm(.90,.97,Z)*sm(hy-.01,hy-.06,Y)*.9,0xf0dfc0); c(sm(1.050,1.062,Z)*(np.abs(Y-hy-.008)<.024),0x4a2c28); c((np.abs(X-.108)<.05)*(Y>hy+.09)*sm(.2,-.3,N[:,2])*.8,0x3a261b); c(((X-.060)**2+(Y-hy-.040)**2<.027**2)*(Z>.88)*.7,0xf3e2c4); c((X<.012)*sm(1.02,1.04,Z)*(Y<hy-.02),0x2a1713)
    L=[(P,F,N,c.C*A[:,None])]; eyes(L,fn,(.046,hy+.030,.86),(.40,.16,.90),.0185,0xc98a2e,.42); rng=np.random.default_rng(3); tail=v(0,h-.30,-1.24)
    for i in range(34): a=i*2.4; d=v(np.cos(a)*.05,np.sin(a)*.05,-.13-.06*rng.random()); L.append(lock([tail+v(0,0,.05),tail+d*.5+v(0,.01,0),tail+d+v(0,-.03,0)],.012,0x2c1a12,(np.cos(a),np.sin(a),.1)))
    if male:
        for i in range(760): # mane: rings of locks from the brow back over the shoulders
            u=(i+rng.random())/760; ring=u**.8; a=rng.uniform(-np.pi*.98,np.pi*.98); zc=.80-.42*ring; yc=hy-.02-.13*ring; r=.128+.085*ring; low=max(0,-np.cos(a)); base=v(np.sin(a)*r*.92,yc+np.cos(a)*r*(1.05+.35*low*ring),zc+.02*rng.normal()); out=v(np.sin(a),np.cos(a)*.9,.25-.5*ring); out/=np.linalg.norm(out); l=(.15+.13*ring+.07*low)*(.8+.4*rng.random()); back=v(0,-.62-.4*low,-.70); p1=base+out*l*.42+back*l*.18; p2=base+out*l*.55+back*l*.85+v(.012*rng.normal(),0,.012*rng.normal()); col=[0xb67b3c,0x9a6230,0x74431f,0x4a2917,0x2f1b12][min(4,int(ring*3.6+low*1.1+rng.random()))]; L.append(lock([base-out*.03,p1,p2],.021+.006*rng.random(),col,out))
    for s in(1,-1):
        for i in range(6): a=v(s*(.052+.003*i),hy-.055-.008*(i%3),1.03); L.append(horn([a,a+v(s*.08,-.005-.012*(i%3),.02),a+v(s*.16,-.035-.02*(i%3),-.02)],.0012,.0004,0xf7efe2,3,0,6))
    return cat(L)
def tapir():
    h=.71; hy=h+.24; B=[('e',(0,h+.02,.12),(.235,.245,.42)),('e',(0,h+.06,.42),(.200,.235,.26)),('e',(0,h+.045,-.36),(.235,.255,.36)),('e',(0,h+.02,-.12),(.245,.260,.50)),('e2',(.13,h-.02,.46),(.085,.23,.15)),('e2',(.13,h-.02,-.50),(.100,.25,.19)),('c',(0,h+.11,.48),(0,hy-.02,.74),.180,.130),('c',(0,hy-.01,.74),(0,hy-.075,.99),.118,.074,.86),('e',(0,hy+.035,.80),(.082,.085,.14)),('c',(0,hy-.075,.99),(0,hy-.135,1.13),.060,.042,.9),('c',(0,hy-.135,1.13),(0,hy-.215,1.165),.041,.034,.95),('e',(0,hy-.150,.98),(.058,.040,.10)),('e2',(.082,hy+.115,.665),(.030,.055,.022)),('e2',(.084,hy+.115,.685),(.019,.040,.012),dict(cut=1,k=.008)),('e',(0,h+.06,-.72),(.05,.075,.05)),('e2',(.020,hy-.222,1.192),(.010,.010,.012),dict(cut=1,k=.006))]+paw_legs(h,.160,1.,1.04)
    fn=lambda P:U(P,B,.060); P,F,N,A=mesh(fn,(-.36,-.005,-.95),(.36,hy+.25,1.28),.0125,6600); Y,Z=P[:,1],P[:,2]; X=np.abs(P[:,0]); w=.035*(vnoise(P,.05)-.5); c=Paint(len(P),0x26221f); c(sm(.20,.13,Z+w+.10*(Y-h))*sm(-.80,-.72,Z)*sm(h*.62,h*.74,Y+w+.10*sm(-.3,-.6,Z)),0xd9d4c8); c(sm(0,1,vnoise(P,.03))*.16,0x4b4038); c((Y>hy+.145)*(np.abs(X-.085)<.05),0xe8e2d6); c(sm(1.15,1.19,Z)*.6,0x5b4a45); c(sm(.045,.02,Y)*(Z*0+1)*.7,0x8a7a68); L=[(P,F,N,c.C*A[:,None])]; eyes(L,fn,(.045,hy+.005,.865),(.90,.12,.38),.0125,0x1f140d,.4); return cat(L)
def gazelle():
    h=1.06; hy=h+.67; x=.145; B=[('e',(0,h+.03,.10),(.165,.215,.42)),('e',(0,h+.06,-.12),(.150,.180,.50)),('e',(0,h+.05,.42),(.150,.245,.25)),('e',(0,h+.07,-.42),(.165,.205,.30)),('e2',(.10,h-.02,.46),(.075,.22,.13)),('e2',(.110,h+.0,-.50),(.085,.25,.17)),('e',(0,h+.14,-.66),(.085,.11,.14)),('c',(0,h+.10,.50),(0,hy-.06,.70),.135,.076,.78),('c',(0,h-.03,.56),(0,hy-.16,.75),.085,.055,.8),('e',(0,hy+.01,.77),(.078,.088,.110)),('c',(0,hy-.005,.82),(0,hy-.070,1.04),.066,.036,.92),('e',(0,hy-.076,1.055),(.035,.036,.040)),('c2',(.070,hy+.075,.735),(.175,hy+.165,.70),.028,.009,.9),('c2',(.085,hy+.090,.745),(.165,hy+.155,.715),.016,.005,dict(cut=1,k=.008)),('c',(0,h+.14,-.76),(0,h-.12,-.86),.026,.014)]
    for z,e in((.47,1),(-.50,-1)):
        kz=z+(0 if e>0 else .055); az=z+(-.01 if e>0 else -.115); B+=[('c2',(x*.86,h-.10,z),(x,h*.60,kz),.080 if e>0 else .096,.044),('c2',(x,h*.62,kz),(x,h*.385,az),.041,.026),('e2',(x,h*.385,az),(.027,.038,.034)),('c2',(x,h*.385,az),(x,.115,z-.015),.023,.018),('c2',(x,.12,z-.015),(x,.055,z+.03),.023,.024)]
    fn=lambda P:U(P,B,.055); P,F,N,A=mesh(fn,(-.34,-.005,-1.0),(.34,hy+.26,1.2),.0135,6000); Y,Z=P[:,1],P[:,2]; X=np.abs(P[:,0]); c=Paint(len(P),0xb87b43); c(sm(0,1,vnoise(P,.06))*.15,0x8f5a2e); belly=sm(h-.015,h-.045,Y+.05*Z)*(np.abs(Z)<.8); c(belly*(X>0)*(Y>h*.55),0xf1e8d8); band=sm(.045,.022,np.abs(Y+.05*Z-(h+.012)))*(np.abs(Z)<.56)*sm(.06,.10,X); c(band,0x2f1d14); c(sm(h*.60,h*.40,Y)*.45,0xe3cfae); c(sm(-.68,-.76,Z)*(Y>h-.12)*(X<.10),0xf4ecdf); c(sm(h-.03,h-.08,Y)*sm(-.80,-.84,Z),0x2a1a13); c(sm(.60,.75,Z)*sm(-.1,-.6,N[:,1])*.8,0xf1e8d8); c(sm(.84,.90,Z)*(X>.026)*(Y>hy-.07)*(Y<hy+.05)*.0+sm(.018,.008,np.abs(Y-(hy+.012-.34*(Z-.86))))*sm(.86,.88,Z)*sm(1.03,1.0,Z)*(X>.025),0x3a2318); c(sm(1.082,1.090,Z),0x15100e); c(sm(.075,.045,Y),0x1b1512); L=[(P,F,N,c.C*A[:,None])]; eyes(L,fn,(.026,hy+.021,.858),(.80,.10,.42),.0195,0x1a110d,.4)
    for s in(1,-1): b=v(s*.040,hy+.080,.755); L.append(horn([b,b+v(s*.02,.16,-.07),b+v(s*.085,.31,-.17),b+v(s*.070,.44,-.17),b+v(s*.035,.52,-.12)],.020,.004,0x2a211d,9,.14,26))
    return cat(L)
# ---- Skinned animals. Bones are listed as name:(parent,head,tail); weights are found in the game ----
def monkey():
    # A long-tailed macaque standing on all fours, nose along +z, about 45 cm at the back.
    B=[('e',(0,.385,.02),(.082,.090,.165)),('e',(0,.400,.13),(.080,.088,.095)),('e',(0,.385,-.13),(.076,.086,.095)),('c',(0,.43,.17),(0,.50,.235),.058,.050),('e',(0,.535,.262),(.066,.066,.072)),('e',(0,.508,.322),(.036,.033,.046)),('e',(0,.552,.316),(.048,.012,.018)),('e2',(.034,.512,.296),(.030,.034,.030)),('e2',(.071,.532,.252),(.012,.026,.020)),('e2',(.079,.532,.257),(.007,.017,.012),dict(cut=1,k=.004)),
      ('c2',(.060,.400,.145),(.072,.245,.135),.036,.022),('c2',(.072,.245,.135),(.072,.075,.150),.022,.014),('c2',(.072,.050,.150),(.072,.018,.195),.016,.013),('c2',(.058,.375,-.135),(.080,.235,-.085),.048,.025),('c2',(.080,.235,-.085),(.078,.075,-.165),.024,.014),('c2',(.078,.040,-.165),(.078,.016,-.095),.017,.013),
      ('c',(0,.42,-.205),(0,.46,-.34),.020,.016),('c',(0,.46,-.34),(0,.40,-.50),.016,.013),('c',(0,.40,-.50),(0,.30,-.64),.013,.011),('c',(0,.30,-.64),(0,.24,-.80),.011,.007)]
    for z in(.195,-.092):
        for j in(-1.5,-.5,.5,1.5): B.append(('c2',(.072+j*.0075,.017,z),(.072+j*.011,.011,z+.045),.0062,.0045,dict(k=.006)))
        B.append(('c2',(.062,.018,z-.025),(.048,.012,z+.004),.0065,.0045,dict(k=.006)))
    fn=lambda P:U(P,B,.022); P,F,N,A=mesh(fn,(-.14,-.004,-.84),(.14,.63,.40),.0062,6400); Y,Z=P[:,1],P[:,2]; X=np.abs(P[:,0]); c=Paint(len(P),0x7d6a4b); c(sm(0,1,vnoise(P,.018))*.4,0x54462f); c(sm(.40,.32,Y)*sm(.2,-.5,N[:,1])*(np.abs(Z)<.2),0xb9ab93); c(sm(.30,.12,Y)*.35,0x8f8067); face=sm(.052,.036,np.hypot(X*.95,(Y-.522)*.95))*sm(.285,.300,Z); c(face,0xb98d74); c(sm(.028,.018,np.hypot(X,Y-.500))*sm(.35,.362,Z)*.6,0x7c5346); c(sm(.012,.007,np.abs(Y-.553))*sm(.31,.325,Z)*(X<.045),0x4b3c28); c((X>.070)*(Y>.50)*(Z>.225)*(Z<.28),0xa37d66); c(sm(.030,.022,Y),0x3b2c25); c(sm(.012,.004,np.abs(X))*sm(.56,.60,Y),0x3c3120); c(sm(.0035,.0015,np.abs(Y-.492))*sm(.345,.355,Z)*(X<.024),0x3a211c); L=[(P,F,N,c.C*A[:,None])]; eyes(L,fn,(.020,.538,.285),(.22,.02,.97),.0082,0x6b3d18,.55); rng=np.random.default_rng(8)
    for i in range(900): # fur tufts along the back, cheeks and crown
        q=P[rng.integers(len(P))]; j=np.argmin(((P-q)**2).sum(1)); n=N[j]
        if q[1]<.30 or q[2]>.30 or q[2]<-.24 or (q[1]>.49 and q[2]>.285): continue
        d=v(0,-.25,-1)+n*.22; d/=np.linalg.norm(d); L.append(lock([q-n*.004,q+n*.0015+d*.013,q+d*.027+n*.002],.0042,[0x75633f,0x65563a,0x7f6d4c][i%3],n,3))
    for s in(1,-1):
        for i in range(26): a=v(s*(.052+.012*rng.random()),.49+.05*rng.random(),.285-.02*rng.random()); L.append(lock([a,a+v(s*.016,-.008,-.012),a+v(s*.022,-.026,-.030)],.0055,0x9c8d74,(s,.1,.4),4))
    bones=dict(body=(None,(0,.385,-.13),(0,.40,.0)),chest=('body',(0,.40,.0),(0,.43,.17)),head=('chest',(0,.46,.19),(0,.54,.30)),armL=('chest',(.060,.400,.145),(.072,.245,.135)),foreL=('armL',(.072,.245,.135),(.072,.06,.150)),handL=('foreL',(.072,.05,.150),(.072,.014,.22)),armR=('chest',(-.060,.400,.145),(-.072,.245,.135)),foreR=('armR',(-.072,.245,.135),(-.072,.06,.150)),handR=('foreR',(-.072,.05,.150),(-.072,.014,.22)),thighL=('body',(.058,.375,-.135),(.080,.235,-.085)),shinL=('thighL',(.080,.235,-.085),(.078,.06,-.165)),footL=('shinL',(.078,.045,-.165),(.078,.014,-.06)),thighR=('body',(-.058,.375,-.135),(-.080,.235,-.085)),shinR=('thighR',(-.080,.235,-.085),(-.078,.06,-.165)),footR=('shinR',(-.078,.045,-.165),(-.078,.014,-.06)),tail1=('body',(0,.42,-.205),(0,.46,-.34)),tail2=('tail1',(0,.46,-.34),(0,.40,-.50)),tail3=('tail2',(0,.40,-.50),(0,.30,-.64)),tail4=('tail3',(0,.30,-.64),(0,.24,-.80)))
    return cat(L),bones
def macaw():
    # Wings spread in flight, nose along +z. Body about 35 cm, tail as long again.
    B=[('e',(0,0,0),(.052,.056,.120)),('e',(0,.012,.075),(.050,.052,.070)),('c',(0,.022,.10),(0,.045,.150),.044,.040),('e',(0,.052,.165),(.040,.042,.050)),('e2',(.022,-.040,-.03),(.020,.026,.040)),('c2',(.024,-.055,-.03),(.024,-.080,-.015),.010,.007),('c2',(.040,.022,.060),(.150,.030,.075),.022,.014),('c2',(.150,.030,.075),(.250,.026,.035),.014,.009)]
    fn=lambda P:U(P,B,.022); P,F,N,A=mesh(fn,(-.28,-.10,-.16),(.28,.13,.24),.0055,3600); Z=P[:,2]; X=np.abs(P[:,0]); Y=P[:,1]; c=Paint(len(P),0xc21a16); c(sm(0,1,vnoise(P,.012))*.25,0x8f0f10); c(sm(.022,.012,np.hypot(Y-.048,Z-.182))*(X>.022),0xf0e4d6); c(sm(-.055,-.068,Y),0x3d3734); L=[(P,F,N,c.C*A[:,None])]
    beak=[(0,.066,.200),(0,.064,.232),(0,.040,.250),(0,.016,.243)]; L.append(horn(beak,.0185,.0025,0xe9dcc4,10)); L.append(horn([(0,.030,.196),(0,.022,.216),(0,.022,.228)],.013,.004,0x1c1917,8)); eyes(L,fn,(.014,.056,.178),(.97,.08,.22),.0062,0xe8d9a0,.5); rng=np.random.default_rng(4)
    for s in(1,-1):
        for r,(n,l0,l1,w,c0,c1,y_) in enumerate(((17,.235,.170,.0165,0x1f5fbd,0x143e8c,.018),(16,.150,.115,.0165,0xe0a81a,0x2c8a4a,.026),(15,.088,.072,.0150,0xc21a16,0xe0a81a,.034),(13,.050,.046,.0140,0xb81614,0xc92a1c,.040))):
            for i in range(n):
                u=i/(n-1); bx=.045+.215*u; bz=(.060+.018*np.sin(u*3.)-.030*max(0,u-.45)*2)-.010*r*0; a=-.06+1.22*u**1.7; l=(l0+(l1-l0)*(1-np.sin(np.pi*min(1,.35+.65*u))))*(1+.12*u); d=v(s*np.sin(a),-.02,-np.cos(a)); q=v(s*bx,y_+.0008*i%.002,bz-.004*(3-r)); L.append(lock([q,q+d*l*.5+v(0,.004,0),q+d*l+v(0,-.004,0)],w,c0,(0,1,0),6,c1))
        for i in range(5): u=i/4; q=v(s*(.008+.010*i),.008-.003*i,-.09); l=.36-.055*i; L.append(lock([q,q+v(s*.010*i,-.004,-l*.5),q+v(s*.018*i,-.016,-l)],.0125,0xc21a16 if i<3 else 0x1f5fbd,(0,1,0),7,0xa81414 if i<2 else 0x1f5fbd))
    for i in range(260):
        j=rng.integers(len(P)); q,n=P[j],N[j]
        if q[2]>.155 or abs(q[0])>.05 or q[1]<-.05: continue
        d=v(0,0,-1)+n*.12; d/=np.linalg.norm(d); L.append(lock([q-n*.003,q+n*.002+d*.013,q+d*.027],.0085,[0xc21a16,0xad1513,0xd02a1e][i%3],n,4))
    bones=dict(body=(None,(0,0,-.08),(0,.01,.08)),head=('body',(0,.03,.115),(0,.055,.20)),wingL=('body',(.040,.024,.055),(.150,.030,.060)),tipL=('wingL',(.150,.030,.060),(.330,.026,-.05)),wingR=('body',(-.040,.024,.055),(-.150,.030,.060)),tipR=('wingR',(-.150,.030,.060),(-.330,.026,-.05)),tail=('body',(0,.005,-.10),(0,-.01,-.45)),legL=('body',(.022,-.04,-.03),(.024,-.085,-.015)),legR=('body',(-.022,-.04,-.03),(-.024,-.085,-.015)))
    return cat(L),bones
def croc():
    # Mugger, 3.1 m, belly low, nose along +z.
    B=[('e',(0,.235,.05),(.235,.140,.52)),('e',(0,.235,-.42),(.205,.130,.34)),('e',(0,.230,.48),(.175,.120,.26)),('c',(0,.230,.62),(0,.235,.86),.120,.115,1.12),('e',(0,.245,.93),(.135,.088,.17)),('c',(0,.215,1.02),(0,.200,1.42),.098,.062,1.25),('e',(0,.205,1.44),(.080,.050,.070)),('c',(0,.150,.95),(0,.155,1.40),.066,.044,1.35),('e2',(.062,.325,.975),(.030,.030,.045)),('e2',(.026,.258,1.455),(.020,.014,.022)),
       ('c',(0,.225,-.62),(0,.190,-1.00),.150,.105,.92),('c',(0,.190,-1.00),(0,.150,-1.40),.105,.060,.72),('c',(0,.150,-1.40),(0,.105,-1.75),.060,.022,.55)]
    for z,e in((.42,1),(-.50,-1)):
        t=1 if e>0 else 1.2; B+=[('c2',(.17,.205,z),(.34,.150,z-.04*e),.070*t,.050*t),('c2',(.34,.150,z-.04*e),(.385,.045,z+.05),.046*t,.034*t),('e2',(.395,.026,z+.09),(.050*t,.022,.062*t))]
        for j in(-1.5,-.5,.5,1.5): B.append(('c2',(.395+j*.022,.022,z+.11),(.400+j*.040,.014,z+.185*t),.012,.007,dict(k=.012)))
    fn=lambda P:U(P,B,.045); P,F,N,A=mesh(fn,(-.50,-.004,-1.80),(.50,.40,1.54),.0135,7600); Y,Z=P[:,1],P[:,2]; X=np.abs(P[:,0]); c=Paint(len(P),0x4c4a33); c(sm(.25,.75,vnoise(P,.09))*.65,0x2c2c1f); c(sm(.35,.75,vnoise(P+3,.03))*.35,0x6e6844); c(sm(.17,.10,Y)*sm(.1,-.5,N[:,1]),0xb8ab7c); c(sm(.012,.004,np.abs(Y-.176-.010*np.sin(Z*26)))*sm(.93,.98,Z),0x1b1712); band=sm(.55,.8,np.sin(Z*17))*sm(-.55,-.75,Z)*.5; c(band,0x23231a); L=[(P,F,N,c.C*A[:,None])]; eyes(L,fn,(.045,.332,.985),(.80,.40,.25),.0165,0xb99a3a,.45)
    for row in range(-3,4): # keeled scutes along the back, two crests down the tail
        for i in range(44):
            z=.78-.058*i; wide=.040 if z>-.55 else .032*(1-(-.55-z)*.45)
            if abs(row)>2 and z<-.35 or abs(row)>1 and z<-.75: continue
            x_=(row)*wide*1.05; q=v(x_,.52,z); D=np.linspace(0,.5,260); f=fn(q+np.outer(D,v(0,-1,0))); k=np.argmax(f<0)
            if f[k]>=0: continue
            y0=q[1]-D[k]; hh=(.017 if z>-.55 else .017+.050*(sm(-.55,-1.0,z)*(1-sm(-1.45,-1.8,z))))*(1 if abs(row)in(1,2) or z<-.75 else .75); s_=.022; Q=np.array([[x_-wide*.46,y0-.006,z+s_],[x_+wide*.46,y0-.006,z+s_],[x_+wide*.40,y0-.006,z-s_*1.2],[x_-wide*.40,y0-.006,z-s_*1.2],[x_,y0+hh*.6,z+s_*.5],[x_,y0+hh,z-s_*1.1]]); T=np.array([[0,1,4],[1,2,5],[1,5,4],[2,3,5],[3,0,4],[3,4,5]]); P2=Q[T].reshape(-1,3); n_=np.cross(P2[1::3]-P2[0::3],P2[2::3]-P2[0::3]); n_/=np.linalg.norm(n_,axis=1,keepdims=True)+1e-9; flip=(n_*(P2[0::3]-Q.mean(0))).sum(1)<0; n_[flip]*=-1; T2=np.arange(18).reshape(6,3); T2[flip]=T2[flip][:,::-1]; L.append((P2,T2,np.repeat(n_*.7+v(0,.4,0),3,0),np.tile(lin(rgb([0x3b3a29,0x2f2e21,0x48452f][(i+row)%3])),(18,1))))
    rng=np.random.default_rng(6)
    for s in(1,-1):
        for i in range(17): z=1.04+.025*i; w_=np.interp(z,[1.02,1.42,1.5],[.118,.076,.050]); L.append(horn([(s*w_,.186,z),(s*(w_+.006),.168,z),(s*(w_+.004),.148-.008*(i%3),z)],.0065,.001,0xe9e0c4,5,0,5))
    bones=dict(body=(None,(0,.23,-.45),(0,.235,.40)),neck=('body',(0,.23,.40),(0,.235,.86)),head=('neck',(0,.24,.86),(0,.21,1.50)),tail1=('body',(0,.225,-.58),(0,.19,-.95)),tail2=('tail1',(0,.19,-.95),(0,.16,-1.30)),tail3=('tail2',(0,.16,-1.30),(0,.10,-1.75)),foreL=('body',(.17,.205,.42),(.36,.10,.43)),wristL=('foreL',(.36,.10,.42),(.40,.02,.58)),foreR=('body',(-.17,.205,.42),(-.36,.10,.43)),wristR=('foreR',(-.36,.10,.42),(-.40,.02,.58)),hindL=('body',(.17,.205,-.50),(.36,.10,-.49)),ankleL=('hindL',(.36,.10,-.50),(.40,.02,-.32)),hindR=('body',(-.17,.205,-.50),(-.36,.10,-.49)),ankleR=('hindR',(-.36,.10,-.50),(-.40,.02,-.32)))
    return cat(L),bones
if __name__=='__main__':
    here=os.path.dirname(os.path.abspath(__file__)); buf=[]; off=0; meta={}
    def add(a):
        global off
        b=a.tobytes(); b+=b'\0'*(-len(b)%4); r=[off,int(a.size),{'<i2':'<i2','<u2':'<u2','|i1':'|i1','|u1':'|u1'}[a.dtype.str]]; buf.append(b); off+=len(b); return r
    for n,g in dict(Lion=lion(True),Lioness=lion(False),Tapir=tapir(),Gazelle=gazelle(),Monkey=monkey(),Macaw=macaw(),Crocodile=croc()).items():
        bones=None
        if isinstance(g,tuple): g,bones=g
        P,F,N,C=g; N=N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-9); K=np.where(C<=.0031308,C*12.92,1.055*np.clip(C,1e-6,None)**(1/2.4)-.055); s=np.abs(P).max()*1.001; assert len(P)<65536
        meta[n]=dict(s=float(s),p=add(np.round(P/s*32767).astype('<i2')),n=add(np.round(N*127).astype('i1')),c=add(np.round(np.clip(K,0,1)*255).astype('u1')),i=add(F.astype('<u2')))
        if bones: meta[n]['bones']=bones
        print(n,len(P),len(F),flush=True)
    out='// Sculpted jungle and savannah animals. Built by tools/fauna/jungle.py, see assets/SOURCES.md.\nconst jungleFauna={meta:'+json.dumps(meta,separators=(',',':'))+',data:"'+base64.b64encode(gzip.compress(b''.join(buf),9)).decode()+'"};\n'
    open(os.path.join(here,'../../assets/jungle_fauna.js'),'w').write(out); print('bytes',len(out))
