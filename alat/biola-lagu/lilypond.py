# Runs LilyPond (pip install lilypond) over Mutopia sources with tap.ily, which writes down every note and slur.
import subprocess,os,shutil,sys,glob,re,collections
LYD='/usr/local/lib/python3.13/site-packages/lilypond-binaries/bin/'; P='/tmp/mut/repo/ftp/'
def run(rel,name,force=False):
    out=f'/tmp/ly/tsv/{name}.tsv'; os.makedirs('/tmp/ly/tsv',exist_ok=True)
    if os.path.exists(out) and os.path.getsize(out)>0 and not force: return out,''
    w=f'/tmp/ly/kerja/{name}'; akar,_,sub=rel.partition('//'); src=P+akar if sub else os.path.dirname(P+rel); sub=sub or os.path.basename(rel)
    if not os.path.exists(w): shutil.copytree(src,w)
    ls=[f for f in glob.glob(w+'/**/*',recursive=True) if f.endswith(('.ly','.ily'))]
    subprocess.run([LYD+'convert-ly','-e',*ls],capture_output=True,timeout=300)
    r=subprocess.run([LYD+'lilypond','-dinclude-settings=/tmp/ly/tap.ily','-dbackend=null','-o','/tmp/ly/x',os.path.basename(sub)],cwd=os.path.dirname(w+'/'+sub),env={**os.environ,'TAP':out,'LANG':'C.UTF-8','LC_ALL':'C.UTF-8'},capture_output=True,text=True,errors='replace',timeout=400)
    return out,'\n'.join(l for l in r.stderr.split('\n') if 'error' in l or 'fatal' in l)[:300]
def staves(f):
    d=collections.OrderedDict()
    for l in open(f,errors='replace'):
        c=l.rstrip('\n').split('\t')
        if c[0]!='N' or len(c)<15: continue
        k=(c[1],c[2]); s=d.setdefault(k,dict(id=c[3],nm=c[4],n=0,lo=200,hi=0,sl=0,end=0)); s['n']+=1; m=int(float(eval(c[9].replace('/','/')) if 0 else 0)) if 0 else int(float(c[9])); s['lo']=min(s['lo'],m); s['hi']=max(s['hi'],m); s['sl']+=c[11]!='-'
        a=c[6].split('/'); s['end']=round(int(a[0])/int(a[1] if len(a)>1 else 1),1)
        s['tw']=c[13]
    return d
if __name__=='__main__':
    for a in sys.argv[1:]:
        name,rel=a.split('=')
        try: f,e=run(rel,name)
        except Exception as x: print(name,'GAGAL',str(x)[:100]); continue
        print('==',name,e.replace('\n',' / ')); 
        for (sc,st),s in list(staves(f).items())[:14]: print('   ',sc[-5:],st[-5:],s)
