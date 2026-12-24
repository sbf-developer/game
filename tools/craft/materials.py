"Procedural surface set for ships, airships and buildings. RGB = normal x, normal y, tone."
import numpy as np, cv2, base64, sys
N=512; rng=np.random.default_rng(11); Y,X=np.mgrid[0:N,0:N].astype(np.float32)/N
def noise(fx,fy,seed=0,oct=4):
    r=np.random.default_rng(seed); out=np.zeros((N,N),np.float32); a=1; tot=0
    for o in range(oct):
        gx,gy=min(N,int(fx*2**o)),min(N,int(fy*2**o)); g=r.random((gy,gx)).astype(np.float32); g=np.pad(g,((2,2),(2,2)),mode='wrap')
        big=cv2.resize(g,None,fx=N/gx,fy=N/gy,interpolation=cv2.INTER_CUBIC); ox,oy=int(2*N/gx),int(2*N/gy); out+=a*big[oy:oy+N,ox:ox+N]; tot+=a; a*=.5
    return out/tot
def st(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def norm(h,k):
    dx=(np.roll(h,-1,1)-np.roll(h,1,1))*k; dy=(np.roll(h,-1,0)-np.roll(h,1,0))*k; l=np.sqrt(dx*dx+dy*dy+1); return -dx/l*.5+.5,-dy/l*.5+.5
def grain(seed,warp=.02):
    w=noise(3,6,seed,3)*warp*N; f=noise(3,64,seed+1,3); g=noise(6,200,seed+2,2); m=.5*f+.5*g; return cv2.remap(m,(X*N).astype(np.float32),((Y*N+w)%N).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP)
def planks(n,seed,joints=2,gap=.035,nails=True):
    r=np.random.default_rng(seed); k=np.floor(Y*n).astype(int); v=Y*n-k; off=r.random(n)[k]; tone=r.normal(0,.075,(n,joints+1)); s=(X*joints/1+off)%joints; j=np.floor(s).astype(int); u=s-j
    G=np.zeros((N,N),np.float32); base=grain(seed+5)
    for i in range(n): G[k==i]=np.roll(base,int(r.integers(N)),1)[k==i]
    edge=np.minimum(v,1-v); butt=np.minimum(u,1-u)/joints*n; e=np.minimum(edge,butt); h=st(0,gap*1.6,e)*.9+.10*(1-((v-.5)*2)**2)+.16*(G-.5); t=.60+tone[k,j]+.36*(G-.5)-.42*(1-st(0,gap,e))
    if nails:
        for du in (.06,.94):
            for dv in (.25,.75): d=np.hypot((u-du)/joints*n,(v-dv)); h-=.35*(1-st(.045,.07,d)); t-=.20*(1-st(.04,.075,d))
    t-=.10*st(.55,.8,noise(5,5,seed+9))
    return h,t
def layer(h,t,k): a,b=norm(h.astype(np.float32),k); return np.dstack([a,b,np.clip(t,0,1)])
L=[]
h,t=planks(8,21); L.append(layer(h,t,3.2))                                     #0 planking
g=grain(41,.05); kn=noise(4,4,44); L.append(layer(g*.6,.6+.5*(g-.5)-.12*st(.6,.8,kn),2.2)) #1 plain timber
wv=(np.sin(X*2*np.pi*128)*np.sin(Y*2*np.pi*128)); sl=noise(4,40,51,3); cr=noise(5,5,52,4); seam=np.abs((X*2)%1-.5); sm=1-st(.0,.035,seam); stitch=(np.abs(seam-.028)<.006)*(np.sin(Y*2*np.pi*64)>0)
L.append(layer(.16*wv+.5*cr+.35*sm+.3*stitch,.62+.05*wv+.10*(sl-.5)+.16*(cr-.5)-.10*sm-.12*stitch,2.6)) #2 sailcloth
sc=noise(6,300,61,2); bl=noise(5,5,62,4); L.append(layer(.10*sc+.2*bl,.62+.10*(sc-.5)+.30*(bl-.5),1.4))        #3 polished metal
px,py=(X*2)%1,(Y*4)%1; row=np.floor(Y*4); px=(px+.5*(row%2))%1; e=np.minimum(np.minimum(px,1-px)*2,np.minimum(py,1-py)); h=.7*st(.0,.05,e); t=.6+.18*(noise(4,4,71)-.5)-.26*(1-st(0,.045,e)); rv=np.hypot(((px*8)%1-.5)/2*1,(np.minimum(py,1-py)-.12)*2); m=1-st(.11,.19,rv); h+=.55*m*(1-rv/.2); t+=.07*m-.16*((rv>.17)&(rv<.23)); t-=.18*st(.6,.85,noise(7,3,73)); L.append(layer(h,t,4.0)) #4 riveted plate
s=np.sin((X*8+Y*4)*2*np.pi); c=np.sin((Y*4)*np.pi)**2; f=noise(8,128,81,2); L.append(layer(.8*np.abs(s)**.6+.1*f,.45+.32*np.abs(s)**.5+.2*(f-.5),3.2)) #5 rope
u,v=X*16,Y*16; iu,iv=np.floor(u),np.floor(v); fu,fv=u-iu,v-iv; over=(iu+iv)%2; a=np.where(over==1,np.sin(np.pi*fu)*np.sin(np.pi*fv)**.5,np.sin(np.pi*fv)*np.sin(np.pi*fu)**.5); fb=np.where(over==1,np.sin(fv*np.pi*6),np.sin(fu*np.pi*6)); tw=np.random.default_rng(9).normal(0,.06,(16,16))[iv.astype(int),iu.astype(int)]; L.append(layer(a+.06*fb,.30+.44*a+tw+.04*fb,4.2)) #6 wicker
br=noise(5,90,91,3); ch=noise(9,9,92,4); chip=st(.70,.74,ch); L.append(layer(.18*br-.35*chip,.62+.09*(br-.5)-.26*chip+.05*(noise(3,3,94)-.5),2.6)) #7 painted boards
wv=np.sin(X*2*np.pi*100)*.5+np.sin(Y*2*np.pi*100)*.5; rip=((X*20)%1<.06)|((Y*20)%1<.06); cr=noise(4,7,101,4); L.append(layer(.10*wv+.12*rip+.7*cr,.62+.03*wv+.05*rip+.14*(cr-.5),2.4)) #8 envelope silk
def shingle(n,m,seed,round_=False):
    r=np.random.default_rng(seed); row=np.floor(Y*n).astype(int); v=Y*n-row; u=X*m+.5*(row%2)+r.random(n)[row]*.2; k=np.floor(u).astype(int)%m; fu=u-np.floor(u); jl=r.normal(0,.05,(n,m))[row,k]; edge=(.93+jl if not round_ else .96-.35*(2*np.abs(fu-.5))**2.4); below=v>edge; e=np.minimum(fu,1-fu); lo=st(edge-.0,edge-.12,v); h=(1-v*.0)*(.35+.65*v)*np.where(below,.25,1)*st(0,.05,e); g=grain(seed+3,.02).T if not round_ else noise(20,20,seed+4); t=.58+r.normal(0,.085,(n,m))[row,k]+.24*(g-.5)-.30*(1-st(0,.05,e))-.34*(1-st(0,.16,v))*1-.25*below; mo=st(.62,.80,noise(5,5,seed+7)); return h+.10*g,t-.08*mo
h,t=shingle(8,10,111); L.append(layer(h,t,4.0))        #9 wooden shingles
h,t=shingle(9,9,131,True); L.append(layer(h,t,4.0))    #10 clay scale tiles
a,b=(X*6+Y*4)%1,(X*6-Y*4)%1; d=np.minimum(np.minimum(a,1-a),np.minimum(b,1-b)); lead=1-st(.045,.075,d); pi=(np.floor(X*6+Y*4)*7+np.floor(X*6-Y*4)*13)%5; w=noise(7,7,141,3); L.append(layer(.9*lead*(1-(d/.08)**2)+.25*w+.10*pi*.3,np.where(lead>.5,.12,.62+.05*(pi-2)+.14*(w-.5)),2.6)) #11 leaded glass
img=np.concatenate(L)[:, :, ::-1]; img=(np.clip(img,0,1)*255).astype(np.uint8); ok,buf=cv2.imencode('.webp',img,[cv2.IMWRITE_WEBP_QUALITY,90]); cv2.imwrite('/tmp/craft.png',img)
open('/home/claude/game/assets/craft.js','w').write('// Procedural surface set for ships, airships and buildings. Built by tools/craft/materials.py.\nconst craftSheet="data:image/webp;base64,'+base64.b64encode(buf).decode()+'";\n'); print(len(L),len(buf)//1024,'KB')
