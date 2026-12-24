import numpy as np, numba as nb
from PIL import Image
@nb.njit(cache=True)
def ras(P,N,F,C,W,H):
    z=np.full((H,W),-1e9);out=np.ones((H,W,3))*.97
    L=np.array([-.45,.55,.70]);L/=np.sqrt((L**2).sum());L2=np.array([.8,.1,.35]);L2/=np.sqrt((L2**2).sum())
    for i in range(len(F)):
        a,b,c=F[i];ax,ay=P[a,0],P[a,1];bx,by=P[b,0],P[b,1];cx,cy=P[c,0],P[c,1]
        ar=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax)
        if abs(ar)<1e-12: continue
        for y in range(max(0,int(min(ay,by,cy))),min(H-1,int(max(ay,by,cy))+1)+1):
            for x in range(max(0,int(min(ax,bx,cx))),min(W-1,int(max(ax,bx,cx))+1)+1):
                w0=((bx-x)*(cy-y)-(by-y)*(cx-x))/ar;w1=((cx-x)*(ay-y)-(cy-y)*(ax-x))/ar;w2=1-w0-w1
                if w0<-1e-9 or w1<-1e-9 or w2<-1e-9: continue
                d=w0*P[a,2]+w1*P[b,2]+w2*P[c,2]
                if d>z[y,x]:
                    z[y,x]=d;n=w0*N[a]+w1*N[b]+w2*N[c];n/=np.sqrt((n**2).sum())+1e-12
                    if n[2]<0: n=-n
                    s=.30+.62*max(0,(n*L).sum())+.22*max(0,(n*L2).sum())+.10*n[2]
                    for k in range(3): out[y,x,k]=min(1,C[i,k]*s)
    return out
def normals(v,f):
    n=np.zeros_like(v);t=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]])
    for k in range(3): np.add.at(n,f[:,k],t)
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
def view(v,f,col,az,el=0,size=(600,1000),c=None,span=None):
    """repère athlète : Z haut, face -Y"""
    a,e=np.radians(az),np.radians(el)
    r=np.array([np.cos(a),np.sin(a),0]);d=np.array([np.sin(a)*np.cos(e),-np.cos(a)*np.cos(e),np.sin(e)]);u=np.cross(d,r)
    R=np.stack([r,u,d]);p=v@R.T;W,H=size
    cc=(v.min(0)+v.max(0))/2 if c is None else np.array(c,float);q=R@cc;s=H/(span or 1.05*np.ptp(p[:,1]))
    P=np.stack([W/2+(p[:,0]-q[0])*s,H/2-(p[:,1]-q[1])*s,p[:,2]*s],1)
    N=normals(v,f)@R.T
    return ras(P,N,f.astype(np.int64),np.broadcast_to(np.asarray(col,float),(len(f),3)).copy(),W,H)
def sheet(ims,path): Image.fromarray((np.concatenate(ims,1)*255).astype(np.uint8)).save(path)
