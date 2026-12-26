# Renders the violin in a headless Chrome.
# python3 alat/biola.py song.musicxml out_dir look,view,time[,W,H] ...            still pictures
# python3 alat/biola.py song.musicxml out_dir film look,view,W,H,fps[,from,to]    frames as JPEG, plus notes.json for the sound
import sys,http.server,threading,os,base64,json,time
from playwright.sync_api import sync_playwright
song,out=os.path.abspath(sys.argv[1]),os.path.abspath(sys.argv[2]); os.makedirs(out,exist_ok=True); os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
    def translate_path(s,p): return song if p.startswith('/lagu.') else super().translate_path(p)
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),Q); threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as pw:
    b=pw.chromium.launch(channel='chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']); p=b.new_page(); p.on('console',lambda m:print(m.text[:900]) if m.type=='error' and '404' not in m.text else None); p.on('pageerror',lambda x:print('ERR',str(x)[:900]))
    p.goto(f'http://127.0.0.1:{srv.server_port}/alat/biola.html'); p.wait_for_function('window.ready',timeout=60000); info=p.evaluate(f"load('/lagu.{song.split('.')[-1]}',{os.environ.get('OPT','{}')})"); json.dump(info,open(out+'/notes.json','w'))
    save=lambda d,f:open(f,'wb').write(base64.b64decode(d.split(',')[1]))
    if sys.argv[3]=='film':
        k=sys.argv[4].split(','); W,H,fps=int(k[2]),int(k[3]),float(k[4]); a,z=(float(k[5]),float(k[6])) if len(k)>6 else (0,info['total']); t0=time.time(); n0,n1=int(a*fps),int(z*fps)
        for i in range(n0,n1): save(p.evaluate(f"shot('{k[0]}','{k[1]}',{i/fps},{W},{H},'image/jpeg')"),f'{out}/{k[1]}-{i-n0:05d}.jpg')
        print('frames',n1-n0,'sec/frame',(time.time()-t0)/max(1,n1-n0))
    else:
        for a in sys.argv[3:]:
            k=a.split(','); W,H=(int(k[3]),int(k[4])) if len(k)>4 else (1080,1920); f=f'{out}/{k[0]}-{k[1]}-{k[2]}-{W}.png'; save(p.evaluate(f"shot('{k[0]}','{k[1]}',{k[2]},{W},{H})"),f); print(f)
        print('total',info['total'],'dropped',info['dropped'],' '.join('GDAE'[n['s']]+str(n['f']) for n in info['notes']))
    b.close()
