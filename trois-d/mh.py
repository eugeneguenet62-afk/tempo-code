"""Corps de base MakeHuman (ressources CC0) : maillage, cibles, squelette, poids."""
import numpy as np, json, os
D='./makehuman/makehuman/data/'   # dossier « data » de MakeHuman
def base():
    v=[];f=[];g=[];cur=''
    for l in open(D+'3dobjs/base.obj'):
        s=l.split()
        if not s: continue
        if s[0]=='v': v.append([float(x) for x in s[1:4]])
        elif s[0]=='g': cur=s[1]
        elif s[0]=='f': f.append([int(x.split('/')[0])-1 for x in s[1:]]); g.append(cur)
    return np.array(v),f,g
def target(v,name,w=1.):
    for l in open(D+'targets/'+name+'.target'):
        if l[0]=='#': continue
        s=l.split()
        if len(s)==4: v[int(s[0])]+=w*np.array([float(x) for x in s[1:]])
def body(targets):
    v,f,g=base()
    for n,w in targets: target(v,n,w)
    sk=json.load(open(D+'rigs/default.mhskel'))
    J={k:v[i].mean(0) for k,i in sk['joints'].items()}
    B={k:(J[b['head']],J[b['tail']],b['parent']) for k,b in sk['bones'].items()}
    W=json.load(open(D+'rigs/default_weights.mhw'))['weights']
    F=[x for x,n in zip(f,g) if n=='body']
    return v,F,B,W,g
