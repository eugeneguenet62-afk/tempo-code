"""Corps musclé : base MakeHuman (CC0) + subdivision ; repère athlète en m : X gauche, Y arrière, Z haut, pieds à 0."""
import numpy as np, mh
M_='macrodetails/universal-male-young-maxmuscle-'
T=[('macrodetails/caucasian-male-young',1),(M_+'maxweight',.55),(M_+'minweight',.62),('macrodetails/proportions/male-young-maxmuscle-averageweight-idealproportions',1)]
T+=[(f'armslegs/{s}-{m}-muscle-incr',w) for s in 'lr' for m,w in (('lowerarm',.7),('lowerleg',.6),('upperarm',.7),('upperarm-shoulder',.8),('upperleg',.7))]
T+=[('torso/torso-muscle-dorsi-incr',.8),('torso/torso-muscle-pectoral-incr',.7)]
def cc(V,Q,A):
    """Catmull-Clark ; A : attributs interpolés linéairement"""
    n=len(V);fp=V[Q].mean(1);fa=A[Q].mean(1)
    E=np.stack([Q,np.roll(Q,-1,1)],2).reshape(-1,2);Es=np.sort(E,1);k=Es[:,0].astype(np.int64)*n+Es[:,1]
    uk,inv,cnt=np.unique(k,return_inverse=True,return_counts=True);ue=np.stack([uk//n,uk%n],1);m=len(ue)
    fi=np.repeat(np.arange(len(Q)),4);s=np.zeros((m,3));np.add.at(s,inv,fp[fi])
    ep=(V[ue].sum(1)+s)/4;b=cnt!=2;ep[b]=V[ue[b]].mean(1);ea=A[ue].mean(1)
    val=np.zeros(n);np.add.at(val,Q.ravel(),1)
    Fm=np.zeros((n,3));np.add.at(Fm,Q.ravel(),np.repeat(fp,4,0));Fm/=val[:,None]
    ne=np.zeros(n);Rm=np.zeros((n,3));mid=V[ue].mean(1)
    for j in(0,1): np.add.at(Rm,ue[:,j],mid);np.add.at(ne,ue[:,j],1)
    Rm/=ne[:,None];N=val[:,None];vp=(Fm+2*Rm+(N-3)*V)/N
    e=inv.reshape(-1,4)+n;f=np.arange(len(Q))[:,None]+n+m
    Q2=np.concatenate([np.stack([Q[:,i],e[:,i],f[:,0],e[:,i-1]],1) for i in range(4)])
    return np.concatenate([vp,ep,fp]),Q2,np.concatenate([A,ea,fa])
def tri(Q): return np.concatenate([Q[:,[0,1,2]],Q[:,[0,2,3]]])
def load(levels=1):
    v,F,B,W,g=mh.body(T);Q=np.array(F);assert Q.shape[1]==4
    c=lambda p:np.stack([p[...,0],-p[...,2],p[...,1]+8.181],-1)*.1
    names=sorted(W);wt=np.zeros((len(v),len(names)))
    for j,k in enumerate(names):
        for i,w in W[k]: wt[int(i),j]=w
    u=np.unique(Q);m=np.zeros(len(v),int);m[u]=np.arange(len(u))
    V=c(v)[u];A=wt[u];A/=A.sum(1,keepdims=True);Q=m[Q]
    ex=[c(v)[np.unique(np.concatenate([f for f,n in zip(*mh.base()[1:]) if n==k]))] for k in('helper-l-eye','helper-r-eye')]
    for _ in range(levels): V,Q,A=cc(V,Q,A)
    B={k:(c(np.array(b[0])),c(np.array(b[1])),b[2]) for k,b in B.items()}
    return V,Q,A,names,B,ex
if __name__=='__main__':
    import rend
    from PIL import Image,ImageDraw
    V,Q,A,names,B,ex=load(1);f=tri(Q);print(len(V),V.min(0),V.max(0))
    for k in('upperleg02.L','lowerleg01.L','lowerleg02.L','foot.L','upperarm01.L','upperarm02.L','lowerarm01.L','wrist.L','head','spine05','neck01'): print(k,B[k][0].round(3),B[k][1].round(3))
    for e in ex: print('eye',e.mean(0).round(4),(np.ptp(e,axis=0)/2).round(4))
    def sheet(name,views,c,span,W=700,H=1000):
        ims=[]
        for az in views:
            im=Image.fromarray((rend.view(V,f,(.8,.62,.52),az,size=(W,H),c=c,span=span)*255).astype(np.uint8));d=ImageDraw.Draw(im);s=H/span
            a=np.radians(az);r=np.array([np.cos(a),np.sin(a),0])
            for z in np.arange(0,1.8,.05):
                y=H/2-(z-c[2])*s
                if 0<y<H: d.line([(0,y),(W,y)],fill=(90,90,220) if round(z*100)%10==0 else (190,190,235));d.text((2,y),f'{z:.2f}',fill=(0,0,0))
            for t in np.arange(-.6,.61,.05):
                x=W/2+(t-r@np.array(c))*s
                if 0<x<W: d.line([(x,0),(x,H)],fill=(190,190,235));d.text((x+1,2),f'{t:.2f}',fill=(200,0,0))
            ims.append(np.asarray(im))
        Image.fromarray(np.concatenate(ims,1)).save(name)
    sheet('g_torse.png',(0,-90,180),(0,0,1.23),.62)
    sheet('g_cuisse.png',(0,90,180),(.15,0,.72),.62,W=620)
    sheet('g_jambe.png',(0,90,180),(.2,0,.3),.62,W=560)
    sheet('g_bras.png',(0,180),(.36,-.02,1.28),.46,W=1000)
    sheet('g_tete.png',(0,-60,-90),(0,-.05,1.6),.36,W=700)
