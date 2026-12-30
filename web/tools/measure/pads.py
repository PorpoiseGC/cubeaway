"""Turns Wesk's 3D scans of the wired controller and the WaveBird into the shapes in src/padtraced.js.

The scans, free to use under https://bitbuilt.net/forums/threads/wesks-3d-scans-license.5444/:
https://bitbuilt.net/forums/threads/gamecube-oem-controller-scan.3844/ and https://bitbuilt.net/forums/threads/gamecube-wavebird-controller-scan.4003/

Unpack them and save five as STL files in one folder. FrontScan and BackScan become controller-front and controller-back, or wavebird-front and wavebird-back. BackwLid becomes wavebird-back-with-lid. Then:

    pip install numpy scipy trimesh
    python tools/measure/pads.py folder src/padtraced.js

A controller has no flat faces to cut between, so it is not traced in outlines like the case. One smooth field, the distance to the surface, is fitted to all the points that can be seen from outside, with the buttons, sticks, screws and triggers left out. src/padbody.js reads it back.

SEATS puts each scan where it belongs, in the model's millimetres: x right, y up and z toward you, with the middle of the control stick level with the origin. The fronts were placed by the holes for the sticks and buttons and levelled on their flat parts. The backs were placed by their screw posts, then moved until their edges met the fronts.
"""
import sys, base64, numpy as np, trimesh, scipy.sparse as sp, scipy.sparse.linalg as sl
from scipy.spatial import cKDTree as KD
from scipy.sparse.csgraph import connected_components as cc
PADS=('controller','wavebird'); FILES={'lidback':'back-with-lid'}
SEATS = {
('controller', 'front'): [[-0.999728, 0.00211943, -0.0232274, -0.579722], [0.0232332, 0.00277789, -0.999726, -23.4485], [-0.00205433, -0.999994, -0.00282637, 5.02112]],
    ('controller', 'back'): [[0.99995, -0.00915272, 0.00399676, -2.13738], [0.0035368, -0.0497306, -0.998756, -19.624], [0.0093401, 0.998721, -0.0496957, -55.6082]],
    ('wavebird', 'front'): [[1.0, -8.23053e-05, -0.000689912, 2.05299], [0.000690708, 0.0101025, 0.999949, -5.20044], [-7.53313e-05, -0.999949, 0.0101026, 4.62656]],
    ('wavebird', 'back'): [[0.999982, 0.000418585, 0.00596899, 0.101886], [0.00596819, 0.00188531, -0.99998, -29.3418], [-0.000429831, 0.999998, 0.00188278, -45.1686]],
    ('wavebird', 'lidback'): [[0.981338, -0.0101731, 0.192022, -87.7305], [0.192278, 0.0400802, -0.980522, 365.238], [0.00227869, 0.999145, 0.0412883, -106.406]],
}
def seated(src,pre,part): m=trimesh.load(f'{src}/{pre}-{FILES.get(part,part)}.stl'); m.apply_transform(np.vstack([SEATS[pre,part],[0,0,0,1]])); return m
def outer(m,others=(),n=400000,px=.6,tol=.7,seed=1):
    """points on the outside of m: seen from most of the directions they face"""
    p,f=trimesh.sample.sample_surface(m,n,seed=seed); nn=m.face_normals[f]; q=[p]+[trimesh.sample.sample_surface(o,n,seed=2)[0] for o in others]; allp=np.vstack(q)
    i=np.arange(90)+.5; ph=np.arccos(1-2*i/90); th=np.pi*(1+5**.5)*i; D=np.c_[np.cos(th)*np.sin(ph),np.sin(th)*np.sin(ph),np.cos(ph)]
    see=np.zeros(len(p)); can=np.zeros(len(p))
    for d in D:
        u=np.cross(d,[1,0,0] if abs(d[0])<.8 else [0,1,0]); u/=np.linalg.norm(u); v=np.cross(d,u)
        a=((allp@u)/px).astype(int); b=((allp@v)/px).astype(int); a-=a.min(); b-=b.min(); k=a*(b.max()+1)+b; h=allp@d; z=np.full(k.max()+1,-1e9); np.maximum.at(z,k,h)
        c=nn@d; ok=c>.25; w=c*ok; see+=w*(h[:len(p)]>z[k[:len(p)]]-tol/np.maximum(c,.25)); can+=w
    return p,nn,see/can
LAM=.004; H=2.0; O=np.array([0.,-72,-60]); N=(38,56,34)
def basis(p,der=None):
    u=(np.c_[abs(p[:,0]),p[:,1:]]-O)/H; i=np.floor(u+.5).astype(int); t=u-i; W=[]
    for a in range(3):
        x=t[:,a]; W.append(np.stack([-(.5-x),-2*x,.5+x],1)/H if der==a else np.stack([.5*(.5-x)**2,.75-x*x,.5*(.5+x)**2],1))
    r,c,v=[],[],[]; k=np.arange(len(p))
    for a in range(3):
        for b in range(3):
            for g in range(3):
                q=i+[a-1,b-1,g-1]; ix=np.minimum(abs(q[:,0]),N[0]-1); iy=np.clip(q[:,1],0,N[1]-1); iz=np.clip(q[:,2],0,N[2]-1); r.append(k); c.append(ix+N[0]*(iy+N[1]*iz)); v.append(W[0][:,a]*W[1][:,b]*W[2][:,g])
    A=sp.csr_matrix((np.concatenate(v),(np.concatenate(r),np.concatenate(c))),shape=(len(p),N[0]*N[1]*N[2])); return sp.diags(np.sign(p[:,0]))@A if der==0 else A
def smooth():
    out=[]; D=[sp.diags([1,-2,1],[-1,0,1],shape=(n,n)).astype(float).tolil() for n in N]; F=[sp.diags([-1,1],[0,1],shape=(n,n)).astype(float).tolil() for n in N]
    D[0][0,1]=2
    for a in range(1,3): D[a][0]=0; D[a][-1]=0
    D[0][-1]=0
    for a in range(3): F[a][-1]=0
    I=[sp.eye(n) for n in N]; K=lambda x,y,z: sp.kron(z,sp.kron(y,x)).tocsr()
    out=[K(D[0],I[1],I[2]),K(I[0],D[1],I[2]),K(I[0],I[1],D[2])]+[2**.5*K(F[0],F[1],I[2]),2**.5*K(F[0],I[1],F[2]),2**.5*K(I[0],F[1],F[2])]
    L=sp.vstack(out); return (L.T@L).tocsr()
def zone(pre,p,n):
    x,y,z=p.T; ax=abs(x); r=lambda a,b:np.hypot(x-a,y-b); bad=(r(-41.2,0)<16.7)&(z>-9); bad|=(r(-22.3,-29.95)<11.8)&(z>-9); bad|=(r(22.3,-29.95)<11.9)&(z>-9)|(r(41.25,0)<9.2)&(z>-9)|(r(26.05,-7.6)<6.3)&(z>-9)|(r(0,0 if pre=='controller' else -7.46)<4.3)&(z>-9)
    bad|=((r(-22.3,-29.95)<14)|(r(22.3,-29.95)<14))&(z>-15)&(z<-3); bad|=((r(-41.2,0)<14.5)|(r(41.25,0)<17)|(r(26.05,-7.6)<8)|(r(0,0 if pre=='controller' else -7.46)<6.5)|(ax<16)&(y>0)&(y<25))&(z<-7)&(z>-28)
    a=np.degrees(np.arctan2(y,x-41.25)); ra=r(41.25,0); bad|=(z>-9)&(abs(ra-14.7)<4.4)&((abs(a-13.8)<33.5)|(abs(a-105.8)<33.5))
    rz=r(40.7,.6); az=np.degrees(np.arctan2(y-.6,x-40.7)); bad|=(x>0)&(y>8)&(z>-16)&(rz>20.6)&(rz<30)&(az>35)&(az<115)
    bad|=(np.hypot(ax-44,y-15.5)<17)&(z<-17.5)&(z>-41)&(y>6)
    for sx,sy in SC[pre]: bad|=(np.hypot(ax-sx,y-sy)<3.5)&(n[:,2]>-.97)|(np.hypot(ax-sx,y-sy)<3.1)&(z<-5)&(n[:,2]<.5)&(z<-8)
    if pre=='controller': bad|=(ax<5.6)&(y>30)&(z<-4)&(z>-19)
    else: bad|=(ax<9.5)&(y>20.5)&(y<29.5)&(z<-30); bad|=(r(*WH)<12.5)&(z<-17)&(z>-29); bad|=(ax<3.2)&(y<-28)&(z>-9)
    return ~bad
SC={'controller':[(25.93,25.15),(36.95,-19.75),(58.85,-53.45)],'wavebird':[(26,24.8),(36.9,-20),(58.6,-53.9),(25.45,-50.5)]}; WH=(0,-50.2)
def fit(P,Nn,L,lam,w0,extra=None,rounds=4):
    A=basis(P); G=[basis(P,a) for a in range(3)]; w=w0.copy(); c=None
    for k in range(rounds):
        W=sp.diags(w); M=(A.T@W@A)+sum(.6*(g.T@W@g) for g in G)+lam*L; b=sum(.6*(g.T@(w*Nn[:,a])) for a,g in enumerate(G))
        if extra is not None: B,t,e=extra; M=M+B.T@sp.diags(e)@B; b=b+B.T@(e*t)
        M=M.tocsr()+1e-9*sp.eye(M.shape[0]); d=1/M.diagonal(); c,info=sl.cg(M,b,x0=c,rtol=1e-6,maxiter=600,M=sp.diags(d)); r=A@c; w=w0/(1+(r/.15)**2)
    return c,r
def ev(c,p): return basis(p)@c
def field(pre, seen):
    """fit the smooth field to everything seen of one controller"""
    P,Q=[],[]
    for part in (['front','back'] if pre=='controller' else ['front','lidback']):
        p,n,v=seen[part]
        ok=(v>np.where((abs(p[:,0])>34)&(abs(p[:,0])<51)&(p[:,1]<-13),.14,.38))&zone(pre,p,n)&((n[:,2]>-.35) if part=='front' else (n[:,2]<.35)); P.append(p[ok]); Q.append(n[ok]); print(part,ok.sum())
    # close the slots for the triggers, straight across from the front edge to the back edge; they are cut out again later
    X=[33,34,36,40,44,48,52,55,57,58.5]; F,K={'controller':([30.4,30.05,29.3,27.6,26.1,24.3,22.4,20.4,18.9,17.9],[19.2,19.1,18.9,18.6,18,17.1,15.7,14.3,13.2,11.6]),'wavebird':([30,29.7,29,27.4,25.5,23.6,21.6,20,18.8,17.6],[18.7,18.6,18.4,18.1,17.5,16.6,15.2,13.9,12.8,11.4])}[pre]
    gx,gz=np.meshgrid(np.arange(33,58.6,.6),np.arange(-36,-16.6,.6)); gx,gz=gx.ravel(),gz.ravel(); H2=lambda x,z:(lambda t:np.interp(x,X,F)*t+np.interp(x,X,K)*(1-t))(np.minimum((z+37)/18.5,1)); hy=H2(gx,gz); nx=-(H2(gx+.3,gz)-H2(gx-.3,gz))/.6; nz=-(H2(gx,gz+.3)-H2(gx,gz-.3))/.6; q=np.c_[nx,np.ones(len(gx)),nz]; q/=np.linalg.norm(q,axis=1)[:,None]; slot=np.repeat(np.c_[gx,hy,gz],6,0),np.repeat(q,6,0)
    ok=[~((abs(a[:,0])>33.4)&(abs(a[:,0])<57.8)&(a[:,2]<-16.8)&(a[:,2]>-36)&(a[:,1]>4)) for a in P]; P=[a[o] for a,o in zip(P,ok)]+[slot[0],slot[0]*[-1,1,1]]; Q=[a[o] for a,o in zip(Q,ok)]+[slot[1],slot[1]*[-1,1,1]]
    P,Q=np.vstack(P),np.vstack(Q); L=smooth(); w=np.full(len(P),40./len(P)*1000)
    c,r=fit(P,Q,L,.002,w,rounds=3); print('first',np.percentile(abs(r),[50,90,97]).round(3))
    # turn it into a real distance everywhere: the surface of this first fit, sampled densely
    g=np.stack(np.meshgrid(np.arange(0,76,.5),np.arange(-72,38,.5),np.arange(-60,6,.5),indexing='ij'),-1).reshape(-1,3); V=ev(c,g).reshape(152,220,132); S=[]; from scipy.ndimage import label,map_coordinates; l,_=label(V>0); air=l==l[-1,-1,-1]; V=np.where(air|(V<=0),V,-np.maximum(V,.3))
    for a in range(3):
        s0=[slice(None)]*3; s1=[slice(None)]*3; s0[a]=slice(0,-1); s1[a]=slice(1,None); u,v=V[tuple(s0)],V[tuple(s1)]; i=np.argwhere((u<0)!=(v<0)); q=i.astype(float); q[:,a]+=(u/(u-v))[tuple(i.T)]; S.append(q*.5+[0,-72,-60])
    S=np.vstack(S); S=np.vstack([S,S*[-1,1,1]]); dd=KD(S).query(P)[0]; keep=dd<1; print('dropped',(~keep).sum()); P,Q,w=P[keep],Q[keep],w[keep]; node=np.stack(np.meshgrid(*[np.arange(n) for n in N],indexing='ij'),-1).transpose(2,1,0,3).reshape(-1,3)*H+O; d,i=KD(S).query(node); inside=map_coordinates(V,((node-[0,-72,-60])/.5).T,order=1,mode='nearest')<0; t=np.clip(np.where(inside,-d,d),-10,10); print('surface',len(S),'inside',inside.mean().round(3))
    B=basis(node); c,r=fit(P,Q,L,LAM,w,extra=(B,t,np.where(d<3,.02,.6)),rounds=4); q=np.round(np.clip(c,-10,10)/.08)*.08; print('final',np.percentile(abs(r),[50,90,97,99]).round(3),'stored',np.percentile(abs(ev(q,P)),[50,90,97,99]).round(3))
    return c,P
def zero(c,step=.5):
    g=[np.arange(0,76,step),np.arange(-72,38,step),np.arange(-60,6,step)]; G=np.stack(np.meshgrid(*g,indexing='ij'),-1); V=ev(c,G.reshape(-1,3)).reshape(G.shape[:3]); S=[]
    for a in range(3):
        s0=[slice(None)]*3; s1=[slice(None)]*3; s0[a]=slice(0,-1); s1[a]=slice(1,None); u,v=V[tuple(s0)],V[tuple(s1)]; i=np.argwhere((u<0)!=(v<0)); q=i.astype(float); f=u[tuple(i.T)]; q[:,a]+=f/(f-v[tuple(i.T)]); S.append(q*step+[0,-72,-60])
    return np.vstack(S)
def seampoints(pre, c, seen):
    """points on the surface where front and back meet"""
    S=zero(c); K=[]
    for part in ('front','back'):
        p,n,v=seen[part]
        p=p[(v>np.where((abs(p[:,0])>34)&(abs(p[:,0])<51)&(p[:,1]<-13),.14,.38))&zone(pre,p,n)&((n[:,2]>-.35) if part=='front' else (n[:,2]<.35))]; p=p[abs(ev(c,p))<.25]; p[:,0]=abs(p[:,0]); K.append(KD(p).query(S)[0])
    near=np.minimum(*K)<1.1; lab=K[0]<K[1]; both=(np.maximum(*K)<1.3)&near; s=S[both]; l=lab[both]; t=KD(s); q=t.query_ball_point(s,.75); B=s[[l[i].any() and not l[i].all() for i in q]]
    return B
def seamgrid(pre,c,B):
    g=np.stack([basis(B,a)@c for a in range(3)],1); g/=np.linalg.norm(g,axis=1)[:,None]; B=B[abs(g[:,2])<.75]; k,l=cc(KD(B).sparse_distance_matrix(KD(B),2.5)); P=B[l==np.bincount(l).argmax()]
    h=4.; n=(20,29); u=(P[:,:2]-[0,-74])/h; i=np.floor(u).astype(int); t=u-i; r=np.arange(len(P)); A=sum(sp.csr_matrix((((t[:,0] if a else 1-t[:,0])*(t[:,1] if s else 1-t[:,1])),(r,i[:,0]+a+n[0]*(i[:,1]+s))),shape=(len(P),n[0]*n[1])) for a in (0,1) for s in (0,1))
    D=[sp.diags([1.,-2,1],[-1,0,1],shape=(m,m)).tolil() for m in n]; D[0][0,1]=2; D[0][-1]=0; D[1][0]=0; D[1][-1]=0; F=[sp.diags([-1.,1],[0,1],shape=(m,m)).tolil() for m in n]
    for f in F: f[-1]=0
    L=sp.vstack([sp.kron(sp.eye(n[1]),D[0]),sp.kron(D[1],sp.eye(n[0])),1.4*sp.kron(F[1],F[0])]); L=L.T@L; G=[sp.kron(sp.eye(n[1]),F[0]),sp.kron(F[1],sp.eye(n[0]))]; L=L+.02*sum(x.T@x for x in G); w=np.ones(len(P)); at=np.stack(np.meshgrid(np.arange(n[0])*h,np.arange(n[1])*h-74),-1).reshape(-1,2); q=KD(P[:,:2]).query(at,k=12); near=(P[q[1],2]/(q[0]+1)).sum(1)/(1/(q[0]+1)).sum(1)
    for _ in range(15): z=sl.spsolve((A.T@sp.diags(w)@A+.03*L+.05*sp.eye(len(at))).tocsc(),A.T@(w*P[:,2])+.05*near); e=A@z-P[:,2]; w=1/(1+(e/.3)**2)
    print(pre,'seam',len(P),np.percentile(abs(e),[50,80,90,97]).round(2)); Z=z.reshape(n[1],n[0]); return Z
def pack(a,row): # how much the slope changes from number to number, in groups of 7 bits: mostly zeros and ones, which compress well
    a=a.reshape(-1,row).astype(int); v=np.diff(np.c_[np.zeros((len(a),2),int),a],2,axis=1).ravel(); out=bytearray()
    for x in v:
        x=int(x)*2 if x>=0 else -int(x)*2-1
        while x>127: out.append(x&127|128); x>>=7
        out.append(x)
    return base64.b64encode(bytes(out)).decode()
HEAD='''// Generated by tools/measure/pads.py. Do not edit by hand.
// The outsides of the wired controller and the WaveBird, measured from Wesk's 3D scans (references/SOURCES.md). Both are the same left and right, so only the right half is kept.
/** How far each point of a grid is from the surface, in steps of STEP mm, negative inside. x runs fastest, then y, then z. The WaveBird is kept as its difference from the wired controller. Every number is how much the slope changes there, along its row. */
'''
if __name__=='__main__':
    src=sys.argv[1]; seen={}
    for pre in PADS:
        backs=['back'] if pre=='controller' else ['back','lidback']; m={p:seated(src,pre,p) for p in ['front',*backs]}
        seen[pre]={'front':outer(m['front'],(m[backs[-1]],)),**{p:outer(m[p],(m['front'],)) for p in backs}}
    done=[field(p,seen[p]) for p in PADS]; W=[c for c,_ in done]; outers={p:P for p,(_,P) in zip(PADS,done)}
    q=[np.round(np.clip(c,-10,10)/.02).astype(int) for c in W]; d=q[1]-q[0]; d[abs(d)<=3]=0; print('same',np.mean(d==0).round(2)); q[1]=q[0]+d
    for pre,c in zip(PADS,q): print(pre,np.percentile(abs(ev(c*.02,outers[pre])),[50,90,97]).round(3))
    s=[np.round(seamgrid(p,c,seampoints(p,c,seen[p]))/.1).astype(int) for p,c in zip(PADS,W)]
    out=HEAD+f"export const GRID = {{ from: [0, -72, -60], every: {H:g}, n: [{N[0]}, {N[1]}, {N[2]}], step: 0.02 }};\nexport const PAD = '{pack(q[0],N[0])}';\nexport const WAVE = '{pack(d,N[0])}';\n/** How deep the front and back halves meet, on a flat grid. */\nexport const SEAM = {{ from: [0, -74], every: 4, n: [20, 29], step: 0.1 }};\nexport const PAD_SEAM = '{pack(s[0],20)}';\nexport const WAVE_SEAM = '{pack(s[1],20)}';\n"
    open(sys.argv[2],'w').write(out)
