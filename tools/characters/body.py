from mh import *
import functools
bm,ba=pack('base.pack'); tm,ta=pack('targets.pack')
CAT=json.load(open(R+'catalog.json'))
BASE=ba['positions'].reshape(-1,3).astype(np.float64)
FV=ba['faceVerts'].reshape(-1,4).astype(int); FU=ba['faceUVs'].reshape(-1,4).astype(int); UV=ba['uvs'].reshape(-1,2)
def _d(c): 
    return ((ta[c+'lo'].astype(np.int32)|(ta[c+'hi'].astype(np.int32)<<8)))
_x,_y,_z=[_d(c) for c in 'xyz']
def fix(v): 
    v=v.astype(np.int64); return np.where(v>32767,v-65536,v)
ENC=None
def target(name):
    # Points and offsets are both stored as steps from the one before. Read as plain values they
    # move two points and leave everybody with the same neutral body.
    o,n,s=tm['targets'][name]; sl=slice(o,o+n)
    raw=np.stack([_x[sl],_y[sl],_z[sl]],1).astype(np.int64)
    out=((np.cumsum(raw,0)+32768)%65536-32768)*s
    return np.cumsum(ta['idx'][sl].astype(np.int64)),out
def morph(ts):
    v=BASE.copy()
    for k,w in ts.items():
        if w==0: continue
        i,d=target(k); v[i]+=d*w
    return v
def human(sex='male',race=None,age='young',muscle=.5,weight=.5,height=.5,prop=0,extra=None):
    race=race or {'caucasian':1}; ts={}
    for r,w in race.items():
        ages={'young':1} if isinstance(age,str) and age=='young' else ({'old':1} if age=='old' else {'young':1-age,'old':age})
        for a,aw in ages.items(): ts[f'macrodetails/{r}-{sex}-{a}']=ts.get(f'macrodetails/{r}-{sex}-{a}',0)+w*aw
    ages={'young':1} if age=='young' else ({'old':1} if age=='old' else {'young':1-age,'old':age})
    def axis(v,lo,mid,hi): 
        return {lo:max(0,1-2*v),mid:1-abs(2*v-1),hi:max(0,2*v-1)}
    M=axis(muscle,'minmuscle','averagemuscle','maxmuscle'); W=axis(weight,'minweight','averageweight','maxweight')
    H=axis(height,'minheight',None,'maxheight')
    for a,aw in ages.items():
        for mm,mw in M.items():
            for ww,wwv in W.items():
                k=f'macrodetails/universal-{sex}-{a}-{mm}-{ww}'
                if k in tm['targets']: ts[k]=ts.get(k,0)+aw*mw*wwv
                for h,hw in H.items():
                    k=f'macrodetails/height/{sex}-{a}-{mm}-{ww}-{h}'
                    if h and k in tm['targets']: ts[k]=ts.get(k,0)+aw*mw*wwv*hw
                k=f'macrodetails/proportions/{sex}-{a}-{mm}-{ww}-'+('idealproportions' if prop>=0 else 'uncommonproportions')
                if k in tm['targets']: ts[k]=ts.get(k,0)+aw*mw*wwv*abs(prop)
    ts.update(extra or {})
    return morph(ts)
def proxy(file,V):
    m,a=pack(file); rf=a['refs'].reshape(-1,3).astype(int); w=a['weights'].reshape(-1,3); of=a['offsets'].reshape(-1,3)
    s=np.array([1. if e is None else abs(V[e[0],i]-V[e[1],i])/e[2] for i,e in enumerate(m["scale"] or [None]*3)])
    P=(V[rf]*w[:,:,None]).sum(1)+of*s
    sz=a['faceSizes'].astype(int); st=np.concatenate([[0],np.cumsum(sz)[:-1]])
    ix=np.stack([st,st+1,st+2,np.where(sz==4,st+3,st+2)],1)
    return dict(P=P,refs=rf,w=w,faces=a['faceVerts'][ix].astype(int),fuv=a['faceUVs'][ix].astype(int),uv=a['uvs'].reshape(-1,2),dele=a['deleteVerts'],mat=m.get('material'),meta=m,sizes=a['faceSizes'])
def joint(V,n): return V[bm['joints'][n]].mean(0)
def tris(F,U,sizes=None):
    f=[];u=[]
    for i in range(len(F)):
        a,b,c,d=F[i];p,q,r,s=U[i]
        f.append((a,b,c));u.append((p,q,r))
        if (sizes is None or sizes[i]==4) and d!=c and d!=a: f.append((a,c,d));u.append((p,r,s))
    return np.array(f),np.array(u)
