# Notes for the guitar: a Martin HD-28 (steel strings), sampled by Jeff Learman for the Discord SFZ GM Bank, CC0.
# https://github.com/sfzinstruments/Discord-SFZ-GM-Bank , folder "Discord GM/Melodic/026-Acoustic Guitar (steel)"
# python3 alat/gitar-nada.py that_folder      writes public/gitar/nada/<midi>.mp3
# The recordings are short and end in a loop. Here the loop is played out until the note has died away, falling as fast as the recording itself did.
import sys,os,glob,re,struct,subprocess
import numpy as np
src=sys.argv[1]; out=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','public','gitar','nada'); os.makedirs(out,exist_ok=True); L=6.5
def read(f):
    b=open(f,'rb').read(); i=12; x=loop=None
    while i+8<=len(b):
        k,n=b[i:i+4],struct.unpack('<I',b[i+4:i+8])[0]; d=b[i+8:i+8+n]
        if k==b'fmt ': _,ch,sr,_,_,bits=struct.unpack('<HHIIHH',d[:16])
        if k==b'data': x=(np.frombuffer(d[:n//2*2],'<i2')/32768 if bits==16 else np.frombuffer(d[:n//3*3],np.uint8).reshape(-1,3)@np.array([1,256,65536]))
        if k==b'smpl' and struct.unpack('<I',d[28:32])[0]: loop=struct.unpack('<II',d[44:52])
        i+=8+n+(n&1)
    if bits==24: x=np.where(x>=1<<23,x-(1<<24),x)/(1<<23)
    assert ch==1; return x.astype(float),sr,loop
for f in sorted(glob.glob(os.path.join(src,'MartinGM2_0*.wav'))):
    m=int(re.search(r'_0(\d+)_',f)[1])
    if m>74: continue
    x,sr,loop=read(f); a,b=loop; b+=1; N=int(L*sr); idx=np.arange(N); idx=np.where(idx<b,idx,a+(idx-b)%(b-a)); y=x[idx]
    rms=lambda t0,t1:np.sqrt(np.mean(x[int(t0*sr):int(t1*sr)]**2)); T=a/sr; r=np.log(rms(T-.35,T)/rms(T*.45-.175,T*.45+.175))/(T*.55); r=min(r,-.45) # how fast it falls
    t=np.arange(N)/sr; y*=np.where(t>b/sr,np.exp(r*(t-b/sr)),1); y*=np.clip((L-t)/.8,0,1); on=np.argmax(np.abs(y)>.02*np.abs(y).max()); y=y[max(0,on-int(.002*sr)):]; y[:60]*=np.linspace(0,1,60)
    y*=.10/np.sqrt(np.mean(y[:int(.6*sr)]**2)); y=np.clip(y,-.99,.99); o=os.path.join(out,f'{m}.mp3')
    subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar',str(sr),'-ac','1','-i','-','-c:a','libmp3lame','-b:a','64k','-ar','44100',o],input=(y*32767).astype('<i2').tobytes(),check=True); print(m,'loop',a,b,'fall/s %.2f'%r,'peak %.2f'%np.abs(y).max(),os.path.getsize(o))
