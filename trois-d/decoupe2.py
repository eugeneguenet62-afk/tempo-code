"""Écorché découpé en pièces rigides."""
import sys,os,pickle,time
import numpy as np, manifold3d as m3, fast_simplification as fs, scipy.ndimage as nd
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes
import anatomie as an, pose, rend, decoupe as D
from decoupe import man,arr,half,ball,iso,shell,save,HIP,KNEE,ANK,BAR,U,O0,F_T,F_C,F_J,F_P,bf
from corps2 import tri
from sculpt import ss
D.OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp/stl2'
X=np.array([1.,0,0]);t0=time.time()
big=lambda m:max(m.decompose(),key=lambda x:x.volume())
def simp(v,f,t,agg=4): a,b=fs.simplify(v.astype(np.float32),f.astype(np.int32),target_count=t,agg=agg);return a.astype(float),b
def lite(m,t): return man(*simp(*arr(m),t,3))
def smax(a,b,k): e=np.maximum(k-np.abs(a-b),0)/k;return np.maximum(a,b)+e**3*k/6
smin=lambda a,b,k:-smax(-a,-b,k)
def mc(q,lo,h,sg=.7):
    q=np.pad(nd.gaussian_filter(q,sg),1,constant_values=.02);v,ff,_,_=marching_cubes(q,0,spacing=(h,)*3);v=v+lo-h
    if np.einsum('ij,ij->i',v[ff[:,0]],np.cross(v[ff[:,1]],v[ff[:,2]])).sum()<0: ff=ff[:,::-1]
    return big(man(v,ff))
def field(v,n,sel,zlo,zhi,h=.002,attr=None):
    p=v[sel];n=n[sel];lo=np.array([-.004,p[:,1].min()-.012,zlo]);hi=np.array([p[:,0].max()+.012,p[:,1].max()+.012,zhi])
    g=np.stack(np.meshgrid(*[np.arange(lo[k],hi[k],h) for k in range(3)],indexing='ij'),-1);q=g.reshape(-1,3);tr=cKDTree(p);r=np.empty(len(q),np.float32);j0=np.empty(len(q),np.int32)
    for a in range(0,len(q),400000):
        x=q[a:a+400000];d,j=tr.query(x,k=5,workers=-1);pl=((x[:,None]-p[j])*n[j]).sum(2);w=1/(d+1e-4)**2;pl=(pl*w).sum(1)/w.sum(1);r[a:a+400000]=np.where(d[:,0]<.006,pl,np.sign(pl)*d[:,0]);j0[a:a+400000]=j[:,0]
    o=(g,lo,h,r.reshape(g.shape[:3]))
    return o if attr is None else o+(attr[sel][j0].reshape(g.shape[:3]),)
def sub(V,P,Q,att,keep):
    q=Q[keep[Q].all(1)];u=np.unique(q);m=np.zeros(len(V),int);m[u]=np.arange(len(u));return V[u],P[u],m[q],att[u]
def cat(L):
    o=0;vs=[];fs_=[]
    for v,f in L: vs.append(v);fs_.append(f+o);o+=len(v)
    return np.concatenate(vs),np.concatenate(fs_)
def area(v,f): return .5*np.linalg.norm(np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]),axis=1).sum()
def muscles(names,F,f,PP,N,dens,left=False,V=None,dn=.004,gf=None):
    """dens : mm2 par triangle"""
    out=[]
    for n in names:
        s=F[n][0]
        if left: s=np.where(V[:,0]>0,s,-1)
        k=(s[f]>-.004).any(1);ff=f[k]
        v,g,nn,d=iso(PP,ff,s,N,s);g=D.drop_small(v,g,40);u=np.unique(g);m=np.zeros(len(v),int);m[u]=np.arange(len(u));v,nn,d=v[u],nn[u],d[u];g=m[g];nn/=np.linalg.norm(nn,axis=1,keepdims=True)
        w=shell(v,g,nn,-(.0030 if an.M[n][3]!='h' else .0016)*(1-np.sqrt(np.clip(1-(1-np.clip(d/(.0030 if an.M[n][3]!='h' else .0014),0,1))**2,0,1))),dn+0*d);t=int(area(v,g)*1e6/(dens if an.M[n][3]!='h' else 2.6))+80
        if len(w[1])>t: w=simp(*w,t,3)
        out.append(w)
    return cat(out)
def main():
    V0,P0,Q0,att0,B,eyes,T=an.corps();V,P,Q,att=an.raffine(V0,P0,Q0,att0)
    f,F,N,PP=an.prepare(V,P,Q,att,B);print('relief',round(time.time()-t0,1))
    allf=np.maximum.reduce([F[n][0] for n in F]);gf=F['fes_max'][0]
    base=an.prepare.lisse-N*(.0024*(1-.45*(att[:,2]>.5))*ss(allf,.0010,.0085)+.0035*ss(gf,.002,.012))[:,None]
    ax=np.abs(V[:,0]);leg=(V[:,0]>-.002)&(att[:,0]<.1)
    Nb=rend.normals(base,f)
    # --- buste, bras, tête et bassin d'un seul tenant
    td=U(HIP-KNEE);sd_=U(KNEE-ANK)
    body=man(*simp(base,f,200000));up=big(body^half([0,0,.985],[0,0,1]))
    g,lo,h,d1=field(base,Nb,leg&(V[:,2]>.70)&(V[:,2]<1.10),.76,1.05)
    bnd=.874+.047*ss(g[...,0],.022,.055)+.06*np.maximum(g[...,0]-.08,0)+.35*np.maximum(g[...,0]-.115,0)*ss(g[...,1],-.09,-.04)+.32*np.clip(g[...,1],0,.1)+.022*ss(g[...,0],.03,.07)*ss(g[...,1],-.075,-.03)-g[...,2]
    pv=mc(np.maximum(smax(d1,bnd,.018),-g[...,0]-.0015),lo,h);pv=lite(pv,12000);v_,f_=arr(pv);pv=pv+man(v_*[-1,1,1],f_[:,::-1]);pv=pv^half([0,0,1.0],[0,0,-1])
    save('corps',*simp(*arr(big(up+pv)),70000,3),F_T,99999)
    names=lambda g_,c:[n for n in an.M if an.M[n][0]==g_ and an.M[n][1]==c]
    save('muscles_buste',*muscles(names('t','m'),F,f,PP,N,10.),F_T,10**7);print(round(time.time()-t0,1))
    save('lombaires',*muscles(['lombaires'],F,f,PP,N,7.),F_T,10**7)
    # fessier : masse pleine arrondie + surface à fibres
    g,lo,h,dg,fg=field(PP,N,leg&(V[:,2]>.78)&(V[:,2]<1.06),.80,1.04,attr=gf)
    q=smax(smax(dg+.0012,.0015-nd.gaussian_filter(fg,2),.016),-(dg+.034),.02);m=lite(mc(q,lo,h,1.),4000)
    save('fessier',*cat([arr(m),muscles(['fes_max'],F,f,PP,N,8.,True,V)]),bf(HIP,np.array([0,0,1.])),10**7)
    # --- jambe gauche, maillage plus fin
    Vl,Pl,Ql,al=an.raffine(*sub(V,P,Q,att,(V[:,0]>-.03)&(V[:,2]<1.02)&(att[:,0]<.1)));fl,Fl,Nl,PPl=an.prepare(Vl,Pl,Ql,al,B);print('jambe',len(Vl),round(time.time()-t0,1))
    afl=np.maximum.reduce([Fl[n][0] for n in Fl]);bl=PPl-Nl*(.0016*ss(afl,.0006,.0035))[:,None]
    PH=PPl-Nl*(.0016*ss(Fl['fes_max'][0],-.001,.006))[:,None];save('muscles_cuisse',*muscles(names('c','m'),Fl,fl,PH,Nl,9.,True,Vl),F_C,10**7);save('quadriceps',*muscles(names('c','p'),Fl,fl,PPl,Nl,7.,True,Vl),F_C,10**7);save('muscles_jambe',*muscles(names('j','m'),Fl,fl,PPl,Nl,8.,True,Vl),F_J,10**7)
    import gc;del PH,Vl,Pl,Ql,al,fl,Fl,Nl,PPl,afl,bl,F,PP,N,P,Q,f,allf,gf;gc.collect()
    KC=KNEE+np.array([.002,-.002,.002])
    g,lo,h,d0=field(base,Nb,leg&(V[:,2]>.36)&(V[:,2]<1.08),.40,1.04);al_=(g-KC)@td;rk=np.linalg.norm((g-KC)*np.array([.94,1,1]),axis=-1)
    c=smax(d0,smin(-al_-.014+.030*ss(g[...,1]-KC[1],-.01,.03),rk-.0580,.014),.026)
    rh=np.linalg.norm(g-HIP,axis=-1);rt=np.linalg.norm(np.cross(g-HIP,td),axis=-1);dn=-((g-HIP)@td);bk=ss((g-HIP)[...,1],-.03,.04)
    c=smax(c,smin(np.maximum(-dn,(rt-.052-1.45*dn)*.6),rh-.060,.015),.014);c=np.maximum(c,.0012-g[...,0])
    save('cuisse',*arr(lite(mc(c,lo,h,.9),13000)),F_C,99999)
    g,lo,h,d2=field(base,Nb,leg&(V[:,2]<.62),.02,.58);al_=(g-KNEE)@sd_;rk=np.linalg.norm(g-KNEE-np.array([0,.004,0]),axis=-1)
    ta=np.clip((g-ANK)@sd_,0,.6);rc=np.linalg.norm(g-ANK-ta[...,None]*sd_,axis=-1)
    jb=smax(d2,smin(al_+.002-.022*ss(g[...,1]-KNEE[1],0,.03),rk-.040,.010),.012);jb=smax(jb,smin(-((g-ANK)@sd_)+.012,rc-.034,.012),.012);jb=smax(jb,rc-(.0385+.4*np.maximum(0,ta-.03)),.012)
    save('jambe',*arr(lite(mc(jb,lo,h,.9),12000)),F_J,99999)
    g,lo,h,d3=field(base,Nb,leg&(V[:,2]<.20),-.006,.16,h=.0015);ra=np.linalg.norm(g-ANK-np.array([0,.002,0]),axis=-1);dz=g[...,2]-ANK[2]
    pd=smax(d3,smin(dz-.004-.25*np.maximum(0,g[...,1]-ANK[1]),ra-.042,.012),.014);pd=np.maximum(pd,-(g[...,2]-.0008))
    save('pied',*arr(lite(mc(pd,lo,h,.6),14000)),F_P,99999)
    # --- yeux
    Dh=T['head'][0];bl_=[];ir=[]
    for e in eyes:
        c_=(e.min(0)+e.max(0))/2;r=.0146;bl_.append(m3.Manifold.sphere(r,48).translate(list(c_)));fw=U(Dh@np.array([0,-1,0])+np.array([0,0,-.06]));R=np.concatenate([np.stack([pose.fr(fw,X)[:,1],pose.fr(fw,X)[:,2],fw],1),c_[:,None]],1)
        ir.append(m3.Manifold.sphere(r+.0004,64).translate(list(c_))^m3.Manifold.cylinder(.03,.0060,.0060,40).transform(R))
    save('yeux',*cat([arr(x) for x in bl_]),F_T,99999);save('iris',*cat([arr(x) for x in ir]),F_T,99999)
    J=dict(ls=1000*np.linalg.norm(KNEE-ANK),lt=1000*np.linalg.norm(HIP-KNEE),HX=1000*HIP[0],AH=1000*ANK[2],bar=((BAR-O0)*1000).tolist())
    pickle.dump((D.RES,J),open('res.pkl','wb'));print(sum(len(f) for _,f in D.RES.values()),'triangles',round(time.time()-t0,1))
if __name__=='__main__': main()
