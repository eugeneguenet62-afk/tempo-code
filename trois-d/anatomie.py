"""Écorché : chaque muscle est un volume à part, avec le sens de ses fibres ; le reste est fascia, tendons et os."""
import numpy as np, corps2, pose, rend
from corps2 import tri, cc
from sculpt import sd, chaikin, ss
U=pose.U
ell=lambda cx,cy,a,b,n=20:[(cx+a*np.cos(t),cy+b*np.sin(t)) for t in np.linspace(0,2*np.pi,n,endpoint=False)]
# nom : (groupe, couleur, vue, masque, contour, bombé mm, fibres)
# groupes : t tronc et bras, g fessier, c cuisse, j jambe ; couleurs : m muscle, p principal, s secondaire
M={}
def add(n,g,c,v,m,poly,puff,fib,hole=None): M[n]=(g,c,v,m,poly,puff,fib,hole)
for i,(a,b,w0,w1) in enumerate([(1.246,1.197,.054,.067),(1.193,1.141,.068,.070),(1.137,1.080,.070,.067),(1.075,.935,.066,.022)]):
    add(f'abdo{i}','t','m','F','t',[(.002,a-.003),(w0*.5,a+(.005 if i<3 else 0)),(w0,a-.004),(w1+.003 if i<3 else (w0+w1)/2+.008,(a+b)/2),(w1,b+.004),(w1*.5,b-.002),(.002,b)],5.5 if i<3 else 3.5,('p',90))
add('oblique','t','m','T','t',[(29,1.165),(44,1.222),(60,1.205),(80,1.175),(103,1.145),(124,1.10),(127,1.045),(100,1.034),(66,1.016),(42,.985),(28,.965),(27,1.06)],3.5,('p',52))
for i in range(5):
    z=1.292-.029*i;o=2*i
    add(f'dentele{i}','t','m','T','t',[(97,z+.018),(80-o,z+.014),(62-o,z-.002),(55-o,z-.012),(66-o,z-.014),(84-o,z-.006),(98,z+.002)],4.5,('p',14))
add('pec_st','t','m','F','t',[(.005,1.402),(.10,1.404),(.19,1.392),(.232,1.372),(.218,1.345),(.19,1.325),(.155,1.287),(.105,1.254),(.05,1.250),(.007,1.275)],5.,('f',.270,1.360))
add('pec_cl','t','m','F','t',[(.008,1.407),(.012,1.436),(.05,1.450),(.10,1.455),(.15,1.446),(.19,1.415),(.225,1.383),(.19,1.396),(.10,1.408)],3.5,('f',.270,1.345))
add('delt_av','t','m','F','',[(.168,1.455),(.215,1.478),(.250,1.466),(.274,1.41),(.292,1.345),(.268,1.335),(.232,1.372),(.198,1.412)],4.,('f',.300,1.312))
add('delt_lat','t','m','S','',[(-.047,1.475),(.022,1.475),(.034,1.40),(.004,1.325),(-.022,1.322),(-.052,1.395)],4.,('f',-.010,1.300))
add('delt_ar','t','m','B','',[(.165,1.455),(.25,1.470),(.300,1.42),(.312,1.335),(.275,1.350),(.215,1.388)],4.,('f',.310,1.312))
add('trap_sup','t','m','B','t',[(.002,1.590),(.034,1.585),(.047,1.54),(.10,1.505),(.17,1.480),(.205,1.466),(.17,1.456),(.10,1.459),(.002,1.476)],3.,('f',.26,1.44))
add('trap_moy','t','m','B','t',[(.002,1.472),(.10,1.455),(.178,1.453),(.14,1.424),(.085,1.408),(.002,1.40)],3.5,('p',172))
add('trap_inf','t','m','B','t',[(.002,1.396),(.082,1.404),(.105,1.412),(.062,1.34),(.026,1.262),(.002,1.225)],3.5,('f',.13,1.47))
add('infra','t','m','B','t',[(.088,1.402),(.145,1.422),(.205,1.412),(.215,1.388),(.175,1.352),(.10,1.340),(.078,1.362)],4.,('f',.255,1.415))
add('teres','t','m','B','t',[(.108,1.335),(.165,1.347),(.215,1.378),(.225,1.352),(.18,1.324),(.12,1.314)],4.,('p',28))
add('dorsal','t','m','T','t',[(160,1.300),(140,1.313),(118,1.325),(100,1.338),(96,1.28),(99,1.22),(108,1.16),(122,1.115),(136,1.083),(148,1.12),(156,1.2)],4.5,('f',88,1.40))
add('lombaires','t','s','B','t',[(.004,1.262),(.027,1.262),(.046,1.19),(.062,1.10),(.056,1.03),(.035,.998),(.006,1.02)],5.5,('p',86))
add('fes_moy','t','m','T','b',[(66,.985),(80,1.020),(105,1.030),(130,1.026),(140,1.006),(120,.968),(100,.945),(82,.945)],4.,('f',100,.87))
add('fes_max','g','s','T','b',[(177,.972),(168,1.000),(150,1.004),(136,.990),(118,.955),(103,.918),(104,.886),(124,.864),(150,.853),(172,.866),(177,.91)],8.,('p',33))
add('scm','t','m','N','t',[(102,1.605),(84,1.602),(58,1.548),(34,1.497),(8,1.452),(20,1.446),(44,1.470),(68,1.51),(94,1.56)],3.,('p',58))
add('hyo','t','m','N','t',[(2,1.538),(20,1.536),(26,1.505),(9,1.456),(2,1.458)],1.5,('p',88))
add('scal','t','m','N','t',[(66,1.492),(98,1.545),(116,1.585),(126,1.55),(110,1.50),(84,1.472)],2.,('p',62))
add('frontal','t','m','F','h',[(.0005,1.664),(.0005,1.712),(.03,1.717),(.056,1.704),(.060,1.672),(.03,1.6625)],1.,('p',88))
add('orb_oeil','t','m','F','h',ell(.0315,1.638,.0275,.0205),1.2,('c',.0315,1.638,.72),ell(.0305,1.637,.0185,.0098))
add('orb_bouche','t','m','F','h',ell(0,1.5675,.031,.0185),1.,('c',0,1.5675,.6),ell(0,1.5685,.0245,.0088))
add('zygo','t','m','F','h',[(.050,1.624),(.070,1.614),(.047,1.570),(.032,1.572)],1.5,('p',62))
add('lev_lab','t','m','F','h',[(.016,1.622),(.046,1.614),(.031,1.583),(.012,1.590)],1.,('p',80))
add('menton','t','m','F','h',[(.0005,1.548),(.022,1.549),(.040,1.560),(.047,1.545),(.024,1.527),(.0005,1.528)],1.,('p',100))
add('masseter','t','m','S','h',[(-.092,1.610),(-.050,1.606),(-.040,1.575),(-.045,1.548),(-.072,1.537),(-.098,1.562)],2.5,('p',108))
add('temporal','t','m','S','h',[(-.116,1.650),(-.112,1.690),(-.080,1.716),(-.030,1.717),(.004,1.692),(.004,1.660),(-.05,1.650),(-.088,1.632)],1.5,('f',-.072,1.612))
add('biceps_l','t','m','A','a',[(2,.060),(30,.065),(46,.12),(42,.185),(20,.222),(3,.226),(1,.14)],7.,('p',88))
add('biceps_c','t','m','A','a',[(-2,.065),(-30,.075),(-50,.13),(-44,.19),(-18,.222),(0,.226),(-1,.14)],7.,('p',92))
add('brach_e','t','m','A','a',[(50,.125),(72,.135),(80,.19),(62,.238),(38,.228),(46,.19)],3.,('p',96))
add('brach_i','t','m','A','a',[(-53,.13),(-70,.15),(-72,.2),(-50,.238),(-24,.228),(-47,.19)],3.,('p',84))
add('tri_lat','t','m','A','a',[(82,.090),(118,.060),(148,.070),(147,.13),(130,.185),(100,.202),(82,.165)],6.,('p',74))
add('tri_long','t','m','A','a',[(152,.050),(200,.050),(234,.09),(237,.15),(205,.197),(174,.197),(151,.14)],6.,('p',98))
add('tri_med','t','m','A','a',[(243,.14),(268,.15),(280,.205),(248,.230),(214,.208)],3.,('p',104))
add('long_sup','t','m','G','a',[(-30,-.030),(15,-.035),(30,.03),(20,.10),(5,.168),(-12,.162),(-29,.08)],4.5,('p',91))
add('ext_rad','t','m','G','a',[(20,-.022),(48,-.015),(56,.06),(43,.14),(22,.168),(12,.145),(28,.05)],3.5,('p',93))
add('ext_doigts','t','m','G','a',[(58,0),(90,.005),(100,.08),(86,.168),(62,.172),(52,.12)],3.5,('p',90))
add('ext_uln','t','m','G','a',[(95,.005),(136,.01),(146,.09),(121,.172),(97,.162),(106,.08)],3.5,('p',92))
add('flech_uln','t','m','G','a',[(150,.01),(195,0),(210,.08),(190,.18),(165,.18),(150,.10)],3.5,('p',90))
add('palmaire','t','m','G','a',[(214,.005),(246,0),(256,.07),(240,.152),(222,.158),(213,.08)],3.5,('p',88))
add('flech_rad','t','m','G','a',[(250,0),(286,.01),(298,.06),(270,.142),(250,.152),(260,.07)],3.5,('p',95))
add('rond_pron','t','m','G','a',[(288,-.005),(322,.015),(330,.07),(312,.09),(298,.05)],3.,('p',74))
add('droit','c','p','C','l',[(-6,.868),(14,.868),(21,.81),(20,.70),(13,.62),(4,.584),(-7,.60),(-17,.68),(-21,.80)],7.,('n',0,.90,3,.58,24))
add('vaste_ext','c','p','C','l',[(27,.845),(56,.790),(84,.785),(99,.76),(102,.69),(92,.63),(60,.580),(30,.558),(13,.577),(19,.65),(24,.75)],6.5,('p',74))
add('vaste_int','c','p','C','l',[(-23,.76),(-50,.70),(-74,.64),(-76,.585),(-50,.536),(-24,.539),(-10,.575),(-19,.65)],9.,('p',118))
add('tfl','c','m','C','l',[(44,.918),(76,.918),(88,.86),(84,.785),(66,.792),(50,.86)],3.5,('p',84))
add('couturier','c','m','C','l',[(12,.900),(27,.890),(10,.868),(-10,.840),(-36,.77),(-66,.69),(-88,.60),(-96,.548),(-110,.548),(-103,.61),(-83,.70),(-54,.785),(-28,.855),(-6,.893)],4.,('p',66))
add('add_long','c','m','C','l',[(-20,.915),(-58,.905),(-76,.84),(-58,.785),(-34,.835),(-10,.89)],3.,('p',62))
add('gracile','c','m','C','l',[(-64,.89),(-110,.880),(-124,.80),(-113,.70),(-104,.63),(-86,.71),(-62,.79),(-80,.84)],3.,('p',96))
add('biceps_f','c','m','C','l',[(114,.880),(168,.888),(177,.76),(167,.67),(143,.572),(120,.550),(112,.65)],6.,('n',140,.85,130,.56,18))
add('demi_t','c','m','C','l',[(180,.888),(212,.880),(217,.74),(208,.65),(220,.562),(232,.550),(226,.62),(197,.63),(180,.72)],6.,('p',84))
add('demi_m','c','m','C','l',[(214,.878),(240,.868),(249,.72),(250,.62),(240,.546),(227,.56),(215,.65),(221,.74)],5.,('p',80))
add('jum_int','j','m','D','l',[(183,.470),(222,.474),(256,.42),(258,.35),(238,.292),(204,.294),(184,.335)],7.5,('n',220,.47,222,.30,20))
add('jum_ext','j','m','D','l',[(178,.470),(138,.474),(112,.42),(114,.35),(138,.310),(170,.322),(178,.36)],6.5,('n',146,.47,146,.31,20))
add('tibial','j','m','D','l',[(3,.455),(32,.452),(41,.36),(30,.24),(15,.17),(2,.2),(0,.34)],4.5,('p',92))
add('ext_ort','j','m','D','l',[(38,.446),(60,.440),(67,.34),(52,.21),(36,.19),(47,.34)],3.,('p',93))
add('fibulaire','j','m','D','l',[(66,.445),(94,.435),(99,.33),(86,.19),(66,.18),(73,.32)],3.5,('p',91))
add('sol_ext','j','m','D','l',[(101,.37),(110,.315),(138,.288),(160,.262),(152,.17),(120,.15),(98,.19),(104,.30)],3.,('p',99))
add('sol_int','j','m','D','l',[(264,.36),(262,.31),(238,.272),(204,.262),(210,.17),(240,.15),(270,.2),(282,.29)],3.,('p',81))
R=dict(T=.15,N=.062,A=.046,G=.036,C=.085,D=.056)
def bones(B):
    b=lambda k:np.array(B[k][0]);ua,el,wr=b('upperarm01.L'),b('lowerarm01.L'),b('wrist.L');d=U(el-ua);e1=U(np.array([.77,0,.64]));e1=U(e1-d*(e1@d));e0=np.array([0,-1.,0]);e0=e0-d*(e0@d);e0=U(e0-e1*(e0@e1))
    f=U(wr-el);k=np.mean([b(f'finger{i}-1.L') for i in (3,4)],0);hd=U(k-wr);side=b('finger2-1.L')-b('finger5-1.L');dor=U(np.cross(side,hd));g1=U(dor-f*(dor@f));g0=side-f*(side@f);g0=U(g0-g1*(g0@g1))
    return dict(A=(ua,d,e0,e1),G=(el,f,g0,g1))
def coords(P,N,view,BO):
    deg=np.degrees
    if view in 'FBS':
        n=dict(F=-N[:,1],B=N[:,1]+.45*N[:,2]*(P[:,2]>1.42),S=N[:,0])[view];return np.stack([P[:,1] if view=='S' else P[:,0],P[:,2]],1),ss(n,.0,.35),1
    if view in 'TN':
        c=-.025 if view=='T' else -.045;return np.stack([deg(np.arctan2(P[:,0],-(P[:,1]-c))),P[:,2]],1),1.,np.radians(1)*R[view]
    if view in 'CD':
        a,b=((np.array([.099,-.036,.871]),np.array([.141,-.034,.514])) if view=='C' else (np.array([.158,.0,.46]),np.array([.196,-.008,.09])));t=(P[:,2]-a[2])/(b[2]-a[2]);d=P-a-(b-a)*t[:,None]
        return np.stack([deg(np.arctan2(d[:,0],-d[:,1])),P[:,2]],1),1.,np.radians(1)*R[view]
    o,d,e0,e1=BO[view];q=P-o;s=q@d;return np.stack([deg(np.arctan2(q@e1,q@e0)),s],1),1.,np.radians(1)*R[view]
def noise(x,seed=0):
    r=np.random.default_rng(seed).uniform(0,1,4096);i=np.floor(x).astype(int);f=x-i;f=f*f*(3-2*f);return r[i%4096]*(1-f)+r[(i+1)%4096]*f
def fibre(q,k,fib,poly,lam):
    """coordonnée en travers des fibres (m)"""
    X=q*[k,1];t=fib[0];am=np.ones(len(q))
    if t=='p': a=np.radians(fib[1]);u=-X[:,0]*np.sin(a)+X[:,1]*np.cos(a);v=X[:,0]*np.cos(a)+X[:,1]*np.sin(a)
    elif t=='f':
        c=np.array([fib[1]*k,fib[2]]);d=X-c;r=np.hypot(*d.T);m=np.array(poly)*[k,1];rm=np.hypot(*(m-c).T).mean();b=(m.mean(0)-c);u=np.arctan2(b[0]*d[:,1]-b[1]*d[:,0],d@b)*rm;v=r;am=ss(r/rm,.15,.6)
    elif t=='c': d=X-[fib[1]*k,fib[2]];u=np.hypot(d[:,0]*fib[3],d[:,1]);v=np.arctan2(d[:,1],d[:,0])*.02
    else:
        a,b=np.array([fib[1]*k,fib[2]]),np.array([fib[3]*k,fib[4]]);e=U(b-a);d=X-a;l=d@e;w=np.abs(d@[-e[1],e[0]]);p=np.radians(fib[5]);u=l*np.sin(p)-w*np.cos(p);v=l*np.cos(p)+w*np.sin(p);am=ss(w,0,.004)*.6+.4
    return u,v,am
def fields(P,N,masks,BO,names=None):
    """champ de chaque muscle : positif dedans, frontière à mi-chemin entre voisins"""
    SD={}
    for n,(g,c,vw,m,poly,puff,fib,hole) in M.items():
        q,vis,k=coords(P,N,vw,BO);gp=np.array(poly,float)
        if vw in 'TNCDAG' and gp[:,0].max()>181: q=q.copy();q[:,0]=np.where(q[:,0]<(gp[:,0].min()+gp[:,0].max())/2-180,q[:,0]+360,q[:,0])
        w=vis*masks[m];i=np.where(w>.02)[0];s=np.full(len(P),-1.);X=q[i]*[k,1];bb=gp*[k,1];ok=((X>bb.min(0)-.03)&(X<bb.max(0)+.03)).all(1);i=i[ok]
        d=sd(X[ok].copy(),chaikin(bb,2))
        if hole is not None: d=np.minimum(d,-sd(X[ok].copy(),chaikin(np.array(hole)*[k,1],1)))
        s[i]=d-(1-w[i])*.03;SD[n]=(s,q,k)
    def tops(sel):
        b1=np.full(len(P),-1.);b2=b1.copy();who=np.full(len(P),-1)
        for j,n in enumerate(SD):
            if not sel(M[n][0]): continue
            s=SD[n][0];g=s>b1;b2=np.where(g,b1,np.maximum(b2,s));who=np.where(g,j,who);b1=np.where(g,s,b1)
        return b1,b2,who
    TA=tops(lambda g:g in 'tg');TB=tops(lambda g:g!='g')
    out={}
    for j,n in enumerate(SD):
        s,q,k=SD[n];b1,b2,who=TA if M[n][0] in 'tg' else TB;oth=np.where(who==j,b2,b1);pad=.0065 if M[n][3]!='h' else .0055;f=np.minimum(s+pad,(s-oth)/2-(.0007 if M[n][3]!='h' else .0004))
        if n[:4] in('abdo','lomb','trap','fes_','hyo'): f=np.minimum(f,P[:,0]-.0014)
        out[n]=(np.where(s<-.9,-1,f),q,k)
    return out
def relief(F,n,seed):
    f,q,k=F;g,c,vw,m,poly,puff,fib,hole=M[n];i=np.where(f>-.004)[0];h=np.zeros(len(f))
    small=m=='h';w=min(.024,max(.006,f.max()*.95));d=f[i];lam={'h':.0046,'a':.0070}.get(m,.0092)
    if g in 'cg': lam=.0105
    u,v,am=fibre(q[i],k,fib,poly,lam);u=u+.0016*noise(v/.03+seed*7,seed)*2;x=u/lam;idx=np.floor(x+.5).astype(int)
    dep=np.random.default_rng(seed).uniform(.45,1.,997)[idx%997];gro=(.5+.5*np.cos(2*np.pi*x+np.pi*0))**2.
    A={'h':.30,'a':1.0}.get(m,1.45)*(1.15 if g in 'cg' else 1)
    h[i]=puff*np.sqrt(np.clip(1-(1-np.clip((d+.0007)/(w+.0007),0,1))**2,0,1))-(1.2 if not small else .3)*np.exp(-(d/.003)**2)
    fb=np.zeros(len(f));fb[i]=-A*dep*gro*am*ss(d,.001,.006)
    return h*.001,fb*.001
def tendons(P,N,att,B,BO):
    """cordons tendineux : mains, poignets, genoux, chevilles, pieds (m)"""
    h=np.zeros(len(P));b=lambda k:np.array(B[k][0]);z=P[:,2]
    def cord(a,c,n,w,am,mask):
        d=c-a;L=np.linalg.norm(d);d/=L;q=P-a;t=q@d;s=np.cross(d,n);x=q@s;vis=ss(N@n,.1,.5)*mask;h[:]=np.maximum(h,am*np.exp(-(x/w)**2)*ss(t,-.004,.012)*(1-ss(t,L-.012,L+.004))*vis)
    k=[b(f'finger{i}-1.L') for i in range(1,6)];wr=b('wrist.L');hd=U((k[2]+k[3])/2-wr);dor=U(np.cross(k[1]-k[4],hd));hand=att[:,3]>.5
    for i in range(1,5): cord(wr+(k[i]-wr)*.12,k[i]+(b(f'finger{i+1}-2.L')-k[i])*.7,dor,.0020,.0015,hand)
    cord(wr+(k[0]-wr)*.2,b('finger1-3.L'),U(dor+.8*U(k[1]-k[4])),.0022,.0014,hand)
    fg=(att[:,1]>.5)&(z<.12);an=np.array([.185,-.05,.085])
    for i in range(1,6):
        t0=b(f'toe{i}-1.L');t1=B[f'toe{i}-{2 if i==1 else 3}.L'][1];cord(an,t0,U(np.array([.1,-.35,1.])),.0024,.0018,fg);cord(t0,np.array(t1),np.array([0,-.2,.98]),.0022,.0010,fg)
    def bande(view,pts,w,am,mask):
        q,vis,kk=coords(P,N,view,BO);from sculpt import sl;X=q*[kk,1];g=np.array(pts,float)*[kk,1];lo,hi=g.min(0)-3*w,g.max(0)+3*w;i=np.where(((X>lo)&(X<hi)).all(1)&(mask>.3))[0];d=sl(X[i].copy(),chaikin(g,2,False));e=np.minimum(np.linalg.norm(X[i]-g[0],axis=1),np.linalg.norm(X[i]-g[-1],axis=1));h[i]=np.maximum(h[i],am*np.exp(-(d/w)**2)*ss(e,0,.012))
    am=att[:,0]*(1-ss(att[:,3],.5,.9));lg=att[:,1]
    for pts in ([(5,.16),(8,.245)],[(35,.16),(38,.25)],[(62,.16),(62,.25)],[(78,.165),(72,.25)],[(90,.165),(84,.25)],[(118,.165),(116,.25)],[(178,.175),(182,.25)],[(230,.15),(236,.25)],[(262,.145),(258,.25)]): bande('G',pts,.0024,.0016,am)
    bande('C',[(0,.60),(-3,.545)],.013,.0025,lg);bande('D',[(-6,.50),(-4,.455)],.008,.0025,lg);bande('D',[(10,.18),(2,.10)],.0045,.0028,lg);bande('D',[(180,.28),(180,.07)],.0085,.0030,lg)
    bande('C',[(118,.58),(112,.49)],.0045,.003,lg);bande('C',[(236,.58),(244,.50)],.0045,.003,lg);bande('C',[(100,.86),(98,.68),(94,.55)],.012,.0014,lg)
    q,_,kk=coords(P,N,'C',BO);d=sd((q*[kk,1]).copy(),chaikin(np.array([(-19,.55),(17,.55),(21,.528),(8,.498),(-10,.498),(-23,.528)])*[kk,1],2));h+=lg*(.0035*np.sqrt(ss(d,-.001,.014))-.0012*np.exp(-(d/.003)**2)*(z>.45)*(z<.6))
    return h
def corps(extra_leg=True):
    V,Q,A,names,B,ex=corps2.load(2)
    par={k:b[2] for k,b in B.items()}
    for n in names:
        k=n
        while k and k!='head': k=par.get(k)
        if k=='head' and n!='head': pose.HEADK.add(n)
    T=pose.transforms(B,pose.O);P=pose.apply(V,A,names,T)
    ar=lambda W:.5*np.linalg.norm(np.cross(W[Q[:,2]]-W[Q[:,0]],W[Q[:,3]]-W[Q[:,1]]),axis=1)
    r=ar(P)/np.maximum(ar(V),1e-12);bad=np.zeros(len(V));cn=bad.copy()
    for k in range(4): np.add.at(bad,Q[:,k],((r<.62)|(r>1.8))*1.);np.add.at(cn,Q[:,k],1)
    import scipy.sparse as sp
    e=np.concatenate([Q[:,[0,1]],Q[:,[1,2]],Q[:,[2,3]],Q[:,[3,0]]]);S=sp.coo_matrix((np.ones(2*len(e)),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(len(V),)*2).tocsr();S.data[:]=1;S=sp.diags(1/np.asarray(S.sum(1)).ravel())@S
    w=bad/cn*((V[:,2]<1.52)&(V[:,2]>1.12))*(np.abs(V[:,0])<.42)
    for _ in range(6): w=np.maximum(w,S@w)
    for _ in range(14): P=P+(w*.7)[:,None]*(S@P-P)
    cat=lambda *k:A[:,[i for i,n in enumerate(names) if any(s in n for s in k)]].sum(1)
    att=np.stack([cat('upperarm','lowerarm','wrist','finger','metacarpal'),cat('upperleg','lowerleg','foot','toe'),A[:,[i for i,n in enumerate(names) if n=='head' or n in pose.HEADK]].sum(1),cat('finger','metacarpal','wrist')],1)
    D,h,q=T['head'];eyes=[(e-h)@D.T+q for e in ex]
    return V,P,Q,att,B,eyes,T
def raffine(V,P,Q,att):
    V2,Q2,a2=cc(V,Q,att);P2,_,_=cc(P,Q,att);return V2,P2,Q2,a2
def prepare(V,P,Q,att,B):
    f=tri(Q);N0=rend.normals(V,f);sg=np.where(V[:,0]<0,-1.,1.);S_=V.copy();S_[:,0]*=sg;N0[:,0]*=sg
    masks={'':np.ones(len(V)),'b':1-ss(att[:,0],.1,.4),'a':ss(att[:,0],.25,.7)*(1-ss(att[:,3],.3,.8)),'l':ss(att[:,1],0,.4)*(V[:,2]<.96),'t':(1-ss(att[:,0],.35,.8))*(1-ss(att[:,1],.8,1.)*(V[:,2]<.93)),'h':ss(att[:,2],.2,.6)}
    ear=((S_[:,0]>.0745)&(V[:,2]>1.585)&(V[:,2]<1.652)&(V[:,1]<-.0))|((S_[:,0]>.064)&(V[:,2]>1.584)&(V[:,2]<1.612)&(V[:,1]<.0)&(V[:,1]>-.072));masks['h']=masks['h']*~ear;masks['t']=masks['t']*(1-ss(att[:,2],.85,1.)*(V[:,2]>1.6))
    F=fields(S_,N0,masks,bones(B));h=np.zeros(len(V));fb=h.copy()
    gl=1-ss(F['fes_max'][0],-.002,.004)
    for j,n in enumerate(F): a_,b_=relief(F[n],n,j+1);w_=gl if M[n][0]=='c' else 1;h+=a_*w_;fb+=b_*w_
    h+=tendons(S_,N0,att,B,bones(B));Np=rend.normals(P,f);prepare.lisse=P+Np*h[:,None];return f,F,Np,P+Np*(h+fb)[:,None]
if __name__=='__main__':
    import time;t=time.time()
    V,P,Q,att,B,eyes,T=corps();V,P,Q,att=raffine(V,P,Q,att);print(len(V),time.time()-t)
    pq='rest'
    f,F,N,PP=prepare(V,V.copy(),Q,att,B);print(time.time()-t)
    e=np.linalg.norm(PP[Q[:,0]]-PP[Q[:,1]],axis=1)
    for a,b,c in((1.0,1.45,'t'),(.55,.9,'c'),(.1,.45,'j')): z=V[Q[:,0]][:,2];i=(z>a)&(z<b);print(c,np.percentile(e[i],[50,90])*1000,i.sum())
    col=np.tile((.90,.86,.78),(len(f),1));C=dict(m=(.72,.42,.36),p=(.86,.16,.10),s=(.95,.55,.22));rng=np.random.default_rng(1)
    for n in F: k=(F[n][0][f]>.0008).all(1);col[k]=np.array(C[M[n][1]])*(1 if M[n][1]!='m' else rng.uniform(.93,1.07))
    v=lambda az,el=0,c=(0,-.03,.875),sp=1.8,sz=(700,1050):rend.view(PP,f,col,az,el,size=sz,c=c,span=sp)
    rend.sheet([v(0),v(-50),v(180)],'e1.png');rend.sheet([v(0,0,(.0,-.03,1.3),.62,(900,1000)),v(180,0,(0,0,1.25),.62,(900,1000))],'e2.png')
    rend.sheet([v(x,0,(.13,-.03,.5),.95,(420,1000)) for x in(0,60,120,180,-90)],'e3.png');rend.sheet([v(0,0,(.33,-.02,1.26),.5,(800,800)),v(180,0,(.33,-.02,1.26),.5,(800,800)),v(-25,0,(0,-.05,1.6),.34,(800,800))],'e4.png');rend.sheet([v(60,40,(.55,-.27,1.04),.26,(700,700)),v(20,35,(.2,-.08,.06),.32,(700,700)),v(0,0,(.15,-.05,.52),.36,(700,700))],'e5.png')
