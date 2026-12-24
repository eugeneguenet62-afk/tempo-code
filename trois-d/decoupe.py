"""Découpe le corps posé en pièces rigides (STL base64, mm)."""
import sys,os,struct,base64,pickle
import numpy as np, manifold3d as m3, fast_simplification, scipy.ndimage as nd
from scipy.spatial import cKDTree
import pose, rend
from pose import HIP,KNEE,ANK,BAR,U,rot
from corps2 import tri
from sculpt import ss,sd,chaikin
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp/stl'
O0=np.array([0,HIP[1],HIP[2]]);SOLE=.020
X=np.array([1.,0,0])
def bf(o,z): z=U(z);x=U(X-z*z[0]);return o,np.stack([x,np.cross(z,x),z],1)
F_T=(O0,np.eye(3));F_C=bf(HIP,HIP-KNEE);F_J=bf(KNEE,KNEE-ANK);F_P=(ANK,np.eye(3))
loc=lambda F,v:(v-F[0])@F[1]*1000
def man(v,f):
    m=m3.Manifold(m3.Mesh(vert_properties=np.asarray(v,np.float32),tri_verts=np.asarray(f,np.uint32)))
    assert m.status()==m3.Error.NoError,m.status();return m
def arr(m): x=m.to_mesh();return np.asarray(x.vert_properties,float)[:,:3],np.asarray(x.tri_verts,int)
def half(p,n,s=4.):   # demi-espace : côté de n
    n=U(np.array(n,float));R=pose.fr(n,[.31,.77,.13] if abs(n[1])<.9 else [1,0,0]);R=np.stack([R[:,1],R[:,2],R[:,0]],1)
    return m3.Manifold.cube([s,s,s],True).translate([0,0,s/2]).transform(np.concatenate([R,np.array(p,float)[:,None]],1))
ball=lambda c,r:m3.Manifold.sphere(r,72).translate(list(c))
def cylx(c,r,l=.5): return m3.Manifold.cylinder(l,r,r,96,True).rotate([0,90,0]).translate(list(c))
RES={}
def save(name,v,f,F,tris,crease=None):
    v,f=np.asarray(v,float),np.asarray(f,int)
    if len(f)>tris: v,f=fast_simplification.simplify(v.astype(np.float32),f.astype(np.int32),target_count=tris,agg=3);v=v.astype(float)
    m=man(v,f);v,f=arr(m)
    l=loc(F,v);t=l[f];n=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]);a=np.linalg.norm(n,axis=1);t=t[a>1e-7];n=n[a>1e-7]/a[a>1e-7,None]
    rec=np.zeros(len(t),dtype=[('n','<3f4'),('t','<(3,3)f4'),('a','<u2')]);rec['n']=n;rec['t']=t
    os.makedirs(OUT,exist_ok=True);open(f'{OUT}/{name}.stl.txt','w').write(base64.b64encode(b'\0'*80+struct.pack('<I',len(t))+rec.tobytes()).decode())
    RES[name]=(l,f);print(f'{name:12s}{len(t):7d} tri {m.volume()*1e6:8.0f} cm3 morceaux {len(m.decompose())}')
def iso(V,F,s,*att):
    """coupe le maillage le long de s=0, garde s>0"""
    s=np.where(np.abs(s)<1e-7,1e-7,s);pos=s>0;att=[np.asarray(a) for a in att];k=pos[F].sum(1);keep=[F[k==3]];new={};nv=[];na=[[] for _ in att];n=len(V)
    def cut(a,b):
        key=(min(a,b),max(a,b))
        if key not in new:
            t=s[a]/(s[a]-s[b]);new[key]=n+len(nv);nv.append(V[a]+t*(V[b]-V[a]))
            for q,z in zip(na,att): q.append(z[a]+t*(z[b]-z[a]))
        return new[key]
    ex=[]
    for f in F[(k==1)|(k==2)]:
        p=pos[f]
        if p.sum()==1: i=int(np.argmax(p));a,b,c=f[i],f[(i+1)%3],f[(i+2)%3];ex.append((a,cut(a,b),cut(a,c)))
        else: i=int(np.argmin(p));a,b,c=f[i],f[(i+1)%3],f[(i+2)%3];q,r=cut(a,b),cut(a,c);ex+=[(q,b,c),(q,c,r)]
    F2=np.concatenate(keep+[np.array(ex,int).reshape(-1,3)]);V2=np.concatenate([V,np.array(nv).reshape(-1,3)]);A2=[np.concatenate([z,np.array(q).reshape((-1,)+z.shape[1:])]) for q,z in zip(na,att)]
    u=np.unique(F2);m=np.zeros(len(V2),int);m[u]=np.arange(len(u));return (V2[u],m[F2],*[a[u] for a in A2])
def shell(v,f,n,up,dn):
    """coque fermée : dessus = v+n*up, dessous = v-n*dn"""
    N=len(v);e=np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]);S=set(map(tuple,e));b=np.array([x for x in S if (x[1],x[0]) not in S])
    w=np.concatenate([b[:,[1,0]],],0);side=np.concatenate([np.stack([b[:,1],b[:,0],b[:,0]+N],1),np.stack([b[:,1],b[:,0]+N,b[:,1]+N],1)])
    up=np.broadcast_to(np.asarray(up,float),(N,));dn=np.broadcast_to(np.asarray(dn,float),(N,))
    return np.concatenate([v+n*up[:,None],v-n*dn[:,None]]),np.concatenate([f,f[:,::-1]+N,side])
def drop_small(v,f,mn=60):
    import scipy.sparse as sp;from scipy.sparse.csgraph import connected_components as cc
    e=np.concatenate([f[:,[0,1]],f[:,[1,2]]]);_,l=cc(sp.coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(len(v),)*2));c=np.bincount(l[f[:,0]]);return f[c[l[f[:,0]]]>=mn]
def main():
    c='/tmp/pose.pkl'
    V,P,Q,A,names,B,eyes,lab,S,T=pose.posed(levels=2)
    f=tri(Q);N=rend.normals(P,f);ax=np.abs(V[:,0])
    headm=A[:,[i for i,n in enumerate(names) if n=='head' or n in pose.HEADK]].sum(1)
    # --- champs de couleur (m, >0 dedans)
    fq=lab['quadri']+.001;fq=np.minimum(fq,.86-V[:,2])
    fg=lab['fess_c'];fl=np.minimum(lab['lombaires']+.001,V[:,2]-.99)
    # cheveux : ligne d'implantation, en vue de côté (y, z)
    ln=np.array([(-.40,1.80),(-.150,1.712),(-.140,1.703),(-.118,1.700),(-.104,1.690),(-.098,1.668),(-.092,1.655),(-.084,1.648),(-.082,1.622),(-.070,1.619),(-.066,1.650),(-.050,1.655),(-.034,1.648),(-.027,1.628),(-.022,1.605),(-.010,1.588),(.010,1.578),(.045,1.574),(.40,1.574)])
    g=np.concatenate([ln,[(.4,2.2),(-.4,2.2)]]);fh=np.where(headm>.35,sd(V[:,1:].copy(),chaikin(g,2)),-1)
    fh=np.where((ax>.0745)&(V[:,2]<1.652)&(V[:,2]>1.58)&(V[:,1]<-.024),-1,fh)
    br=sd(np.stack([ax,V[:,2]],1),chaikin([(.0135,1.6500),(.0140,1.6570),(.030,1.6605),(.046,1.6600),(.0555,1.6535),(.046,1.6550),(.030,1.6545)],2));br=np.where((N[:,1]<.2)&(V[:,1]<-.10),br,-1)
    inset=.0014*np.maximum(ss(fq,.0005,.003),ss(fl,.0005,.003))
    td=U(HIP-KNEE);inset=inset+.0018*(1-ss(V[:,2],.99,1.02))*ss(V[:,2],.95,.97)
    hemz=((V-KNEE)@td)-np.linalg.norm(KNEE-HIP)*0-.283;inset=inset+.003*ss(hemz,.0,.012)*(V[:,2]<.9)*(1-(fq>0)*.5)*(ax<.24)
    Ps=P-N*inset[:,None]
    def simp(v,t): a,b=fast_simplification.simplify(v.astype(np.float32),f.astype(np.int32),target_count=t,agg=3);return a.astype(float),b
    skin=man(Ps,f)
    # --- short : corps un peu gonflé et lissé
    reg=(ss(V[:,2],.70,.76)*(1-ss(V[:,2],1.03,1.06)))*(ax<.24)*(A[:,[i for i,n in enumerate(names) if 'finger' in n or 'arm' in n or 'wrist' in n or 'meta' in n]].sum(1)<.1)
    G=P.copy()
    for _ in range(45): G=G+(reg*.6)[:,None]*(S@G-G)
    G=G+N*(np.maximum(0,-((G-P)*N).sum(1)-.0004)*np.minimum(1,reg*1.5))[:,None]
    for _ in range(4): G=G+(reg*.5)[:,None]*(S@G-G)
    G=G+(P-G)*(ss(fg,0,.02)*.35)[:,None]
    Ng=rend.normals(G,f);off=reg*(.0042+.0011*ss(V[:,2],.9785,.9795));Gs=G+Ng*off[:,None];short=man(*simp(Gs,70000))
    # --- volumes de coupe
    above=half([0,0,.866],[-.30,.18,1])^half([0,0,.866],[.30,.18,1])
    td=U(HIP-KNEE);sd_=U(KNEE-ANK);hem=KNEE+td*.283
    big=lambda m:max(m.decompose(),key=lambda x:x.volume())
    save('tronc',*arr(big(skin^half([0,0,.985],[0,0,1]))),F_T,52000)
    # --- jambes : champ de distance, pour des articulations arrondies
    from skimage.measure import marching_cubes
    def field(v,zlo,zhi,h=.002):
        i=(V[:,0]>-.002)&(V[:,2]>zlo-.05)&(V[:,2]<zhi+.05)&(ax<.24);p=v[i];n=rend.normals(v,f)[i];lo=np.array([-.004,p[:,1].min()-.012,zlo]);hi=np.array([p[:,0].max()+.012,p[:,1].max()+.012,zhi])
        g=np.stack(np.meshgrid(*[np.arange(lo[k],hi[k],h) for k in range(3)],indexing='ij'),-1);q=g.reshape(-1,3);d,j=cKDTree(p).query(q,k=4,workers=-1)
        pl=((q[:,None]-p[j])*n[j]).sum(2);w=1/(d+1e-4)**2;pl=(pl*w).sum(1)/w.sum(1);r=np.where(d[:,0]<.006,pl,np.sign(pl)*d[:,0]);return g,lo,h,r.reshape(g.shape[:3])
    def smax(a,b,k): e=np.maximum(k-np.abs(a-b),0)/k;return np.maximum(a,b)+e**3*k/6
    smin=lambda a,b,k:-smax(-a,-b,k)
    def mc(q,lo,h,sg=.7):
        q=np.pad(nd.gaussian_filter(q,sg),1,constant_values=.02);v,ff,_,_=marching_cubes(q,0,spacing=(h,)*3);v=v+lo-h
        if np.einsum('ij,ij->i',v[ff[:,0]],np.cross(v[ff[:,1]],v[ff[:,2]])).sum()<0: ff=ff[:,::-1]
        return big(man(v,ff))
    def lite(m,t): v,ff=arr(m);v,ff=fast_simplification.simplify(v.astype(np.float32),ff.astype(np.int32),target_count=t,agg=3);return man(v,ff)
    KC=KNEE+np.array([.002,-.002,.002])
    g,lo,h,d0=field(Ps,.40,1.0);al=(g-KC)@td;rk=np.linalg.norm((g-KC)*np.array([.94,1,1]),axis=-1)
    cuisse=smax(d0,smin(-al-.014,rk-.0580,.012),.020);cuisse=np.maximum(cuisse,(g-HIP)@td-.02)
    thigh=lite(mc(cuisse,lo,h,1.2),14000);save('cuisse',*arr(big(thigh^half(hem+td*.02,-td))),F_C,99999)
    g,lo,h,d1=field(Gs,.74,1.06);rh=np.linalg.norm((g-HIP)*np.array([1,1,1]),axis=-1)
    rt=np.linalg.norm(np.cross(g-HIP,td),axis=-1);dn=-((g-HIP)@td)
    bnd=.874+.024*ss(g[...,0],.03,.08)+.06*np.maximum(g[...,0]-.08,0)+.35*np.maximum(g[...,0]-.115,0)*ss(g[...,1],-.09,-.04)+.32*np.clip(g[...,1],0,.1)-g[...,2]
    pv=mc(np.maximum(smax(d1,bnd,.018),-g[...,0]-.0015),lo,h);pv=lite(pv,9000);v_,f_=arr(pv);v_=v_*[-1,1,1];pv=pv+man(v_,f_[:,::-1])
    save('short',*arr(big(pv^half([0,0,1.003],[0,.08,-1]))),F_T,99999)
    bk=ss((g-HIP)[...,1],-.03,.04)
    bs=smax(d1,smin(np.maximum(-dn,(rt-.078-.017*bk-(.95+1.3*bk)*dn)*.6),rh-.079-.010*bk,.015),.014);bs=np.maximum(bs,.0012-g[...,0])
    save('bas_short',*arr(big(lite(mc(bs,lo,h),9000)^half(hem,td))),F_C,99999)
    g,lo,h,d2=field(Ps,.02,.60);al=(g-KNEE)@sd_;rk=np.linalg.norm(g-KNEE-np.array([0,.004,0]),axis=-1)
    ta=np.clip((g-ANK)@U(KNEE-ANK),0,.6);rc=np.linalg.norm(g-ANK-ta[...,None]*sd_,axis=-1)
    jb=smax(d2,smin(al+.002,rk-.044,.010),.012);jb=smax(jb,rc-(.040+.4*np.maximum(0,ta-.035)),.012)
    save('jambe',*arr(lite(mc(jb,lo,h,1.7),10000)),F_J,99999)
    # --- panneaux colorés
    def panel(name,fd,pos,nor,up,dn,F,tris,clip=None,side=None):
        s=fd.copy()
        if side: s=np.where(V[:,0]>0,s,-1)
        v,ff,nn,d=iso(pos,f,s,nor,fd);ff=drop_small(v,ff);u=np.unique(ff);m=np.zeros(len(v),int);m[u]=np.arange(len(u));v,nn,d=v[u],nn[u],d[u];ff=m[ff]
        nn/=np.linalg.norm(nn,axis=1,keepdims=True);w=shell(v,ff,nn,up(d,v) if callable(up) else up,dn)
        if name and len(w[1])>tris: a,b=fast_simplification.simplify(w[0].astype(np.float32),w[1].astype(np.int32),target_count=tris,agg=3);w=(a.astype(float),b)
        if clip is not None: w=arr(man(*w)^clip)
        if name: save(name,*w,F,99999)
        return w
    panel('quadriceps',fq,P,N,lambda d,v:.0002+.0010*ss(d,0,.004),.005,F_C,9000,clip=half(hem+td*.012,-td),side=1)
    panel('fessiers',fg,Gs,Ng,lambda d,v:.0002+.0012*ss(d,0,.005),.005,F_T,4500)
    panel('lombaires',fl,P,N,lambda d,v:.0002+.0010*ss(d,0,.004),.005,F_T,3500,clip=half([0,0,1.0],[0,-.08,1]))
    rng=np.random.default_rng(3);Hh=panel(None,fh,P,N,lambda d,v:.0004+.0042*ss(d,0,.014),.004,F_T,0)
    Hb=panel(None,br,P,N,lambda d,v:.0002+.0012*ss(d,0,.002),.003,F_T,0)
    D=T['head'][0];iris=[];blanc=[]
    for e in eyes:
        ctr=(e.min(0)+e.max(0))/2;r=.0146;ctr=e.mean(0) if 0 else ctr;blanc.append(m3.Manifold.sphere(r,48).translate(list(ctr)))
        fw=D@np.array([0,-1,0]);fw=U(fw+np.array([0,0,-.10]));cy=m3.Manifold.cylinder(.03,.0058,.0058,40).transform(np.concatenate([np.stack([pose.fr(fw,X)[:,1],pose.fr(fw,X)[:,2],fw],1),ctr[:,None]],1))
        iris.append(m3.Manifold.sphere(r+.0004,64).translate(list(ctr))^cy)
    yb=arr(blanc[0]+blanc[1]);save('yeux',*yb,F_T,3000)
    def cat(*L):
        o=0;vs=[];fs=[]
        for v,ff in L: vs.append(v);fs.append(ff+o);o+=len(v)
        return np.concatenate(vs),np.concatenate(fs)
    hs=fast_simplification.simplify(Hh[0].astype(np.float32),Hh[1].astype(np.int32),target_count=6500,agg=3);bs=fast_simplification.simplify(Hb[0].astype(np.float32),Hb[1].astype(np.int32),target_count=900,agg=3)
    save('cheveux',*cat(hs,bs,*[arr(i) for i in iris]),F_T,99999)
    # --- chaussure
    i=(V[:,2]<.15)&(V[:,0]>0);pt=P[i];nt=N[i];h=.0016;lo=pt.min(0)-.03;hi=pt.max(0)+.03;hi[2]=.125;lo[2]=-.03
    ga=[np.arange(lo[k],hi[k],h) for k in range(3)];gr=np.stack(np.meshgrid(*ga,indexing='ij'),-1);tr=cKDTree(pt);d,j=tr.query(gr.reshape(-1,3),workers=-1);d=(d*np.sign(((gr.reshape(-1,3)-pt[j])*nt[j]).sum(1))).reshape(gr.shape[:3])
    edt=lambda b:(nd.distance_transform_edt(~b)-nd.distance_transform_edt(b))*h
    b=edt(d<.020)<=0;b=edt(~b);sh=.0135-b;sh=nd.gaussian_filter(sh,2.6)
    z=gr[...,2];y=gr[...,1];sh=np.maximum(sh,-(z+.002))
    foot=(sh<0)&(z<.030);fp=foot.any(2);fp=(nd.distance_transform_edt(~fp)-nd.distance_transform_edt(fp))*h-.0022;fp=nd.gaussian_filter(fp,2)
    top=.0085+.012*ss(y,-.06,.02);sole=np.maximum(np.maximum(fp[...,None],z-top),-(z+SOLE));sole=nd.gaussian_filter(sole,.8)
    col=(z-(.086+.10*(y-ANK[1])*(y>ANK[1])+.12*np.minimum(0,y-ANK[1]+.03)*0));sh=np.maximum(sh,col)
    # tige : languette creusée autour de la cheville
    dd=np.sqrt((gr[...,0]-ANK[0])**2+(y-ANK[1]-.0)**2);
    sh=np.maximum(sh,-(np.maximum(d+.002,.075-z)))
    from skimage.measure import marching_cubes,label
    for nm,q,tn in (('chaussure',np.maximum(sh,-(z-top+.004)),7000),('semelle',sole,2600)):
        q=np.pad(q,1,constant_values=.01);v,ff,_,_=marching_cubes(q,0,spacing=(h,)*3);v=v+lo-h
        if np.einsum('ij,ij->i',v[ff[:,0]],np.cross(v[ff[:,1]],v[ff[:,2]])).sum()<0: ff=ff[:,::-1]
        m=big(man(v,ff));save(nm,*arr(m),F_P,tn)
    J=dict(ls=1000*np.linalg.norm(KNEE-ANK),lt=1000*np.linalg.norm(HIP-KNEE),HX=1000*HIP[0],AH=1000*(ANK[2]+SOLE),bar=((BAR-O0)*1000).tolist())
    print(J);pickle.dump((RES,J),open('res.pkl','wb'))
if __name__=='__main__': main()
