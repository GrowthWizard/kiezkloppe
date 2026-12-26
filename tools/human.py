"""Formt aus den CC0-Daten von MakeHuman eigene Menschen: Morphs, Skelett, Fäuste, Kleidung, Haare.
Quelle der Daten: github.com/makehumancommunity/makehuman (nur Assets, CC0)."""
import json, os, struct, zlib
import numpy as np

SC = .1  # Dezimeter -> Meter
BONES = ['hips','spine','chest','neck','head','clavL','armL','foreL','handL','clavR','armR','foreR','handR','thighL','shinL','footL','toeL','thighR','shinR','footR','toeR','dangle']
PARENT = [-1,0,1,2,3,2,5,6,7,2,9,10,11,0,13,14,15,0,17,18,19,4]
BI = {b:i for i,b in enumerate(BONES)}

def norm(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def smooth(a, b, x): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
def lerp(a, b, t): return a + (b-a)*t
def hexc(h): h = h.lstrip('#'); c = np.array([int(h[i:i+2],16)/255 for i in (0,2,4)]); return np.where(c <= .04045, c/12.92, ((c+.055)/1.055)**2.4)
def rot(axis, a):
    x,y,z = axis/np.linalg.norm(axis); c,s = np.cos(a),np.sin(a); C = 1-c
    return np.array([[c+x*x*C,x*y*C-z*s,x*z*C+y*s],[y*x*C+z*s,c+y*y*C,y*z*C-x*s],[z*x*C-y*s,z*y*C+x*s,c+z*z*C]])

# ---------- Rauschen ----------
def _h(i): i = i.astype(np.int64); n = (i[...,0]*73856093) ^ (i[...,1]*19349663) ^ (i[...,2]*83492791); n = (n ^ (n >> 13)) * 1274126177 & 0x7fffffff; return (n % 100003)/100003.
def noise(p):
    i = np.floor(p); f = p-i; f = f*f*(3-2*f); o = 0
    for a in (0,1):
        for b in (0,1):
            for c in (0,1):
                w = (f[...,0] if a else 1-f[...,0])*(f[...,1] if b else 1-f[...,1])*(f[...,2] if c else 1-f[...,2]); o = o + w*_h(i+np.array([a,b,c]))
    return o*2-1

class Data:
    def __init__(s, root):
        s.root = root; V=[]; s.G = {}; g=None
        for l in open(f'{root}/3dobjs/base.obj'):
            if l.startswith('v '): V.append([float(x) for x in l.split()[1:4]])
            elif l.startswith('g '): g = l.split()[1]
            elif l.startswith('f ') and not g.startswith('joint'): s.G.setdefault(g, []).append([int(x.split('/')[0])-1 for x in l.split()[1:]])
        s.V = np.array(V); s.G = {k: np.array(v) for k,v in s.G.items()}
        sk = json.load(open(f'{root}/rigs/default.mhskel')); s.bones = sk['bones']; s.joints = sk['joints']
        w = json.load(open(f'{root}/rigs/default_weights.mhw'))['weights']; s.names = list(s.bones); s.W = np.zeros((len(V), len(s.names)), np.float32)
        for k, v in w.items():
            if v: a = np.array(v); s.W[a[:,0].astype(int), s.names.index(k)] = a[:,1]
        s.W /= np.maximum(s.W.sum(1, keepdims=True), 1e-9); s.tc = {}
        s.core = np.array([BI[s._core(n)] for n in s.names])
    def _core(s, n):
        while n:
            side = n[-1] if n[-2:] in ('.L','.R') else ''; b = n[:-2] if side else n
            t = {'root':'hips','pelvis':'hips','spine05':'hips','spine04':'spine','spine03':'spine','spine02':'chest','spine01':'chest','neck01':'neck','neck02':'neck','neck03':'neck','head':'head'}.get(b)
            if t: return t
            t = {'clavicle':'clav','shoulder01':'clav','upperarm01':'arm','upperarm02':'arm','lowerarm01':'fore','lowerarm02':'fore','wrist':'hand','upperleg01':'thigh','upperleg02':'thigh','lowerleg01':'shin','lowerleg02':'shin','foot':'foot'}.get(b)
            if t: return t+side
            if b.startswith('toe'): return 'toe'+side
            n = s.bones[n]['parent']
        return 'hips'
    def target(s, path):
        if path not in s.tc:
            f = f'{s.root}/targets/{path}.target'; a = np.array([[float(x) for x in l.split()] for l in open(f) if l.strip() and l[0] != '#']).reshape(-1,4); s.tc[path] = (a[:,0].astype(int), a[:,1:4])
        return s.tc[path]

class Human:
    """gender 0..1, age 0 (jung) .. 1 (alt), muscle/weight 0..1, details {'nose/nose-hump-incr': .5}; 'x-...' steht für l- und r-"""
    def __init__(s, D, gender=1, age=.2, muscle=.5, weight=.5, african=0, prop=.5, height=1.78, details={}):
        s.D = D; V = D.V.copy()
        def add(p, w):
            if abs(w) > 1e-4: i, d = D.target(p); V[i] += d*w
        def tri(x): return {'min': max(0,1-2*x), 'average': 1-abs(2*x-1), 'max': max(0,2*x-1)}
        for gn, gw in (('female',1-gender),('male',gender)):
            for an, aw in (('young',1-age),('old',age)):
                add(f'macrodetails/caucasian-{gn}-{an}', gw*aw*(1-african)); add(f'macrodetails/african-{gn}-{an}', gw*aw*african)
                for mn, mw in tri(muscle).items():
                    for wn, ww in tri(weight).items():
                        k = gw*aw*mw*ww; add(f'macrodetails/universal-{gn}-{an}-{mn}muscle-{wn}weight', k)
                        if k > 1e-4: add(f'macrodetails/proportions/{gn}-{an}-{mn}muscle-{wn}weight-{"idealproportions" if prop > .5 else "uncommonproportions"}', k*abs(prop-.5)*2)
        for k, w in details.items():
            for p in ([k.replace('/x-','/l-'), k.replace('/x-','/r-')] if '/x-' in k else [k]): add(p, w)
        b = V[:13380]; V = V - [0, b[:,1].min(), 0]; V = V * (height/(b[:,1].max()-b[:,1].min())); s.V = V; s.base = D.V*SC
    def joint(s, n): return s.V[s.D.joints[n]].mean(0)
    def head_of(s, bone): return s.joint(s.D.bones[bone]['head'])
    def tail_of(s, bone): return s.joint(s.D.bones[bone]['tail'])
    def fingers(s, curl):
        """curl {'L': (Grundgelenk, Mitte, Spitze, Daumen) in Grad}. Formt Fäuste oder Greifhände direkt in die Geometrie."""
        D = s.D; M = {n: (np.eye(3), np.zeros(3)) for n in D.names}
        for S in 'LR':
            c = curl[S]; k = [s.head_of(f'finger{f}-1.{S}') for f in range(1,6)]; w = s.head_of(f'wrist.{S}')
            fwd = norm(k[2]-w); across = norm(k[1]-k[4]); n = norm(np.cross(fwd, across)); thumb_tip = s.tail_of(f'finger1-3.{S}')
            if np.dot(n, thumb_tip-(k[1]+k[4])/2) < 0: n = -n  # n zeigt zur Handfläche
            for f in range(1,6):
                acc = np.eye(3); off = np.zeros(3)
                for j in range(1,4):
                    b = f'finger{f}-{j}.{S}'; h, t = s.head_of(b), s.tail_of(b); d = norm(t-h)
                    if f == 1:
                        inward = norm(-across*(.9 if j > 1 else .55) + n*.85); ax = np.cross(d, inward); a = np.radians(c[3]*(.5 if j == 1 else .95))
                    else: ax = np.cross(d, n); a = np.radians(c[j-1]*(1 + (f-2)*.03))
                    R = rot(ax, a); off = off + acc @ (h - R @ h); acc = acc @ R; M[b] = (acc.copy(), off.copy())
        R = np.stack([M[n][0] for n in D.names]); T = np.stack([M[n][1] for n in D.names])
        s.V = np.einsum('vb,vbi->vi', D.W, np.einsum('bij,vj->vbi', R, s.V) + T[None])
        return s
    def skeleton(s):
        h = s.head_of; J = {'hips': (h('upperleg01.L')+h('upperleg01.R'))/2 + [0,.03,0], 'spine': h('spine04'), 'chest': h('spine02'), 'neck': h('neck01'), 'head': h('head')}
        for S in 'LR': J.update({'clav'+S: h('clavicle.'+S), 'arm'+S: h('upperarm01.'+S), 'fore'+S: h('lowerarm01.'+S), 'hand'+S: h('wrist.'+S), 'thigh'+S: h('upperleg01.'+S), 'shin'+S: h('lowerleg01.'+S), 'foot'+S: h('foot.'+S), 'toe'+S: h('toe3-1.'+S)})
        J['dangle'] = J['head'].copy(); J['headTop'] = np.array([0, s.V[:13380,1].max(), J['head'][2]])
        for S in 'LR': J['fist'+S] = h(f'finger3-1.{S}'); J['kI'+S] = h(f'finger2-1.{S}'); J['kP'+S] = h(f'finger5-1.{S}'); J['tip'+S] = h(f'finger3-3.{S}')
        s.J = J; return J
    def map(s, pts, k=10):
        """Punkte im neutralen Körper (Dezimeter) auf die geformte Figur übertragen"""
        q = np.atleast_2d(np.asarray(pts,float))*SC; B = s.base[:13380]; o = np.zeros_like(q)
        for a in range(0,len(q),400):
            d = ((q[a:a+400,None]-B[None])**2).sum(-1); i = np.argpartition(d,k,1)[:,:k]; w = 1/(np.take_along_axis(d,i,1)+2e-5); w /= w.sum(1,keepdims=True); o[a:a+400] = q[a:a+400] + ((s.V[i]-B[i])*w[...,None]).sum(1)
        return o
    def mapmesh(s, m): m.B = m.P*SC; m.P = s.map(m.P); return m
    def coreW(s, idx=None):
        W = s.D.W if idx is None else s.D.W[idx]; o = np.zeros((len(W), 22), np.float32)
        for b in range(22): o[:,b] = W[:, s.D.core == b].sum(1)
        return o
    def part(s, group, color=(1,1,1)):
        F = s.D.G[group]; u, inv = np.unique(F, return_inverse=True); m = Mesh(s.V[u].copy(), inv.reshape(F.shape), s.coreW(u), color); m.B = s.base[u].copy(); m.id = u; return m
    def fields(s, m, P=None):
        """t-Werte: Arm 0 Schulter, 1 Ellbogen, 2 Handgelenk; Bein 0 Hüfte, 1 Knie, 2 Knöchel"""
        J = s.J; P = m.P if P is None else P; o = {}
        def seg(a, b): d = b-a; return np.clip(((P-a)@d)/(d@d), 0, 1)
        for S in 'LR':
            o['arm'+S] = seg(J['arm'+S],J['fore'+S]) + seg(J['fore'+S],J['hand'+S]); o['leg'+S] = seg(J['thigh'+S],J['shin'+S]) + seg(J['shin'+S],J['foot'+S])
        w = m.W; aL = w[:,[BI['armL'],BI['foreL'],BI['handL']]].sum(1); aR = w[:,[BI['armR'],BI['foreR'],BI['handR']]].sum(1); o['isArm'] = np.maximum(aL,aR); o['arm'] = np.where(P[:,0] > 0, o['armL'], o['armR']); o['leg'] = np.where(P[:,0] > 0, o['legL'], o['legR']); o['isLeg'] = w[:,13:21].sum(1); o['isHand'] = w[:,8]+w[:,12]; o['y'] = P[:,1]; return o

class Mesh:
    def __init__(s, P, F, W, color=(1,1,1), K=None):
        s.P = np.asarray(P, float); s.F = np.asarray(F, int); s.W = np.asarray(W, float); n = len(s.P)
        s.C = np.tile(np.asarray(hexc(color) if isinstance(color, str) else color, float), (n,1)) if np.ndim(color) < 2 else np.asarray(color, float)
        s.K = np.zeros(n) if K is None else K; s.B = s.P.copy(); s.line = np.ones(n); s.pat = np.zeros(n)
    ATT = ('P','W','C','K','B','line','pat')
    def tri(s):
        if s.F.shape[1] == 4: s.F = np.concatenate([s.F[:,[0,1,2]], s.F[:,[0,2,3]]])
        return s
    def normals(s, weld=False):
        F = s.F if s.F.shape[1] == 3 else np.concatenate([s.F[:,[0,1,2]], s.F[:,[0,2,3]]]); P = s.P; fn = np.cross(P[F[:,1]]-P[F[:,0]], P[F[:,2]]-P[F[:,0]]); N = np.zeros_like(P)
        for i in range(3): np.add.at(N, F[:,i], fn)
        if weld: _, inv = np.unique(np.round(P*2e5).astype(np.int64), axis=0, return_inverse=True); inv = inv.ravel(); A = np.zeros((inv.max()+1,3)); np.add.at(A, inv, N); N = A[inv]
        return norm(N)
    def edges(s):
        k = s.F.shape[1]; E = np.concatenate([s.F[:,[i,(i+1)%k]] for i in range(k)]); return E
    def lap(s, X, it=1, lam=.5, mask=None, keep_border=True):
        E = s.edges(); u = np.unique(np.sort(E,1), axis=0); n = len(s.P); d = np.bincount(u.ravel(), minlength=n).astype(float); X = X.copy()
        fix = np.zeros(n, bool)
        if keep_border: su, c = np.unique(np.sort(E,1), axis=0, return_counts=True); fix[su[c == 1].ravel()] = True
        lamv = np.where(fix, 0, lam) * (1 if mask is None else mask); lamv = lamv if X.ndim == 1 else lamv[:,None]
        for _ in range(it):
            A = np.zeros_like(X); np.add.at(A, u[:,0], X[u[:,1]]); np.add.at(A, u[:,1], X[u[:,0]]); A /= np.maximum(d,1) if X.ndim == 1 else np.maximum(d,1)[:,None]; X += (A-X)*lamv
        return X
    def smooth(s, it=1, lam=.5, mask=None): s.P = s.lap(s.P, it, lam, mask); return s
    def push(s, d, N=None): s.P = s.P + (s.normals() if N is None else N) * (np.asarray(d)[:,None] if np.ndim(d) else d); return s
    def keep(s, mask):
        """Flächen behalten, deren Ecken alle in mask liegen"""
        s.F = s.F[mask[s.F].all(1)]; return s.compact()
    def compact(s):
        u, inv = np.unique(s.F, return_inverse=True); s.F = inv.reshape(s.F.shape)
        for a in s.ATT: setattr(s, a, getattr(s, a)[u])
        if hasattr(s, 'id') and s.id is not None: s.id = s.id[u]
        return s
    def subdiv(s, sel=None):
        """Catmull-Clark für Vierecke"""
        F = s.F; n = len(s.P); E = np.sort(s.edges(),1); ue, inv, cnt = np.unique(E, axis=0, return_inverse=True, return_counts=True); m = len(F); inv = inv.reshape(4, m).T; out = {}
        for a in s.ATT:
            X = getattr(s, a); fp = X[F].mean(1); em = X[ue].mean(1)
            if a == 'P':
                ef = np.zeros_like(em); np.add.at(ef, inv.ravel(), np.repeat(fp, 4, 0)); ep = np.where((cnt == 2)[:,None], (em*2 + ef)/4, em)
                Q = np.zeros((n,3)); val = np.zeros(n); np.add.at(Q, F.ravel(), np.repeat(fp,4,0)); np.add.at(val, F.ravel(), 1); R = np.zeros((n,3)); ev = np.zeros(n)
                for i in (0,1): np.add.at(R, ue[:,i], em); np.add.at(ev, ue[:,i], 1)
                v = np.maximum(val,1)[:,None]; vp = (Q/v + 2*R/np.maximum(ev,1)[:,None] + (v-3)*X)/v; be = ue[cnt == 1]; isb = np.zeros(n,bool); isb[be.ravel()] = True; bs = np.zeros((n,3)); np.add.at(bs, be[:,0], X[be[:,1]]); np.add.at(bs, be[:,1], X[be[:,0]]); vp = np.where(isb[:,None], X*.75+bs*.125, vp)
            else: ep, vp = em, X
            out[a] = np.concatenate([vp, ep, fp])
        nF = []; fi = n+len(ue)+np.arange(m)
        for i in range(4): nF.append(np.stack([F[:,i], n+inv[:,i], fi, n+inv[:,(i+3)%4]],1))
        s.F = np.concatenate(nF); s.id = None
        for a in s.ATT: setattr(s, a, out[a])
        return s
    def clip(s, f):
        """Behält f > 0, schneidet Dreiecke sauber entlang f = 0"""
        s.tri(); f = np.where(np.abs(f) < 1e-7, 1e-7, f); inside = f > 0; c = inside[s.F].sum(1); keep = [s.F[c == 3]]; new = {}; pts = []; n = len(s.P)
        def cut(a, b):
            k = (a,b) if a < b else (b,a)
            if k not in new: new[k] = n+len(pts); t = f[k[0]]/(f[k[0]]-f[k[1]]); pts.append((k[0],k[1],t))
            return new[k]
        add = []
        for tri in s.F[(c == 1)|(c == 2)]:
            for r in range(3):
                a,b,d = tri[r],tri[(r+1)%3],tri[(r+2)%3]
                if inside[a] and not inside[b] and not inside[d]: add.append((a,cut(a,b),cut(a,d))); break
                if not inside[a] and inside[b] and inside[d]: x,y = cut(a,b),cut(a,d); add += [(x,b,d),(x,d,y)]; break
        if pts:
            q = np.array(pts); i,j = q[:,0].astype(int), q[:,1].astype(int); t = q[:,2]
            for a in s.ATT: X = getattr(s,a); tt = t if X.ndim == 1 else t[:,None]; setattr(s, a, np.concatenate([X, X[i]*(1-tt)+X[j]*tt]))
        s.F = np.concatenate(keep+([np.array(add)] if add else [])); s.id = None; return s.compact()
    def copy(s): m = Mesh(s.P.copy(), s.F.copy(), s.W.copy(), s.C.copy(), s.K.copy()); m.B = s.B.copy(); m.line = s.line.copy(); m.pat = s.pat.copy(); m.id = getattr(s,'id',None); return m
    def hem(s, depth=.012, color=None, roll=.004):
        """Sichtbare Stoffkante: Rand nach innen umschlagen"""
        s.tri(); N = s.normals(); E = s.edges(); se = np.sort(E,1); u, inv, c = np.unique(se, axis=0, return_inverse=True, return_counts=True); b = E[c[inv.ravel()] == 1]
        if not len(b): return s
        v = np.unique(b); mp = -np.ones(len(s.P),int); n = len(s.P); mp[v] = n+np.arange(len(v)); s.P = np.concatenate([s.P, s.P[v]-N[v]*depth]); 
        for a in ('W','C','K','B','line','pat'): s.__setattr__(a, np.concatenate([getattr(s,a), getattr(s,a)[v]]))
        if color is not None: s.C[n:] = hexc(color)
        s.K[n:] = .5; a,d = b[:,0],b[:,1]; s.F = np.concatenate([s.F, np.stack([d,a,mp[a]],1), np.stack([d,mp[a],mp[d]],1)]); return s
    def cavity(s, it=3):
        """Kerben und Falten als Tuschewert (0..1), Höhen negativ"""
        N = s.normals(); L = s.lap(s.P, it, .6, keep_border=False) - s.P; E = s.edges(); el = np.linalg.norm(s.P[E[:,0]]-s.P[E[:,1]],axis=1); a = np.zeros(len(s.P)); c = np.zeros(len(s.P)); np.add.at(a,E[:,0],el); np.add.at(c,E[:,0],1); return (L*N).sum(1)/np.maximum(a/np.maximum(c,1),1e-4)
    def paint(s, color, mask): m = np.clip(mask,0,1)[:,None]; s.C = s.C*(1-m) + (hexc(color) if isinstance(color,str) else color)*m; return s

def merge(ms):
    ms = [m.tri() for m in ms if len(m.F)]; o = 0; F = []
    for m in ms: F.append(m.F+o); o += len(m.P)
    r = Mesh(np.concatenate([m.P for m in ms]), np.concatenate(F), np.concatenate([m.W for m in ms]), np.concatenate([m.C for m in ms]), np.concatenate([m.K for m in ms])); r.line = np.concatenate([m.line for m in ms]); r.pat = np.concatenate([m.pat for m in ms]); return r

def cluster(m, cell):
    """Vereinfachen: Punkte in Zellen zusammenlegen (für das Publikum)"""
    m.tri(); c = np.broadcast_to(cell, (len(m.P),))[:,None]; key = np.concatenate([np.floor(m.P/c), np.round(m.C*6), m.pat[:,None], np.round(c*1e4)],1).astype(np.int64); u, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.ravel(); cnt = np.bincount(inv).astype(float)
    for a in m.ATT:
        X = getattr(m,a); Y = np.zeros((len(u),)+X.shape[1:]); np.add.at(Y,inv,X); setattr(m,a,Y/(cnt if X.ndim == 1 else cnt[:,None]))
    F = inv[m.F]; F = F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])]; _, i = np.unique(np.sort(F,1),axis=0,return_index=True); m.F = F[i]; m.id = None; return m.compact()

# ---------- Einfache Bauteile ----------
def one(b, n): w = np.zeros((n,22)); w[:,BI[b]] = 1; return w
def grid(P, close_u=False, close_v=True):
    a, b = P.shape[:2]; F = []
    for i in range(a-1+(1 if close_u else 0)):
        for j in range(b-1+(1 if close_v else 0)): F.append([i*b+j, i*b+(j+1)%b, ((i+1)%a)*b+(j+1)%b, ((i+1)%a)*b+j])
    return P.reshape(-1,3), np.array(F)
def tube(pts, rad, bone, color, seg=8, flat=1., up=None, cap=True):
    """Schlauch entlang einer Kurve; flat < 1 macht Strähnen und Riemen"""
    pts = np.asarray(pts,float); rad = np.broadcast_to(np.asarray(rad,float),(len(pts),)); T = norm(np.gradient(pts, axis=0)); u = np.asarray(up if up is not None else [0,0,1.],float); rings = []
    for p,t,r in zip(pts,T,rad):
        if u.ndim == 1: x = np.cross(t,u)
        if np.linalg.norm(x) < 1e-3: x = np.cross(t,[1,0,.1])
        x = norm(x); y = norm(np.cross(x,t)); a = np.linspace(0,2*np.pi,seg,endpoint=False); rings.append(p + r*(np.cos(a)[:,None]*x + np.sin(a)[:,None]*y*flat))
    P, F = grid(np.array(rings)); n = len(P)
    if cap: P = np.concatenate([P, pts[:1], pts[-1:]]); F = np.concatenate([F, [[n,(j+1)%seg,j,j] for j in range(seg)], [[n+1,n-seg+j,n-seg+(j+1)%seg,n-seg+(j+1)%seg] for j in range(seg)]])
    m = Mesh(P, F, one(bone,len(P)), color); m.tri(); f = m.F; m.F = f[(f[:,0]!=f[:,1])&(f[:,1]!=f[:,2])&(f[:,0]!=f[:,2])]; return outward(m)
def outward(m):
    P = m.P-m.P.mean(0); f = m.F; vol = np.einsum('ij,ij->i', P[f[:,0]], np.cross(P[f[:,1]],P[f[:,2]])).sum()
    if vol < 0: m.F = f[:,::-1]
    return m
def ball(c, r, bone, color, nu=14, nv=18):
    r = np.broadcast_to(np.asarray(r,float),(3,)); th = np.linspace(1e-12,np.pi-1e-12,nu); ph = np.linspace(0,2*np.pi,nv,endpoint=False); P = np.stack([np.sin(th)[:,None]*np.cos(ph), np.repeat(np.cos(th)[:,None],nv,1), np.sin(th)[:,None]*np.sin(ph)],-1)*r+np.asarray(c); P,F = grid(P); return outward(Mesh(P,F,one(bone,len(P)),color).tri())
def box(c, size, bone, color, R=None, bevel=.12):
    n = 7; s = np.asarray(size,float)/2; m = ball([0,0,0],1,bone,color,17,24); e = .16; q = np.sign(m.P)*np.abs(m.P)**e; q /= np.maximum(np.abs(q).max(1,keepdims=True),1e-9)**(1-bevel); m.P = q*s
    if R is not None: m.P = m.P@R.T
    m.P = m.P+np.asarray(c); return m
def bez(*p, n=10):
    p = [np.asarray(q,float) for q in p]; t = np.linspace(0,1,n)[:,None]
    while len(p) > 1: p = [a*(1-t)+b*t for a,b in zip(p,p[1:])]
    return p[0]

def export(path, mesh, H, extra={}):
    m = mesh.tri(); N = m.normals(True); w = m.W; top = np.argsort(-w,1)[:,:4]; tw = np.take_along_axis(w,top,1); tw = tw/np.maximum(tw.sum(1,keepdims=True),1e-9); q = np.round(tw*255).astype(int); q[:,0] += 255-q.sum(1)
    C = np.clip(m.C,0,1); parts = [m.P.astype('<f4').tobytes(), np.concatenate([np.round(N*127),np.round(m.pat)[:,None]],1).astype('i1').tobytes(), np.concatenate([np.round(np.sqrt(C)*255),np.round(np.clip(m.K,0,1)*255)[:,None]],1).astype('u1').tobytes(), top.astype('u1').tobytes(), q.astype('u1').tobytes(), np.round(np.clip(m.line,0,1)*255).astype('u1').tobytes()+b'\0'*(-len(m.P)%4), m.F.astype('<u4').tobytes()]
    J = {k: [round(float(x),5) for x in v] for k,v in H.J.items()}; head = json.dumps({'n':len(m.P),'t':len(m.F),'bones':BONES,'parent':PARENT,'joints':J,**extra}, separators=(',',':')).encode(); head += b' '*(-len(head)%4)
    open(path,'wb').write(struct.pack('<4sI',b'KLH1',len(head))+head+b''.join(parts)); print(os.path.basename(path), len(m.P), 'Punkte', len(m.F), 'Dreiecke', round(os.path.getsize(path)/1e6,2), 'MB')
