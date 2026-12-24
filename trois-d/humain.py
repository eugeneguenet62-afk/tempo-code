"""Athlète réaliste : peau, visage, cheveux, tenue de salle. Relief musculaire discret issu de la carte d'anatomie."""
import sys,time,pickle,gc
import numpy as np, manifold3d as m3, scipy.ndimage as nd, scipy.sparse as sp
import corps2, mh, pose, rend, anatomie as an, decoupe as D, decoupe2 as D2
from corps2 import tri, cc
from sculpt import ss, sd, sl, chaikin
from skimage.measure import marching_cubes
P_='macrodetails/universal-male-young-'
corps2.T=[('macrodetails/caucasian-male-young',1),(P_+'maxmuscle-maxweight',.33),(P_+'maxmuscle-minweight',.47),(P_+'averagemuscle-averageweight',.20),('macrodetails/proportions/male-young-maxmuscle-averageweight-idealproportions',.75)]
corps2.T+=[(f'armslegs/{s}-{m}-muscle-incr',w) for s in 'lr' for m,w in (('lowerarm',.45),('lowerleg',.45),('upperarm',.5),('upperarm-shoulder',.45),('upperleg',.5))]+[('torso/torso-muscle-dorsi-incr',.5),('torso/torso-muscle-pectoral-incr',.45),('chin/chin-width-incr',.35),('mouth/mouth-angles-up',.35),('mouth/mouth-scale-vert-incr',.25)]
from decoupe2 import man,arr,half,simp,lite,smax,smin,mc,field,cat,area,big,U,iso,shell
HIP,KNEE,ANK=np.array([.108,.002,.943]),np.array([.145,-.031,.512]),np.array([.196,-.019,.072])
SOLE=.018;O0=np.array([0,HIP[1],HIP[2]]);X=np.array([1.,0,0])
F_T=(O0,np.eye(3));F_C=D.bf(HIP,HIP-KNEE);F_J=D.bf(KNEE,KNEE-ANK);F_P=(ANK,np.eye(3))
D.OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp/stl3'
RELIEF=.55
def lisse_champ(h,Q,n):
    e=np.concatenate([Q[:,[0,1]],Q[:,[1,2]],Q[:,[2,3]],Q[:,[3,0]]]);S=sp.coo_matrix((np.ones(2*len(e),np.float32),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(len(h),)*2).tocsr();S=sp.diags(1/np.asarray(S.sum(1)).ravel())@S
    for _ in range(n): h=h+.6*(S@h-h)
    return h,S
def patch(v,f,n,fd,lev,h0,dens,dn=.0045,extra=None,keep=30,soft=.0030,deep=.0022):
    """zone colorée fd>lev, posée h0 au-dessus de la peau, bord qui plonge dessous"""
    s=fd-lev;k=(s[f]>-.004).any(1);w,g,nn,d=iso(v,f[k],s,n,s);
    if len(g)==0: return None
    g=D.drop_small(w,g,keep);u=np.unique(g);m=np.zeros(len(w),int);m[u]=np.arange(len(u));w,nn,d=w[u],nn[u],d[u];g=m[g];nn/=np.linalg.norm(nn,axis=1,keepdims=True)
    up=h0-(h0+deep)*(1-ss(d,0,soft))
    if extra is not None: up=up+extra(w,d,u,nn)
    q=shell(w,g,nn,up,dn+0*d);t=int(area(w,g)*1e6/dens)+60
    return simp(*q,t,3) if len(q[1])>t else q
def patch2(v,f,n,fd,lev,h0,soft=.0075,deep=.0034,r=.0015,m=8,keep=20):
    """zone colorée au bord roulé sous la peau : aucune arête vive"""
    s=fd-lev;sn=soft*(.16 if soft>.005 else .03);s=np.where(s<0,-1.,1.)*np.maximum(np.abs(s),sn);w,g,nn,d=iso(v,f[(s[f]>-.02).any(1)],s,n,s);g=g[(area_(w,g)>1e-10)];g=D.drop_small(w,g,keep);u=np.unique(g);q=np.zeros(len(w),int);q[u]=np.arange(len(u));w,nn,d=w[u],nn[u],d[u];g=q[g];nn/=np.linalg.norm(nn,axis=1,keepdims=True)
    e=np.concatenate([g[:,[0,1]],g[:,[1,2]],g[:,[2,0]]]);S=set(map(tuple,e));b=np.array([x for x in S if (x[1],x[0]) not in S])
    for _ in range(12):
        z_=np.zeros_like(w);cn=np.zeros(len(w));np.add.at(z_,b[:,0],w[b[:,1]]);np.add.at(z_,b[:,1],w[b[:,0]]);np.add.at(cn,b[:,0],1);np.add.at(cn,b[:,1],1);i_=cn==2;w=w.copy();w[i_]=.5*w[i_]+.25*z_[i_]
    top=w+nn*(h0-(h0+deep)*(1-ss(d,0,soft)))[:,None];e=np.concatenate([g[:,[0,1]],g[:,[1,2]],g[:,[2,0]]]);S=set(map(tuple,e));b=np.array([x for x in S if (x[1],x[0]) not in S])
    t=np.zeros_like(w);c=np.cross(w[b[:,1]]-w[b[:,0]],nn[b[:,0]]+nn[b[:,1]]);c/=np.linalg.norm(c,axis=1,keepdims=True)+1e-12;np.add.at(t,b[:,0],c);np.add.at(t,b[:,1],c);bi=np.unique(b);t=t[bi]
    pos=np.zeros(len(w),int);pos[bi]=np.arange(len(bi))
    for _ in range(3):
        z_=t.copy();np.add.at(z_,pos[b[:,0]],t[pos[b[:,1]]]);np.add.at(z_,pos[b[:,1]],t[pos[b[:,0]]]);t=z_/3
    t-=nn[bi]*(t*nn[bi]).sum(1)[:,None];t/=np.linalg.norm(t,axis=1,keepdims=True)+1e-12
    N0=len(w);V_=[top];F_=[g];prev=np.arange(N0);o=N0;dep=deep+2*r
    bot=w-nn*np.maximum(dep,0)[...,None] if np.ndim(dep) else w-nn*dep
    a,bb=b[:,0],b[:,1]
    for j in range(1,m+1):
        ph=np.pi*j/m
        if j<m:
            ring=top[bi]+t*(r*np.sin(ph))-nn[bi]*(r*(1-np.cos(ph)));cur=np.zeros(N0,int);cur[bi]=o+np.arange(len(bi));V_.append(ring);o+=len(bi)
        else: cur=o+np.arange(N0);V_.append(bot);o+=N0;F_.append(g[:,::-1]+cur[0])
        F_+= [np.stack([bb,a,cur[a]],1) if j==1 else np.stack([prev[bb],prev[a],cur[a]],1),np.stack([prev[bb],cur[a],cur[bb]],1)];prev=cur
    return np.concatenate(V_),np.concatenate(F_)
def area_(v,f): return .5*np.linalg.norm(np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]),axis=1)
def main():
    t0=time.time();V,P,Q,att,B,eyes,T=an.corps();n2=len(V);f2=tri(Q);q1=corps2.load(1);n1=len(q1[0]);f1=tri(q1[1]);del q1;V,P,Q,att=an.raffine(V,P,Q,att)
    f,F,N,_=an.prepare(V,P,Q,att,B);L=an.prepare.lisse;h=((L-P)*N).sum(1);head=att[:,2]
    h=h*RELIEF*(1-ss(head,.05,.6));h,S=lisse_champ(h,Q,5);PP=P+N*h[:,None];Nb=rend.normals(PP,f)
    ax=np.abs(V[:,0]);x,y,z=V.T;arm=att[:,0]
    # ---------- champs du visage
    r1=np.radians(1)
    ln=np.array([(-.40,1.80),(-.150,1.716),(-.141,1.706),(-.120,1.704),(-.106,1.694),(-.100,1.672),(-.094,1.658),(-.085,1.650),(-.081,1.632),(-.079,1.612),(-.067,1.611),(-.064,1.650),(-.050,1.655),(-.034,1.648),(-.027,1.628),(-.022,1.605),(-.010,1.590),(.010,1.578),(.045,1.574),(.40,1.574)])
    ear=(ax>.0735)&(z<1.652)&(z>1.58)&(y<-.024)
    isH=head>.35;fh=np.full(len(V),-1.);fh[isH]=sd(V[isH][:,1:].copy(),chaikin(np.concatenate([ln,[(.4,2.2),(-.4,2.2)]]),2));fh[ear]=-1
    face=isH&(N[:,1]<.35)
    def F2(poly,cond,cl=2): o=np.full(len(V),-1.);o[cond]=sd(np.stack([ax,z],1)[cond].copy(),chaikin(poly,cl));return o
    brow=F2([(.0125,1.6485),(.0135,1.6565),(.028,1.6618),(.044,1.6612),(.0575,1.6530),(.045,1.6552),(.030,1.6540)],face&(y<-.09))
    lips=F2([(-.01,1.5745),(.0045,1.5762),(.012,1.5752),(.0245,1.5688),(.018,1.5625),(.008,1.5590),(-.01,1.5588)],face&(y<-.11))
    nip=F2(an.ell(.087,1.2865,.0125,.0105),(N[:,1]<-.2)&(z>1.26)&(z<1.31)&(y<-.08)&(arm<.2))
    th=np.degrees(np.arctan2(ax,-(y+.055)));bd=np.full(len(V),-1.);c=isH&(z<1.66)&(z>1.48)
    bd[c]=sd(np.stack([th*r1*.075,z],1)[c].copy(),chaikin(np.array([(-6,1.5905),(8,1.5905),(16,1.583),(24,1.571),(38,1.575),(58,1.592),(74,1.625),(86,1.625),(84,1.588),(74,1.556),(54,1.530),(22,1.518),(-6,1.518)])*[r1*.075,1],2));bd=np.minimum(bd,-lips-.0012);bd[ear|(ax>.0735)]=-1
    # ---------- peau du haut du corps
    ins=.0007*ss(lips,.0005,.002)+.0014*ss(fh,.003,.012)
    skin=man(*simp(PP-Nb*ins[:,None],f,230000,3));top=big(skin^half([0,0,.985],[0,0,1]));D.RES.clear();save=D.save
    save('peau_buste',*simp(*arr(top),57000,3),F_T,10**7);print('peau',round(time.time()-t0))
    A_=lambda fd,lev,h0,dens,**k:patch(PP,f,Nb,fd,lev,h0,dens,**k)
    lips=np.minimum(lips,(-N[:,1]-.12)*.008);A3=lambda fd,lev,h0,**k:patch2(PP,f,Nb,fd,lev,h0,**k);A2=lambda fd,lev,h0,**k:patch2(PP[:n2],f2,Nb[:n2],fd[:n2],lev,h0,**k)
    save('levres',*cat([A2(lips,-.0012,.0003,soft=.0028,deep=.0010,r=.0006,keep=60,m=6),A2(nip,-.0016,.0003,soft=.0034,deep=.0014,r=.0007,m=6)]),F_T,10**7)
    save('degrade1',*A_(fh,-.0014,.0003,7.),F_T,10**7);save('degrade2',*A_(fh,.0012,.0007,7.),F_T,10**7)
    # cheveux courts : volume sur le dessus, mèches vers l'arrière
    def meche(w,d,u,nn):
        hD=T['head'];R=hD[0];o=(w-hD[2])@R+hD[1];X_,Y_,Z_=o.T;ph=np.arctan2(X_,Z_-1.655);vol=.0018+.0105*ss(Z_,1.690,1.735)*(1-.45*ss(Y_,-.03,.04))+.004*ss(-Y_,.10,.14)*ss(Z_,1.70,1.725)
        a=ph*.075+.004*an.noise(Y_/.022+3,5)+.0025*an.noise(Y_/.009+ph*4+40,6);g=np.zeros(len(w))
        for lam,A,sd_ in((.0052,.0016,3),(.0081,.0013,9)):
            q=a/lam;i=np.floor(q).astype(int);am=np.random.default_rng(sd_).uniform(.35,1,4001)[i%4001];g+=A*am*(.5-.5*np.cos(2*np.pi*q))
        return (vol+(g-.0018)*(.18+.82*ss(Z_,1.675,1.715)))*ss(d,0,.014)
    hh=A_(fh,.0040,.0009,2.0,extra=meche)
    br=A2(brow,-.0010,.0005,soft=.0022,deep=.0009,r=.0005,m=6)
    HD=T['head'][0]
    # yeux
    bl=[];ir=[];pu=[]
    for e in eyes:
        c_=(e.min(0)+e.max(0))/2;r=.0146;fw=U(HD@np.array([0,-1,0])+np.array([0,0,-.05]));R=np.concatenate([np.stack([pose.fr(fw,X)[:,1],pose.fr(fw,X)[:,2],fw],1),c_[:,None]],1)
        S_=lambda q:m3.Manifold.sphere(q,72).translate(list(c_));bl.append(S_(r));hl=fw*(r+.0007)+np.array([.0022,0,.0026]);bl.append(m3.Manifold.sphere(.0009,16).translate(list(c_+hl)))
        ir.append(S_(r+.0003)^m3.Manifold.cylinder(.03,.0060,.0060,48).transform(R));pu.append(S_(r+.0006)^m3.Manifold.cylinder(.03,.0027,.0027,40).transform(R))
    save('yeux',*cat([arr(q) for q in bl]),F_T,10**7);save('iris',*cat([arr(q) for q in ir]),F_T,10**7)
    save('poils',*cat([hh,br]+[arr(q) for q in pu]),F_T,10**7);print('tête',round(time.time()-t0))
    lomb,_=lisse_champ(np.where(arm<.3,np.maximum(F['lombaires'][0],-.03),-.03),Q,30)
    for k,(lv,h0) in enumerate(((-.0045,.0004),(.0025,.0007),(.0060,.0010),(.0095,.0013))): save(f'lombaires{k+1}',*A2(lomb,lv,h0,m=6),F_T,10**7)
    # ---------- jambes
    leg=(x>-.002)&(arm<.1);td=U(HIP-KNEE);sdj=U(KNEE-ANK)
    qf=np.maximum.reduce([F[n][0] for n in('droit','vaste_ext','vaste_int')]);qf=np.where((x>0)&(arm<.2)&(z>.40)&(z<1.0),np.maximum(qf,-.03),-.03);qf,_=lisse_champ(qf,Q,30);sel=(z>.40)&(z<.92)
    hemz=.800
    for k in range(6):
        lv,h0=(-.0050,.0025,.0060,.0095,.0130,.0165)[k],.0005+.0003*k;q=np.minimum(np.where(sel,qf,-1),np.minimum((V-KNEE)@td-.060,.37-(V-KNEE)@td)+lv);save(f'quadriceps{k+1}',*A2(q,lv,h0),F_C,10**7)
    # short : tissu plus ample vers le bas, plis
    G=P.copy();reg=ss(z,.66,.72)*(1-ss(z,1.03,1.06))*(ax<.25)*(arm<.1)
    for _ in range(60): G=G+(reg*.6)[:,None]*(S@G-G)
    G=G+N*(np.maximum(0,-((G-P)*N).sum(1))*np.minimum(1,reg*1.5))[:,None]
    for _ in range(6): G=G+(reg*.5)[:,None]*(S@G-G)
    tc=np.degrees(np.arctan2(x*np.sign(x)-.11,-(y+.03)));low=1-ss(z,.80,.96)
    pl=.0042*(an.noise((tc+200)/21,11)+.6*an.noise((tc+200)/9+z*14,12)-.8)*low+.0022*(an.noise(z/.030+ax*22,13)-.5)*ss(z,.86,.90)*(1-ss(z,.955,.975))
    off=reg*(.0045+.0085*low+pl+.0016*ss(z,.9775,.9790));Ng=rend.normals(G,f);Gs=G+Ng*off[:,None];Ngs=rend.normals(Gs,f)
    print('short',round(time.time()-t0))
    g,lo,h_,d1=field(Gs,Ngs,leg&(z>.70)&(z<1.10),.76,1.05)
    bnd=.874+.024*ss(g[...,0],.03,.08)+.06*np.maximum(g[...,0]-.08,0)+.35*np.maximum(g[...,0]-.115,0)*ss(g[...,1],-.09,-.04)+.32*np.clip(g[...,1],0,.1)-g[...,2]
    pv=mc(np.maximum(smax(d1,bnd,.018),-g[...,0]-.0015),lo,h_,1.2);pv=lite(pv,8000);v_,f_=arr(pv);pv=pv+man(v_*[-1,1,1],f_[:,::-1]);save('short',*arr(big(pv^half([0,0,1.002],[0,.08,-1]))),F_T,10**7)
    g,lo,h_,d1=field(Gs,Ngs,leg&(z>.66)&(z<1.10),.72,1.06);dn=-((g-HIP)@td);rt=np.linalg.norm(np.cross(g-HIP,td),axis=-1);rh=np.linalg.norm(g-HIP,axis=-1);bk=ss((g-HIP)[...,1],-.03,.04)
    bs=smax(d1,smin(np.maximum(-dn,(rt-.082-.017*bk-(.95+1.3*bk)*dn)*.6),rh-.082-.010*bk,.015),.014);bs=np.maximum(bs,.0012-g[...,0]);hem=KNEE+td*(hemz-KNEE[2])
    bs=smax(bs,g[...,2]-.982,.012);bs=smax(bs,-((g-hem)@td),.004);bsm=lite(mc(bs,lo,h_),14000);save('bas_short',*arr(bsm),F_C,10**7)
    # liseré du short
    vv,ff=arr(mc(bs,lo,h_));nn=rend.normals(vv,ff);al=(vv-HIP)@td;tt=np.degrees(np.arctan2(vv[:,0]-(HIP-td*(-al)[:,None])[:,0],-(vv[:,1]-(HIP-td*(-al)[:,None])[:,1])))
    st=np.minimum(.0065-np.abs(tt-92)*r1*.085,np.minimum(-.022-al,al+.1335));q=patch(vv,ff,nn,st,-.0012,.0009,6.);save('lisere',*q,F_C,10**7)
    del G,Gs,Ng,Ngs,g,d1,bs,rt,rh,bk,dn,bnd;gc.collect()
    # cuisse (peau), genouillère en trois anneaux, mollet, chaussette
    KC=KNEE+np.array([.001,.001,0]);g,lo,h_,d0=field(PP,Nb,leg&(z>.33)&(z<.92),.40,.86);al=(g-KC)@td;rk=np.linalg.norm((g-KC)*np.array([.95,1,1]),axis=-1)
    save('cuisse',*arr(lite(mc(np.maximum(d0,np.maximum(.050-al,(al-(hemz-KNEE[2])-.018))),lo,h_,.8),9000)),F_C,10**7)
    ds=d0-.0036-.0006*np.cos(al/.0035*2*np.pi)*0
    gc_=smax(np.maximum(ds,al-.074),smin(-al-.010,rk-.0595,.014),.022);gc_=smax(gc_,al-.074,.003)
    save('genou_haut',*arr(lite(mc(gc_,lo,h_,.8),6000)),F_C,10**7)
    save('genou_milieu',*arr(lite(mc(smax(ds,rk-.0625,.020),lo,h_,.8),4000)),F_J,10**7)
    g,lo,h_,d2=field(PP,Nb,leg&(z<.60),.03,.56);al=(g-KNEE)@sdj;rk=np.linalg.norm(g-KNEE-np.array([0,.004,0]),axis=-1);ds=d2-.0036
    gj=smax(ds,smin(al+.002-.018*ss(g[...,1]-KNEE[1],0,.03),rk-.046,.012),.016);gj=smax(gj,-.072-al,.003);save('genou_bas',*arr(lite(mc(gj,lo,h_,.8),5000)),F_J,10**7)
    ta=(g-ANK)@sdj;save('jambe',*arr(lite(mc(np.maximum(d2,np.maximum(al+.055,.105-ta)),lo,h_,1.),9000)),F_J,10**7)
    rc=np.linalg.norm(g-ANK-np.clip(ta,0,.6)[...,None]*sdj,axis=-1);rib=.0005*np.cos(np.arctan2(g[...,0]-ANK[0]-(g[...,2]-ANK[2])*sdj[0],g[...,1]-ANK[1])*26)*ss(ta,.07,.08)
    so=smax(d2-.0026-rib-.0012*ss(ta,.098,.101),rc-(.0385+.6*np.maximum(0,ta-.03)),.012);so=smax(so,ta-.122,.003);save('chaussette',*arr(lite(mc(so,lo,h_,.6),9000)),F_J,10**7);print('jambes',round(time.time()-t0))
    # ---------- chaussure
    g,lo,h_,d3=field(PP,Nb,leg&(z<.20),-.03,.13,h=.0015)
    pad=14;d3=np.pad(d3,((pad,pad),(pad,pad),(0,0)),mode='edge');lo=lo-np.array([pad*h_,pad*h_,0]);g=np.stack(np.meshgrid(*[lo[k]+h_*np.arange(d3.shape[k]) for k in range(3)],indexing='ij'),-1)
    edt=lambda b:(nd.distance_transform_edt(~b)-nd.distance_transform_edt(b))*h_
    i3=d3<0;i3[:, :, g[0,0,:,2]<0]=False;b_=edt(i3)-.024;b_=edt(~(b_<0));up=.0175-b_;yy=g[...,1]-ANK[1];zz=g[...,2]
    up=smin(up,1e3,.001) if 0 else up;up=nd.gaussian_filter(up,2.4)
    # bout arrondi et relevé
    fo=(up<0)&(zz<.035)&(zz>.0);fp=edt(fo.any(2));fp=nd.gaussian_filter(fp,6)
    tp=.0075+.011*ss(yy,-.05,.03);bot=-SOLE+.0045*ss(-yy,.135,.19)
    sole=smax(fp[...,None]-.0025,np.maximum(zz-tp,bot-zz),.004);sole=nd.gaussian_filter(sole,.8)
    colr=.094+.10*np.clip(yy-.0,0,.05)-.16*np.clip(-yy-.012,0,.02)+.10*np.clip(-yy-.034,0,.03);up=smax(up,zz-colr,.004);up=np.maximum(up,-(zz-tp+.004))
    save('semelle',*arr(lite(mc(sole,lo,h_,.4),4000)),F_P,10**7);um=mc(up,lo,h_,.6);save('chaussure',*arr(lite(um,11000)),F_P,10**7)
    vv,ff=arr(um);nn=rend.normals(vv,ff);w=vv-ANK;cx=.012*ss(-w[:,1],.02,.12);t_=-w[:,1];pr=[]
    for k in range(6):
        c0=.046+.0135*k;fz=np.minimum(.0024-np.abs(t_+.10*np.abs(w[:,0]-cx)*(1 if k%2 else -1)-c0),.0195-np.abs(w[:,0]-cx));fz=np.where((nn[:,2]>.35)&(t_>.03),fz,-1);q=patch(vv,ff,nn,fz,-.0004,.0019,2.,dn=.003,keep=8,soft=.0018,deep=.001)
        if q is not None: pr.append(q)
    save('lacets',*cat(pr),F_P,10**7)
    a=np.minimum(.0085-np.abs(w[:,2]+.026-.35*(t_-.02)*0-(.0+.55*(t_-.045))),np.minimum(t_+.02,.075-t_));a=np.where(np.abs(nn[:,0])>.35,a,-1);save('bande',*patch(vv,ff,nn,a,-.0012,.0010,3.),F_P,10**7)
    J=dict(ls=1000*np.linalg.norm(KNEE-ANK),lt=1000*np.linalg.norm(HIP-KNEE),HX=1000*HIP[0],AH=1000*(ANK[2]+SOLE),bar=((pose.BAR-O0)*1000).tolist())
    pickle.dump((D.RES,J),open('res.pkl','wb'));print(sum(len(f) for _,f in D.RES.values()),'triangles',round(time.time()-t0))
if __name__=='__main__': main()
