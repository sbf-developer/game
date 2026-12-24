import numpy as np,cv2
from scipy.ndimage import gaussian_filter as gf
N=512; rng=np.random.default_rng(9); Y,X=np.mgrid[0:N,0:N]/N
def noise(s,seed=0): 
    r=np.random.default_rng(seed).standard_normal((N,N)); g=gf(r,s,mode='wrap'); return g/g.std()
def fbm(s,seed=0,o=4): return sum(noise(max(.4,s/2**i),seed+i)/2**i for i in range(o))/1.6
def nrm(h,k): 
    dx=(np.roll(h,-1,1)-np.roll(h,1,1))*k; dy=(np.roll(h,-1,0)-np.roll(h,1,0))*k; z=1/np.sqrt(dx*dx+dy*dy+1); return -dx*z,dy*z
def out(h,k,det): 
    a,b=nrm(h,k); return np.clip(np.stack([a*.5+.5,b*.5+.5,np.clip(det,0,1)],2)*255,0,255).astype(np.uint8)
def weave(n,twill=0,seed=1):
    jx=noise(9,seed)*.12+noise(2,seed+5)*.05; jy=noise(9,seed+1)*.12+noise(2,seed+6)*.05; u=X*n+jx; v=Y*n+jy
    iu,iv=np.floor(u).astype(int),np.floor(v).astype(int); fu,fv=u-iu-.5,v-iv-.5
    over=((iu+iv)%4<2) if twill else ((iu+iv)%2==0)
    yv=np.random.default_rng(seed).normal(1,.1,n+4); a=np.cos(fu*np.pi)*(.75+.25*np.cos(fv*np.pi)); b=np.cos(fv*np.pi)*(.75+.25*np.cos(fu*np.pi))
    h=np.where(over,a,b*.92); t=np.where(over,yv[iu%n],yv[iv%n]); fib=np.where(over,noise(1,seed+8)*.5+np.sin((fu*9+v*2)*3)*.2,noise(1,seed+9)*.5+np.sin((fv*9+u*2)*3)*.2)
    return h+fib*.09,t
L=[]
h,t=weave(72,1,1); f=gf(rng.standard_normal((N,N)),(.5,2),mode='wrap'); f/=f.std(); h=h*.6+f*.2; L.append(out(h,1.5,.60+.20*(h-h.mean())+.08*(t-1)*4+.05*fbm(40,3)))
h,t=weave(64,0,20); L.append(out(h,1.9,.62+.24*(h-h.mean())+.09*(t-1)*5+.04*fbm(30,33)))
# leather: Worley grain with creases and wear
def worley(n,seed,k=2):
    r=np.random.default_rng(seed); g=int(np.sqrt(n)); p=(np.stack(np.meshgrid(np.arange(g),np.arange(g)),-1).reshape(-1,2)+r.random((g*g,2)))/g
    from scipy.spatial import cKDTree
    q=np.concatenate([p+[i,j] for i in(-1,0,1) for j in(-1,0,1)]); d,_=cKDTree(q).query(np.stack([X,Y],-1).reshape(-1,2),k=k); return d.reshape(N,N,k)*g
w=worley(3600,3); g=np.clip((w[...,1]-w[...,0])*2.2,0,1)**.6; w2=worley(300,5); cr=np.clip((w2[...,1]-w2[...,0])*7,0,1); 
fold=np.exp(-(fbm(26,60)/.10)**2)*.7; h=g*.9+cr*.35-fold*.8+fbm(20,70)*.12
sc=np.zeros((N,N),np.float32)
for i in range(70):
    a=rng.random()*np.pi; p=rng.random(2)*N; l=rng.uniform(8,60); q=p+l*np.array([np.cos(a),np.sin(a)]); cv2.line(sc,tuple(p.astype(int)),tuple(q.astype(int)),float(rng.uniform(.2,.8)),1,cv2.LINE_AA)
h-=sc*.4; L.append(out(h,1.25,.50+.16*(g-.6)-.22*fold+.12*fbm(50,80)+.25*sc+.05*cr))
# mail: interlocked rings
n=18; h=np.zeros((N,N)); 
for o in (0,.5):
    u=X*n+o; v=Y*n*1.0+o; fu,fv=(u%1)-.5,(v%1)-.5; r=np.hypot(fu,fv*1.0); ring=np.sqrt(np.clip(1-((r-.40)/.115)**2,0,1)); lift=.55+.45*np.sin(np.arctan2(fv,fu)*1+ (np.pi if o else 0)); h=np.maximum(h,ring*lift)
L.append(out(h,2.6,.10+.72*h+.05*fbm(30,90)))
# steel: planished with fine scratches
s=sum(gf(rng.standard_normal((N,N)),k,mode='wrap')/1 for k in [(.4,14),(14,.4)]); s/=s.std(); w=worley(150,8); dm=-np.clip(1-w[...,0]*1.2,0,1)**2
L.append(out(dm*3+s*.10+sc*.3,.7,.62+.06*s+.09*fbm(36,100)-.16*np.clip(fbm(16,110)-.9,0,1)-.1*sc))
# cloak wool: napped, soft
f=gf(rng.standard_normal((N,N)),(1.0,3.2),mode='wrap');f/=f.std(); h2,_=weave(110,1,44); L.append(out(f*.35+h2*.25,1.1,.6+.08*f+.05*fbm(36,120)))
# brass
L.append(out(dm*1.2+s*.07+sc*.4,.7,.62+.05*s+.12*fbm(30,130)-.2*np.clip(fbm(14,140)-.8,0,1)))
# straw plait
n=20; u=X*n; v=Y*n*1.6; k=np.floor(v); d=np.abs(((u+.5*(k%2)+np.where(k%2==0,1,-1)*(v%1))%1)-.5)*2; h=np.sqrt(np.clip(1-(d*1.1)**2,0,1))*np.sqrt(np.clip(np.sin((v%1)*np.pi),0,1)); L.append(out(h+noise(.8,150)*.06,2.2,.35+.4*h+.07*noise(2,160)))
# oiled walnut, grain along v
g=X*9+fbm(60,170)*.55+.22*np.sin(2*np.pi*Y)*.0; ringy=.5+.5*np.sin(2*np.pi*(X*7+fbm(70,171)*.42)); pore=gf(rng.standard_normal((N,N)),(9,.6),mode='wrap');pore/=pore.std(); fine=gf(rng.standard_normal((N,N)),(26,1.2),mode='wrap');fine/=fine.std()
d=.56+.17*(ringy-.5)+.07*fine-.16*np.clip(pore-.9,0,1.4)+.05*fbm(50,172); L.append(out(-np.clip(pore-.7,0,2)*.5+fine*.12,.8,d))
S=np.concatenate(L,0); cv2.imwrite('fabric_array.png',S[:,:,::-1]); cv2.imwrite('fabric_array.webp',S[:,:,::-1],[cv2.IMWRITE_WEBP_QUALITY,90])
cv2.imwrite('fabric_view.jpg',np.vstack([np.hstack(L[:4]),np.hstack(L[4:8])])[::2,::2,::-1])
