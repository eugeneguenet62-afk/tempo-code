"""Mise en position : bras repliés, mains fermées sur la barre, regard devant. Mètres."""
import numpy as np, sculpt, rend
from corps2 import tri
U=lambda v:v/np.linalg.norm(v)
def rot(ax,deg):
    ax=U(np.asarray(ax,float));a=np.radians(deg);K=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]]);return np.eye(3)+np.sin(a)*K+(1-np.cos(a))*K@K
def fr(d,a): d=U(d);a=U(a-d*(a@d));return np.stack([d,a,np.cross(d,a)],1)
def swing(a,b): a,b=U(a),U(b);c=np.cross(a,b);n=np.linalg.norm(c);return np.eye(3) if n<1e-9 else rot(c,np.degrees(np.arctan2(n,a@b)))
def twist(R,d):  # angle de R autour de d
    p=U(np.cross(d,[.3,.7,.2]));q=R@p;q=q-d*(q@d);return np.degrees(np.arctan2(d@np.cross(p,q),p@q))
HIP=np.array([.110,.004,.943]);KNEE=np.array([.141,-.031,.514]);ANK=np.array([.196,-.019,.072])
BAR=np.array([0,.110,1.462]); GRIP=.42
def transforms(B,o):
    """rotation globale + déplacement par os, côté gauche ; le droit est obtenu par miroir"""
    b=lambda k:(np.array(B[k][0]),np.array(B[k][1]));T={}
    # cou : 14° d'extension répartis
    p=b('neck01')[0];q=p.copy()
    for k,a in (('neck01',o['cou']*.25),('neck02',o['cou']*.5),('neck03',o['cou']*.75),('head',o['cou'])):
        h,t=b(k);D=rot([1,0,0],-a);T[k]=(D,h,q.copy());q=q+D@(t-h)
    # ceinture scapulaire
    h,t=b('clavicle.L');G=rot([0,0,1],o['retro'])@rot([0,1,0],-o['haus']);T['clavicle.L']=(G,h,h);q=h+G@(t-h)
    h,t=b('shoulder01.L');G2=G;T['shoulder01.L']=(G2,h,q);S=q+G2@(t-h)
    ua,el=b('upperarm01.L')[0],b('lowerarm01.L')[0];wr=b('wrist.L')[0]
    d0,f0=el-ua,wr-el;L1,L2=np.linalg.norm(d0),np.linalg.norm(f0);ax0=np.cross(d0,f0)
    # main : direction (poignet -> phalanges) et normale de la paume au repos
    kn=np.mean([b(f'finger{i}-1.L')[0] for i in (3,4)],0);hd0=U(kn-wr);side0=b('finger2-1.L')[0]-b('finger5-1.L')[0];pn0=np.cross(side0,hd0);pn0=U(pn0)*o.get('sp',1)
    hd=U(np.array(o['main']));side=np.array([-1.,0,0]);pn=U(np.cross(side,hd))*o.get('sp',1)
    if o.get('sp',1)*0+(pn@np.array([0,-1,0]))<0: pass
    Hl=np.linalg.norm(kn-wr)
    grip=np.array([GRIP,BAR[1],BAR[2]]);W=grip-hd*(Hl*o['prise'])+pn*o['paume']
    D=W-S;L=np.linalg.norm(D);u=D/L;a=(L1*L1-L2*L2+L*L)/(2*L);hh=np.sqrt(max(0,L1*L1-a*a));pole=np.array(o['coude'],float);pole-=u*(pole@u);E=S+u*a+U(pole)*hh
    d1,f1=E-S,W-E;ax1=np.cross(d1,f1)
    Du=fr(d1,ax1)@fr(d0,ax0).T;sw=swing(G2@d0,d1)@G2;tw=twist(Du@sw.T,U(d1))
    h,t=b('upperarm01.L');D1=rot(d1,tw*.35)@sw;T['upperarm01.L']=(D1,h,S);h2,t2=b('upperarm02.L');T['upperarm02.L']=(rot(d1,tw*.85)@sw,h2,S+D1@(h2-h))
    Df=fr(f1,ax1)@fr(f0,ax0).T;Dh=np.stack([hd,side,np.cross(hd,side)],1)@fr(hd0,side0).T
    tw2=twist(Dh@Df.T@np.eye(3),U(f1)) ;h=el;h2,_=b('lowerarm02.L')
    T['lowerarm01.L']=(rot(f1,tw2*.25)@Df,h,E);T['lowerarm02.L']=(rot(f1,tw2*.7)@Df,h2,E+Df@(h2-h))
    T['wrist.L']=(Dh,wr,W)
    for i in range(1,5): T[f'metacarpal{i}.L']=(Dh,wr,W)
    for i in range(1,6):
        cur=Dh;q=None
        for j in (1,2,3):
            h,t=b(f'finger{i}-{j}.L')
            if q is None: q=W+Dh@(h-wr)
            if i>1: axf=side+0*hd;R=rot(axf,(o['doigts'][j-1]+{2:(-8,0,-4),5:(-14,2,-4)}.get(i,(0,0,0))[j-1])*o.get('sf',1))
            else: R=rot(np.array(o['axp']),o['pouce'][j-1])
            cur=R@cur;T[f'finger{i}-{j}.L']=(cur,h,q.copy());q=q+cur@(t-h)
    print('épaule',S.round(3),'coude',E.round(3),'poignet',W.round(3),'flexion',np.degrees(np.arccos(U(d1)@U(f1))).round(),'rot bras',round(tw),'avant-bras',round(tw2),'paume',pn.round(2),pn0.round(2),'L',Hl.round(3))
    return T
M=np.diag([-1.,1,1])
def apply(V,A,names,T):
    out=np.zeros_like(V)
    for j,n in enumerate(names):
        w=A[:,j]
        if not w.any(): continue
        if n in T: D,h,q=T[n]
        elif n.endswith('.R') and n[:-2]+'.L' in T: D,h,q=T[n[:-2]+'.L'];D,h,q=M@D@M,M@h,M@q
        elif n in HEADK: D,h,q=T['head']
        else: D,h,q=np.eye(3),0,0
        i=w>0;out[i]+=w[i,None]*((V[i]-h)@D.T+q)
    return out
HEADK=set()
O=dict(cou=13,retro=14,haus=6,main=[-.05,.22,.95],prise=.78,paume=.0325,coude=[.10,.30,-1.],doigts=(42,62,56),axp=[.25,.4,.8],pouce=(42,14,30),sf=-1)
def posed(o=O,levels=2):
    V,Q,A,names,B,ex,lab,S=sculpt.build(levels)
    par={k:b[2] for k,b in B.items()}
    for n in names:
        k=n
        while k and k!='head': k=par.get(k)
        if k=='head' and n!='head': HEADK.add(n)
    T=transforms(B,o);P=apply(V,A,names,T);D,h,q=T['head'];eyes=[(e-h)@D.T+q for e in ex]
    return V,P,Q,A,names,B,eyes,lab,S,T
def cylbar(r=.014,L=.6,n=40):
    t=np.linspace(0,2*np.pi,n,endpoint=False);v=np.concatenate([np.stack([0*t+s*L,BAR[1]+r*np.cos(t),BAR[2]+r*np.sin(t)],1) for s in(-1,1)]);i=np.arange(n);j=(i+1)%n
    return v,np.concatenate([np.stack([i,j,i+n],1),np.stack([j,j+n,i+n],1)])
if __name__=='__main__':
    V,P,Q,A,names,B,eyes,lab,S,T=posed(levels=1);f=tri(Q);vb,fb=cylbar();VV=np.concatenate([P,vb]);F=np.concatenate([f,fb+len(P)]);C=np.concatenate([np.tile((.8,.62,.52),(len(f),1)),np.tile((.55,.6,.66),(len(fb),1))])
    b0=vb*0;d=np.linalg.norm((P-BAR)[:,1:],axis=1);i=(np.abs(P[:,0])<.2)&(d<.014);print('pénétration dos',0 if not i.any() else (14-1000*d[i].min()).round(1))
    rend.sheet([rend.view(VV,F,C,x,e,size=(640,800),c=(0,0,1.4),span=.95) for x,e in((0,0),(-50,10),(-110,5),(180,0))],'p1.png')
    g=(GRIP,BAR[1],BAR[2]);rend.sheet([rend.view(VV,F,C,x,e,size=(500,500),c=g,span=.24) for x,e in((0,0),(60,20),(180,0),(240,10),(90,0))],'p2.png')
