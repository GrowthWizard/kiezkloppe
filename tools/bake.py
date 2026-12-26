"""Backt die vier Figuren: python3 tools/bake.py <Pfad zu makehuman/data> [Name ...]"""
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

# ---------- Raya: Kickerin ----------
def raya():
    H = Human(D, gender=0, age=.06, muscle=.70, weight=.34, african=.9, prop=.8, height=1.77, details={'cheek/x-cheek-bones-incr':.55,'head/head-diamond':.3,'mouth/mouth-scale-horiz-incr':.15,'eyes/x-eye-corner2-up':.35,'chin/chin-triangle':.3,'neck/neck-scale-vert-incr':.35,'expression/units/caucasian/mouth-corner-puller':.25})
    H.fingers({'L':(62,75,48,45),'R':(62,75,48,45)}); H.skeleton(); J = H.J; T = cloth_base(H); f = T.f; x,y,z = T.P.T; N = T.normals(); neck = J['neck'][1]
    hide = lambda f,b: (f['isArm'] < .30) & (b.P[:,1] < neck-.075) | (f['isLeg'] > .5)
    P = skin(H, '#8a5136', hide, lips='#8f2c4c', cheek=.25, age=.05) + eyes(H,'#5a3418') + brows(H,'#1c1016',.026,-.02)
    # Ärmelloses Oberteil und Funktionshemd
    top = mn(.42-f['isArm'], (neck-.030)+1.5*np.maximum(0,np.abs(x)-.050)-y, y-(J['hips'][1]-.02), np.where(f['isLeg'] > .5,-1,1)); P.append(garment(T, top, .005, '#231d33', .003, seed=3))
    yo = garment(T, mn(top, .012-np.abs(y-(J['chest'][1]+.10)), np.where(f['isArm'] > .3,-1,1)), .009, '#d8ff3a', 0, hem=.005); P.append(yo)
    # Gurte
    for sx in (1,-1): P.append(garment(T, mn(.011-np.abs(x*sx-(.02+(y-J['chest'][1]+.02)*.42)), y-(J['chest'][1]-.03), top), .010, '#ff4f9a', 0, hem=.005))
    P.append(garment(T, mn(.015-np.abs(y-(J['chest'][1]-.03)), np.where(f['isArm'] > .3,-1,1)), .011, '#ff4f9a', 0, hem=.005)); cz = T.P[(np.abs(x) < .02)&(np.abs(y-J['chest'][1]+.03) < .03)][:,2].max(); P.append(ring(V3([0,J['chest'][1]-.03,cz+.016]),.022,'chest','#e6e9f2',.0045))
    # Weite Hose mit Leuchtstreifen
    leg = leg_t(f); wy = J['spine'][1]-.015; hang = .030*smooth(.35,1.5,leg)+.006; pf = mn(wy-y,1.80-leg,np.where(f['isArm'] > .5,-1,1)); P.append(garment(T, pf, .010, '#2b2542', .011, seed=6, loose=hang))
    Ns = T.lap(N,4); Ns = norm(Ns); out = np.where(x > 0,1,-1)*Ns[:,0]; m = garment(T, mn(pf, .24-np.abs(Ns[:,2]), out-.2, leg-.16), .0135, '#d8ff3a', .011, seed=6, loose=hang, hem=0); P.append(m)
    P.append(garment(T, mn(.020-np.abs(y-wy+.012), np.where(f['isArm'] > .5,-1,1)), .019, '#ff4f9a', 0, hem=.008)); bz = T.P[(np.abs(x) < .02)&(np.abs(y-wy) < .03)][:,2].max(); P.append(box(V3([0,wy-.012,bz+.022]),(.05,.034,.012),'hips','#e6e9f2'))
    for sx in (1,-1): c = V3([sx*(J['thighL'][0]+.075),lerp(J['thighL'][1],J['shinL'][1],.55),J['shinL'][2]*.6+.0]); P.append(box(c,(.035,.13,.12),'thighL' if sx > 0 else 'thighR','#241f38'))
    s,sole = shoes(H,T,'#1b1626','#100c18',1.58,.03,.013,.012,laces='#d8ff3a',platform=.022); P += s
    # Handgelenke
    P.append(garment(T, mn(np.where(f['isArm'] > .5,f['arm'],0)-1.62,1.98-arm_t(f)), .006, '#231d33', .002)); 
    P.append(garment(T, mn(np.where(f['isArm'] > .5,f['arm'],0)-1.80,1.88-arm_t(f)), .010, '#d8ff3a', 0))
    # Haare: kurze Seiten, hoher Zopf aus pinken Braids
    sc = scalp(H,'#2a1220',([-1.2,-.3,.2,.6,.95,1.3,1.6],[6.75,6.85,7.2,7.35,7.72,7.98,8.3]),.003); P.append(sc); root = V3([0,8.42,-.30])
    top_ = scalp(H,'#c22a6c',([-1.2,-.6,.2,.8,1.3,1.6],[8.0,7.75,7.80,7.92,8.02,8.3]),.010); P.append(top_)
    for i in range(15):
        u = (i-7)/7; a = [u*.62,8.0-.10*abs(u),1.24-.35*u*u]; P.append(lock(H,[a,[u*.55,8.62,.75],[u*.18,8.62,-.1],root],.062,['#ff4f9a','#e2387f'][i%2],n=10,seg=6,flat=.8))
    pr = H.map([root])[0]; P.append(ring(pr+V3([0,.012,-.01]),.030,'head','#d8ff3a',.012,rot(V3([1,0,0]),1.1))); J['dangle'] = pr
    for i in range(16):
        a = i/16*2*np.pi; sp = V3([np.cos(a),0,np.sin(a)*.6]); L = rng.uniform(.40,.52); p = bez(pr+sp*.012, pr+V3([0,.10,-.08])+sp*.045, pr+V3([0,.02,-.20])+sp*.085, pr+V3([0,-L*.6,-.20])+sp*.08, pr+V3([0,-L,-.15])+sp*.07, n=26); t = np.linspace(0,1,26); m = tube(p,(.0105-.004*t)*(1+.22*np.sin(t*62)),'dangle',['#ff4f9a','#ff77b3','#e2387f'][i%3],7,1); k = np.repeat(smooth(0,.18,t),7); k = np.concatenate([k,[0,1]])[:len(m.P)]; m.W[:] = 0; m.W[:,BI['dangle']] = k; m.W[:,BI['head']] = 1-k; m.line[:] = .7; P.append(m)
    P += glasses(H, lambda a: (.215*np.sign(np.cos(a))*abs(np.cos(a))**.6, .085*np.sign(np.sin(a))*abs(np.sin(a))**.7+.03*np.cos(a)), '#d8ff3a', '#0d0a16', .020, .32, 7.27, 1.63)
    for sx in (1,-1): e = H.map([[sx*.80,6.86,.50]])[0]; P.append(ring(e+V3([sx*.004,-.022,0]),.022,'head','#e6e9f2',.0028,rot(V3([0,1,0]),1.2)))
    finish('raya',P,H,sole)

# ---------- Kalle: Boxer ----------
def kalle():
    H = Human(D, gender=1, age=.12, muscle=.80, weight=.38, prop=.8, height=1.80, details={'nose/nose-hump-incr':.35,'nose/nose-curve-concave':0,'head/head-oval':.25,'cheek/x-cheek-bones-incr':.3,'chin/chin-prominent-incr':.3,'expression/units/caucasian/eyebrows-left-down':.35,'expression/units/caucasian/eyebrows-right-down':.35,'armslegs/x-lowerleg-muscle-incr':.6,'armslegs/x-upperleg-muscle-incr':.4})
    H.fingers({'L':(82,96,60,62),'R':(82,96,60,62)}); H.skeleton(); J = H.J; T = cloth_base(H); f = T.f; x,y,z = T.P.T; N = T.normals(); neck = J['neck'][1]
    hide = lambda f,b: ((f['isArm'] > .5) & (f['arm'] < .55)) | ((f['isArm'] <= .5) & (b.P[:,1] < neck-.01) & (b.W[:,3:5].sum(1) < .5) & ((f['isLeg'] < .5) | (f['leg'] < .70))) | ((f['isLeg'] > .5) & (f['leg'] > 1.62))
    P = skin(H, '#dba588', hide, cheek=.5, age=.15) + eyes(H,'#4b7a57') + brows(H,'#5a2f1c',.040,.03,1.4)
    # Trikot
    sh = mn(.72-arm_t(f), y-(J['hips'][1]-.02), np.where((f['isLeg'] > .5)&(f['leg'] > .05),-1,1)); P.append(garment(T, sh, .008, '#0fa081', .005, seed=8, hemcol='#fff1d2'))
    P.append(garment(T, mn(sh, .032-np.abs(y-(J['chest'][1]+.045)), .3-f['isArm']), .0105, '#ffd23f', .005, seed=8, hem=.004)); P.append(garment(T, mn(sh, np.where(f['isArm'] > .5,f['arm'],0)-.56), .0115, '#ffd23f', .004, seed=8)); P.append(garment(T, mn(y-(neck-.012), np.where(f['isArm'] > .4,-1,1)), .013, '#0b7f68', 0, hem=.008))
    # Kurze Hose, ein Bein aufgekrempelt
    leg = leg_t(f); wy = J['hips'][1]+.05; sp = mn(wy-y, np.where(x > 0,.98,.80)-leg, np.where(f['isArm'] > .5,-1,1)); P.append(garment(T, sp, .013, '#2d3350', .008, seed=9, loose=.020*smooth(.2,.9,leg))); P.append(garment(T, mn(sp, np.where(x < 0,1,-1)*.1, leg-.70), .019, '#434b70', .006, seed=9, loose=.020*smooth(.2,.9,leg)))
    P.append(garment(T, mn(np.where(f['isLeg'] > .5,f['leg'],0)-1.60, 1.95-leg), .005, '#fff1d2', .002, hem=.006)); P.append(garment(T, mn(np.where(f['isLeg'] > .5,f['leg'],0)-1.64, 1.69-leg), .0075, '#e8452f', .002, hem=.004))
    s,sole = shoes(H,T,'#ffd23f','#f7efe0',1.88,.026,.010,.010,laces='#e8452f'); P += s
    # Handschuhe mit Bandage
    g = gloves(H,'#241d35',push=.0045); P.append(g); P.append(garment(T, mn(np.where(f['isArm'] > .5,f['arm'],0)-1.72,2-arm_t(f)), .008, '#e8452f', .002))
    for S in 'LR':
        k = [H.head_of(f'finger{i}-1.{S}') for i in range(2,6)]; pal = norm(H.head_of(f'finger3-2.{S}')-H.head_of(f'wrist.{S}'))
    # Kurierrucksack
    by = J['chest'][1]+.03; bz = T.P[(np.abs(x) < .08)&(np.abs(y-by) < .12)][:,2].min(); c = V3([0,by,bz-.115]); P.append(box(c,(.36,.42,.20),'chest','#ff7a1f',bevel=.10)); P.append(box(c+V3([0,.17,0]),(.37,.09,.21),'chest','#e25f0c',bevel=.10)); P.append(box(c+V3([0,-.02,-.10]),(.26,.16,.02),'chest','#fff1d2',bevel=.2)); P.append(box(c+V3([0,-.155,-.102]),(.30,.028,.012),'chest','#f7f7ff')); P.append(box(c+V3([0,-.02,-.112]),(.10,.10,.012),'chest','#e8452f',bevel=.3))
    P.append(garment(T, mn(.022-np.abs(np.abs(x)-.118), y-(J['chest'][1]-.10), np.where(f['isArm'] > .6,-1,1)), .017, '#2a2440', 0, hem=.008)); P.append(garment(T, mn(.010-np.abs(y-(J['chest'][1]+.075)), .13-np.abs(x), np.where(z > 0,1,-1)), .020, '#2a2440', 0, hem=.006))
    # Helm, Bart
    P.append(scalp(H,'#5a2f1c',([-1.2,-.3,.3,.7,.95,1.6],[6.6,6.75,7.1,6.95,7.6,8.4]),.006))
    hf = lambda p: p[:,1]-(7.70+.10*smooth(-.2,1.2,p[:,2]))
    hel = headshape(H,[0,7.86,.28],[1.02,.86,1.38],'#ff6a1a',hf,nu=34,nv=56); BB = hel.B*10; mk = lambda cx,w,l,ym: mn(w-np.abs(np.abs(BB[:,0])-cx-.10*(BB[:,2]-.25)**2*.4), l-np.abs(BB[:,2]-.25), BB[:,1]-ym)
    for cx,w,l,ym in ((.22,.075,.80,8.0),(.56,.065,.62,7.95)): d = hel.copy().push(.0025); d.C[:] = hexc('#3a1c22'); d.clip(mk(cx,w,l,ym)); d.line[:] = 0; P.append(d)
    P.append(hel.hem(.016,'#fff1d2'))
    for sx in (1,-1): P.append(tube(H.map(bez([sx*.86,7.68,.75],[sx*.84,7.0,.85],[sx*.55,6.45,.95],[sx*.10,6.17,1.15],n=9),20)+V3([sx*.003,0,.002]),.0045,'head','#2a2440',6,.5))
    b = H.part('body','#6b3820'); B = b.B*10; X = np.abs(B[:,0]); bl = np.interp(B[:,2],[.45,.75,1.1,1.35,1.5,1.7],[7.15,7.05,6.86,6.80,6.84,6.86]); lipm = (X/.25)**2+((B[:,1]-6.625)/.092)**2-1; ff = mn(bl-B[:,1]+.03*noise(B*9), B[:,1]-(6.10+.05*noise(B*8)), B[:,2]-.50-.05*noise(B*8), lipm*.12, .75-X, np.where(B[:,1] > 6.0,1,-1)); inside = (B[:,2] < 1.35)&(X < .3)&(B[:,1] > 6.45); ff = np.where(inside,-.1,ff); fr = (B[:,1] > 5.9)&(B[:,2] > .3); b.push(np.clip(ff,0,.14)*.10+.0015*noise(B*14)*(ff > 0)); bb = b; keep = fr; bb.fv = ff; F0 = bb.F[keep[bb.F].all(1)]; u,inv = np.unique(F0,return_inverse=True); ff = ff[u]; bb.F = F0; bb.compact(); bb.clip(ff); bb.K = .30+.4*np.clip(noise(bb.B*V3([260,60,260])),0,1); P.append(bb)
    for i in range(34):
        a = rng.uniform(-1.15,1.15); y0 = rng.uniform(6.22,6.5); p = V3([np.sin(a)*.58,y0+.10*abs(a),.86+np.cos(a)*.64-.06*abs(a)]); P.append(lock(H,[p,p+V3([np.sin(a)*.05,-.10,.05]),p+V3([np.sin(a)*.03,-.24,.0])],.055,['#6b3820','#7f4526','#552a17'][i%3],n=6))
    for sx in (1,-1):
        for i in range(9): u = i/8; r0 = V3([.02+.2*u,6.80-.03*u,1.64-.13*u]); s = V3([sx,1,1]); P.append(lock(H,[r0*s,(r0+V3([.09,-.04,.02]))*s,(r0+V3([.14,-.13,-.05]))*s],.036,['#6b3820','#7f4526'][i%2],n=5))
    P += glasses(H, lambda a: (.23*np.sign(np.cos(a))*abs(np.cos(a))**.6+.01, .115*np.sign(np.sin(a))*abs(np.sin(a))**.8), '#f7f7ff', '#ffb01f', .018, .30, 7.28, 1.64) if False else []
    finish('kalle',P,H,sole)

# ---------- Moni: Straßenkämpferin ----------
def moni():
    H = Human(D, gender=0, age=.50, muscle=.62, weight=.72, prop=.45, height=1.68, details={'cheek/x-cheek-volume-incr':.35,'chin/chin-height-decr':.2,'mouth/mouth-scale-horiz-incr':.3,'eyes/x-eye-bag-incr':.3,'nose/nose-point-up':.3,'expression/units/caucasian/eyebrows-left-up':.25,'expression/units/caucasian/mouth-corner-puller':.35,'head/head-round':.3})
    H.fingers({'L':(70,85,55,55),'R':(70,85,55,55)}); H.skeleton(); J = H.J; T = cloth_base(H); f = T.f; x,y,z = T.P.T; N = T.normals(); neck = J['neck'][1]
    hide = lambda f,b: ((f['isArm'] > .5) & (f['arm'] < 1.25)) | ((f['isArm'] <= .5) & (b.P[:,1] < neck-.085) & (b.W[:,3:5].sum(1) < .5) & (f['isLeg'] < .5)) | (f['isLeg'] > .5)
    P = skin(H, '#e2ab8f', hide, lips='#c3203a', cheek=.8, age=.7) + eyes(H,'#4f8f8a') + brows(H,'#8a5426',.024,-.03)
    # Strickjacke mit hochgeschobenen Ärmeln, darunter Kittelkleid mit Punkten
    leg = leg_t(f); P.append(garment(T, mn((neck-.055)-y-.5*np.maximum(0,.075-np.abs(x))*(z > 0), y-(J['hips'][1]-.06), .4-f['isArm'], np.where(f['isLeg'] > .5,-1,1)), .009, '#6a35b0', .004, pat=2, seed=11))
    S = H.part('helper-skirt').subdiv(); sy = S.P[:,1]; hem = J['shinL'][1]+.015; k = smooth(J['hips'][1],hem,sy); c = V3([0,0,J['hips'][2]]); ang = np.arctan2(S.P[:,0],S.P[:,2]-c[2]); fl = 1+.10*k+.045*k*np.sin(ang*9+1); S.P[:,0] *= fl; S.P[:,2] = c[2]+(S.P[:,2]-c[2])*fl; S.push(.010); S.K = np.clip((S.cavity(2)-.04)*5,0,.55); S.C[:] = hexc('#6a35b0'); S.pat[:] = 2; hf = sy-hem; S.clip(hf); S.hem(.015,'#fff1d2'); P.append(S)
    cd = mn(1.38-arm_t(f), np.where((z > 0)&(f['isArm'] < .4), np.abs(x)-.075-.12*np.maximum(0,J['chest'][1]+.1-y), 1), y-(J['spine'][1]-.035), np.where(f['isLeg'] > .5,-1,1), np.where(f['isArm'] > .4,1,(neck-.012)-y)); P.append(garment(T, cd, .018, '#e24a63', .008, seed=12, pat=4)); P.append(garment(T, mn(np.where(f['isArm'] > .5,f['arm'],0)-1.26,1.40-arm_t(f)), .026, '#c93550', .003, pat=4))
    # Bauchtasche
    wy = J['spine'][1]-.03; P.append(garment(T, mn(.016-np.abs(y-wy), np.where(f['isArm'] > .5,-1,1)), .026, '#2a2440', 0, hem=.008)); bz = T.P[(np.abs(x) < .05)&(np.abs(y-wy) < .04)][:,2].max(); P.append(box(V3([.03,wy-.025,bz+.055]),(.21,.12,.06),'hips','#ffc02e',bevel=.25)); P.append(box(V3([.03,wy-.005,bz+.088]),(.15,.009,.008),'hips','#2a2440'))
    # Strumpfhose und Turnschuhe
    P.append(garment(T, mn(1.98-leg, np.where(f['isLeg'] > .5,1,-1)), .002, '#3d3357', 0, hem=0)); s,sole = shoes(H,T,'#fff1d2','#e24a63',1.86,.028,.011,.011,laces='#6a35b0'); P += s
    # Hochgesteckte Haare mit Kopftuch
    P.append(scalp(H,'#d89a34',([-1.2,-.3,.2,.6,.95,1.3,1.6],[6.65,6.8,7.15,7.2,7.62,7.92,8.2]),.010))
    P.append(headshape(H,[0,8.72,-.05],[.80,.72,.86],'#c98a2b'))
    for i in range(26):
        a = i/26*2*np.pi; q = lambda r,yy,da: [np.sin(a+da)*r*.98, yy, .02+np.cos(a+da)*r*1.08-.10*(yy-8)]; P.append(lock(H,[q(.84,7.98,0),q(1.06,8.40,.35),q(.98,8.95,.75),q(.60,9.36,1.15),q(.10,9.42,1.6)],.135,['#f0b84a','#d99a33','#ffd16e'][i%3],n=14,seg=7,flat=.55,ink=.0))
    band = []; 
    for yy,r in ((7.92,.93),(8.02,.955),(8.14,.965),(8.22,.95)): a = np.linspace(0,2*np.pi,48,endpoint=False); band.append(np.stack([np.sin(a)*r,yy+.10*np.cos(a)*1.0-.05,.22+np.cos(a)*r*1.22],1))
    pp,F = grid(np.array(band)); P.append(H.mapmesh(outward(Mesh(pp,F,one('head',len(pp)),'#d8283f').tri())).hem(.01)); P[-1].pat[:] = 2
    kn = V3([.18,8.42,1.40]); P.append(H.mapmesh(ball(kn,[.12,.10,.10],'head','#d8283f',10,12)))
    for sx in (1,-1): P.append(lock(H,[kn,kn+V3([sx*.22,.22,.02]),kn+V3([sx*.40,.10,-.05])],.13,'#d8283f',flat=.45,n=8))
    for sx in (1,-1): P.append(lock(H,[[sx*.74,7.75,.82],[sx*.92,7.45,.86],[sx*.80,7.05,.80],[sx*.90,6.88,.84]],.055,'#f0b84a',n=10))
    P += glasses(H, lambda a: (.205*np.cos(a)+.035*max(0,np.sin(a))*max(0,np.cos(a)), .150*np.sin(a)+.075*max(0,np.sin(a))*max(0,np.cos(a))), '#d8283f', None, .026, .325, 7.255, 1.60)
    for sx in (1,-1): e = H.map([[sx*.80,6.84,.50]])[0]; P.append(ring(e+V3([sx*.006,-.030,0]),.030,'head','#ffcf3f',.0035,rot(V3([0,1,0]),1.15)))
    ch = garment(T, mn(.007-np.abs(y-(neck-.052-.22*np.maximum(0,.10-np.abs(x))*(z > 0))), np.where(f['isArm'] > .3,-1,1)), .016, '#ffcf3f', 0, hem=.004); P.append(ch)
    finish('moni',P,H,sole)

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
todo = sys.argv[2:] or ['hotte','raya','kalle','moni',*CROWD]
for n in todo: (CROWD.get(n) or globals()[n])()
