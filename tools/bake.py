"""Backt die Figuren: python3 tools/bake.py <Pfad zu makehuman/data> [Name ...]"""
import sys; from human import *
D = Data(sys.argv[1]); rng = np.random.default_rng(7); V3 = np.array

# ---------- Haut, Gesicht ----------
def cloth_base(H):
    T = H.part('helper-tights').subdiv(); f = H.fields(T); T.f = f; return T
def skin(H, tone, hide, lips=None, cheek=.35, stubble=0, age=.3):
    b = H.part('body', tone); B = b.B*10; f = H.fields(b)
    cav = b.cavity(4); x,y,z = np.abs(B[:,0]),B[:,1],B[:,2]
    inside = (y > 6.5) & (y < 7.0) & (z < 1.43) & (x < .3) & (b.normals()[:,2] < .2) & (z > .6)
    b.K = np.clip((cav-.10)*(1.5+age*2.2),0,.75)*smooth(5.6,6.4,y) + np.clip((cav-.16)*2,0,.5)*(f['isHand'] > .5)
    red = V3([1.0,.42,.36]); T = b.C.copy()
    def tint(m, c, k): nonlocal T; T = T*(1-(m*k)[:,None]) + (T*c)*(m*k)[:,None]
    tint(np.exp(-(((x-.45)/.2)**2+((y-6.98)/.2)**2))*(z > .8), red*1.05, cheek); tint(np.exp(-((x/.13)**2+((y-6.95)/.13)**2))*(z > 1.45), red, cheek); tint(smooth(.72,.85,x)*(y > 6.6)*(y < 7.6), red, .5)
    tint(np.exp(-(((x-.32)/.17)**2+((y-7.17)/.07)**2))*(z > 1.1), V3([.62,.42,.55]), .55*age+.2)
    lip = ((x/.265)**2 + ((y-6.625-.03*np.cos(x*9))/np.where(y > 6.63,.085,.105))**2 < 1) & (z > 1.36); 
    lipm = np.clip(1.6-1.6*((x/.27)**2 + ((y-6.62)/.115)**2),0,1)*(z > 1.36)
    if lips: T = T*(1-lipm[:,None]*.85) + hexc(lips)*lipm[:,None]*.85
    else: tint(lipm, V3([.86,.55,.55]), .8)
    b.C = T; jaw = smooth(.02,.12, np.interp(z,[.55,.9,1.3,1.45],[7.0,6.85,6.72,6.86])-y)*(y > 6.12)*(z > .5)*(1-lipm)
    if stubble: b.pat = np.where(jaw > .5, 5, 0).astype(float); tint(jaw, V3([.72,.68,.76]), stubble)
    b.K = np.where(inside, 1, b.K); covered = hide(f, b); fr = (B[:,1] > 6.3) & (B[:,1] < 7.8) & (B[:,2] > .8) & (np.abs(B[:,0]) < .78)
    keep = ~covered[b.F].all(1); front = fr[b.F].all(1) & keep; a = b.copy(); a.F = b.F[front]; a.compact(); r = b; r.F = b.F[keep & ~front]; r.compact(); a.subdiv(); a.pat = np.round(a.pat/5)*5; return [a, r]
def eyes(H, color, look=(0,0), lash='#1a1016'):
    o = []
    for g,sx in (('helper-l-eye',1),('helper-r-eye',-1)):
        p = H.part(g).P; c = (p.max(0)+p.min(0))/2; r = (p.max(0)-p.min(0))[:2].mean()/2; th = np.radians([0.01,5,11,11.01,18,26,26.01,30,30.01,45,70,100,140,179.9]); ph = np.linspace(0,2*np.pi,24,endpoint=False)
        P = np.stack([np.sin(th)[:,None]*np.cos(ph), np.sin(th)[:,None]*np.sin(ph), np.repeat(np.cos(th)[:,None],24,1)],-1); P[:6] *= 1.02; P = P @ (rot(V3([0,1,0]),np.radians(look[0])) @ rot(V3([1,0,0]),np.radians(look[1]))).T
        P,F = grid(P*r+c); m = outward(Mesh(P,F,one('head',len(P)),'#e9e2da').tri()); C = np.repeat(np.array([hexc('#0a0608')]*3+[hexc(color)*.8,hexc(color)*1.2,hexc(color)]+[hexc('#1c1420')]*2+[hexc('#efe8e0')]*6),24,0); m.C = C; m.line[:] = 0; o.append(m)
        h = ball(c+V3([-.28,.34,.93])*r*1.0, r*.13, 'head', '#ffffff',5,6); h.line[:] = 0; o.append(h)
    for g in ('helper-l-eyelashes-1','helper-r-eyelashes-1','helper-l-eyelashes-2','helper-r-eyelashes-2'): m = H.part(g, lash); m.K[:] = .8; m.line[:] = 0; o.append(m)
    return o
def lock(H, pts, r, color, bone='head', flat=.5, seg=6, n=8, ink=0): 
    p = H.map(bez(*pts, n=n)); t = np.linspace(0,1,n); m = tube(p, r*SC*np.maximum(.12,np.sin(np.pi*(t*.86+.10)))**.7, bone, color, seg, flat); m.line[:] = .7; m.K[:] = ink; return m
def brows(H, color, r=.034, tilt=0, thick=1):
    o = []
    for sx in (1,-1):
        for i in range(13):
            t = i/12; c = bez([.165,7.44-tilt,1.545],[.33,7.59,1.55],[.60,7.47+tilt,1.29],n=13)[i]; d = V3([.07,.04-.08*t,-.02-.05*t]); q = c + V3([0,rng.uniform(-.02,.02)*thick,0]); s = V3([sx,1,1]); o.append(lock(H,[(q-d*.6)*s,q*s+V3([0,.012,.012]),(q+d*.8)*s],r*(1-.35*t),color,n=5,seg=5))
    return o
def scalp(H, color, line, push=.004, side=.80):
    b = H.part('body', color); B = b.B*10; f = np.minimum(B[:,1]-np.interp(B[:,2],*line), 3); ear = (np.abs(B[:,0]) > side-.10) & (B[:,1] < 7.62) & (B[:,2] < 1.0) & (B[:,2] > -.05); f = np.where(ear, -.1, f) + .05*noise(B*7); b = b.keep(b.B[:,1] > .62); 
    B = b.B*10; f = B[:,1]-np.interp(B[:,2],*line)+.05*noise(B*7); f = np.where((np.abs(B[:,0]) > side-.10) & (B[:,1] < 7.62) & (B[:,2] < 1.0) & (B[:,2] > -.05), -.1, f); b.push(push*smooth(0,.12,f)); return b.clip(f)

# ---------- Kleidung ----------
def folds(m, f, amp=.006, seed=0):
    """Stofffalten: quer um Ellbogen, Knie, Taille und Saum, dazu grobes Knittern"""
    P = m.P*1; n1 = noise(P*9+seed); w = np.zeros(len(P))
    for t,mask in ((f['arm'],f['isArm']),(f['leg'],f['isLeg'])):
        for c,s,a in ((1.0,.22,1.0),(1.85,.16,.9),(.12,.14,.7)): w += np.exp(-((t-c)/s)**2)*a*np.sin(t*34+n1*3.4+seed)*(mask > .4)
    d = amp*w + amp*.8*noise(P*V3([7,4,7])+seed+5); m.push(d); return m
def garment(T, field, push, color, amp=.005, smooth_it=2, hem=.014, hemcol=None, pat=0, seed=0, ink=1.0, loose=None):
    m = T.copy(); f = T.f; m.smooth(smooth_it,.5); d = np.full(len(m.P), push) if np.ndim(push) == 0 else push
    if loose is not None: d = d + loose
    m.push(d); 
    if amp: folds(m, f, amp, seed)
    m.K = np.clip((m.cavity(2)-.05)*4*ink,0,.62); m.C[:] = hexc(color); m.pat[:] = pat; m.clip(field)
    if hem: m.hem(hem, hemcol)
    return m
def arm_t(f): return np.where(f['isArm'] > .5, f['arm'], 0)
def leg_t(f): return np.where(f['isLeg'] > .45, f['leg'], 0)
def mn(*a): return np.minimum.reduce(a)
def shoes(H, T, color, solecol, height=1.72, sole=.03, push=.009, thick=.012, laces=None, platform=0):
    o = []; f = T.f; m = T.copy(); m.smooth(1); m.push(push); y = m.P[:,1]; m.P[:,1] = np.where(y < .012, .004, y); t = np.where(f['isLeg'] > .5, f['leg'], 0); m.C[:] = hexc(color); m.K = np.clip((m.cavity(2)-.06)*4,0,.6); m.clip(t-height); m.hem(.012); o.append(m); low = sole+platform
    for S in 'LR':
        P = T.P[(T.W[:,[BI['foot'+S],BI['toe'+S]]].sum(1) > .5) & (T.P[:,1] < .05)][:,[0,2]]; c = P.mean(0); a = np.linspace(0,2*np.pi,36,endpoint=False); dr = np.stack([np.cos(a),np.sin(a)],1); r = ((P-c)@dr.T).max(0); 
        # Stützfunktion -> Kontur
        dr2 = np.gradient(r)/(2*np.pi/36); C = c + dr*r[:,None] + np.stack([-np.sin(a),np.cos(a)],1)*dr2[:,None]; rings = []
        for yy,e in ((.022,thick*.6),(.012,thick),(-low*.5,thick*.8),(-low+.004,thick),(-low,thick*.6)): q = C + dr*e; rings.append(np.stack([q[:,0],np.full(36,yy),q[:,1]],1))
        R = np.array(rings); P3,F = grid(R); n = len(P3); P3 = np.concatenate([P3,[[c[0],-low,c[1]]]]); s = Mesh(P3,F,one('foot'+S,n+1),solecol).tri(); s.F = np.concatenate([s.F,[[n,n-36+j,n-36+(j+1)%36] for j in range(36)]]); tz = H.J['toe'+S][2]; k = smooth(tz-.02,tz+.03,s.P[:,2]); s.W[:,BI['foot'+S]] = 1-k; s.W[:,BI['toe'+S]] = k; o.append(outward(s))
        if laces:
            top = T.P[(T.W[:,BI['foot'+S]] > .4)]; 
            for i in range(4):
                z = lerp(H.J['foot'+S][2]+.045, tz-.005, i/3.4); q = top[np.abs(top[:,2]-z) < .022]; yt = q[:,1].max()+push+.004; x = H.J['foot'+S][0]*(1-(z-H.J['foot'+S][2])/.2*.0)+(tz*0); xm = q[q[:,1].argmax(),0]; o.append(tube([[xm-.028,yt-.010,z],[xm,yt+.003,z+.004],[xm+.028,yt-.010,z]],.0045,'foot'+S,laces,6))
    return o, low
def gloves(H, color, cut=None, push=.004):
    b = H.part('body', color); f = H.fields(b); b.K = np.clip((b.cavity(4)-.12)*3,0,.7); b.push(push); g = b.clip(np.where(f['isArm'] > .5, f['arm'],0)-1.9); return g.hem(.008)
def ring(c, r, bone, color, th=.004, R=np.eye(3), n=28, seg=8):
    a = np.linspace(0,2*np.pi,n,endpoint=False); C = np.stack([np.cos(a),np.sin(a),0*a],1); Q = np.array([c + R@(C[i]*(r+th*np.cos(b)) + V3([0,0,th*np.sin(b)])) for i in range(n) for b in np.linspace(0,2*np.pi,seg,endpoint=False)]).reshape(n,seg,3); P,F = grid(Q, close_u=True); return outward(Mesh(P,F,one(bone,len(P)),color).tri())
def glasses(H, shape, frame, lens=None, th=.022, cx=.33, cy=7.27, z=1.60, bridge=.0):
    o = []
    for sx in (1,-1):
        a = np.linspace(0,2*np.pi,29); q = np.array([shape(t) for t in a]); L = np.stack([sx*(cx+q[:,0]),cy+q[:,1],z-np.maximum(0,(cx+q[:,0])-.25)**2*.95],1); P = H.map(L,24); o.append(tube(P,th*SC,'head',frame,7,cap=False))
        if lens: c = P.mean(0)+V3([0,0,.002]); m = Mesh(np.concatenate([P[:-1],[c]]),[[i,(i+1)%28,28] for i in range(28)],one('head',29),lens); m.F = m.F if sx > 0 else m.F[:,::-1]; m.line[:] = 0; o.append(m)
        e = L[np.argmax(L[:,0]*sx)]; o.append(tube(H.map([e,[sx*.72,cy+.03,1.15],[sx*.84,cy+.05,.55],[sx*.84,cy-.06,.25]],24),th*SC*.9,'head',frame,6))
    o.append(tube(H.map([[-(cx-.17),cy+.04,z+.0],[0,cy+.08,z+.05],[cx-.17,cy+.04,z+.0]],24),th*SC,'head',frame,6)); return o
def headshape(H, c, r, color, field=None, deform=None, bone='head', nu=26, nv=40):
    m = ball(c, r, bone, color, nu, nv)
    if deform: m.P = deform(m.P)
    if field is not None: m.clip(field(m.P))
    return H.mapmesh(m)

def finish(name, parts, H, sole, **ex):
    m = merge(parts); export(f'models/{name}.bin', m, H, {'sole': sole, **ex})

# ---------- Hotte: Ringer ----------
def hotte():
    H = Human(D, gender=1, age=.46, muscle=.74, weight=.80, prop=.55, height=1.85, details={'nose/nose-scale-horiz-incr':.55,'nose/nose-hump-incr':.5,'chin/chin-width-incr':.5,'neck/neck-scale-horiz-incr':.5,'head/head-square':.45,'eyebrows/eyebrows-trans-down':.35,'eyes/x-eye-bag-incr':.6,'cheek/x-cheek-volume-incr':.4,'expression/units/caucasian/eyebrows-left-down':.55,'expression/units/caucasian/eyebrows-right-down':.55,'ears/x-ear-scale-incr':.4,'armslegs/x-hand-scale-incr':.35,'stomach/stomach-pregnant-incr':0})
    H.fingers({'L':(38,48,30,30),'R':(38,48,30,30)}); H.skeleton(); J = H.J; T = cloth_base(H); f = T.f; y = T.P[:,1]; x = T.P[:,0]; N = T.normals(); neck = J['neck'][1]
    hide = lambda f,b: ((f['isArm'] > .5) & (f['arm'] < 1.05)) | ((f['isArm'] <= .5) & (b.P[:,1] < neck-.005) & (b.W[:,3:5].sum(1) < .5))
    P = skin(H, '#d79a7c', hide, cheek=.75, stubble=.55, age=.95) + eyes(H,'#5f86a8') + brows(H,'#8d8583',.052,.03,2.2)
    # Karohemd, Ärmel hochgekrempelt
    P.append(garment(T, mn(1.18-arm_t(f), y-(J['hips'][1]-.05), np.where(f['isLeg'] > .5,-1,1)), .009, '#b8402f', .006, pat=1, seed=1))
    for t0,t1,p in ((1.06,1.20,.017),): m = garment(T, mn(np.where(f['isArm'] > .5,f['arm'],0)-t0, t1-arm_t(f)), p, '#c95a45', .003, pat=1, seed=4); P.append(m)
    # Kragen
    ny = neck+.018; col = garment(T, mn(y-(neck-.032+.05*np.maximum(0,-T.P[:,2]*4)), np.where(f['isArm'] > .4,-1,1)), .017, '#b8402f', 0, pat=1, hem=.01); P.append(col)
    # Latzhose
    wy = J['spine'][1]+.03; leg = leg_t(f); P.append(garment(T, mn(wy-y, 1.90-leg, np.where(f['isArm'] > .5,-1,1)), .015, '#2f56c8', .010, seed=2, loose=.014*smooth(.9,1.8,leg)))
    bibtop = J['chest'][1]+.135; front = N[:,2]; P.append(garment(T, mn(y-wy+.02, bibtop-y, .150-np.abs(x)+.10*np.maximum(0,wy+.10-y), np.where(front > .05,1,-1), np.where(f['isArm'] > .4,-1,1)), .020, '#2f56c8', .003, hem=.012, hemcol='#e8c34a'))
    strap = mn(.021-np.abs(np.abs(x)-np.where(T.P[:,2] > 0,.112,.095-.25*np.maximum(0,neck-.12-y))), y-np.where(T.P[:,2] > 0,bibtop-.03,wy-.01), np.where(f['isArm'] > .55,-1,1)); P.append(garment(T, strap, .024, '#2747ab', 0, hem=.008))
    for sx in (1,-1):
        c = T.P[np.argmin(np.abs(x-sx*.112)*2+np.abs(y-bibtop+.02)-T.P[:,2]*.3)]; P.append(ball(c+V3([0,0,.028]),(.014,.014,.006),'chest','#f0c541',8,12))
    c = V3([0,bibtop-.085,T.P[(np.abs(x) < .03)&(np.abs(y-bibtop+.085) < .03)][:,2].max()+.022]); P.append(box(c,(.13,.10,.012),'chest','#2747ab')); P.append(box(c+V3([.035,.045,.006]),(.012,.09,.012),'chest','#ffcf3f')); P.append(box(c+V3([.012,.04,.006]),(.012,.08,.012),'chest','#e8452f'))
    # Schlüsselbund
    hp = T.P[np.argmin(np.abs(y-wy+.05)-x+9*(f['isArm'] > .05))]+V3([.03,-.02,.02]); P.append(ring(hp,.035,'hips','#d7dbe2',.004,rot(V3([0,1,0]),1.2)))
    for i in range(7): a = -1.2+i*.36; P.append(box(hp+V3([.006*(i%2),-.055-.012*(i%3),.02*np.sin(a)*2]),(.006,.055,.018),'hips',['#d9b44a','#c9ced8','#b98a3a'][i%3],rot(V3([1,0,0]),a*.5)))
    s,sole = shoes(H,T,'#5b3524','#1d1720',1.74,.028,.012,.012,laces='#e5cf9a'); P += s
    # Mütze, graue Seitenhaare, Schnauzer
    P.append(scalp(H,'#8d8785',([-1.2,-.3,.3,.75,.95,1.6],[6.55,6.75,7.15,7.25,7.6,8.6]),.006))
    def cap(p): z = p[:,2]; p = p.copy(); p[:,1] += .16*smooth(.0,1.4,z)*-1.2+.04; p[:,0] *= 1+.05*smooth(.2,-.8,z); return p
    dome = headshape(H,[0,7.92,.33],[1.0,.60,1.36],'#3c3a4e',lambda p: p[:,1]-(7.80-.13*p[:,2]),cap); dome.pat[:] = 3; P.append(dome.hem(.01))
    a = np.linspace(-1.05,1.05,17); rim = np.array([[[np.sin(t)*r*.86,7.66-.16*(r-1)*2.4-.05*np.sin(t)**2*0-.10*np.abs(np.sin(t))**2*-1,.42+np.cos(t)*r*1.18] for r in (.92,1.06,1.2,1.33)] for t in a]); pp,F = grid(rim,close_v=False); br = Mesh(pp,F,one('head',len(pp)),'#2f2d40'); lo = br.copy(); lo.P[:,1] -= .05; lo.F = lo.F[:,::-1]; e = []; nr=4; na=17
    br = merge([br,lo]); k = na*nr; br.F = np.concatenate([br.F]+[np.array([[i*nr+3,(i+1)*nr+3,k+(i+1)*nr+3],[i*nr+3,k+(i+1)*nr+3,k+i*nr+3]]) for i in range(na-1)]); P.append(H.mapmesh(outward(br)))
    for sx in (1,-1):
        for i in range(16):
            u = i/15; r0 = V3([.02+.20*u,6.83-.05*u+rng.uniform(-.015,.015),1.655-.14*u]); r1 = r0+V3([.12+.10*u,-.10-.02*u,.02]); r2 = r0+V3([.17+.07*u,-.22-.03*u+rng.uniform(-.02,.02),-.04-.07*u]); s = V3([sx,1,1]); P.append(lock(H,[r0*s,r1*s,r2*s],.050,['#a39c99','#8d8583','#b9b2ad'][i%3],flat=.7,n=6))
    finish('hotte',P,H,sole)

# ---------- Bausteine für die neuen Figuren ----------
def koerper(H, curl=(70,85,52,52)):
    H.fingers({'L':curl,'R':curl}); H.skeleton(); T = cloth_base(H); T.f = H.fields(T); return T
def bein(T): return np.where(T.f['isLeg'] > .5, T.f['leg'], 0)
def nurbein(T): return np.where(T.f['isLeg'] > .5, 1, -1)
def oben(H, T, ends=1.93, low=-.06, offen=0, spreiz=0, hals=None):
    """Feld für Jacken und Shirts: Ärmel bis ends, Saum unter der Hüfte, vorn offen (halbe Breite)"""
    f = T.f; x,y,z = T.P.T; J = H.J; vorn = (z > J['chest'][2]-.01) & (f['isArm'] < .45)
    q = [ends-arm_t(f), y-(J['hips'][1]+low), np.where((f['isLeg'] > .5)&(f['leg'] > .22),-1,1)]
    if offen: q.append(np.where(vorn, np.abs(x)-offen-spreiz*np.maximum(0,y-J['chest'][1]), 1))
    if hals is not None: q.append(np.where(f['isArm'] > .4,1,(J['neck'][1]+hals+1.2*np.maximum(0,np.abs(x)-.055))-y))
    return mn(*q)
def aermelring(T, a, b): return mn(np.where(T.f['isArm'] > .5,T.f['arm'],0)-a, b-arm_t(T.f))
def beinring(T, a, b): return mn(bein(T)-a, b-leg_t(T.f))
def guertelband(T, y0, h): return mn(h-np.abs(T.P[:,1]-y0), np.where(T.f['isArm'] > .4,-1,1))
def hose(H, T, color, bis=1.92, push=.012, amp=.010, weit=.02, seed=2, bund=.045, **k):
    leg = leg_t(T.f); return garment(T, mn(H.J['hips'][1]+bund-T.P[:,1], bis-leg, np.where(T.f['isArm'] > .5,-1,1)), push, color, amp, seed=seed, loose=weit*smooth(.25,1.3,leg), **k)
def vorne(T, y0, x0=0, d=.03): x,y,z = T.P.T; return T.P[(np.abs(x-x0) < d)&(np.abs(y-y0) < d)][:,2].max()
def hinten(T, y0, d=.08): x,y,z = T.P.T; return T.P[(np.abs(x) < d)&(np.abs(y-y0) < .12)][:,2].min()
def hut_helm(H, P, color, schlitz, rand, kinn='#2a2440'):
    hf = lambda p: p[:,1]-(7.70+.10*smooth(-.2,1.2,p[:,2])); hel = headshape(H,[0,7.88,.26],[1.03,1.0,1.42],color,hf,nu=34,nv=56); BB = hel.B*10
    for cx,w,l,ym in ((.0,.07,.98,7.92),(.33,.075,.92,7.92),(.66,.06,.70,7.90)):
        d = hel.copy().push(.0035); d.C[:] = hexc(schlitz); d.clip(mn(w-np.abs(np.abs(BB[:,0])-cx-.10*(BB[:,2]-.25)**2*.4), l-np.abs(BB[:,2]-.25), BB[:,1]-ym)); d.line[:] = 0; P.append(d)
    P.append(hel.hem(.016,rand))
    for sx in (1,-1): P.append(tube(H.map(bez([sx*.86,7.68,.75],[sx*.84,7.0,.85],[sx*.55,6.45,.95],[sx*.10,6.17,1.15],n=9),20)+V3([sx*.003,0,.002]),.0045,'head',kinn,6,.5))
def bart(H, color, dicke=.05, oben_=None, voll=1, seed=0):
    """Bart als aufgesetzte Haut: oben_ = Kontur an der Wange, dicke = Tiefe"""
    b = H.part('body',color); B = b.B*10; X = np.abs(B[:,0]); kz,ky = oben_ or ([.45,.75,1.1,1.35,1.5,1.7],[7.15,7.02,6.80,6.76,6.84,6.86]); bl = np.interp(B[:,2],kz,ky); lipm = (X/.25)**2+((B[:,1]-6.625)/.092)**2-1
    ff = mn(bl-B[:,1]+.012*noise(B*9), B[:,1]-(6.14+.03*noise(B*8)), B[:,2]-.50, lipm*.12, .75-X); ff = np.where((B[:,2] < 1.35)&(X < .3)&(B[:,1] > 6.45),-.1,ff); fr = (B[:,1] > 5.9)&(B[:,2] > .3)
    b.push(np.clip(ff,0,.14)*dicke+.0010*noise(B*14)*(ff > 0)); F0 = b.F[fr[b.F].all(1)]; u = np.unique(F0); ff = ff[u]; b.F = F0; b.compact(); b.clip(ff); b.K = .20+.35*np.clip(noise(b.B*V3([260,60,260])),0,1); return b
def schnauzer(H, P, cols, breit=1, r=.046, haengt=.13, n=13):
    for sx in (1,-1):
        for i in range(n): u = i/(n-1); r0 = V3([.02+.2*u,6.81-.03*u,1.65-.13*u]); s = V3([sx,1,1]); P.append(lock(H,[r0*s,(r0+V3([.10*breit,-.05,.02]))*s,(r0+V3([.16*breit,-haengt,-.05]))*s],r,cols[i%len(cols)],flat=.7,n=6))
def runde_brille(H, frame, lens=None, rx=.215, ry=.185, th=.018): return glasses(H, lambda a: (rx*np.cos(a), ry*np.sin(a)), frame, lens, th, .325, 7.27, 1.62)
def reissverschluss(H, T, P, y0, y1, color, push=.020, w=.006): P.append(garment(T, mn(w-np.abs(T.P[:,0]), T.P[:,1]-y0, y1-T.P[:,1], np.where(T.P[:,2] > 0,1,-1), np.where(T.f['isArm'] > .3,-1,1)), push, color, 0, hem=.003))

# ---------- Kalle: Essenskurier von „Lieferandale“ ----------
def kalle():
    H = Human(D, gender=1, age=.14, muscle=.62, weight=.40, african=.12, prop=.7, height=1.76, details={'nose/nose-hump-incr':.25,'nose/nose-scale-horiz-incr':.2,'head/head-oval':.3,'eyes/x-eye-bag-incr':.4,'cheek/x-cheek-volume-incr':.15,'expression/units/caucasian/mouth-corner-puller':.4,'armslegs/x-lowerleg-muscle-incr':.6})
    T = koerper(H,(82,96,60,62)); f = T.f; J = H.J; x,y,z = T.P.T; neck = J['neck'][1]
    hide = lambda f,b: ((f['isArm'] > .5) & (f['arm'] < 1.8)) | ((f['isArm'] <= .5) & (b.P[:,1] < neck-.01) & (b.W[:,3:5].sum(1) < .5)) | (f['isLeg'] > .5)
    P = skin(H, '#b0754a', hide, cheek=.25, stubble=.3, age=.25) + eyes(H,'#3b2212') + brows(H,'#140d0c',.042,.0,1.4)
    # Regenjacke in Kurier-Orange mit Reflektoren
    ja = oben(H,T,1.90,-.075); P.append(garment(T, ja, .015, '#ff7a14', .009, seed=8, loose=.012*smooth(.2,1.6,arm_t(f))))
    P.append(garment(T, mn(ja, y-(J['chest'][1]+.105)-.25*np.maximum(0,.06-np.abs(x))), .0185, '#262a44', .006, seed=8, hem=.005)); hoch = J['chest'][1]+.015
    P.append(garment(T, mn(ja, .021-np.abs(y-hoch), .3-f['isArm']), .0195, '#f3f5ee', .005, seed=8, hem=.004))
    for a in (.62,1.45): P.append(garment(T, aermelring(T,a,a+.10), .0285, '#f3f5ee', .003, seed=8, hem=.004))
    P.append(garment(T, aermelring(T,1.80,1.94), .024, '#262a44', .003)); P.append(garment(T, mn(y-(neck-.030), np.where(f['isArm'] > .4,-1,1)), .022, '#ff7a14', 0, hem=.012, hemcol='#262a44')); reissverschluss(H,T,P,J['hips'][1]-.06,neck-.02,'#f3f5ee',.026)
    P.append(garment(T, guertelband(T,J['hips'][1]-.035,.012), .034, '#262a44', .004, hem=.004))
    # Regenhose, Klemmen am Knöchel, weiße Turnschuhe
    P.append(hose(H,T,'#343a5c',1.90,.012,.011,.020,9)); P.append(garment(T, beinring(T,1.52,1.62), .034, '#d8ff3a', .003, hem=.006)); s,sole = shoes(H,T,'#f7efe0','#e25f0c',1.84,.028,.011,.012,laces='#262a44'); P += s
    P.append(gloves(H,'#17152a',push=.0045))
    # Handy am Unterarm: die Route läuft immer
    e = J['foreL']; w = J['handL']; m = lerp(e,w,.52); ax = norm(w-e); up = norm(V3([0,1,0])-ax*ax[1]); R = np.stack([ax,up,np.cross(ax,up)],1); c = m+up*.056; P.append(box(c,(.145,.014,.078),'foreL','#0f0d18',R,.2)); P.append(box(c+up*.0075,(.125,.006,.066),'foreL','#8ff0c0',R,.2)); P.append(box(c+up*.0105,(.07,.004,.010),'foreL','#ff4f2e',R,.3))
    # Der Rucksack: ein Würfel, so breit wie er selbst
    by = J['chest'][1]+.05; bz = hinten(T,by); c = V3([0,by,bz-.205]); P.append(box(c,(.44,.45,.36),'chest','#ff7a14',bevel=.05)); P.append(box(c+V3([0,.215,0]),(.455,.055,.375),'chest','#262a44',bevel=.08)); P.append(box(c+V3([0,-.215,0]),(.455,.04,.375),'chest','#262a44',bevel=.08))
    P.append(box(c+V3([0,.02,-.181]),(.32,.27,.012),'chest','#fff6e0',bevel=.12))
    for dx,dy,w_,h_,co in ((0,.055,.17,.10,'#ff4f2e'),(0,-.02,.20,.030,'#ff4f2e'),(-.05,-.075,.035,.05,'#262a44'),(.05,-.075,.035,.05,'#262a44')): P.append(box(c+V3([dx,.02+dy,-.189]),(w_,h_,.010),'chest',co,bevel=.3))
    for sx in (1,-1): P.append(box(c+V3([sx*.222,.02,0]),(.008,.030,.34),'chest','#f3f5ee',bevel=.1)); P.append(box(c+V3([sx*.215,.0,-.17]),(.02,.40,.02),'chest','#262a44',bevel=.2))
    P.append(garment(T, mn(.024-np.abs(np.abs(x)-.118), y-(J['chest'][1]-.10), np.where(f['isArm'] > .6,-1,1)), .030, '#17152a', 0, hem=.008))
    # Haare, Schnauzer, kurzer Bart, Helm
    P.append(scalp(H,'#17100f',([-1.2,-.3,.3,.7,.95,1.6],[6.6,6.75,7.05,6.95,7.6,8.4]),.008)); P.append(bart(H,'#1c1312',.05)); schnauzer(H,P,['#1c1312','#2a1d1a'],1.1,.052,.12)
    hut_helm(H,P,'#f7efe0','#262a44','#ff7a14'); finish('kalle',P,H,sole)

# ---------- Sterni-Nico: Student im 14. Semester ----------
def nico():
    H = Human(D, gender=1, age=.03, muscle=.48, weight=.28, prop=.75, height=1.88, details={'nose/nose-curve-concave':.25,'nose/nose-point-up':.25,'head/head-oval':.45,'neck/neck-scale-vert-incr':.4,'chin/chin-height-decr':.15,'eyes/x-eye-bag-incr':.5,'ears/x-ear-scale-incr':.3,'expression/units/caucasian/eyebrows-left-up':.35,'expression/units/caucasian/mouth-corner-puller':.35})
    T = koerper(H,(66,80,50,50)); f = T.f; J = H.J; x,y,z = T.P.T; neck = J['neck'][1]
    hide = lambda f,b: ((f['isArm'] > .5) & (f['arm'] < 1.75)) | ((f['isArm'] <= .5) & (b.P[:,1] < neck-.045) & (b.W[:,3:5].sum(1) < .5)) | (f['isLeg'] > .5)
    P = skin(H, '#eab99b', hide, cheek=.7, age=.12) + eyes(H,'#4f7f6a') + brows(H,'#6b4022',.034,-.01,1.2)
    # Trainingsjacke vom Flohmarkt: drei Farben, eine davon freiwillig
    P.append(garment(T, oben(H,T,.3,-.02,hals=-.035), .006, '#f7efe0', .003, seed=3)); ja = oben(H,T,1.88,-.03,.030,.32); lo = .020*smooth(.1,1.5,arm_t(f))+.010
    P.append(garment(T, ja, .014, '#12a0a6', .011, seed=21, loose=lo)); br = J['chest'][1]+.03
    P.append(garment(T, mn(ja, y-(br+.35*np.abs(x)-.05), np.where(f['isArm'] > .5,.75-f['arm'],1)), .0175, '#7a3fc0', .011, seed=21, loose=lo, hem=.004)); P.append(garment(T, mn(ja, .013-np.abs(y-(br+.35*np.abs(x)-.05)), np.where(f['isArm'] > .5,.70-f['arm'],1)), .0205, '#ff5fa8', .011, seed=21, loose=lo, hem=.004))
    P.append(garment(T, aermelring(T,1.05,1.20), .0205, '#ff5fa8', .009, seed=21, loose=lo, hem=.004)); P.append(garment(T, aermelring(T,1.80,1.92), .020, '#7a3fc0', .003)); P.append(garment(T, mn(y-(neck-.030), np.where(f['isArm'] > .4,-1,1), np.where(z > J['neck'][2]+.02,np.abs(x)-.022,1)), .020, '#7a3fc0', 0, hem=.012)); P.append(garment(T, mn(guertelband(T,J['hips'][1]-.02,.014),np.where(z > 0,np.abs(x)-.03,1)), .030, '#7a3fc0', .003))
    # Weite Jeans, weiße Socken, Turnschuhe
    P.append(hose(H,T,'#6f93cf',1.78,.014,.013,.034,5)); P.append(garment(T, beinring(T,1.66,1.96), .006, '#fff6e0', .004)); s,sole = shoes(H,T,'#f7efe0','#e24a63',1.88,.034,.012,.014,laces='#7a3fc0'); P += s
    # Jutebeutel quer
    a = T.P[np.argmin(np.abs(y-J['hips'][1]-.02)+x+9*(f['isArm'] > .05))]; c = a+V3([-.05,-.06,.0]); P.append(box(c,(.055,.30,.27),'hips','#ead9b0',bevel=.16)); P.append(box(c+V3([-.029,.02,0]),(.008,.09,.15),'hips','#e2342f',bevel=.4)); g = garment(T, mn(.012-np.abs((y-J['chest'][1])-(x*1.15+.03)), np.where(f['isArm'] > .55,-1,1), y-J['hips'][1]), .032, '#ead9b0', 0, hem=.005); P.append(g)
    # Vokuhila unter der hochgerollten Mütze, Flaum, Drahtbrille
    P.append(scalp(H,'#7a4a26',([-1.2,-.3,.2,.6,.95,1.6],[6.1,6.3,7.0,7.25,7.75,8.5]),.010))
    for i in range(30):
        u = (i/29-.5)*2; an = u*1.9; p = V3([np.sin(an)*.86,7.35-.1*abs(u),.12-np.cos(an)*.90]); L = .95-.35*abs(u); P.append(lock(H,[p,p+V3([np.sin(an)*.14,-.40*L,-.10*np.cos(an)]),p+V3([np.sin(an)*.02,-1.0*L,-.02]),p+V3([np.sin(an)*.22,-1.42*L,-.22*np.cos(an)])],.115,['#7a4a26','#8f5a30','#68401f'][i%3],n=10,flat=.6))
    m = headshape(H,[0,8.02,.24],[.97,.80,1.28],'#ffc02e',lambda p: p[:,1]-(7.86-.10*p[:,2]),nu=22,nv=36); m.pat[:] = 4; P.append(m); r_ = headshape(H,[0,7.94,.24],[1.03,.50,1.34],'#e8a11c',lambda p: np.minimum(p[:,1]-(7.80-.10*p[:,2]),(8.12-.10*p[:,2])-p[:,1]),nu=30,nv=36); r_.hem(.01); r_.pat[:] = 4; P.append(r_)
    schnauzer(H,P,['#8f5a30','#a06a3c'],.9,.030,.07,9); P += runde_brille(H,'#d9b44a',None)
    # Den Kasten hängt das Spiel selbst an (ANBAU in js/ring/kiez.js), damit er sich werfen lässt
    finish('nico',P,H,sole)

# ---------- Lastenrad-Jule: Prenzlauer Berg, Vorfahrt eingebaut ----------
def jule():
    H = Human(D, gender=0, age=.30, muscle=.66, weight=.50, prop=.6, height=1.74, details={'cheek/x-cheek-bones-incr':.3,'nose/nose-point-up':.25,'chin/chin-prominent-incr':.25,'mouth/mouth-scale-horiz-incr':.2,'expression/units/caucasian/eyebrows-left-up':.45,'expression/units/caucasian/eyebrows-right-up':.2,'expression/units/caucasian/mouth-corner-puller':.45})
    T = koerper(H); f = T.f; J = H.J; x,y,z = T.P.T; neck = J['neck'][1]
    hide = lambda f,b: ((f['isArm'] > .5) & (f['arm'] < 1.60)) | ((f['isArm'] <= .5) & (b.P[:,1] < neck-.05) & (b.W[:,3:5].sum(1) < .5)) | (f['isLeg'] > .5)
    P = skin(H, '#eab596', hide, lips='#c4574e', cheek=.75, age=.35) + eyes(H,'#3f7fa0') + brows(H,'#9a5f2c',.026,-.02)
    # Ringelshirt
    sh = oben(H,T,1.72,-.02,hals=-.035); P.append(garment(T, sh, .007, '#fff6e0', .004, seed=31))
    for i in range(12): yy = J['hips'][1]+.01+i*.040; P.append(garment(T, mn(sh, .0095-np.abs(y-yy), .35-f['isArm']), .0088, '#24407a', .004, seed=31, hem=0))
    for a in np.arange(.42,1.70,.17): P.append(garment(T, aermelring(T,a,a+.075), .0088, '#24407a', .004, seed=31, hem=0))
    # Steppweste
    we = mn(oben(H,T,.24,-.055,.045,.25,hals=.012), .42-f['isArm']); r = (y*26)%1; P.append(garment(T, we, .020+.007*np.sin(np.pi*r)**.6, '#86bd9b', .002, seed=32, hemcol='#4f8a6c')); P.append(garment(T, mn(y-(neck-.028), np.where(f['isArm'] > .4,-1,1), np.where(z > J['neck'][2]+.02,np.abs(x)-.04,1)), .024, '#86bd9b', 0, hem=.012, hemcol='#4f8a6c'))
    # Weite Cordhose, Wollsocken in Sandalen
    P.append(hose(H,T,'#d2603a',1.62,.014,.010,.050,33)); P.append(garment(T, beinring(T,1.52,1.99), .008, '#ffc02e', .004, pat=4)); s,sole = shoes(H,T,'#ffc02e','#4a2f22',1.95,.040,.010,.016)
    P += s
    for S in 'LR':
        for zz,hh in ((J['toe'+S][2]-.012,.0),(lerp(J['foot'+S][2],J['toe'+S][2],.55),.0)):
            q = T.P[(T.W[:,[BI['foot'+S],BI['toe'+S]]].sum(1) > .5)&(np.abs(T.P[:,2]-zz) < .016)]; c = V3([(q[:,0].min()+q[:,0].max())/2,0,zz]); rx = (q[:,0].max()-q[:,0].min())/2+.017; ry = q[:,1].max()+.020; a = np.linspace(-.1,np.pi+.1,14); P.append(tube(np.stack([c[0]+np.cos(a)*rx,np.maximum(-.02,np.sin(a)*ry),np.full(14,zz)],1),.013,'foot'+S,'#6b4022',7,.45))
    # Einkauf in der Trage: Lauch, Möhren, Sauerteigbrot
    cy = J['chest'][1]-.055; cz = vorne(T,cy); c = V3([0,cy,cz+.085]); P.append(box(c,(.27,.27,.15),'chest','#8a6bb8',bevel=.30)); P.append(box(c+V3([0,-.02,.074]),(.17,.13,.02),'chest','#a88ad2',bevel=.3)); P.append(garment(T, mn(.022-np.abs(np.abs(x)-.095-.10*np.maximum(0,y-J['chest'][1])), y-(J['chest'][1]-.07), np.where(f['isArm'] > .55,-1,1)), .036, '#6d4f9c', 0, hem=.008)); P.append(garment(T, guertelband(T,J['spine'][1]-.0,.026), .034, '#6d4f9c', 0, hem=.008))
    P.append(ball(c+V3([-.045,.150,.0]),(.075,.055,.062),'chest','#b9773a',12,16)); 
    for dx in (-.03,.0,.03): P.append(box(c+V3([-.045+dx,.200,.0]),(.010,.010,.06),'chest','#f3d9a0',rot(V3([0,1,0]),.5),.3))
    for i,(dx,dz,h) in enumerate(((.050,.02,.17),(.092,-.01,.13))): b0 = c+V3([dx,.08,dz]); tp = b0+V3([.03+.02*i,h,-.0]); P.append(tube([b0,lerp(b0,tp,.6),tp],[.019,.018,.024],'chest','#eef3d8',9)); [P.append(tube(bez(tp-V3([0,.02,0]),tp+V3([.05*k,.09,.01]),tp+V3([.11*k,.11+.03*(k == 0),.03*k]),n=7),[.022,.026,.026,.022,.016,.010,.003],'chest',['#3f9a4c','#2f7f42','#58b356'][k+1],7,.3)) for k in (-1,0,1)]
    for dx in (.005,.028): b0 = c+V3([dx,.11,.045]); P.append(tube([b0,b0+V3([.01,.07,.02])],[.014,.017],'chest','#ff7a1f',8)); P.append(tube([b0+V3([.01,.07,.02]),b0+V3([.02,.13,.03])],[.006,.012],'chest','#3f9a4c',6))
    # Haare: Pony und dicker Zopf
    P.append(scalp(H,'#c98a4a',([-1.2,-.3,.2,.6,.95,1.6],[6.6,6.8,7.1,7.2,7.62,8.4]),.010)); wo = V3([0,6.95,-.72]); pr = H.map([wo])[0]; J['dangle'] = pr
    for i in range(7): sx = (-1)**i; p0 = pr+V3([0,-.055*i,-.018-.006*i]); m = ball(p0+V3([sx*.010,0,0]),(.034-.002*i,.040,.032-.002*i),'dangle',['#c98a4a','#dba05c'][i%2],10,12); P.append(m)
    P.append(ball(pr+V3([0,-.375,-.05]),(.020,.045,.020),'dangle','#dba05c',8,10)); P.append(ring(pr+V3([0,-.345,-.05]),.018,'dangle','#ff5fa8',.007,rot(V3([1,0,0]),1.4)))
    for i in range(11): u = (i-5)/5; P.append(lock(H,[[u*.55,8.05,1.18-.25*u*u],[u*.62,7.85,1.52-.42*u*u],[u*.66+.05,7.55-.10*abs(u),1.50-.45*u*u]],.095,['#c98a4a','#dba05c','#b87a3c'][i%3],n=8,flat=.55))
    for sx in (1,-1): P.append(lock(H,[[sx*.76,7.75,.80],[sx*.90,7.35,.82],[sx*.84,6.85,.86],[sx*.93,6.55,.90]],.060,'#dba05c',n=10)); e = H.map([[sx*.80,6.84,.50]])[0]; P.append(ball(e+V3([sx*.006,-.035,0]),(.013,.020,.013),'head','#ffc02e',8,10))
    hut_helm(H,P,'#6fd0c0','#1f5f66','#fff6e0'); finish('jule',P,H,sole)

# ---------- Generic: komplett in Schwarz, komplett Mitte ----------
def generic():
    H = Human(D, gender=0, age=.03, muscle=.52, weight=.30, prop=.95, height=1.77, details={'cheek/x-cheek-bones-incr':.65,'chin/chin-triangle':.35,'nose/nose-scale-horiz-decr':.35,'mouth/mouth-scale-vert-incr':.35,'neck/neck-scale-vert-incr':.35,'eyes/x-eye-corner2-up':.25,'head/head-oval':.3})
    T = koerper(H,(58,72,46,44)); f = T.f; J = H.J; x,y,z = T.P.T; N = T.normals(); neck = J['neck'][1]
    hide = lambda f,b: ((f['isArm'] > .5) & (f['arm'] < 1.8)) | ((f['isArm'] <= .5) & (b.P[:,1] < neck+.01) & (b.W[:,3:5].sum(1) < .5)) | (f['isLeg'] > .5)
    P = skin(H, '#f0c4a8', hide, lips='#b0605c', cheek=.35, age=.03) + eyes(H,'#6f9fc0') + brows(H,'#a07a44',.024,-.03)
    # Rollkragen und Lederjacke
    P.append(garment(T, oben(H,T,.4,.02), .006, '#3a3748', .003, seed=41)); P.append(garment(T, mn(y-(neck-.02), np.where(f['isArm'] > .4,-1,1)), .009, '#3a3748', 0, pat=4, hem=.010)); ja = oben(H,T,1.90,-.015,.052,.18)
    P.append(garment(T, ja, .015, '#17141f', .014, seed=42, loose=.008+.008*smooth(.2,1.5,arm_t(f)), ink=1.4))
    # Glanzkanten im Leder, Revers, Reißverschlüsse
    fl = noise(T.P*V3([16,26,16])+3); gl = mn(ja, fl-.50, np.where(f['isArm'] > .5,1,.05)); P.append(garment(T, gl, .0165, '#2e2a3b', .014, seed=42, loose=.008+.008*smooth(.2,1.5,arm_t(f)), hem=0))
    cy = J['chest'][1]
    for sx in (1,-1):
        q = lambda xx,yy: V3([sx*xx, yy, vorne(T,yy,sx*xx,.03)+.026]); a,b,c,d,e = q(.055,cy-.03),q(.150,cy+.075),q(.135,cy+.105),q(.150,cy+.125),q(.070,neck-.01); m = Mesh(np.array([a,b,c,d,e,(a+e)/2]),[[0,1,2],[0,2,5],[2,3,4],[2,4,5]],one('chest',6),'#2a2636'); m2 = m.copy(); m2.P[:,2] -= .010; m2.F = m2.F[:,::-1]; m.F = m.F if sx > 0 else m.F[:,::-1]; m2.F = m2.F if sx > 0 else m2.F[:,::-1]; P += [m,m2]; P.append(tube([a,b],.0035,'chest','#dfe3ee',6)); P.append(tube([d,e],.0035,'chest','#dfe3ee',6)); P.append(tube([q(.052,J['hips'][1]+.02),q(.050,(cy+J['hips'][1])/2),a],.0040,'chest','#dfe3ee',6))
        zt = q(.115,cy-.105); P.append(tube([zt,zt+V3([sx*.045,.045,-.004])],.0035,'chest','#dfe3ee',6))
    P.append(garment(T, aermelring(T,1.80,1.86), .030, '#dfe3ee', .002, hem=.003)); P.append(garment(T, mn(guertelband(T,J['hips'][1]+.0,.013),np.where(z > 0,np.abs(x)-.055,1)), .032, '#2a2636', .002, hem=.005))
    # Weite schwarze Hose, Plateaustiefel
    P.append(hose(H,T,'#2b2839',1.93,.011,.010,.042,44,bund=.05)); P.append(garment(T, guertelband(T,J['hips'][1]+.035,.012), .020, '#0f0d16', 0, hem=.005)); bz = vorne(T,J['hips'][1]+.035); P.append(box(V3([0,J['hips'][1]+.035,bz+.026]),(.040,.030,.010),'hips','#dfe3ee',bevel=.2)); s,sole = shoes(H,T,'#17141f','#0b0911',1.70,.030,.013,.012,laces='#5b5670',platform=.035); P += s
    # Winzige schwarze Schultertasche
    a = T.P[np.argmin(np.abs(y-J['spine'][1]-.02)+x+9*(f['isArm'] > .05))]; c = a+V3([-.035,-.02,.02]); P.append(box(c,(.055,.10,.17),'spine','#0f0d16',bevel=.2)); P.append(box(c+V3([-.029,.0,0]),(.006,.022,.03),'spine','#dfe3ee',bevel=.3)); P.append(garment(T, mn(.007-np.abs((y-J['chest'][1])-(-np.abs(x)*0+(-x)*-1.35+.10)), np.where(f['isArm'] > .55,-1,1), y-J['spine'][1]), .034, '#5b5670', 0, hem=.003))
    # Blonde Haare, Mittelscheitel, bis über die Schultern
    P.append(scalp(H,'#d9b45e',([-1.2,-.3,.2,.6,.95,1.3,1.6],[6.5,6.7,7.0,7.2,7.70,8.0,8.3]),.014))
    for sx in (1,-1):
        for i in range(24):
            u = i/23; an = .30+u*2.75; r0 = V3([sx*.03,8.52-.06*u-.10*(1-u)**2,1.12-1.55*u]); w = V3([sx*np.sin(an)*1.0,7.55,.20+np.cos(an)*1.04]); w[0] = sx*max(abs(w[0]),.10); lo = V3([w[0]*1.02,6.35,w[2]*.86-.05]); en = V3([w[0]*(.98+.12*(i%2)),4.85+.25*np.sin(i*2.1),w[2]*.66+(.24 if w[2] > .3 else -.18)])
            if w[2] > .95: w[0] = sx*.80; lo[0] = sx*.86
            m = lock(H,[r0,V3([w[0]*1.12,8.45,(r0[2]+w[2])/2]),w,lo,en],.135,['#e8c874','#d9b45e','#f5dc94','#caa04a'][i%4],n=16,flat=.42); P.append(m)
    P += glasses(H, lambda a: (.225*np.sign(np.cos(a))*abs(np.cos(a))**.6, .075*np.sign(np.sin(a))*abs(np.sin(a))**.7), '#0b0911', '#17141f', .020, .315, 7.27, 1.63)
    finish('generic',P,H,sole)

# ---------- Yellow-Train: Straßenbahnfahrer ----------
def tram():
    H = Human(D, gender=1, age=.62, muscle=.62, weight=.70, prop=.5, height=1.82, details={'nose/nose-scale-horiz-incr':.6,'nose/nose-hump-incr':.35,'head/head-square':.4,'chin/chin-width-incr':.4,'cheek/x-cheek-volume-incr':.45,'eyes/x-eye-bag-incr':.8,'neck/neck-scale-horiz-incr':.4,'expression/units/caucasian/eyebrows-left-down':.25,'expression/units/caucasian/eyebrows-right-down':.25,'expression/units/caucasian/mouth-corner-puller-down':0} if False else {'nose/nose-scale-horiz-incr':.6,'nose/nose-hump-incr':.35,'head/head-square':.4,'chin/chin-width-incr':.4,'cheek/x-cheek-volume-incr':.45,'eyes/x-eye-bag-incr':.8,'neck/neck-scale-horiz-incr':.4,'expression/units/caucasian/eyebrows-left-down':.25,'expression/units/caucasian/eyebrows-right-down':.25})
    T = koerper(H,(60,74,46,46)); f = T.f; J = H.J; x,y,z = T.P.T; neck = J['neck'][1]
    hide = lambda f,b: ((f['isArm'] > .5) & (f['arm'] < 1.75)) | ((f['isArm'] <= .5) & (b.P[:,1] < neck-.005) & (b.W[:,3:5].sum(1) < .5)) | (f['isLeg'] > .5)
    P = skin(H, '#d99b80', hide, cheek=.8, stubble=.35, age=.9) + eyes(H,'#5a7a94') + brows(H,'#6f6764',.048,.02,2)
    # Weißes Hemd, gelber Schlips
    BL, GE, RE = '#1c2950', '#ffd200', '#eef1f4'; cy = J['chest'][1]; hy = J['hips'][1]
    P.append(garment(T, oben(H,T,.4,-.02), .010, '#f7f7f2', .005, seed=51)); P.append(garment(T, mn(y-(neck-.030), np.where(f['isArm'] > .4,-1,1)), .019, '#ffffff', 0, hem=.012))
    P.append(tube([[0,neck-.035,vorne(T,neck-.05,0,.02)+.022],[0,cy+.09,vorne(T,cy+.09)+.026],[0,cy-.10,vorne(T,cy-.10)+.026]],[.012,.020,.026],'chest',GE,8,.4)); P.append(ball([0,neck-.032,vorne(T,neck-.05,0,.02)+.026],(.020,.017,.012),'chest',GE,8,12))
    # Dienstjacke im Blau des Fahrdienstes, Schultern im Gelb der Bahn, Reflexstreifen
    ja = oben(H,T,1.90,-.075,.020,.30); lo = .006+.008*smooth(.2,1.6,arm_t(f)); P.append(garment(T, ja, .020, BL, .008, seed=52, loose=lo, hemcol=GE)); arm = np.where(f['isArm'] > .5,f['arm'],0)
    P.append(garment(T, mn(ja, y-(cy+.050), .52-arm), .0230, GE, .008, seed=52, loose=lo, hem=.005)); P.append(garment(T, mn(ja, .013-np.abs(y-(cy+.044)), .3-f['isArm']), .0250, RE, .008, seed=52, loose=lo, hem=.003)); P.append(garment(T, mn(ja, .013-np.abs(y-(hy+.045)), .3-f['isArm']), .0245, RE, .008, seed=52, loose=lo, hem=.003))
    for a0,a1,c in ((.50,.56,RE),(1.62,1.74,GE)): P.append(garment(T, aermelring(T,a0,a1), .026, c, .006, seed=52, loose=lo, hem=.003))
    # Namensschild, Funkgerät, Liniennummer auf der Brust
    xx = -.105; yy = cy-.005; P.append(box(V3([xx,yy,vorne(T,yy,xx)+.036]),(.075,.026,.008),'chest','#ffffff',rot(V3([0,1,0]),-.30),.2)); P.append(box(V3([xx,yy,vorne(T,yy,xx)+.041]),(.050,.006,.006),'chest',BL,rot(V3([0,1,0]),-.30),.2)); xx = .110; zz = vorne(T,yy,xx)+.046; P.append(box(V3([xx,yy,zz]),(.045,.075,.028),'chest','#14121c',rot(V3([0,1,0]),.30),.25)); P.append(tube([[xx,yy+.03,zz],[xx+.004,yy+.10,zz]],.005,'chest','#14121c',6)); P.append(ball([xx,yy+.012,zz+.016],(.007,.007,.004),'chest','#2fd07a',6,8))
    # Zielanzeige im Rücken: M13, damit jeder weiß, welche Linie einen gerade überfährt
    by = cy+.035; bz = hinten(T,by,.05); P.append(box(V3([0,by,bz-.040]),(.30,.118,.028),'chest','#14121c',bevel=.10)); Z = {'M':('10001','11011','10101','10001','10001'),'1':('010','110','010','010','111'),'3':('111','001','011','001','111')}; px = .0145; q = .108
    for ch in 'M13':
        for r_,row in enumerate(Z[ch]):
            for c_,v in enumerate(row):
                if v == '1': m = box(V3([q-c_*px,by+(2-r_)*px,bz-.056]),(px*.86,px*.86,.005),'chest','#ffab1a',bevel=.2); m.line[:] = 0; P.append(m)
        q -= (len(Z[ch][0])+1)*px
    # Diensthose mit gelber Biese, schwarze Schuhe, Wagenschlüssel am Bund
    P.append(hose(H,T,BL,1.92,.013,.009,.022,53)); Ns = norm(T.lap(T.normals(),4)); leg = leg_t(f); P.append(garment(T, mn(hy+.03-y, 1.84-leg, np.where(f['isLeg'] > .5,1,-1), .11-np.abs(Ns[:,2]), np.where(x > 0,1,-1)*Ns[:,0]-.3), .0155, GE, .009, seed=53, loose=.022*smooth(.25,1.3,leg), hem=0))
    s,sole = shoes(H,T,'#17152a','#0b0911',1.80,.028,.011,.011); P += s; hp = T.P[np.argmin(np.abs(y-hy)-x+9*(f['isArm'] > .05))]+V3([.040,-.05,.02]); P.append(ring(hp,.028,'hips','#d7dbe2',.004,rot(V3([0,1,0]),1.2))); P.append(box(hp+V3([.004,-.085,0]),(.010,.12,.030),'hips',GE,bevel=.3)); P.append(box(hp+V3([.006,-.16,0]),(.012,.05,.05),'hips','#c9ced8',bevel=.3))
    # Graue Haare, Walrossbart, Dienstmütze
    P.append(scalp(H,'#8f8a88',([-1.2,-.3,.3,.75,.95,1.6],[6.55,6.75,7.15,7.2,7.6,8.6]),.007)); schnauzer(H,P,['#9a9492','#b5afac','#86807e'],1.25,.066,.24,15)
    ca = headshape(H,[0,8.02,.26],[1.12,.52,1.36],'#1c2950',lambda p: p[:,1]-(7.98-.05*p[:,2]),lambda p: p*V3([1,1,1])+V3([0,0,0])+np.stack([0*p[:,0],.10*smooth(.0,1.5,p[:,2]),0*p[:,0]],1),nu=26,nv=40); P.append(ca.hem(.01)); ba = headshape(H,[0,7.86,.26],[1.00,.52,1.30],'#ffd200',lambda p: np.minimum(p[:,1]-(7.70-.05*p[:,2]),(8.03-.05*p[:,2])-p[:,1]),nu=30,nv=40); P.append(ba.hem(.006)); P.append(box(H.map([[0,7.92,1.60]])[0]+V3([0,.0,.004]),(.040,.030,.010),'head','#f7f7f2',bevel=.4))
    a = np.linspace(-1.05,1.05,17); rim = np.array([[[np.sin(t)*r*.90,7.64-.10*(r-1)*2.6+.08*np.sin(t)**2,.38+np.cos(t)*r*1.20] for r in (.94,1.06,1.18,1.28)] for t in a]); pp,F = grid(rim,close_v=False); br = Mesh(pp,F,one('head',len(pp)),'#14121c'); lo = br.copy(); lo.P[:,1] -= .05; lo.F = lo.F[:,::-1]; nr = 4; na = 17
    br = merge([br,lo]); k = na*nr; br.F = np.concatenate([br.F]+[np.array([[i*nr+3,(i+1)*nr+3,k+(i+1)*nr+3],[i*nr+3,k+(i+1)*nr+3,k+i*nr+3]]) for i in range(na-1)]); P.append(H.mapmesh(outward(br)))
    finish('tram',P,H,sole)

# ---------- Scooter-Boyz: drei Mann, ein Roller, null Abstand ----------
def boy(name, body, tone, jacke, akzent, haar='#17100f', kappe=None, kette=True, tasche=None, brille=False, details={}):
    H = Human(D, gender=1, prop=.65, details={'nose/nose-hump-incr':.45,'chin/chin-prominent-incr':.3,'expression/units/caucasian/eyebrows-left-down':.35,'expression/units/caucasian/eyebrows-right-down':.35,**details}, **body)
    T = koerper(H,(72,86,54,54)); f = T.f; J = H.J; x,y,z = T.P.T; N = T.normals(); neck = J['neck'][1]
    hide = lambda f,b: ((f['isArm'] > .5) & (f['arm'] < 1.75)) | ((f['isArm'] <= .5) & (b.P[:,1] < neck-.045) & (b.W[:,3:5].sum(1) < .5)) | (f['isLeg'] > .5)
    P = skin(H, tone, hide, cheek=.3, stubble=.25, age=.12) + eyes(H,'#3b2212') + brows(H,haar,.044,.02,1.0)
    # Trainingsanzug mit zwei Streifen
    P.append(garment(T, oben(H,T,.3,-.02,hals=-.035), .006, '#f7f7f2', .003, seed=61)); ja = oben(H,T,1.90,-.035,.018,.42); lo = .008+.012*smooth(.2,1.5,arm_t(f)); P.append(garment(T, ja, .014, jacke, .010, seed=62, loose=lo)); Ns = norm(T.lap(N,4))
    for dz in (-.20,.20): P.append(garment(T, mn(ja, .085-np.abs(Ns[:,2]-dz*1.0), np.where(f['isArm'] > .5,1,-1)*.1, 1.80-arm_t(f), np.where(np.sign(x)*Ns[:,0]+Ns[:,1] > .25,1,-1)), .0165, akzent, .010, seed=62, loose=lo, hem=0))
    P.append(garment(T, mn(y-(neck-.030), np.where(f['isArm'] > .4,-1,1), np.where(z > J['neck'][2]+.02,np.abs(x)-.026,1)), .020, akzent, 0, hem=.012)); P.append(garment(T, aermelring(T,1.80,1.93), .020, akzent, .003)); P.append(garment(T, mn(guertelband(T,J['hips'][1]-.025,.014)), .029, akzent, .003))
    leg = leg_t(f); ho = mn(J['hips'][1]+.045-y, 1.86-leg, np.where(f['isArm'] > .5,-1,1)); wl = .022*smooth(.2,1.0,leg)*(1-smooth(1.2,1.8,leg)); P.append(garment(T, ho, .012, jacke, .011, seed=63, loose=wl))
    for dz in (-.20,.20): P.append(garment(T, mn(ho, .085-np.abs(Ns[:,2]-dz), np.where(x > 0,1,-1)*Ns[:,0]-.2, leg-.14), .0145, akzent, .011, seed=63, loose=wl, hem=0))
    P.append(garment(T, beinring(T,1.72,1.97), .006, '#f7f7f2', .003)); s,sole = shoes(H,T,'#f7f7f2','#dfe3ee',1.90,.036,.013,.014,laces='#c9ced8'); P += s
    # Bauchtasche quer über die Brust, Goldkette
    if tasche:
        c0 = lambda xx: (J['chest'][1]+.03)+xx*.75; P.append(garment(T, mn(.011-np.abs(y-c0(x)), np.where(f['isArm'] > .55,-1,1)), .030, '#14121c', 0, hem=.005)); yy = c0(-.03); P.append(box(V3([-.03,yy,vorne(T,yy,-.03)+.055]),(.23,.115,.070),'chest',tasche,rot(V3([0,0,1]),.62),.28)); P.append(box(V3([-.03,yy+.01,vorne(T,yy,-.03)+.092]),(.16,.010,.008),'chest','#dfe3ee',rot(V3([0,0,1]),.62),.2))
    if kette:
        for i in range(21): a = (i/20-.5)*2; q = V3([a*.082,neck-.030-.060*(1-a*a),0]); q[2] = vorne(T,max(q[1],neck-.10),q[0],.02)+.014 if abs(a) < .8 else J['neck'][2]+.055*(1.1-abs(a))/.3; P.append(ball(q,(.0085,.0070,.0070),'chest','#ffcf3f',7,8))
    # Übergang auf null, oben Gel, Bart mit dem Lineal gezogen
    P.append(scalp(H,'#4a332a',([-1.2,-.3,.3,.7,.95,1.6],[7.15,7.20,7.45,7.35,7.75,8.4]),.002)); P.append(scalp(H,haar,([-1.2,-.6,.2,.8,1.05,1.3,1.6],[7.75,7.68,7.72,7.82,7.86,7.93,8.3]),.012))
    if kappe:
        dome = headshape(H,[0,7.92,.28],[1.00,.80,1.34],kappe,lambda p: p[:,1]-(7.86-.02*p[:,2]),nu=26,nv=36); P.append(dome.hem(.012,akzent)); a = np.linspace(-.8,.8,13); rim = np.array([[[np.sin(t)*r*.92,7.86-.05*(r-1)+.06*np.sin(t)**2,.30+np.cos(t)*r*1.28] for r in (.95,1.15,1.35,1.5)] for t in a]); pp,F = grid(rim,close_v=False); br = Mesh(pp,F,one('head',len(pp)),kappe); l2 = br.copy(); l2.P[:,1] -= .04; l2.F = l2.F[:,::-1]; k = 13*4; br = merge([br,l2]); br.F = np.concatenate([br.F]+[np.array([[i*4+3,(i+1)*4+3,k+(i+1)*4+3],[i*4+3,k+(i+1)*4+3,k+i*4+3]]) for i in range(12)]); P.append(H.mapmesh(outward(br)))
    else:
        for i in range(34):
            u = (i%9-4)/4; v = (i//9)/3; p = V3([u*.70,8.36-.22*u*u+.06*v,1.10-1.30*v]); P.append(lock(H,[p+V3([0,-.05,.16]),p+V3([.02,.20,.10]),p+V3([.05,.18,-.35])],.115,[haar,'#2a1d1a'][i%2],n=7,flat=.6))
    P.append(bart(H,haar,.018,([.45,.62,.80,1.1,1.30,1.48,1.7],[7.20,7.00,6.62,6.46,6.60,6.86,6.88])))
    if brille: P += glasses(H, lambda a: (.225*np.sign(np.cos(a))*abs(np.cos(a))**.5, .125*np.sign(np.sin(a))*abs(np.sin(a))**.6), '#ffcf3f', '#241d35', .016, .32, 7.28, 1.63)
    finish(name,P,H,sole)
def boyz(): boy('boyz', dict(age=.08,muscle=.72,weight=.42,height=1.79), '#c98f63', '#20243c', '#f7f7f2', tasche='#a5742f')
def boyz2(): boy('boyz2', dict(age=.05,muscle=.60,weight=.34,height=1.83), '#dba57c', '#c8232f', '#f7f7f2', haar='#241712', kappe='#f7f7f2', kette=False)
def boyz3(): boy('boyz3', dict(age=.10,muscle=.70,weight=.62,height=1.77), '#b57a50', '#6d7486', '#d8ff3a', brille=True, details={'cheek/x-cheek-volume-incr':.4})

# ---------- Kleine Schrift aus Klötzchen, für Schürze und Anzeigen ----------
PIX = {'S':('111','100','111','001','111'),'P':('110','101','110','100','100'),'Ä':('101','010','101','111','101'),'T':('111','010','010','010','010'),'I':('1','1','1','1','1')}
def schrift(P, wort, x0, y0, z, px, bone, color, dick=.004):
    x = x0
    for ch in wort:
        for r_,row in enumerate(PIX[ch]):
            for c_,v in enumerate(row):
                if v == '1': xx = x+c_*px; yy = y0+(2-r_)*px; m = box(V3([xx,yy,z(xx,yy)]),(px*.96,px*.96,dick),bone,color,bevel=.1); m.line[:] = 0; P.append(m)
        x += (len(PIX[ch][0])+1)*px

# ---------- Trash Ta(l)ker: stellt nachts ab, was tagsüber keiner haben will ----------
def trash():
    H = Human(D, gender=1, age=.36, muscle=.52, weight=.74, prop=.5, height=1.80, details={'nose/nose-scale-horiz-incr':.35,'nose/nose-point-up':.3,'head/head-round':.4,'cheek/x-cheek-volume-incr':.5,'eyes/x-eye-bag-incr':.7,'ears/x-ear-scale-incr':.35,'expression/units/caucasian/eyebrows-left-up':.6,'expression/units/caucasian/mouth-corner-puller':.6})
    T = koerper(H,(70,84,52,54)); f = T.f; J = H.J; x,y,z = T.P.T; neck = J['neck'][1]; cy = J['chest'][1]; hy = J['hips'][1]; sy = J['spine'][1]
    hide = lambda f,b: ((f['isArm'] > .5) & (f['arm'] < 1.70)) | ((f['isArm'] <= .5) & (b.P[:,1] < cy+.02) & (b.W[:,3:5].sum(1) < .5)) | (f['isLeg'] > .5)
    P = skin(H, '#e2a487', hide, cheek=.7, stubble=.6, age=.45) + eyes(H,'#5b7f4a') + brows(H,'#4a3020',.044,.0,1.5)
    # Feinripp, darüber der karierte Bademantel mit Schalkragen und Kordel
    P.append(garment(T, oben(H,T,.10,-.02,hals=-.075), .007, '#f4efe2', .004, seed=71)); off = .040+.42*np.maximum(0,y-(sy+.02)); vo = (z > J['chest'][2]-.01) & (f['isArm'] < .45); kante = np.where(vo, np.abs(x)-off, 1)
    ja = mn(oben(H,T,1.80,-.10), kante); lo = .010+.022*smooth(.1,1.6,arm_t(f)); P.append(garment(T, ja, .017, '#6f8f3c', .012, pat=1, seed=72, loose=lo, hemcol='#4f6a28')); P.append(garment(T, aermelring(T,1.66,1.84), .040, '#efe3c4', .005, seed=72, hem=.012))
    P.append(garment(T, mn(ja, np.where(vo, .040-(np.abs(x)-off), -1), y-(sy-.06)), .0265, '#efe3c4', .006, seed=72, loose=lo, hem=.012)); P.append(garment(T, mn(y-(neck-.035), np.where(f['isArm'] > .4,-1,1), np.where(z > J['neck'][2]+.02,np.abs(x)-.045,1)), .030, '#efe3c4', 0, hem=.016))
    P.append(garment(T, guertelband(T,sy-.035,.019), .040, '#c9472f', .003, hem=.010)); k = V3([.02,sy-.035,vorne(T,sy-.035)+.062]); P.append(ball(k,(.032,.026,.020),'spine','#c9472f',10,12))
    for dx,l in ((-.012,.21),(.035,.27)): P.append(tube(bez(k,k+V3([dx,-.08,.03]),k+V3([dx*2.4,-l,.010]),n=7),.010,'hips','#c9472f',7)); P.append(ball(k+V3([dx*2.4,-l-.012,.010]),(.016,.022,.016),'hips','#efe3c4',8,10))
    # Gestreifte Schlafanzughose, Tennissocken, Badelatschen
    P.append(hose(H,T,'#a9c8ea',1.72,.012,.011,.030,73))
    for a in np.arange(.10,1.68,.16): P.append(garment(T, beinring(T,a,a+.055), .0145, '#3f63b5', .011, seed=73, loose=.030*smooth(.25,1.3,leg_t(f)), hem=0))
    P.append(garment(T, beinring(T,1.60,1.99), .010, '#fbf7ec', .005, pat=4)); P.append(garment(T, beinring(T,1.68,1.72), .014, '#c9472f', .002, hem=.003)); s,sole = shoes(H,T,'#fbf7ec','#2447a8',1.96,.034,.010,.020); P += s
    for S in 'LR': zz = lerp(J['foot'+S][2],J['toe'+S][2],.72); q = T.P[(T.W[:,[BI['foot'+S],BI['toe'+S]]].sum(1) > .5)&(np.abs(T.P[:,2]-zz) < .016)]; cx = (q[:,0].min()+q[:,0].max())/2; rx = (q[:,0].max()-q[:,0].min())/2+.022; ry = q[:,1].max()+.024; a = np.linspace(-.1,np.pi+.1,14); P.append(tube(np.stack([cx+np.cos(a)*rx,np.maximum(-.02,np.sin(a)*ry),np.full(14,zz)],1),.034,'foot'+S,'#2447a8',8,.32))
    P.append(gloves(H,'#ff8a1f',push=.006))
    # Wollmütze mit Stirnlampe: gesehen werden will er nicht, sehen schon
    P.append(scalp(H,'#4a3020',([-1.2,-.3,.3,.75,.95,1.6],[6.6,6.8,7.15,7.2,7.6,8.6]),.008)); m = headshape(H,[0,7.98,.26],[.98,.88,1.32],'#2c2f45',lambda p: p[:,1]-(7.74-.10*p[:,2]),nu=22,nv=36); m.pat[:] = 4; P.append(m); r_ = headshape(H,[0,7.86,.26],[1.04,.50,1.37],'#23253a',lambda p: np.minimum(p[:,1]-(7.68-.10*p[:,2]),(7.98-.10*p[:,2])-p[:,1]),nu=30,nv=36); r_.hem(.01); r_.pat[:] = 4; P.append(r_)
    g_ = headshape(H,[0,7.98,.26],[1.055,.62,1.40],'#e8452f',lambda p: np.minimum(p[:,1]-(7.96-.02*p[:,2]),(8.12-.02*p[:,2])-p[:,1]),nu=34,nv=36); g_.hem(.006); P.append(g_); c = H.map([[0,8.03,1.72]])[0]; P.append(box(c,(.058,.044,.030),'head','#17151f',bevel=.25)); P.append(ball(c+V3([0,0,.017]),(.020,.019,.010),'head','#fff3a0',10,14)); P.append(ring(c+V3([0,0,.018]),.021,'head','#d7dbe2',.004))
    # Die Matratze trägt er auf dem Rücken, sie hängt als Anbau in js/ring/kiez.js; hier nur die Gurte
    P.append(garment(T, mn(.017-np.abs(np.abs(x)-.120), y-(cy-.12), np.where(f['isArm'] > .6,-1,1)), .044, '#e8452f', 0, hem=.008)); finish('trash',P,H,sole)

# ---------- Pfandgräfin Uschi: Fernkämpferin im Aktivrollstuhl, seit gestern wach. Der Rollstuhl ist ein eigenes Teil (kiez.js), damit sich die Räder drehen ----------
def fleck(T, c, r, push, color, seed=0, arm=False, **k):
    """Fleck oder Flicken: unregelmäßiger Kreis um den Punkt c auf der Kleidung"""
    d = np.linalg.norm(T.P-c,axis=1); return garment(T, mn(r*(1+.30*noise(T.P*38+seed))-d, np.where((T.f['isArm'] > .5) == arm,1,-1)), push, color, 0, hem=0, **k)
def uschi():
    H = Human(D, gender=0, age=.70, muscle=.58, weight=.66, prop=.5, height=1.68, details={'cheek/x-cheek-bones-incr':.4,'chin/chin-prominent-incr':.3,'nose/nose-point-up':.2,'mouth/mouth-scale-horiz-incr':.3,'cheek/x-cheek-volume-incr':.3,'eyes/x-eye-bag-incr':.9,'expression/units/caucasian/eyebrows-left-up':.7,'expression/units/caucasian/mouth-corner-puller':.45})
    T = koerper(H,(66,80,50,50)); f = T.f; J = H.J; x,y,z = T.P.T; neck = J['neck'][1]; cy = J['chest'][1]; hy = J['hips'][1]; sy = J['spine'][1]
    hide = lambda f,b: ((f['isArm'] > .5) & (f['arm'] < 1.35)) | ((f['isArm'] <= .5) & (b.P[:,1] < neck-.045) & (b.W[:,3:5].sum(1) < .5)) | (f['isLeg'] > .5)
    P = skin(H, '#d99b80', hide, lips='#b8485a', cheek=1.0, age=1.0) + eyes(H,'#3f8f86') + brows(H,'#6a3a22',.042,-.01,2.4)
    # Ausgeleiertes Ringelshirt, ausgeblichene Jeansjacke mit Flicken und ungleich hochgekrempelten Ärmeln
    sh = oben(H,T,.5,-.05,hals=-.055); P.append(garment(T, sh, .007, '#e6dcc2', .009, seed=81))
    for i in range(12): yy = hy-.01+i*.042; P.append(garment(T, mn(sh, .010-np.abs(y-yy), .35-f['isArm']), .0088, '#b8604a', .009, seed=81, hem=0))
    bis = np.where(x > 0,1.18,1.40); ja = mn(oben(H,T,1.6,-.05,.085,.24), bis-arm_t(f)); lo = .012+.018*smooth(.1,1.3,arm_t(f)); P.append(garment(T, ja, .015, '#5f7ba6', .019, seed=82, loose=lo, ink=1.5, hemcol='#93a6bf')); P.append(garment(T, mn(arm_t(f)-(bis-.13), bis+.03-arm_t(f), np.where(f['isArm'] > .5,1,-1)), .040, '#8ea3c2', .010, seed=82, hem=.010)); P.append(garment(T, mn(y-(neck-.032), np.where(f['isArm'] > .4,-1,1), np.where(z > J['neck'][2]+.02,np.abs(x)-.050,1)), .030, '#5f7ba6', .006, hem=.014, hemcol='#93a6bf'))
    for sx,t,col in ((1,.86,'#c4803a'),(-1,.55,'#8a4a63')): m = np.where((f['isArm'] > .5)&(np.sign(x) == sx), np.abs(f['arm']-t)+np.maximum(0,z-J['chest'][2])*6, 9); P.append(fleck(T,T.P[m.argmin()],.050,.034,col,3,True,pat=1))
    # Schürze: ein Träger ist ab, dafür Kaffee, Ketchup und Senf drauf
    sc = mn(.155-.35*np.maximum(0,y-cy+.02)-np.abs(x-.012), (cy+.075+.22*x)-y, np.where(z > J['chest'][2]-.02,1,-1), np.where(f['isArm'] > .4,-1,1), np.where(f['isLeg'] > .5,np.minimum(.70-f['leg'],(z-J['thighL'][2]-.01)*6),1)); P.append(garment(T, sc, .030, '#dcae48', .010, seed=83, hem=.012, hemcol='#a8503a')); P.append(garment(T, guertelband(T,sy-.03,.012), .036, '#a8503a', .004, hem=.006))
    P.append(garment(T, mn(.012-np.abs(x-.095-.02*(y > cy+.12)), y-(cy+.06), np.where((f['isArm'] > .5)|((z < J['chest'][2]-.02)&(y < neck-.07)),-1,1)), .032, '#dcae48', 0, hem=.006)); px = .0135; schrift(P,'SPÄTI',-8.0*px,cy-.035,lambda a,b: vorne(T,b,a,.022)+.036,px,'chest','#1d1433')
    for u,v,r,col in ((-.085,sy+.045,.034,'#7a4a28'),(-.050,sy+.018,.020,'#7a4a28'),(.070,sy+.055,.024,'#a5321f'),(.095,hy+.055,.030,'#7a4a28'),(.020,hy+.030,.022,'#e8d27a'),(-.090,hy+.020,.026,'#a5321f')): P.append(fleck(T,V3([u,v,vorne(T,v,u)]),r,.0335,col,u*90))
    # Bauchtasche fürs Wechselgeld
    a = T.P[np.argmin(np.abs(y-hy-.03)-x+9*(f['isArm'] > .05))]; c = a+V3([.030,.0,.04]); P.append(box(c,(.06,.10,.15),'hips','#3a3448',bevel=.25)); P.append(box(c+V3([.031,.02,0]),(.006,.008,.11),'hips','#d9b25a',bevel=.2)); P.append(ball(c+V3([.036,.02,.055]),(.008,.008,.008),'hips','#d9b25a',8,8))
    # Beutelige Jogginghose mit Knieflicken, zwei verschiedene Schuhe, fingerlose Strickhandschuhe
    P.append(hose(H,T,'#5a5568',1.86,.014,.020,.034,84)); m = np.where((f['isLeg'] > .5)&(x > 0), np.abs(f['leg']-1.0)-z*3, 9); P.append(fleck(T,T.P[m.argmin()],.060,.058,'#c4803a',7,pat=1)); P.append(garment(T, beinring(T,1.70,1.97), .008, '#d8ff8a', .004, pat=4)); s,sole = shoes(H,T,'#a83a2c','#d8cdb4',1.88,.030,.012,.013,laces='#e6dcc2')
    for q in s:
        l = q.P[:,0] < 0; dunkel = q.C.mean() < .35; q.C[l] = hexc('#2f7f6a') if dunkel else q.C[l]
    P += s; g = gloves(H,'#7d6a86',push=.007); fing = np.minimum(np.linalg.norm(g.P-J['handL'],axis=1),np.linalg.norm(g.P-J['handR'],axis=1)); g.pat[:] = 4; P.append(g.clip(.088-fing).hem(.006,'#c4803a'))
    # Kupferlocken mit grauem Ansatz, zerrauft, oben ein halb aufgelöster Dutt mit Stift. Brille mit Klebeband, nur noch ein Ohrring
    P.append(scalp(H,'#a39488',([-1.2,-.3,.3,.7,.95,1.3,1.6],[6.6,6.75,7.10,7.15,7.62,7.9,8.15]),.014)); r2 = np.random.default_rng(5)
    for i in range(120):
        u = (i+.5)/120; th = np.arccos(1-1.55*u); ph = i*2.39996+r2.uniform(-.25,.25); w = 1+r2.uniform(-.06,.20); q = V3([np.sin(th)*np.sin(ph)*1.02*w,7.72+np.cos(th)*.98*w,.14+np.sin(th)*np.cos(ph)*1.22*w])
        if q[2] > .95 and q[1] < 8.02: continue
        if q[1] < 7.6 and q[2] > .55: continue
        P.append(H.mapmesh(ball(q,V3([.20,.17,.20])*r2.uniform(.65,1.35),'head','#a39488' if q[1] > 8.35 and i%3 else ['#c4602f','#a8472a','#cf7a48','#8f3f26'][i%4],6,8)))
    for i in range(46):
        th = r2.uniform(.25,1.75); ph = r2.uniform(0,6.283); d = V3([np.sin(th)*np.sin(ph),np.cos(th)*.95,np.sin(th)*np.cos(ph)]); o = V3([0,7.72,.14])
        if d[2] > .35 and d[1] < .45: continue
        v = V3([r2.uniform(-.25,.25),r2.uniform(-.30,.20),r2.uniform(-.2,.2)]); P.append(lock(H,[o+d*V3([.95,.95,1.15]),o+d*V3([1.28,1.25,1.42])+v*.4,o+d*V3([1.42,1.36,1.55])+v*1.5],.060,['#c4602f','#a39488','#cf7a48'][i%3],n=6,seg=5))
    for i in range(22): th = np.arccos(1-2*(i+.5)/22); ph = i*2.39996; P.append(H.mapmesh(ball(V3([.16+.33*np.sin(th)*np.sin(ph),8.92+.27*np.cos(th),-.12+.33*np.sin(th)*np.cos(ph)]),V3([.17,.15,.17])*r2.uniform(.8,1.2),'head',['#c4602f','#a8472a','#cf7a48'][i%3],6,8)))
    P.append(tube(H.map([[-.52,9.02,-.10],[.86,8.82,-.05]],20),.0065,'head','#e8c34a',6)); P += [lock(H,[V3([a_,8.02,1.24]),V3([a_*1.3+.05,7.86,1.52]),V3([a_*1.5+b_,7.50,1.56])],.040,'#c4602f',n=7,seg=5) for a_,b_ in ((.22,.10),(-.34,-.12),(-.12,.02))]
    P += glasses(H, lambda a: (.235*np.sign(np.cos(a))*abs(np.cos(a))**.75, .175*np.sign(np.sin(a))*abs(np.sin(a))**.8), '#12b0a6', None, .026, .325, 7.27, 1.63); P.append(H.mapmesh(ball([0,7.34,1.70],[.085,.065,.060],'head','#f4efe2',8,10)))
    e = H.map([[.86,6.86,.42]])[0]; P.append(ring(e+V3([.004,-.030,0]),.026,'head','#ffcf3f',.0045,rot(V3([0,1,0]),np.pi/2*.8)))
    finish('uschi',P,H,sole)

# ---------- Almanci-Kaan vom Kotti: gepflegt bis in die Bartkante, Lederjacke, Block für Falschparker in der Brusttasche ----------
def kaan():
    H = Human(D, gender=1, age=.22, muscle=.68, weight=.50, prop=.62, height=1.82, details={'nose/nose-hump-incr':.35,'chin/chin-prominent-incr':.35,'head/head-square':.2,'expression/units/caucasian/eyebrows-left-up':.45,'expression/units/caucasian/mouth-corner-puller':.6})
    T = koerper(H,(66,80,50,50)); f = T.f; J = H.J; x,y,z = T.P.T; neck = J['neck'][1]; cy = J['chest'][1]; hy = J['hips'][1]; sy = J['spine'][1]
    hide = lambda f,b: ((f['isArm'] > .5) & (f['arm'] < 1.70)) | ((f['isArm'] <= .5) & (b.P[:,1] < neck-.045) & (b.W[:,3:5].sum(1) < .5)) | (f['isLeg'] > .5)
    P = skin(H, '#cf9a72', hide, cheek=.35, stubble=.2, age=.22) + eyes(H,'#4a2f1a') + brows(H,'#1c1310',.046,.02,1.1)
    # Weißes Shirt, bordeauxrote Lederjacke mit Kragen, Reißverschluss und Bund
    P.append(garment(T, oben(H,T,.4,.035,hals=-.045), .007, '#fbf7ec', .005, seed=91)); ja = oben(H,T,1.84,-.005,.062,.20); lo = .009+.012*smooth(.1,1.5,arm_t(f)); P.append(garment(T, ja, .017, '#8e2a52', .013, seed=92, loose=lo, ink=1.5, hemcol='#5e1a36'))
    vo = (z > J['chest'][2]-.01) & (f['isArm'] < .45); off = .062+.20*np.maximum(0,y-cy); P.append(garment(T, mn(ja, np.where(vo,.011-(np.abs(x)-off),-1)), .0225, '#d8d2e6', .013, seed=92, loose=lo, hem=0)); P.append(garment(T, mn(ja, np.where(vo,.075-(np.abs(x)-off),-1), y-(cy+.035), (neck-.03)-y), .030, '#a8386a', .010, seed=92, loose=lo, hem=.010, hemcol='#5e1a36'))
    P.append(garment(T, mn(y-(neck-.040), np.where(f['isArm'] > .4,-1,1), np.where(z > J['neck'][2]+.02,np.abs(x)-.050,1)), .034, '#a8386a', 0, hem=.014, hemcol='#5e1a36')); P.append(garment(T, mn(guertelband(T,hy+.018,.024), np.where(vo,np.abs(x)-.066,1)), .036, '#5e1a36', .004)); P.append(garment(T, aermelring(T,1.72,1.88), .032, '#5e1a36', .004))
    for sx in (1,-1): P.append(garment(T, mn(.007-np.abs(y-(sy+.02)-.55*(np.abs(x)-.13)), np.where(vo&(np.sign(x) == sx),1,-1), np.abs(x)-.090, .165-np.abs(x)), .042, '#d8d2e6', 0, hem=0))
    # Block und Stift: Falschparker werden notiert
    yy = cy+.005; c = V3([.118,yy,vorne(T,yy,.118)+.050]); P.append(box(c,(.062,.082,.012),'chest','#fff6e0',bevel=.1)); P.append(box(c+V3([0,.036,.004]),(.064,.012,.014),'chest','#2f56c8',bevel=.1)); P.append(box(c+V3([.026,.030,.009]),(.009,.085,.009),'chest','#ffc02e',rot(V3([0,0,1]),-.12),.2))
    # Feine Kette
    for i in range(21): a = (i/20-.5)*2; q = V3([a*.074,neck-.040-.040*(1-a*a),0]); q[2] = vorne(T,max(q[1],neck-.10),q[0],.02)+.013 if abs(a) < .8 else J['neck'][2]+.055*(1.1-abs(a))/.3; P.append(ball(q,(.0062,.0055,.0055),'chest','#ffcf3f',6,8))
    # Dunkle Jeans mit Umschlag, Gürtel, Schlüsselbund, weiße Turnschuhe ohne einen Kratzer
    P.append(hose(H,T,'#26304f',1.80,.012,.010,.014,93)); P.append(garment(T, beinring(T,1.68,1.80), .030, '#6d83b5', .004, seed=93, hem=.008)); P.append(garment(T, beinring(T,1.70,1.97), .006, '#f7f7f2', .003)); s,sole = shoes(H,T,'#ffffff','#f3efe4',1.88,.036,.013,.014,laces='#dfe3ee'); P += s
    hp = T.P[np.argmin(np.abs(y-hy+.01)-x+9*(f['isArm'] > .05))]+V3([.028,-.02,.03]); P.append(ring(hp,.026,'hips','#d7dbe2',.004,rot(V3([0,1,0]),1.2)))
    for i in range(4): a = -.6+i*.4; P.append(box(hp+V3([.006*(i%2),-.045-.010*(i%2),.022*np.sin(a)*2]),(.006,.046,.016),'hips',['#d9b44a','#c9ced8'][i%2],rot(V3([1,0,0]),a*.5)))
    # Übergang auf null, Tolle nach hinten, Vollbart mit dem Lineal, Sonnenbrille ins Haar geschoben
    P.append(scalp(H,'#4a332a',([-1.2,-.3,.3,.7,.95,1.6],[7.05,7.10,7.38,7.32,7.74,8.4]),.003)); P.append(scalp(H,'#1c1310',([-1.2,-.6,.2,.8,1.05,1.3,1.6],[7.72,7.66,7.70,7.80,7.86,7.93,8.3]),.014))
    for i in range(45): u = (i%9-4)/4; v = (i//9)/4; p = V3([u*.72,8.34-.24*u*u+.10*v,1.16-1.35*v]); P.append(lock(H,[p+V3([0,-.05,.14]),p+V3([.01,.27-.06*v,.02]),p+V3([.02,.20,-.46])],.125,['#1c1310','#33231c','#271a15'][i%3],n=7,flat=.6))
    P.append(bart(H,'#1c1310',.050,([.45,.62,.80,1.1,1.30,1.48,1.7],[7.30,7.08,6.74,6.58,6.68,6.90,6.90]))); schnauzer(H,P,['#1c1310','#2b1e18'],.8,.036,.07,11)
    P += glasses(H, lambda a: (.225*np.sign(np.cos(a))*abs(np.cos(a))**.6, .150*np.sign(np.sin(a))*abs(np.sin(a))**.7), '#ffcf3f', '#241d35', .018, .32, 8.36, 1.52)
    finish('kaan',P,H,sole)

# ---------- Publikum: acht Menschen, je rund 6000 Dreiecke, Kleidung einfärbbar (Slot 10 oben, 11 unten, 12 Haar) ----------
def zuschauer(name, body, tone, top='hoodie', legs='jeans', hair='short', hat=None, beard=False, glass=False, brow='#4a2f20', lips=None, age=.3, details={}):
    H = Human(D, **body, details=details); H.fingers({'L':(58,70,45,42),'R':(58,70,45,42)}); H.skeleton(); J = H.J; T = H.part('helper-tights'); f = T.f = H.fields(T); x,y,z = T.P.T; neck = J['neck'][1]; at = arm_t(f); leg = leg_t(f); P = []
    sl = {'tee':.75,'hoodie':1.93,'jacke':1.93,'mantel':1.93,'weste':.75}[top]; skirt = legs == 'rock'
    hide = lambda f,b: ((f['isArm'] > .5)&(f['arm'] < sl-.12)) | ((f['isArm'] <= .5)&(b.P[:,1] < neck-.03)&(b.W[:,3:5].sum(1) < .5)) | (f['isLeg'] > .5)
    sk = skin(H, tone, hide, lips=lips, cheek=.5, age=age, stubble=.4 if beard == 'stoppel' else 0); 
    for q in sk: q.pat[:] = 15
    P += sk
    e = eyes(H,'#4a3a2c')[:3:2]+eyes(H,'#4a3a2c')[1:4:2]; P += [m for m in e]; P += brows(H,brow,.036,.0,1.2)[::2]
    d = {'tee':.018,'hoodie':.024,'jacke':.026,'mantel':.026,'weste':.018}[top]; low = {'tee':-.06,'hoodie':-.03,'jacke':-.08,'mantel':-.02,'weste':-.05}[top]
    P.append(garment(T, mn(sl-at, y-(J['hips'][1]+low), np.where((f['isLeg'] > .5)&(f['leg'] > .16),-1,1), (neck+.012)-y+np.where(f['isArm'] > .4,1,0)), d, '#ffffff', .010, pat=10, seed=len(name)*3, hem=.014))
    if top in ('hoodie','jacke'):
        P.append(garment(T, mn(y-(neck-.055), np.where(f['isArm'] > .3,-1,1)), .038, '#e4e4e4', .006, pat=10, hem=.02))
        P.append(garment(T, mn(.006-np.abs(x), z, y-J['hips'][1], neck-.05-y), d+.004, '#3a3548', 0, hem=0))
    if top == 'weste': P.append(garment(T, mn(.30-f['isArm'], y-(J['hips'][1]-.02), neck-.02-y-.8*np.maximum(0,.09-np.abs(x))*(z > 0), np.where(f['isLeg'] > .5,-1,1)), .030, '#ffffff', .004, pat=13)); P.append(garment(T, mn(.30-f['isArm'], .022-np.abs(y-J['chest'][1]+.02), np.where(f['isLeg'] > .5,-1,1)), .026, '#fff3c4', 0, hem=0))
    if top == 'mantel' or skirt:
        S = H.part('helper-skirt'); hy = J['shinL'][1]+(.02 if skirt else -.05); S.P[:,[0,2]] *= 1.05; S.push(.012 if skirt else .024); S.K = np.clip((S.cavity(2)-.05)*4,0,.5); S.C[:] = 1; S.pat[:] = 11 if skirt else 10; S.clip(mn(S.P[:,1]-hy, J['hips'][1]+low+.04-S.P[:,1]) if skirt else S.P[:,1]-hy); S.hem(.015); P.append(S)
    P.append(garment(T, mn(np.minimum(J['spine'][1],J['hips'][1]+low+.05)-y, 1.92-leg, np.where(f['isArm'] > .5,-1,1)), .012 if legs == 'jeans' else .004, '#ffffff', .009, pat=11, seed=5, loose=.012*smooth(.6,1.7,leg)))
    s,sole = shoes(H,T,'#2a2436' if age > .5 else '#f3ece0','#efe6d6' if age <= .5 else '#17131f',1.76,.025,.011,.010); P += s
    if hair in ('short','perm','afro','bun','long'):
        line = ([-1.2,-.3,.3,.7,.95,1.3,1.6],[6.6,6.75,7.15,7.15,7.62,7.9,8.15]); sc = scalp(H,'#ffffff',line,.012); sc.pat[:] = 12; P.append(sc)
    if hair == 'long':
        h = H.part('helper-hair','#ffffff'); h.pat[:] = 12; h.push(.003); h.K = np.clip((h.cavity(2)-.03)*5,0,.7); h.clip(mn(h.P[:,1]-(neck-.10), np.where(np.abs(h.B[:,0]*10) < .52+.1*(8-h.B[:,1]*10), np.where(h.B[:,2] > .10,-1,1), 1), )); P.append(h)
    if hair in ('perm','afro'):
        R = (1.10,.86,1.18) if hair == 'perm' else (1.34,1.12,1.36); b = ball([0,7.95 if hair == 'perm' else 8.05,.12],R,'head','#ffffff',20,28); b.P *= (1+.075*noise(b.P*(3.4 if hair == 'perm' else 5)))[:,None]*0+1; b.P += (b.P-V3([0,8,.1]))*(.09*noise(b.P*4.2))[:,None]; b.clip(mn(np.where(b.P[:,2] > .9,b.P[:,1]-7.72,b.P[:,1]-6.95), 9.9-b.P[:,1])); b.pat[:] = 12; m = H.mapmesh(b); m.K = np.clip((m.cavity(2)-.0)*4,0,.5); P.append(m)
    if hair == 'bun': b = H.mapmesh(ball([0,8.55,-.35],[.52,.46,.52],'head','#ffffff',12,16)); b.pat[:] = 12; P.append(b)
    if hat == 'beanie': m = headshape(H,[0,7.82,.28],[.98,1.02,1.34],'#ffffff',lambda p: p[:,1]-(7.62-.12*(.3-p[:,2])*-.3),nu=20,nv=28); m.pat[:] = 13; P.append(m); r_ = headshape(H,[0,7.72,.28],[1.04,.42,1.40],'#c4c4c4',lambda p: np.minimum(p[:,1]-7.55,7.86-p[:,1]),nu=26,nv=28); r_.hem(.01); r_.pat[:] = 13; P.append(r_)
    if hat == 'cap':
        for m in (headshape(H,[0,7.80,.28],[.99,.80,1.34],'#ffffff',lambda p: p[:,1]-7.68,nu=20,nv=28), headshape(H,[0,7.70,-.95],[.62,.07,.85],'#c8c8c8',nu=10,nv=16)): m.pat[:] = 13; P.append(m)
    if hat == 'hut':
        for m in (headshape(H,[0,7.95,.28],[.99,.95,1.34],'#ffffff',lambda p: p[:,1]-7.75,nu=20,nv=28), headshape(H,[0,7.78,.28],[1.45,.09,1.85],'#ffffff',nu=10,nv=28)): m.pat[:] = 13; P.append(m)
        P.append(headshape(H,[0,7.88,.28],[1.02,.16,1.38],'#2a2436',nu=10,nv=28))
    if beard is True:
        b = H.part('body','#ffffff'); B = b.B*10; X = np.abs(B[:,0]); bl = np.interp(B[:,2],[.45,.75,1.1,1.35,1.5,1.7],[7.15,7.05,6.86,6.80,6.84,6.86]); lp = (X/.25)**2+((B[:,1]-6.625)/.092)**2-1; ff = mn(bl-B[:,1], B[:,1]-6.12, B[:,2]-.5, lp*.12, .75-X); ff = np.where((B[:,2] < 1.35)&(X < .3)&(B[:,1] > 6.45),-.1,ff); b.push(np.clip(ff,0,.14)*.10); q = ((B[:,1] > 5.9)&(B[:,2] > .3))[b.F].all(1); F0 = b.F[q]; u = np.unique(F0); b.F = F0; b.compact(); b.clip(ff[u]); b.pat[:] = 12; P.append(b)
    if glass: P += glasses(H, lambda a: (.21*np.cos(a),.165*np.sin(a)), '#2a2040', None, .024, .325, 7.26, 1.60)
    m = merge(P); face = (m.P[:,1] > J['head'][1]-.05); hand = m.W[:,[BI['handL'],BI['handR']]].sum(1) > .5; m = cluster(m, np.where(face,.0105,np.where(hand,.017,.034))); m.pat = np.round(m.pat); export(f'models/{name}.bin', m, H, {'sole': sole})
CROWD = {
 'z1': lambda: zuschauer('z1', dict(gender=1,age=.12,muscle=.5,weight=.45,height=1.82), '#dba588', 'hoodie', hat='beanie', hair=None, beard=True, brow='#5a3a22'),
 'z2': lambda: zuschauer('z2', dict(gender=0,age=.1,muscle=.45,weight=.42,height=1.69), '#e8b89c', 'jacke', hair='long', lips='#b8364e'),
 'z3': lambda: zuschauer('z3', dict(gender=1,age=.8,muscle=.4,weight=.62,height=1.75), '#d9a184', 'mantel', hair='short', hat='hut', brow='#b5aca6', age=.95, glass=True),
 'z4': lambda: zuschauer('z4', dict(gender=0,age=.25,muscle=.5,weight=.55,african=.1,height=1.72), '#c98f6c', 'tee', hair='bun', glass=True, brow='#2a1a14', lips='#a83248'),
 'z5': lambda: zuschauer('z5', dict(gender=1,age=.1,muscle=.62,weight=.42,african=.8,height=1.84), '#7a4a32', 'tee', hat='cap', hair='short', brow='#17100c', beard='stoppel'),
 'z6': lambda: zuschauer('z6', dict(gender=0,age=.85,muscle=.4,weight=.68,height=1.63), '#e6b79e', 'jacke', legs='rock', hair='perm', brow='#a59a92', lips='#c23a4c', age=1, glass=True),
 'z7': lambda: zuschauer('z7', dict(gender=1,age=.4,muscle=.6,weight=.80,height=1.80), '#c8906e', 'weste', hair='short', beard=True, brow='#2f1d14', age=.6),
 'z8': lambda: zuschauer('z8', dict(gender=0,age=.12,muscle=.5,weight=.48,african=.95,height=1.71), '#6b3e2a', 'hoodie', hair='afro', brow='#140d0a', lips='#8a2a48'),
 'z9': lambda: zuschauer('z9', dict(gender=0,age=.45,muscle=.5,weight=.66,height=1.67), '#dfae92', 'weste', hair='long', glass=True, brow='#4a2f20', lips='#b0405a', age=.6),
 'z10': lambda: zuschauer('z10', dict(gender=1,age=.15,muscle=.42,weight=.30,african=.25,height=1.77), '#dcae88', 'jacke', hat='cap', hair='short', glass=True, brow='#17100c'),
 'z11': lambda: zuschauer('z11', dict(gender=1,age=.5,muscle=.5,weight=.86,height=1.87), '#e0ab90', 'mantel', hat='beanie', hair=None, beard=True, glass=True, brow='#7a5a40', age=.7),
 'z12': lambda: zuschauer('z12', dict(gender=0,age=.2,muscle=.6,weight=.36,african=.4,height=1.78), '#a5714f', 'tee', hat='beanie', hair='long', brow='#1a100c', lips='#9a3048')}
todo = sys.argv[2:] or ['hotte','kalle','nico','jule','generic','tram','boyz','boyz2','boyz3','trash','uschi','kaan',*CROWD]
for n in todo: (CROWD.get(n) or globals()[n])()
