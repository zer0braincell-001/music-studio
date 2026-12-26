#!/usr/bin/env python3
"""Pictures of the piano hands from any side, in one strip.
python3 alat/samping.py lagu.mid hasil.jpg human_cine 5.7,7,7.4 [x,y,z, lihat x,y,z, sudut]"""
import sys,http.server,threading,os,base64,io
from playwright.sync_api import sync_playwright
from PIL import Image
f,out,look=os.path.abspath(sys.argv[1]),os.path.abspath(sys.argv[2]),sys.argv[3]; T=[float(x) for x in sys.argv[4].split(',')]; cam=sys.argv[5] if len(sys.argv)>5 else '-.55,.12,.30,.10,.03,.20,40'; os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','public'))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),Q); threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as pw:
    b=pw.chromium.launch(channel='chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']); p=b.new_page(viewport={'width':1300,'height':800}); p.on('pageerror',lambda x:print('ERR',str(x)[:300])); p.goto(f'http://127.0.0.1:{srv.server_port}/'); p.wait_for_function("window.__e&&msg.hidden",timeout=90000)
    p.set_input_files('#file',f); p.wait_for_timeout(1800); p.evaluate("document.querySelector('[aria-label=Jeda]')?.click()"); ims=[]
    if cam: p.evaluate("v=>{const e=window.__e,c=e.cam,u=c.updateMatrixWorld; c.updateMatrixWorld=function(...a){this.position.set(...v.slice(0,3)); this.up.set(0,1,0); const M=this.matrix.constructor; const m=new M().lookAt(this.position,this.position.clone().set(...v.slice(3,6)),this.up); this.quaternion.setFromRotationMatrix(m); this.fov=v[6]; this.updateProjectionMatrix(); return u.apply(this,a)}}",[float(x) for x in cam.split(',')])
    for t in T:
        d=p.evaluate(f"(()=>{{const e=window.__e;e.setSize(1280,720);e.render('{look}',{t});return document.querySelector('#c').toDataURL('image/jpeg',.9)}})()"); ims.append(Image.open(io.BytesIO(base64.b64decode(d.split(',')[1]))).resize((640,360)))
    w=Image.new('RGB',(640*len(ims),360)); [w.paste(im,(i*640,0)) for i,im in enumerate(ims)]; w.save(out); b.close()
