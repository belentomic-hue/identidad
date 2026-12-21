import cv2, numpy as np, sys
im=cv2.imread('/tmp/full63.png'); m=cv2.imread('/tmp/mask63b.png',0)
ys,xs=np.where(m>0); x0,x1,y0,y1=xs.min()-4,xs.max()+5,ys.min()-4,ys.max()+1
im=im[y0:y1,x0:x1]; m=m[y0:y1,x0:x1]; h,w=m.shape
# subimos resolución antes de muestrear (más detalle sub-pixel)
S=3
im=cv2.resize(im,(w*S,h*S),interpolation=cv2.INTER_CUBIC); m=cv2.resize(m,(w*S,h*S),interpolation=cv2.INTER_LINEAR); m=(m>127).astype(np.uint8)
H,W=m.shape
g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY)
cl=cv2.createCLAHE(clipLimit=2.0,tileGridSize=(8,8)).apply(g).astype(np.float32)/255
# zonas planas, como un dibujo: k-medias en color sobre la figura, suavizado de etiquetas
lab=cv2.cvtColor(cv2.bilateralFilter(im,9,40,9),cv2.COLOR_BGR2LAB).reshape(-1,3).astype(np.float32)
sel=m.ravel()>0
K=6
crit=(cv2.TERM_CRITERIA_EPS+cv2.TERM_CRITERIA_MAX_ITER,30,.5)
_,lb,cen=cv2.kmeans(lab[sel],K,None,crit,3,cv2.KMEANS_PP_CENTERS)
L=np.full(H*W,255,np.uint8); L[sel]=lb.ravel()
L=L.reshape(H,W); L=cv2.medianBlur(L,9); L=cv2.medianBlur(L,9)
lum=cen[:,0]/255.0
orden=np.argsort(lum)
tono_z=np.zeros(K,np.float32)
for r,c in enumerate(orden): tono_z[c]=[.97,.88,.55,.38,.12,.05][r]   # oscuro → mucha tinta, claro → poca
d=np.where(L<K,tono_z[np.minimum(L,K-1)],0).astype(np.float32)
# un poco de textura del abrigo y el jeans, sin perder lo plano
d=np.clip(d+(.5-cl)*.18,0,1)*(m>0)
# contorno: bordes entre zonas y el borde de la figura
zb=(cv2.morphologyEx(L,cv2.MORPH_GRADIENT,np.ones((3,3),np.uint8))>0).astype(np.float32)*(m>0)
e=zb
borde=cv2.morphologyEx(m,cv2.MORPH_GRADIENT,np.ones((5,5),np.uint8)).astype(np.float32)
dist=cv2.distanceTransform(m,cv2.DIST_L2,5)
wgt=(.012+d*1.25+e*.55+borde*1.8)*m
wgt/=wgt.sum()
N=int(sys.argv[1]) if len(sys.argv)>1 else 64000
NB=int(N*1.6)
rng=np.random.default_rng(7)
idx=rng.choice(H*W,size=NB,p=wgt.ravel())
py,px=np.divmod(idx,W)
fx=px+rng.random(NB); fy=py+rng.random(NB)
s=2.0/H
X=(fx-W/2)*s; Y=(H/2-fy)*s
def warp(X,Y):
    X=X.copy(); Y=Y.copy()
    w=np.clip((Y-.6)/.12,0,1); w=w*w*(3-2*w); f=1+.55*w          # cabeza ×1,55 desde el cuello
    X=X*f; Y=.66+(Y-.66)*f
    w2=np.clip((-.02-Y)/.1,0,1); Y=np.where(Y< -.02, -.02+(Y+.02)*.78, Y)   # piernas más cortas
    return X,Y
X,Y=warp(X,Y)
lo,hi=Y.min(),Y.max(); sc=2/(hi-lo); X=X*sc; Y=(Y-lo)*sc-1
dd=dist[py,px]; Z=np.sqrt(dd/dist.max())*0.22+(rng.random(NB)-.5)*.01
tone=np.clip(d[py,px]*1.0+e[py,px]*.5+borde[py,px]*.7,0,1)
part=np.zeros(NB,np.uint8)
gx0,gx1,gy0,gy1=((258-x0)*S,(312-x0)*S,(262-y0)*S,(284-y0)*S)
part[(px>=gx0)&(px<gx1)&(py>=gy0)&(py<gy1)&(d[py,px]>.5)]=1

# ---- cabeza de caricatura (la mezcla): cara redonda, melena, lentes grandes, sonrisa ----
keep=~((Y>.66)|((Y>.56)&(np.abs(X)<.17)))
X,Y,Z,tone,part=X[keep],Y[keep],Z[keep],tone[keep],part[keep]*0
hy=.8
def elip(x,y,cx,cy,rx,ry): return ((x-cx)/rx)**2+((y-cy)/ry)**2
def muestras(n_cand, x0_,x1_,y0_,y1_, f):
    xs=rng.uniform(x0_,x1_,n_cand); ys=rng.uniform(y0_,y1_,n_cand)
    t,p=f(xs,ys); ok=rng.random(n_cand)<t
    return xs[ok],ys[ok],t[ok],p[ok]
def cab(x,y):
    t=np.zeros_like(x); p=np.zeros_like(x)
    cara=elip(x,y,0,hy-.03,.185,.235)<1
    pelo=(elip(x,y,0,hy+.035,.255,.275)<1)|((np.abs(x)<.255)&(np.abs(x)>.14)&(y>.6)&(y<hy))
    t=np.where(pelo,.93,t)
    # frente: la melena se abre desde una raya al medio y deja la cara a la vista
    frente=cara&(y<hy+.215-np.abs(x)*.42)
    t=np.where(frente,.06,t)
    raya=(np.abs(x)<.009)&(y>hy+.2)&(y<hy+.27)&pelo
    t=np.where(raya,.06,t)
    contorno=(np.abs(elip(x,y,0,hy-.03,.185,.235)-1)<.06)&(y<hy+.02)
    t=np.where(contorno,.8,t)
    lentes=((np.abs(x)/.2)**4+((y-hy)/.066)**4)<1
    t=np.where(lentes,1.,t); p=np.where(lentes,1.,p)
    brillo=lentes&(x>.06)&(x<.16)&(np.abs((x-.11)+(y-hy)*.9)<.011)
    t=np.where(brillo,.04,t)
    boca=(np.abs(elip(x,y,0,hy-.13,.055,.028)-1)<.28)&(y<hy-.13)
    t=np.where(boca,.9,t)
    cuello=(np.abs(x)<.06)&(y>.52)&(y<hy-.2)
    t=np.where(cuello&(t==0),.06,t)
    return t,p
hx,hy_,ht,hp=muestras(200000,-.28,.28,.5,1.09,cab)
NH=13500
sh=rng.choice(len(hx),min(NH,len(hx)),replace=False); hx,hy_,ht,hp=hx[sh],hy_[sh],ht[sh],hp[sh]
sb=rng.choice(len(X),N-len(hx),replace=False); X,Y,Z,tone,part=X[sb],Y[sb],Z[sb],tone[sb],part[sb]
hz=np.sqrt(np.clip(1-elip(hx,hy_,0,hy,.28,.31),0,1))*.24
X=np.concatenate([X,hx]); Y=np.concatenate([Y,hy_]); Z=np.concatenate([Z,hz])
tone=np.concatenate([tone,ht]); part=np.concatenate([part,hp]).astype(np.uint8)
# renormaliza alto 2 y recorta a N
lo,hi=Y.min(),Y.max(); k2=2/(hi-lo); X*=k2; Y=(Y-lo)*k2-1
if len(X)>N:
    sel_=rng.choice(len(X),N,replace=False); X,Y,Z,tone,part=X[sel_],Y[sel_],Z[sel_],tone[sel_],part[sel_]
print('cabeza',len(hx),'total',len(X),'alto',lo,hi,'lentes y',(hy+.005-lo)*k2-1)
q=lambda a:np.clip(np.round(a*10000),-32767,32767).astype('<i2')
rec=np.zeros(len(X),dtype=[('x','<i2'),('y','<i2'),('z','<i2'),('t','u1'),('p','u1')])
rec['x']=q(X);rec['y']=q(Y);rec['z']=q(Z);rec['t']=np.round(tone*255).astype(np.uint8);rec['p']=part
open('/home/claude/v3/img/belen-puntos.bin','wb').write(rec.tobytes())
print(N, 'lentes',(part==1).sum())
def anc(xp,yp):
    ax=np.array([(xp-x0)*S]); ay=np.array([(yp-y0)*S])
    AX=(ax-W/2)*s; AY=(H/2-ay)*s; AX,AY=warp(AX,AY); return [round(float(AX[0]*sc),3), round(float((AY[0]-lo)*sc-1),3)]
print('anclas', {'lentes':anc(285,273),'mano':anc(208,455),'pies':anc(290,760)})
# vista previa con tamaño y opacidad por tono (como en la web)
k=1.2; pv=np.full((int(H*k),int(W*k)),255,np.float32)
for X_,Y_,t in zip(X*H*k/2+W*k/2,(-Y)*H*k/2+H*k/2,tone):
    a=.18+.82*t; r=.6+1.0*t
    cv2.circle(pv,(int(X_),int(Y_)),int(round(r)),0,-1) if a>.5 else None
    if a<=.5 and int(Y_)<pv.shape[0] and int(X_)<pv.shape[1]: pv[int(Y_),int(X_)]*=(1-a)
cv2.imwrite('/tmp/pv.png',np.clip(pv,0,255).astype(np.uint8))
