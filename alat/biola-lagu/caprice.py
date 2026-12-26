# Paganini's Caprice No. 24 as one song: the twelve scores of the Mutopia file joined, repeats played, and its slips put right
# against the first edition (Ricordi 1818, plate 403). In that print an accidental holds in every octave of the bar; the file only kept the octave it stands in.
import sys; sys.path.insert(0,'/tmp/ly'); from rakit import *
NAMA={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}; p=lambda s:NAMA[s[0]]+s.count('#')+12*(int(s[-1])+1)
KRES={1:{2:'G',5:'C',9:'G'},5:{2:'D',4:'D',8:'D',10:'G'},6:{2:'G'},9:{4:'G',5:'C',11:'G'},10:{11:'G'},11:{2:'G',4:'G',5:'C',11:'G',13:'C',15:'G',17:'C',19:'G'}}
MOL={5:{5:'B',7:'A',9:'B'}}   # B flat and A flat; only the octave leap, see below
GANTI={3:{8:[('A3','C4')]},11:{1:[('F4','E4')],2:[('C4','E4')],3:[('F4','E4')]}}
V8=[x.split() for x in ['A4C5E5 C5E5 B4D5E5 A4C5E5','G#4B4E5 E4B4B5 F#4A4B5 G#4B4E5','A4C5E5 C5E5 B4D5E5 A4C5E5','G#4B4E5 F4D#5A5 E4E5G#5 E4B4E5','A4C#5E5 B4D5E5 C#5E5 A4C#5E5','D4F5D6 D4G5E6 D4A5F6 D4F5D6','G3D4B4 G3E4C5 G3F4D5 G3D4B4','C4G4E5 D4G4F5 E4G4G5 C4G4E5','D4B4F5 D4B4D5 D4B4E5 D4B4F5','C4C5E5 B3B4D5 A3A4C5 A3G4C#5','D4F4D5 D#4C5A5 E4C5A5 E4B4G#5','A4C5A5 A3']]
V7=['TqT','TTTe','TqT','TTTe','TqT','TTTT','TqT','TTTT','TqT','TqT','TTTT','TTe']
#      tema  1   2   3   4   5   6   7   8   9  10  11
LAJU=[108,104,100, 69, 92, 96, 76, 92, 92, 84, 66, 90]; FINALE=94
def not_(q,d,m,a='()'): return dict(q=Fr(q),g=Fr(0),d=Fr(d),m=m,tie=False,s=[],v='1',a=a)
def bagian(i):
    N,ts,key,ends,_,_=dari_ly('caprice24',i); B=Fr(3) if i in(7,8) else Fr(2)
    if i==8:
        N=[]
        for k,b in enumerate(V8):
            d=[Fr(1),Fr(1,2)] if k==11 else [Fr(1,2)]*4; q=Fr(k*2)
            for c,x in zip(b,d): N+=[not_(q,x,p(s)) for s in re.findall(r'[A-G]#?\d',c)]; q+=x
        return N,[]
    if i==7:   # printed in two, with triplets of sixteenths; the file has it in three
        baru={}
        for k in range(12):
            Q=sorted({n['q'] for n in N if k*B<=n['q']<(k+1)*B}); at=Fr(k*2); j=0
            for g in V7[k]:
                for _ in range(3 if g=='T' else 1): d={'T':Fr(1,6),'q':Fr(1),'e':Fr(1,2)}[g]; baru[Q[j]]=(at,d); at+=d; j+=1
            assert j==len(Q),(k,j,len(Q))
        for n in N: n['q'],n['d']=baru[n['q']]
        ends=[(baru[q][0],s) for q,s in ends if q in baru]; return N,ends
    for k in range(26):
        L=[n for n in N if k*B<=n['q']<(k+1)*B]; b=k+1
        h=KRES.get(i,{}).get(b)
        for n in L:
            if h and n['m']%12==NAMA[h]: n['m']+=1
        h=MOL.get(i,{}).get(b)
        if h:                       # note and its lower octave: the flat holds for both, the next pair is natural
            S=sorted(L,key=lambda n:n['q']); 
            for a,c in zip(S,S[1:]):
                if a['m']%12==(NAMA[h]-1)%12 and c['m']==a['m']-11: c['m']-=1
        if i==6 and b in(2,5,10,11):
            D=collections.OrderedDict()
            for n in L: D.setdefault(n['q'],[]).append(n)
            C=list(D.values()); mau={2:{4:'C5E5'},5:{1:'B4D6',2:'C5E6'},10:{1:'B4D6'},11:{4:'A4C5'}}[b]
            for j,t in mau.items():
                for n,s in zip(sorted(C[j],key=lambda n:n['m']),re.findall(r'[A-G]#?\d',t)): n['m']=p(s)
        elif i in(3,11):
            for a,c in GANTI[i].get(b,[]):
                for n in L:
                    if n['m']==p(a): n['m']=p(c); break
    if i==3: # the file has a sharp too many: B, not B sharp
        for n in N:
            if 2<=n['q']<4 and n['m']==60: n['m']=59
    if i==11:
        J=[n for n in N if n['q']>=50]; N=[n for n in N if n['q']<46]
        N+=[not_(46+Fr(j,8),Fr(1,8),57 if j%2==0 else 59,'getar') for j in range(32)]
        for n in J: n['d']=Fr(2); N.append(n)
        N[-len(J)-32]['s']=[-1]; N[-len(J)-1]['s']=[1]
    return N,ends
def caprice():
    N=[];E=[];T=[];at=Fr(0)
    for i in range(12):
        n,e=bagian(i); T.append((at,LAJU[i])); isi=[(Fr(0),Fr(8),at),(Fr(0),Fr(99),at+8)]
        for a,z,o in isi:
            N+=[dict(x,q=x['q']+o) for x in n if a<=x['q']<z]; E+=[(q+o,s) for q,s in e if a<=q<z]
        if i==11: T.append((at+8+24,FINALE))
        at+=8+24
    E.sort(key=lambda x:x[0]); return N,[(Fr(0),2,4)],[(Fr(0),0),(at+14,3)],E,[],[],T
if __name__=='__main__':
    *A,T=caprice(); S=rakit(*A,LAJU[0],T[1:]); ed,lic=lisensi('caprice24')
    S=dict(title='Caprice No. 24',by='Niccolò Paganini',ed=ed or 'Samuel Rummel',lic=lic or 'CC BY-SA 4.0',src='Mutopia Project',**S)
    json.dump(S,open(OUT+'caprice-24.json','w'),ensure_ascii=False,separators=(',',':')); m=S['n'][::4]; print(len(m),'not',min(m),max(m),S['ed'],S['lic'],S['tempo'])
