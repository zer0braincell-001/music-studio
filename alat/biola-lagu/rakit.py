# tsv (LilyPond) and MusicXML (OpenScore) -> public/biola/lagu/<id>.json
import json,os,sys,re,zipfile,collections
from fractions import Fraction as Fr
import xml.etree.ElementTree as ET
OUT='/home/claude/music-studio/public/biola/lagu/'
MUT={'air':'jeff covey','dvo4':'Felix Janda','laub':'Felix Janda'}
def lisensi(k):
    import glob
    t='\n'.join(open(f,errors='replace').read() for f in glob.glob(f'/tmp/ly/kerja/{k}/**/*',recursive=True) if f.endswith('ly')); g=lambda x:(re.search(r'(?<![a-z])'+x+r'\s*=\s*"([^"]*)"',t) or [0,''])[1]
    ed=g('maintainer'); return (ed if ed and ed!='Anonymous' else ''), g('license').replace('CC0-1.0','CC0').replace('CC-BY-SA-4.0','CC BY-SA 4.0').replace('CC-BY-4.0','CC BY 4.0')
def dari_ly(k,no,staf=None):
    S=collections.OrderedDict(); sl={}; diam=[]
    for l in open(f'/tmp/ly/tsv/{k}.tsv',errors='replace'):
        c=l.rstrip('\n').split('\t')
        if c[0]=='S' and len(c)>=5: sl.setdefault(c[2],[]).append((Fr(c[3]),c[4])); continue
        if c[0]=='T' and len(c)>=5 and c[4]=='FERMATA': diam.append((c[2],Fr(c[3])*4)); continue
        if c[0]!='N' or len(c)<16: continue
        S.setdefault((c[1],c[2]),[]).append(c)
    L=[v for v in S.values() if staf is None or staf in (v[0][3],v[0][4])]; R=L[no]
    N=[]; ts=[]; key=[]
    for c in R:
        q=Fr(c[6])*4; g=Fr(c[7])*4; a=re.findall(r'\d+',c[14]); a=(int(a[0]),int(a[1])) if len(a)==2 else (4,4); kf=int(float(Fr(c[15]) if c[15] not in('','-') else 0))
        if not ts or ts[-1][1:]!=a: ts.append((q,)+a)
        if not key or key[-1][1]!=kf: key.append((q,kf))
        N.append(dict(q=q,g=g,d=Fr(c[8])*4,m=int(float(c[9])),tie=c[10]=='1',s=[int(x) for x in re.findall(r'-?\d+',c[11])] if c[11]!='-' else [],v=c[5],a=c[12]))
    ends=sorted((q*4,[int(x) for x in re.findall(r'-?\d+',s)]) for q,s in sl.get(R[0][2],[]))
    return N,ts,key,ends,[],[q for s,q in diam if s==R[0][2]]
def dari_xml(k,a,b):
    z=zipfile.ZipFile(f'/tmp/osq/{k}.mxl'); n=[x for x in z.namelist() if x.endswith('.xml') and 'META' not in x][0]; P=ET.fromstring(z.read(n)).findall('part')[0]
    N=[];ts=[];key=[];tp=[];q=Fr(0);dv=1; dasar=None; cur=(4,4); kf=0
    for i,m in enumerate(P.findall('measure')):
        at=q0=q; end=q
        for e in m:
            if e.tag=='attributes':
                if e.find('divisions') is not None: dv=int(e.find('divisions').text)
                t=e.find('time'); 
                if t is not None: cur=(int(t.find('beats').text),int(t.find('beat-type').text))
                if e.find('key/fifths') is not None: kf=int(e.find('key/fifths').text)
            elif e.tag in('direction','sound'):
                for x in e.iter('sound'):
                    if x.get('tempo') and a<=i<=b: v=float(x.get('tempo')); dasar=dasar or v; tp.append((at,v/dasar))
            elif e.tag in('backup','forward'): at+=Fr(int(e.find('duration').text),dv)*(-1 if e.tag=='backup' else 1)
            elif e.tag=='note':
                gr=e.find('grace') is not None; d=Fr(0) if gr else Fr(int(e.find('duration').text),dv); ch=e.find('chord') is not None; on=last if ch else at; p=e.find('pitch')
                if p is not None and a<=i<=b:
                    s=[{'start':-1,'stop':1}.get(x.get('type'),0) for x in e.iter('slur')]; tr=' '.join((['trill'] if e.find('.//trill-mark') is not None else [])+(['fermata'] if e.find('.//fermata') is not None else [])+(['staccato'] if e.find('.//articulations/staccato') is not None or e.find('.//articulations/staccatissimo') is not None else [])); N.append(dict(q=on,g=Fr(-1,4) if gr else Fr(0),d=d or Fr(1,8),m=12*(int(p.find('octave').text)+1)+dict(C=0,D=2,E=4,F=5,G=7,A=9,B=11)[p.find('step').text]+int(float(p.findtext('alter') or 0)),tie=any(x.get('type')=='start' for x in e.findall('tie')),s=s,v=e.findtext('voice') or '1',a=tr))
                if not ch: last=at; at+=d
            end=max(end,at)
        if a<=i<=b:
            if not ts or ts[-1][1:]!=cur: ts.append((q0,)+cur)
            if not key or key[-1][1]!=kf: key.append((q0,kf))
        q=end
    return N,ts,key,[],tp,[]
def rakit(N,ts,key,ends,rel,diam,bpm,tempo=None):
    # slurs: every note gets the number of the slur it is under
    ev=[]; 
    N.sort(key=lambda n:(n['q'],n['g'],n['m'])); num=0; open_=False; ei=0
    groups=[]
    for n in N:
        if groups and (groups[-1][0]['q'],groups[-1][0]['g'])==(n['q'],n['g']): groups[-1].append(n)
        else: groups.append([n])
    for g in groups:
        while ei<len(ends) and ends[ei][0]<g[0]['q']:
            if 1 in ends[ei][1]: open_=False
            ei+=1
        s=[x for n in g for x in n['s']]; st=-1 in s; sp=1 in s
        if sp and not st: 
            for n in g: n['sl']=num if open_ else 0
            open_=False
        elif st and sp:
            for n in g: n['sl']=num if open_ else 0
            num+=1; open_=True; 
            for n in g: n['sl']=n['sl'] or num
        else:
            if st: num+=1; open_=True
            for n in g: n['sl']=num if open_ else 0
    # ties, unisons, grace notes
    O=[]; run={}
    for n in N:
        on=n['q']+(max(n['g'],Fr(-1,2))/2 if n['g'] else 0); d=n['d'] if not n['g'] else Fr(1,8); p=run.get(n['m'])
        if p and p['tie'] and abs(p['on']+p['d']-on)<Fr(1,64): p['d']+=d; p['tie']=n['tie']; p['a']+=' '+n['a']; continue
        if p and p['on']==on: p['d']=max(p['d'],d); continue
        o=dict(on=max(on,Fr(0)),d=d,m=n['m'],sl=n['sl'],tie=n['tie'],gr=bool(n['g']),a=n['a']); O.append(o); run[n['m']]=o
    O.sort(key=lambda o:(o['on'],o['m'])); O=[o for o in O if o['m']>=55]
    for i,o in enumerate(O):       # a grace note takes its time from the note before
        if o['gr']:
            for p in O[:i][-6:]:
                if not p['gr'] and p['on']<o['on']<p['on']+p['d']: p['d']=o['on']-p['on']
            nx=[x['on'] for x in O[i+1:i+8] if x['on']>o['on']]; 
            if nx: o['d']=nx[0]-o['on']
    # how fast each moment goes: the tempo words of the score, and a wait on every fermata
    M=[(Fr(0),bpm)]+[(Fr(q).limit_denominator(64),float(v)) for q,v in (tempo or [])]+[(Fr(q),bpm*v) for q,v in rel if q>0 or v!=1]; M.sort(key=lambda x:x[0]); laju=lambda q:[v for t,v in M if t<=q][-1]
    # the soloist's rests stay as written; only a wait of more than eight seconds is cut down to whole bars of about four
    bar=lambda q:next((Fr(a*4,b) for t,a,b in reversed(ts) if t<=q),Fr(ts[0][1]*4,ts[0][2])); first=O[0]['on']; b=bar(first); cut=[]; s0=(first//b)*b
    if s0>0: cut.append((Fr(0),s0))
    end=first
    for o in O:
        gap=o['on']-end; b=bar(end); dt=sum(float(min(gap,x)) for x in [gap])*60/laju(end)
        if dt>8:
            sisa=max(1,round(4/(float(b)*60/laju(end)))); k=((gap-sisa*b)//b)*b
            sis=float(gap%b)*60/laju(end)
            if float(b)*60/laju(end)>5 and sis>1.5: k=(gap//b)*b   # one bar is already a long wait
            if k>0: cut.append((o['on']-k,k))
        end=max(end,o['on']+o['d'])
    def pindah(q):
        r=q
        for a,k in cut: r-=max(Fr(0),min(k,q-a))
        return max(Fr(0),r)
    for o in O: o['p']=pindah(o['on'])
    def f(L):
        A=sorted({float(pindah(t[0])):[float(pindah(t[0])),*t[1:]] for t in L}.values()); return [x for i,x in enumerate(A) if i==0 or x[1:]!=A[i-1][1:]]
    T=f(ts); K=f(key); T[0][0]=0; K[0][0]=0
    r=lambda x:round(float(x),4); W=[[r(pindah(q)),v] for q,v in M]; J=[]
    for q,v in W:
        while J and J[-1][0]>=q: J.pop()
        if not J or J[-1][1]!=v: J.append([q,v])
    J[0][0]=0; di=lambda q:[v for t,v in J if t<=q+1e-6][-1]
    akhir=max(o['p']+o['d'] for o in O); fer=[]
    for o in O:
        if 'fermata' in o['a'] and not any(abs(a-r(o['p']))<.01 for a,_ in fer): fer.append((r(o['p']),r(o['p']+o['d'])))
    for q in diam:
        a=r(pindah(q)); z=[r(o['p']) for o in O if r(o['p'])>a+.01]
        if z and a>0 and min(z)-a<8: fer.append((a,min(z)))
    # the last bar settles
    b=float(bar(O[-1]['on'])); tenang=[(float(akhir)-b*.6,.9),(float(akhir)-b*.3,.76)]
    P=sorted({q for q,_ in J}|{x for f in fer for x in f}|{r(q) for q,_ in tenang if q>0}); T2=[]
    for q in P:
        v=di(q)*next((.45 if (z-a)*60/di(a)<1.5 else .62 for a,z in fer if a-.001<=q<z-.001),1)*([1]+[k for t,k in tenang if r(t)<=q])[-1]
        if not T2 or abs(T2[-1][1]-v)>.01: T2.append([q,round(v,1)])
    re_={}; n=[]
    for o in O:
        s=o['sl'] and re_.setdefault(o['sl'],len(re_)+1); d=o['d']
        if 'staccat' in o['a'] and not o['gr']: d=d/2
        n+=[o['m'],r(o['p']),r(d),s]
    return dict(bpm=bpm,tempo=T2,ts=T,key=K,n=n)
