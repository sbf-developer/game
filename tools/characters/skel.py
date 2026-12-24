from body import *
# reduced skeleton: name,parent,head joint,tail joint, source bones folded into it
S=[('hips',None,'spine05____head','spine04____head',['root','spine05','pelvis.L','pelvis.R']),
('spine','hips','spine04____head','spine03____head',['spine04']),
('chest','spine','spine03____head','spine01____head',['spine03','spine02','breast.L','breast.R']),
('upchest','chest','spine01____head','neck01____head',['spine01']),
('neck','upchest','neck01____head','head____head',['neck01','neck02','neck03']),
('head','neck','head____head','head____tail',['head']),
('jaw','head','jaw____head','jaw____tail',['jaw','tongue*','special04','oris04.L','oris04.R','oris03.L','oris03.R','oris02']),
]
for s in 'LR':
    S+=[(f'eye{s}','head',f'eye.{s}____head',f'eye.{s}____tail',[f'eye.{s}']),
    (f'clav{s}','upchest',f'clavicle.{s}____head',f'clavicle.{s}____tail',[f'clavicle.{s}',f'shoulder01.{s}']),
    (f'arm{s}',f'clav{s}',f'upperarm01.{s}____head',f'lowerarm01.{s}____head',[f'upperarm01.{s}',f'upperarm02.{s}']),
    (f'fore{s}',f'arm{s}',f'lowerarm01.{s}____head',f'wrist.{s}____head',[f'lowerarm01.{s}']),
    (f'twist{s}',f'fore{s}',f'lowerarm02.{s}____head',f'wrist.{s}____head',[f'lowerarm02.{s}']),
    (f'hand{s}',f'fore{s}',f'wrist.{s}____head',f'finger3-1.{s}____head',[f'wrist.{s}']+[f'metacarpal{i}.{s}' for i in range(1,5)])]
    for i in range(1,6):
        for j in range(1,4): S.append((f'f{i}{j}{s}',f'hand{s}' if j==1 else f'f{i}{j-1}{s}',f'finger{i}-{j}.{s}____head',f'finger{i}-{j}.{s}____tail',[f'finger{i}-{j}.{s}']))
    S+=[(f'thigh{s}','hips',f'upperleg01.{s}____head',f'lowerleg01.{s}____head',[f'upperleg01.{s}',f'upperleg02.{s}']),
    (f'shin{s}',f'thigh{s}',f'lowerleg01.{s}____head',f'foot.{s}____head',[f'lowerleg01.{s}',f'lowerleg02.{s}']),
    (f'foot{s}',f'shin{s}',f'foot.{s}____head',f'toe1-1.{s}____head',[f'foot.{s}']),
    (f'toe{s}',f'foot{s}',f'toe1-1.{s}____head',f'toe1-2.{s}____tail',[f'toe*.{s}'])]
NAMES=[b[0] for b in S]; IDX={n:i for i,n in enumerate(NAMES)}; PAR=[-1 if b[1] is None else IDX[b[1]] for b in S]
import fnmatch
MAP=np.zeros(len(bm['bones']),int)
_par={b['name']:b['parent'] for b in bm['bones']}
def _find(n):
    while n:
        for i,b in enumerate(S):
            if any(fnmatch.fnmatch(n,p) for p in b[4]): return i
        n=_par[n]
    return 0
for i,b in enumerate(bm['bones']): MAP[i]=_find(b['name'])
W=np.zeros((len(BASE),len(S)))
o=ba['wOff']
vi=np.repeat(np.arange(len(BASE)),np.diff(o)); np.add.at(W,(vi,MAP[ba['wBone']]),ba['wVal']); W/=W.sum(1,keepdims=True)+1e-9
def bones(V): return np.array([joint(V,b[2]) for b in S]),np.array([joint(V,b[3]) for b in S])
# groups from the source object file
GF={}
g=None
for l in open('/home/claude/work/src/makehuman/makehuman/data/3dobjs/base.obj'):
    if l.startswith('g '): g=l[2:].strip()
    elif l.startswith('f '):
        q=[int(t.split('/')[0])-1 for t in l.split()[1:]]
        if len(q)==3:q.append(q[2])
        GF.setdefault(g,[]).append(q)
GF={k:np.array(v) for k,v in GF.items()}
# neighbours, for repairing the one damaged source vertex
NB0=np.unique(FV[(FV==0).any(1)]); NB0=NB0[NB0!=0]
def person(**k):
    V=human(**k); V[0]=BASE[0]+(V[NB0]-BASE[NB0]).mean(0); V=V*.1; V[:,1]-=V[:13380,1].min(); return V
