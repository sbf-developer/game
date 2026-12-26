import pickle,json,gzip,base64,numpy as np
from skel import S,NAMES,PAR
o1,b1=pickle.load(open('x1.pkl','rb'));o2,b2=pickle.load(open('x2.pkl','rb')); n1=sum(map(len,b1)); o3,b3=pickle.load(open('x3.pkl','rb')); n2=n1+sum(map(len,b2)); o4,b4=pickle.load(open('x4.pkl','rb')); n3=n2+sum(map(len,b3))
def shift(o,k):
    if isinstance(o,dict): return {a:shift(b,k) for a,b in o.items()}
    if isinstance(o,list) and len(o)==3 and isinstance(o[2],str): return [o[0]+k,o[1],o[2]]
    return o
figs={f['name']:f for f in o1+[shift(f,n1) for f in o2]+[shift(f,n2) for f in o3]+[shift(f,n3) for f in o4]}; buf=b''.join(b1+b2+b3+b4)
BN,C=pickle.load(open('clips.pkl','rb')); clips={}
def put(a):
    global buf
    r=[len(buf),int(a.size),a.dtype.str]; d=a.tobytes(); buf+=d+b'\0'*(-len(d)%8); return r
for k,c in C.items(): clips[k]=dict(n=len(c['q']),dur=round(c['dur'],4),speed=round(float(c['speed']),3),q=put(np.round(c['q']*32767).astype('<i2')),root=put(np.round(c['root']*10000).clip(-32767,32767).astype('<i2')))
img={}; seen={}
for n in figs:
    # People who share a skin or a head of hair share the picture, in the file and on the graphics card.
    q=[]
    for k in('skin','hair'):
        d=open(f'o_{n}_{k}.webp','rb').read()
        if d not in seen: seen[d]=n+'_'+k; img[n+'_'+k]=base64.b64encode(d).decode()
        q.append(seen[d])
    figs[n]['pics']=q
img['fabric']=base64.b64encode(open('fabric_array.webp','rb').read()).decode()
J=dict(bones=NAMES,parents=PAR,clipBones=BN,figures=figs,clips=clips)
g=gzip.compress(buf,9); s='// Rigged people, clothing and motion. Built by tools/characters, see assets/SOURCES.md.\nconst castPack={meta:'+json.dumps(J,separators=(',',':'))+',\nimages:'+json.dumps(img,separators=(',',':'))+',\ndata:"'+base64.b64encode(g).decode()+'"};\n'
open(__import__('os').environ.get('CAST_OUT','/home/claude/game/assets/cast.js'),'w').write(s); print('raw',len(buf),'gz',len(g),'images',sum(map(len,img.values())),'js',len(s))
