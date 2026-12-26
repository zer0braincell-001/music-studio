# Renders a strip of frames in a headless Chrome, to look at the hands.
# python3 alat/bidik.py file.mid start step count look out.jpg      look: human_cine bone_cine human_water bone_water
import sys,http.server,threading,os,base64,io
from playwright.sync_api import sync_playwright
from PIL import Image
f,t0,st,n,look,out=os.path.abspath(sys.argv[1]),float(sys.argv[2]),float(sys.argv[3]),int(sys.argv[4]),sys.argv[5],os.path.abspath(sys.argv[6])
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','public'))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),Q); threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as pw:
    b=pw.chromium.launch(channel='chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']); p=b.new_page(viewport={'width':1300,'height':800}); p.goto(f'http://127.0.0.1:{srv.server_port}/'); p.wait_for_selector('#msg',state='hidden',timeout=90000)
    p.set_input_files('#file',f); p.wait_for_timeout(1800); p.evaluate("document.querySelector('[aria-label=Jeda]')?.click()"); ims=[]
    for i in range(n):
        d=p.evaluate(f"(()=>{{const e=window.__e;e.setSize(1280,720);e.render('{look}',{t0+i*st});return document.querySelector('#c').toDataURL('image/jpeg',.9)}})()"); ims.append(Image.open(io.BytesIO(base64.b64decode(d.split(',')[1]))).resize((640,360)))
    w=Image.new('RGB',(640*min(4,n),360*((n+3)//4))); [w.paste(im,((i%4)*640,(i//4)*360)) for i,im in enumerate(ims)]; w.save(out); b.close()
