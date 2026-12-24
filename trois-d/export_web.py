"""Personnage animé pour le web : un maillage souple, un squelette, les groupes musculaires par sommet."""
import sys,json,pickle,struct
sys.argv=['x'];import humain as H,corps2,anatomie as an,pose,rend,mh,fast_simplification as fs
import numpy as np
from corps2 import tri,cc
from sculpt import ss,sd,sl,chaikin
OUT='./'   # dossier de sortie
V1,Q1,A1,names,B,eyes=corps2.load(1);n1=len(V1)
V2,Q2,A2=cc(V1,Q1,A1);n2=len(V2)
idx={n:i for i,n in enumerate(names)}
par={k:b[2] for k,b in B.items()}
for n in names:
    k=n
    while k and k!='head': k=par.get(k)
    if k=='head' and n!='head': pose.HEADK.add(n)
cat=lambda A,*k:A[:,[i for i,n in enumerate(names) if any(s in n for s in k)]].sum(1)
def attr(A): return np.stack([cat(A,'upperarm','lowerarm','wrist','finger','metacarpal'),cat(A,'upperleg','lowerleg','foot','toe'),A[:,[i for i,n in enumerate(names) if n=='head' or n in pose.HEADK]].sum(1),cat(A,'finger','metacarpal','wrist')],1)
at2=attr(A2);V3,Q3,at3=cc(V2,Q2,at2)
f3,F,N3,_=an.prepare(V3,V3.copy(),Q3,at3,B);L=an.prepare.lisse
h=((L-V3)*N3).sum(1)*.62*(1-ss(at3[:,2],.05,.6));dn=np.maximum.reduce([F[n][0] for n in F if n.startswith('dentele')]+[F[n][0] for n in F if n.startswith('teres')]);h=h*(1-.75*ss(dn,-.012,.002));h,S=H.lisse_champ(h,Q3,3);P3=V3+N3*h[:,None];Nn3=rend.normals(P3,f3)
x,y,z=V3.T;ax=np.abs(x);arm=at3[:,0];leg=at3[:,1];head=at3[:,2]
# --- groupes musculaires
G=dict(pecs=['pec_st','pec_cl'],dos=['dorsal','infra','teres','trap_moy'],trapezes=['trap_sup','trap_moy','trap_inf'],lombaires=['lombaires'],epaules=['delt_av','delt_lat','delt_ar'],biceps=['biceps_l','biceps_c','brach_e','brach_i'],triceps=['tri_lat','tri_long','tri_med'],avantbras=['long_sup','ext_rad','ext_doigts','ext_uln','flech_uln','palmaire','flech_rad','rond_pron'],abdos=[n for n in an.M if n.startswith(('abdo','oblique','dentele'))],quadriceps=['droit','vaste_ext','vaste_int'],ischios=['biceps_f','demi_t','demi_m'],fessiers=['fes_max','fes_moy'],adducteurs=['add_long','gracile'],mollets=['jum_int','jum_ext','sol_ext','sol_int'],tibial=['tibial'])
GN=list(G);inten=np.zeros((n2,len(GN)),np.float32)
for j,g in enumerate(GN):
    m=np.maximum.reduce([F[n][0] for n in G[g]]);small=g in('avantbras',);w=.006 if small else .011
    u=ss(m,-.0035,w);u,_=H.lisse_champ(u,Q3,8);inten[:,j]=u[:n2]
# --- couleur de peau
isH=head>.35
def F2(poly,cond,cl=2): o=np.full(len(V3),-1.);o[cond]=sd(np.stack([ax,z],1)[cond].copy(),chaikin(poly,cl));return o
face=isH&(N3[:,1]<.35)
lips=F2([(-.01,1.5745),(.0045,1.5762),(.012,1.5752),(.0245,1.5688),(.018,1.5625),(.008,1.5590),(-.01,1.5588)],face&(y<-.11))
nip=F2(an.ell(.087,1.2865,.0125,.0105),(N3[:,1]<-.2)&(z>1.26)&(z<1.31)&(y<-.08)&(arm<.2))
r1=np.radians(1);th=np.degrees(np.arctan2(ax,-(y+.055)));bd=np.full(len(V3),-1.);c=isH&(z<1.66)&(z>1.48)
bd[c]=sd(np.stack([th*r1*.075,z],1)[c].copy(),chaikin(np.array([(-6,1.5905),(8,1.5905),(16,1.583),(24,1.571),(38,1.575),(58,1.592),(74,1.625),(86,1.625),(84,1.588),(74,1.556),(54,1.530),(22,1.518),(-6,1.518)])*[r1*.075,1],2))
ln=np.array([(-.40,1.80),(-.150,1.716),(-.141,1.706),(-.120,1.704),(-.106,1.694),(-.100,1.672),(-.094,1.658),(-.085,1.650),(-.081,1.632),(-.079,1.612),(-.067,1.611),(-.064,1.650),(-.050,1.655),(-.034,1.648),(-.027,1.628),(-.022,1.605),(-.010,1.590),(.010,1.578),(.045,1.574),(.40,1.574)])
ear=(ax>.0735)&(z<1.652)&(z>1.58)&(y<-.024);fh=np.full(len(V3),-1.);fh[isH]=sd(V3[isH][:,1:].copy(),chaikin(np.concatenate([ln,[(.4,2.2),(-.4,2.2)]]),2));fh[ear]=-1
col=np.tile(np.array([.80,.575,.45]),(len(V3),1))
def mix(c,w): global col;col=col*(1-w[:,None])+np.array(c)*w[:,None]
bl=lambda cx,cy,cz,r:np.exp(-(((ax-cx)**2+(y-cy)**2+(z-cz)**2)/r**2))
mix((.86,.47,.38),.35*bl(.045,-.12,1.605,.022)+.45*bl(0,-.165,1.605,.016)+.45*ear*1.)
pts=[((B['lowerarm01.L'][0]),.04,.30),(B['lowerleg01.L'][0]+np.array([0,-.05,0]),.05,.25)]
for p,r,a in pts: mix((.80,.46,.36),a*bl(p[0],p[1],p[2],r))
mix((.84,.50,.40),.35*ss(cat(cc(A2[:,:0].repeat(1,0) if 0 else V2,Q2,A2)[2] if 0 else np.zeros((1,len(names))),'finger')[:1].repeat(len(V3)),.5,1) if 0 else np.zeros(len(V3)))
mix((.52,.38,.31),.30*ss(bd,-.004,.009)*(~ear))
mix((.70,.36,.30),.85*ss(lips,-.0012,.0010));mix((.60,.33,.26),.75*ss(nip,-.003,.002))
mix((.13,.09,.065),.92*ss(fh,-.004,.006))

sock=(1-ss(z,.206,.211))*(leg>.5);P3=P3+Nn3*(sock*.0022)[:,None]
# --- os retenus
keep=['root','spine05','spine04','spine03','spine02','spine01','neck01','neck02','neck03','head']
for s in 'LR':
    keep+=[f'{k}.{s}' for k in('pelvis','clavicle','shoulder01','upperarm01','upperarm02','lowerarm01','lowerarm02','wrist','upperleg01','upperleg02','lowerleg01','lowerleg02','foot')]+[f'finger{i}-{j}.{s}' for i in range(1,6) for j in(1,2,3)]+[f'toe.{s}']
KI={k:i for i,k in enumerate(keep)}
def cible(n):
    if n in KI: return n
    if n.startswith('toe'): return 'toe.'+n[-1]
    if n.startswith('metacarpal'): return 'wrist.'+n[-1]
    if n.startswith('breast'): return 'spine02'
    k=n
    while k and k not in KI: k=par.get(k)
    return k or 'root'
def red(A):
    W=np.zeros((len(A),len(keep)),np.float32)
    for n,i in idx.items(): W[:,KI[cible(n)]]+=A[:,i]
    return W
W2=red(A2)
def top4(W):
    o=np.argsort(-W,1)[:,:4];w=np.take_along_axis(W,o,1);w/=np.maximum(w.sum(1,keepdims=True),1e-9);return o.astype(np.uint8),w
g3=lambda v:np.stack([v[...,0],v[...,2],-v[...,1]],-1)   # y en haut, face vers +z
parts=[]
def part(name,v,f,n,W,c=None,mus=None,rest=None):
    u=np.unique(f);m=np.zeros(len(v),int);m[u]=np.arange(len(u));f=m[f];v=v[u];n=n[u];o,w=top4(W[u]);p=dict(name=name,v=g3(v),n=g3(n),f=f,o=o,w=w)
    if c is not None: p['c']=c[u]
    if mus is not None:
        mm=mus[u];a=np.argsort(-mm,1)[:,:2];p['mi']=a.astype(np.uint8);p['mw']=np.take_along_axis(mm,a,1)
    parts.append(p);print(name,len(v),len(f))
# corps : tête et mains en finesse 2, le reste en finesse 1 -> on garde la finesse 1 partout, la 2 pour la tête
hem=.795
f1=tri(Q1);z1=P3[:n1,2];hide=((z1<1.0)&(z1>hem+.03)&(at3[:n1,0]<.1))|((z1<.085))
part('peau',P3[:n1],f1[~hide[f1].all(1)],Nn3[:n1],W2[:n1],col[:n1],inten[:n1])
# short
reg=ss(z,.66,.72)*(1-ss(z,1.03,1.06))*(ax<.27)*(arm<.1);Gm=V3.copy()
for _ in range(60): Gm=Gm+(reg*.6)[:,None]*(S@Gm-Gm)
Gm=Gm+N3*(np.maximum(0,-((Gm-V3)*N3).sum(1))*np.minimum(1,reg*1.5))[:,None]
for _ in range(6): Gm=Gm+(reg*.5)[:,None]*(S@Gm-Gm)
tc=np.degrees(np.arctan2(ax-.11,-(y+.03)));low=1-ss(z,.80,.96)
pl=.0050*(an.noise((tc+200)/21,11)+.6*an.noise((tc+200)/9+z*14,12)-.8)*low+.0026*(an.noise(z/.030+ax*22,13)-.5)*ss(z,.86,.90)*(1-ss(z,.955,.975))
Ng=rend.normals(Gm,f3);Gs=Gm+Ng*(reg*(.0055+.011*low+pl+.0016*ss(z,.9775,.9790)))[:,None];Ngs=rend.normals(Gs,f3)
W3s=None;f2=tri(Q2);zz=V3[:n2,2];ok=(zz>hem-.001)&(zz<1.004)&(arm[:n2]<.1)
# coupe nette : ourlet et taille ramenés sur leur ligne
Gc=Gs[:n2].copy();fs2=f2[ok[f2].all(1)]
Wsm=W2.copy()
for _ in range(10): Wsm=Wsm+.5*((S[:n2,:n2])@Wsm/np.maximum(np.asarray(S[:n2,:n2].sum(1)),1e-6)-Wsm) if 0 else Wsm
cs=np.tile(np.array([.115,.13,.17]),(n2,1));side=(np.abs(tc[:n2]-92)<5.5)&(zz<.985);cs[side]=(1,.30,.08);pass

def coupe(att,z,f,z0,bas):
    d=(z-z0) if bas else (z0-z);A=[np.array(a,float) for a in att];zz_=np.array(z,float);out=[];new={};ex=[[] for _ in A];ez=[];n=len(z)
    def mid(i,j):
        k=(min(i,j),max(i,j))
        if k not in new:
            t=d[k[0]]/(d[k[0]]-d[k[1]]);new[k]=n+len(new)
            for a,e in zip(A,ex): e.append(a[k[0]]*(1-t)+a[k[1]]*t)
            ez.append(zz_[k[0]]*(1-t)+zz_[k[1]]*t)
        return new[k]
    ins=d>=0
    for t in f:
        k=ins[t].sum()
        if k==3: out.append(t)
        elif k:
            for r in range(3):
                a,b,c=t[r],t[(r+1)%3],t[(r+2)%3]
                if k==1 and ins[a]: out.append([a,mid(a,b),mid(a,c)])
                if k==2 and not ins[a]: ab,ac=mid(a,b),mid(a,c);out+= [[ab,b,c],[ab,c,ac]]
    return [np.concatenate([a,np.array(e).reshape(-1,a.shape[1])]) for a,e in zip(A,ex)],np.r_[zz_,ez],np.array(out)
at_=[Gc,Ngs[:n2],W2,cs,inten];f_=f2[((zz>hem-.03)&(zz<1.03)&(arm[:n2]<.1))[f2].all(1)];z_=zz
at_,z_,f_=coupe(at_,z_,f_,hem,True);at_,z_,f_=coupe(at_,z_,f_,1.0,False)
cs=at_[3];part('short',at_[0],f_,at_[1],at_[2].astype(np.float32),cs,at_[4].astype(np.float32))
# pièces rigides ou presque
R,J=pickle.load(open('res.pkl','rb'));T=None
class _: pass
TT=pose.transforms(B,pose.O);D,hh,qq=TT['head'];O0=np.array([0,H.HIP[1],H.HIP[2]])
def rigide(name,src,bone,t,c):
    v,f=R[src];p=((v/1000+O0)-qq)@D+hh
    if t and len(f)>t: v2,f2_=fs.simplify(p.astype(np.float32),f.astype(np.int32),target_count=t,agg=3);p,f=v2.astype(float),f2_
    W=np.zeros((len(p),len(keep)),np.float32);W[:,KI[bone]]=1;part(name,p,np.asarray(f,int),rend.normals(p,np.asarray(f,int)),W,np.tile(np.array(c),(len(p),1)))
rigide('cheveux','poils','head',13000,(.115,.078,.055));rigide('yeux','yeux','head',1800,(.93,.92,.90));rigide('iris','iris','head',500,(.30,.19,.11))
for s,sg in(('L',1),('R',-1)):
    for nm,c,t in(('chaussure',(.12,.135,.175),4200),('semelle',(.88,.88,.87),1600),('lacets',(.92,.92,.92),1000),('bande',(1,.30,.08),900)):
        v,f=R[nm];v2,f2_=fs.simplify((v/1000).astype(np.float32),f.astype(np.int32),target_count=t,agg=3) if len(f)>t else (v/1000,f);p=(np.asarray(v2,float)+H.ANK)*[sg,1,1];ff=np.asarray(f2_,int);ff=ff if sg>0 else ff[:,::-1]
        W=np.zeros((len(p),len(keep)),np.float32);tw=ss(-p[:,1],.105,.150);W[:,KI['toe.'+s]]=tw;W[:,KI['foot.'+s]]=1-tw;part(nm,p,ff,rend.normals(p,ff),W,np.tile(np.array(c),(len(p),1)))
# regroupe par matière
mat=dict(peau=['peau'],tissu=['short'],cheveux=['cheveux'],oeil=['yeux','iris'],chaussure=['chaussure','semelle','lacets','bande'])
blob=b'';hd=dict(bones=[],parts=[],groupes=GN)
def put(a):
    global blob
    while len(blob)%4: blob+=b'\0'
    o=len(blob);blob+=a.tobytes();return o
allv=np.concatenate([p['v'] for p in parts]);lo,hi=allv.min(0),allv.max(0);hd['lo'],hd['hi']=lo.tolist(),hi.tolist()
for m,ns in mat.items():
    ps=[p for p in parts if p['name'] in ns];o=0;ff=[]
    for p in ps: ff.append(p['f']+o);o+=len(p['v'])
    c=lambda k,d:np.concatenate([p.get(k,np.zeros((len(p['v']),d))) for p in ps])
    v=c('v',3);n=c('n',3);n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9);w=c('w',4);f=np.concatenate(ff)
    wq=np.round(w*255);wq[:,0]+=255-wq.sum(1)
    e=dict(name=m,nv=o,nf=len(f),pos=put(np.round((v-lo)/(hi-lo)*65535).astype('<u2')),nor=put(np.round(np.concatenate([n,0*n[:,:1]],1)*127).astype('i1')),col=put(np.round(np.concatenate([np.clip(c('c',3),0,1),0*n[:,:1]],1)*255).astype('u1')),si=put(np.concatenate([p['o'] for p in ps]).astype('u1')),sw=put(wq.astype('u1')),mi=put(np.concatenate([c('mi',2),np.round(c('mw',2)*255)],1).astype('u1')),idx=put(f.astype('<u4' if o>65535 else '<u2')),i32=bool(o>65535));hd['parts'].append(e)
g=lambda p:[round(float(q),5) for q in g3(np.array(p))]
for k in keep:
    b='toe2-1.'+k[-1] if k.startswith('toe.') else k;hd['bones'].append([k,g(B[b][0]),g(B[b][1])])
for i in range(1,6): pass
open(OUT+'athlete.bin','wb').write(blob);open(OUT+'athlete.json','w').write(json.dumps(hd));print(len(blob)/1e6,'Mo',len(hd['bones']),'os')
