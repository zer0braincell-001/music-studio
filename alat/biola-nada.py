# Bakes the violin sounds of the app from VSCO 2 Community Edition (CC0, github.com/sgossner/VSCO-2-CE).
# Every sound is brought to pitch and level, starts just before the note speaks, and ends in a seamless loop.
# python3 alat/biola-nada.py "VSCO-2-CE/Strings/Solo Violin/Arco Vib" public/biola/nada
import sys,glob,re,os,json,subprocess,numpy as np
from scipy.io import wavfile
SR=44100; PC=dict(C=0,E=4,G=7,A=9); out=sys.argv[2]; os.makedirs(out,exist_ok=True); info={}
def pitch(x,g):
    a=x[SR//4:SR//4+SR]; X=np.abs(np.fft.rfft(a*np.hanning(len(a)),1<<19)); q=np.fft.rfftfreq(1<<19,1/SR); f=440*2**((g-69)/12); k=(q>f*.955)&(q<f*1.047); w=X[k]**2; w[w<w.max()*.2]=0; return 69+12*np.log2((q[k]*w).sum()/w.sum()/440)
for f in sorted(glob.glob(sys.argv[1]+'/*_f.wav')):
    n,o=re.search(r'_([A-G])(\d)_f\.wav',f).groups(); sr,x=wavfile.read(f); assert sr==SR; x=x.astype(np.float32)/32768; m=x.mean(1) if x.ndim>1 else x; g=12*(int(o)+1)+PC[n]
    e=np.sqrt(np.convolve(m**2,np.ones(441)/441,'same')); st=int(np.argmax(e>.35*np.percentile(e,90))); p=pitch(m[st:],g); r=2**((g-p)/12); y=np.interp(np.arange(max(0,st-int(.06*SR))*1.0,len(m)-2,r),np.arange(len(m)),m).astype(np.float32)
    e=np.sqrt(np.convolve(y**2,np.ones(4410)/4410,'same')); last=len(y)-int(np.argmax(e[::-1]>.55*np.median(e[SR//2:2*SR]))); X=int(.45*SR); end=min(last,int(4.6*SR)); a=int(1.0*SR); y=y[:end].copy()
    # level out the swell of the player, so that the loop does not breathe
    lv=np.interp(np.arange(end),np.arange(0,end,2205),[np.sqrt((y[max(0,i-6000):i+6000]**2).mean()) for i in range(0,end,2205)]); k=np.clip((np.arange(end)-.35*SR)/(.5*SR),0,1); ref=np.median(lv[SR//2:]); y*=(ref/lv)**(k*.85)*.12/ref
    t=np.linspace(0,np.pi/2,X); y[end-X:]=y[end-X:]*np.cos(t)+y[a-X:a]*np.sin(t); y=np.clip(y,-1,1)
    tmp='/tmp/_n.wav'; wavfile.write(tmp,SR,(y*32767).astype(np.int16)); subprocess.run(['ffmpeg','-y','-loglevel','error','-i',tmp,'-ac','1','-b:a','80k',f'{out}/{g}.mp3'],check=True); info[g]=[round(a/SR,4),round(end/SR,4)]; print(n+o,'koreksi %.2f'%(g-p),'panjang %.2f'%(end/SR),'puncak %.2f'%np.abs(y).max())
json.dump(info,open(out+'/nada.json','w'))
