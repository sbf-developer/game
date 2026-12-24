from skel import *
from scipy.spatial.transform import Rotation as Ro, Slerp
import pickle
def bvh(f):
    L=open(f).read().split('\n'); J=[];st=[];i=0
    while 'MOTION' not in L[i]:
        t=L[i].split()
        if t and t[0] in('ROOT','JOINT'): J.append(dict(n=t[1],p=st[-1] if st else -1,o=None)); st.append(len(J)-1)
        elif t and t[0]=='End': st.append(-9)
        elif t and t[0]=='OFFSET' and st[-1]!=-9: J[st[-1]]['o']=np.array(t[1:],float)
        elif t and t[0]=='}': st.pop()
        i+=1
    D=np.array([l.split() for l in L[i+3:] if l.strip()],float); G=np.zeros((len(D),len(J),3,3));P=np.zeros((len(D),len(J),3)); 
    for k,j in enumerate(J):
        r=Ro.from_euler('ZYX',D[:,3+3*k:6+3*k],degrees=True).as_matrix()
        if j['p']<0: G[:,k]=r;P[:,k]=D[:,:3]
        else: G[:,k]=G[:,j['p']]@r; P[:,k]=P[:,j['p']]+np.einsum('fij,j->fi',G[:,j['p']],j['o'])
    return {j['n']:k for k,j in enumerate(J)},G,P
M={'hips':('Hips',None),'spine':('LowerBack',None),'chest':('Spine',None),'upchest':('Spine1',None),'neck':('Neck',None),'head':('Head',None)}
for s,l in(('L','Left'),('R','Right')): M.update({'clav'+s:(l+'Shoulder',None),'arm'+s:(l+'Arm',l+'ForeArm'),'fore'+s:(l+'ForeArm',l+'Hand'),'hand'+s:(l+'Hand',None),'thigh'+s:(l+'UpLeg',l+'Leg'),'shin'+s:(l+'Leg',l+'Foot'),'foot'+s:(l+'Foot',None),'toe'+s:(l+'ToeBase',None)})
BN=list(M)
def between(a,b):
    a=a/np.linalg.norm(a);b=b/np.linalg.norm(b); v=np.cross(a,b); c=a@b; K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]); return np.eye(3)+K+K@K/(1+c)
H,T=bones(person(sex='male',race={'caucasian':1},age=.12,muscle=.66,weight=.45,height=.6,prop=.6))
leg=np.linalg.norm(H[IDX['shinL']]-H[IDX['thighL']])+np.linalg.norm(H[IDX['footL']]-H[IDX['shinL']])
def clip(f,a=0,b=None,loop=True,step=4,cyc=None,speed=None,fingers=None):
    N,G,P=bvh(f'm_{f}.bvh'); T0=G[0]; P0=P[0]; b=b or len(G); a=max(a,2)
    # heading removed: average facing of the hips becomes +z
    hp=G[a:b,N['Hips']]@T0[N['Hips']].T; fw=hp[:,:,2]; 
    sl=(np.linalg.norm(P0[N['LeftLeg']]-P0[N['LeftUpLeg']])+np.linalg.norm(P0[N['LeftFoot']]-P0[N['LeftLeg']])); k=leg/sl
    d=P[b-1,N['Hips']]-P[a,N['Hips']]; dist=np.hypot(d[0],d[2])*k; tm=(b-a)/120
    trav=dist/tm>.6; h=np.arctan2(d[0],d[2]) if trav else np.arctan2(fw[:,0].mean(),fw[:,2].mean()); Rh=Ro.from_euler('y',-h).as_matrix()
    A={}
    for n,(j,c) in M.items():
        if n[:-1] in('arm','fore','thigh','shin'):
            i=IDX[n]; nxt={'arm':'fore','fore':'hand','thigh':'shin','shin':'foot'}[n[:-1]]+n[-1]; A[n]=between(H[IDX[nxt]]-H[i],P0[N[c]]-P0[N[j]])
        elif n[:-1]=='hand': A[n]=A['fore'+n[-1]]
        else: A[n]=np.eye(3)
    g={n:Rh@(G[a:b,N[j]]@T0[N[j]].T)@A[n] for n,(j,c) in M.items()}
    pr=lambda n:next((x for x in _anc(n) if x in g),None)
    loc=np.stack([ (g[n] if pr(n) is None else np.transpose(g[pr(n)],(0,2,1))@g[n]) for n in BN],1)
    root=(P[a:b,N['Hips']]-[0,0,0])*k; hy=P0[N['Hips'],1]*k; r=(root@Rh.T); lin=np.linspace(0,1,len(r))[:,None]*(r[-1]-r[0])*[1,0,1]; rr=r-lin; rr-=rr.mean(0)*[1,0,1]; rr[:,1]-=hy
    # loop: choose the most similar pair of frames
    n=len(loc); q=loc.reshape(n,-1)
    if cyc:
        lo,hi=cyc; best=(9e9,0,0); vel=np.gradient(q,axis=0)*6
        for i in range(0,n-lo,2):
            for j in range(i+lo,min(n,i+hi),2):
                e=((q[i]-q[j])**2).sum()+((vel[i]-vel[j])**2).sum()
                if e<best[0]: best=(e,i,j)
        e,i,j=best
        dd=(r[j]-r[i]); sp=np.hypot(dd[0],dd[2])/((j-i)/120); 
        seg=loc[i:j]; rs=r[i:j]-np.linspace(0,1,j-i)[:,None]*(dd*[1,0,1]); rs=rs-rs.mean(0)*[1,0,1]; rs[:,1]-=hy
        m=max(6,(j-i)//6)
        # close the seam by drifting the residual across the cycle
        w=np.linspace(0,1,j-i); Q=Ro.from_matrix(seg.reshape(-1,3,3)); E=Ro.from_matrix((np.transpose(loc[j-1],(0,2,1))@loc[i]))
        ev=E.as_rotvec(); add=Ro.from_rotvec((w[:,None,None]*ev[None]).reshape(-1,3)); seg=(Q*add).as_matrix().reshape(seg.shape); rs=rs+w[:,None]*((rs[0]-rs[-1])*[1,1,1])
        print(f,'cycle',round((j-i)/120,2),'s speed',round(sp,2),'m/s err',round(e,2)); step_=max(1,(j-i)/max(24,round((j-i)/4)))
        ix=np.arange(0,j-i-1e-6,step_).astype(int); loc,rr=seg[ix],rs[ix]; dur=(j-i)/120
    else:
        sp=dist/tm if trav else 0; ix=np.arange(0,n,step); 
        if loop:
            m=48; w=np.linspace(0,1,m); Qe=Ro.from_matrix(loc[-m:].reshape(-1,3,3)); Qs=loc[:m]
            rel=Ro.from_matrix((np.transpose(loc[-m:],(0,1,3,2))@Qs).reshape(-1,3,3)).as_rotvec().reshape(m,-1,3); ww=(w*w*(3-2*w))[:,None,None]
            loc=np.concatenate([loc[m:-m],(Qe*Ro.from_rotvec((rel*ww).reshape(-1,3))).as_matrix().reshape(m,-1,3,3)]); rr=np.concatenate([rr[m:-m],rr[-m:]*(1-ww[:,:,0])+rr[:m]*ww[:,:,0]]); ix=np.arange(0,len(loc),step)
        loc,rr=loc[ix],rr[ix]; dur=len(ix)*step/120; print(f,'dur',round(dur,2),'speed',round(sp,2),'y',rr[:,1].min().round(3),rr[:,1].max().round(3))
    qq=Ro.from_matrix(loc.reshape(-1,3,3)).as_quat().reshape(len(loc),len(BN),4)
    for i in range(1,len(qq)): s=np.sign((qq[i]*qq[i-1]).sum(-1,keepdims=True)); s[s==0]=1; qq[i]*=s
    return dict(q=qq,root=rr,dur=dur,speed=sp)
def _anc(n):
    p=PAR[IDX[n]]
    while p>=0: yield NAMES[p]; p=PAR[p]
if __name__=='__main__':
    C=dict(walk=clip('07_01',cyc=(110,160)),walk2=clip('08_01',cyc=(100,160)),stroll=clip('07_04',cyc=(120,190)),jog=clip('35_17',cyc=(70,110)),run=clip('09_01',cyc=(60,100)),
     idle=clip('77_02',130,900,step=8),talk=clip('19_08',300,300+1300,step=6),work=clip('62_07',200,1080,step=5),chop=clip('79_01',60,560,step=5),scared=clip('79_73',130,850,step=6))
    pickle.dump((BN,C),open('clips.pkl','wb')); print(sum(c['q'].size*2 for c in C.values()))
