"""Learns the weights of public/napas.js.  python3 alat/napas/belajar.py tabel.json
Target: how much longer or shorter a beat is than its surroundings, median over the pianists of a piece. Tested on composers' pieces that were left out."""
import json,sys,re,numpy as np
D=json.load(open(sys.argv[1])); W=12; rng=np.random.default_rng(1)
NAMA=re.search(r"NAMA=\[([^\]]*)\]",open(__file__.replace('alat/napas/belajar.py','public/napas.js') if 'alat/napas' in __file__ else 'public/napas.js').read())[1].replace("'","").split(',')
def loc(v,w=W):
    n=len(v); c=np.concatenate([[0],np.cumsum(v)]); i=np.arange(n); a=np.maximum(0,i-w); b=np.minimum(n,i+w+1); return (c[b]-c[a])/(b-a)
P=[]
for r in D:
    q=np.array(r['q']); u=np.diff(q); ok=u>.05
    if ok.mean()<.98: continue
    u=np.maximum(u,.05); Y=np.array([np.log(np.clip(np.diff(p),.02,30)/u) for p in r['perf']]); 
    Y=np.array([y-loc(y) for y in Y]); y=np.clip(np.median(Y,0),-1,1.2); X=np.array(r['x'])[:-1]; X=X-np.array([loc(X[:,k]) for k in range(X.shape[1])]).T
    P.append(dict(nama=r['nama'],X=X,y=y,Y=Y,k=len(Y),g=r['nama'].split('/')[0]))
print(len(P),'karya')
def fit(L,lam=30):
    A=sum((p['X'].T@p['X'])*np.sqrt(p['k'])/len(p['y'])*200 for p in L); b=sum(p['X'].T@p['y']*np.sqrt(p['k'])/len(p['y'])*200 for p in L); return np.linalg.solve(A+lam*np.eye(len(A)),b)
R=[p for p in P if p['g'] in ('Chopin','Schubert','Schumann','Liszt','Brahms','Debussy','Rachmaninoff','Scriabin','Ravel','Glinka','Balakirev')]; K=[p for p in P if p['g'] in ('Bach','Haydn','Mozart','Beethoven')]
def cv(L,t):
    idx=rng.permutation(len(L)); c=[];h=[];sl=[]
    for f in range(8):
        te=[L[i] for i in idx[f::8]]; w=fit([L[i] for i in idx if i not in set(idx[f::8])])
        for p in te:
            z=p['X']@w; c.append(np.corrcoef(z,p['y'])[0,1]); sl.append(np.std(z)/np.std(p['y']))
            if p['k']>=3: h.append(np.mean([np.corrcoef(p['Y'][i],np.median(np.delete(p['Y'],i,0),0))[0,1] for i in range(p['k'])]))
    print(t,len(L),'| model vs pianis (karya yang disisihkan): r',np.round(np.nanmedian(c),2),'| pianis vs pianis lain: r',np.round(np.nanmedian(h),2),'| lebar gerak model/pianis',np.round(np.median(sl),2))
cv(R,'romantis'); cv(K,'klasik & barok'); wr,wk=fit(R),fit(K)
print('export const BOBOT='+json.dumps({'romantis':[round(float(x),3) for x in wr],'klasik':[round(float(x),3) for x in wk]}).replace('"','').replace(' ','')+';')
for n,a,b in zip(NAMA,wr,wk): print(f'{n:10s} {a:+.3f} {b:+.3f}')
