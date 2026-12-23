# Makes the hums: sound/hum.mp3 and its part of sound/bank.json. Run after tools/sounds.py.
# The library singer only sings "ah". This takes how his pitch and loudness wander while he holds a note, and gives them to a
# closed-mouth hum: strong low harmonics up to about 300 Hz, a gap near 900 Hz where the closed mouth swallows the sound, very little above.
import numpy as np,json,glob,re,subprocess,os
from scipy.signal import lfilter,butter
SR=44100; r=np.random.default_rng(4); D='/home/claude/sfzinstruments/legato_vocal_tutorial/Samples/vowel_sustain/a/'
def load(f): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,'f4').astype(float)
def human(f,hop=441,win=3528):   # pitch in cents around its middle, and loudness around its slow curve, 100 times a second
    a=load(f); a=a[np.argmax(np.abs(a)>np.abs(a).max()*.05):]; n=(len(a)-2*win)//hop; p=[];e=[]
    for i in range(n):
        x=a[i*hop:i*hop+win]*np.hanning(win); c=np.fft.irfft(np.abs(np.fft.rfft(x,8192))**2)[:1200]; lo=140; j=lo+int(np.argmax(c[lo:900])); d=(c[j-1]-c[j+1])/(2*(c[j-1]-2*c[j]+c[j+1])+1e-12); p.append(SR/(j+d)); e.append(np.sqrt((x**2).mean()))
    p,e=np.array(p),np.array(e); k=slice(12,None); m=np.median(p[k]); c=1200*np.log2(p/m); ok=np.abs(c)<120; c=np.interp(np.arange(len(c)),np.arange(len(c))[ok],c[ok]); s=np.convolve(np.pad(e,20,'edge'),np.ones(41)/41,'valid'); return c[12:],(e/s)[12:]
H=[]
for f in sorted(glob.glob(D+'*.wav')):
    c,e=human(f)
    if len(c)>150 and np.std(c)<45: slow=np.convolve(np.pad(c,30,'edge'),np.ones(61)/61,'valid'); H.append((np.clip(c-slow*.95-(c-slow*.95).mean(),-28,28),np.clip(e,.7,1.35)))   # keep the quick wobble, drop the slow drift: a hum has to sit in tune with the band
print(len(H),'performances, wander',round(float(np.mean([np.std(c) for c,_ in H])),1),'cents')
F=[0,150,260,340,480,650,900,1100,1500,2200,3000,4500,6500]; G=[-3,0,1.5,0,-7,-15,-27,-23,-26,-31,-38,-50,-70]
def hum(midi,perf,L=2.9):
    n=int(L*SR); c,e=perf; t=np.arange(n)/SR; k=np.linspace(0,1,len(c)); T=np.minimum(np.arange(n)/SR*100,2*len(c)-3); T=np.where(T<len(c)-1,T,2*(len(c)-1)-T)   # played forward, then back, so it never jumps
    cents=np.interp(T,np.arange(len(c)),c)*.6; amp=np.interp(T,np.arange(len(e)),e); f0=440*2**((midi-69)/12)*2**(cents/1200); ph=2*np.pi*np.cumsum(f0)/SR; out=np.zeros(n)
    for h in range(1,40):
        fh=440*2**((midi-69)/12)*h
        if fh>6400: break
        slow=lfilter(*butter(1,6/(SR/2)),r.normal(size=n)); slow=slow/slow.std()*.05*min(h,5)**.5   # every harmonic breathes a little by itself
        out+=10**(np.interp(f0*h,F,G)/20)*(1+slow)*np.sin(h*ph+r.uniform(0,6.28))
    b,a=butter(2,[250/(SR/2),1600/(SR/2)],'band'); air=lfilter(b,a,r.normal(size=n)); air*=out.std()/air.std()*10**(-33/20); out=(out+air)*amp
    rise=1-np.exp(-t/.022); rise*=np.minimum(1,t/.012); return out*rise
B=json.load(open('sound/bank.json')); buf=[np.zeros(int(.05*SR)),np.r_[.95,-.95,.9,-.9,np.zeros(int(.12*SR)-4)]]; zones=[]; keys=list(range(43,86,3)); q=0
for i,m in enumerate(keys):
    zl=0 if i==0 else m-1; zh=127 if i==len(keys)-1 else m+1
    for v in range(2):
        a=hum(m,H[q%len(H)]); q+=1; a=a*.12/np.sqrt((a[int(.12*SR):int(.9*SR)]**2).mean()); a[-6000:]*=np.linspace(1,0,6000); t=sum(map(len,buf))/SR; buf+=[a,np.zeros(int(.05*SR))]; zones.append([zl,zh,0,1,round(t,5),round(len(a)/SR,4),m])
a=np.concatenate(buf).astype('f4'); print('peak',round(float(np.abs(a[9000:]).max()),2)); subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-b:a','80k','sound/hum.mp3'],input=a.tobytes(),check=True)
for x in ('voice','voiceshort'):
    B['inst'].pop(x,None); B['packs'].pop(x,None)
    if os.path.exists(f'sound/{x}.mp3'): os.remove(f'sound/{x}.mp3')
B['inst']['hum']=dict(p='hum',z=zones); B['packs']['hum']=round(len(a)/SR,2); json.dump(B,open('sound/bank.json','w'),separators=(',',':')); print(len(zones),'hums',os.path.getsize('sound/hum.mp3')//1000,'KB')
