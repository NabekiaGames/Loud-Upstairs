# Second look at every recorded note: where the sung or played pitch is off its label, move the label. Run after tools/sounds.py.
import json,subprocess,numpy as np,sys
b=json.load(open('sound/bank.json')); sr=22050
def ac(d,f):
    W=max(1500,int(sr/f*10)); 
    if len(d)<W+int(sr/f*1.3)+2: W=len(d)-int(sr/f*1.3)-2
    if W<600: return 0,0
    best=(-2,0)
    for c in range(-250,251,5):
        l=sr/f*2**(-c/1200); k=int(l); q=l-k; x=d[:W]; y=d[k:k+W]*(1-q)+d[k+1:k+W+1]*q
        v=(x@y)/np.sqrt((x@x)*(y@y)+1e-12)
        if v>best[0]: best=(v,c)
    return best
for n,I in b['inst'].items():
    a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'sound/{I["p"]}.mp3','-ac','1','-ar',str(sr),'-f','f32le','-'],capture_output=True).stdout,np.float32)
    seen=set()
    for z in I['z']:
        if z[4] in seen: continue
        seen.add(z[4]); f=440*2**((z[6]-69)/12); r=[]
        for t0 in (.08,.2,.35,.6):
            if t0+.12>z[5]: continue
            s=int((z[4]+t0)*sr); r.append(ac(a[s:s+int(min(.5,z[5]-t0)*sr)],f))
        good=[c for v,c in r if v>.8]
        if good and abs(np.median(good))>18 and n not in ('glock','vibes'):
            m=float(np.median(good))/100; old=z[4]; print(n,z[:2],round(m,2))
            for q in I['z']:
                if q[4]==old: q[6]=round(q[6]+m,2)
json.dump(b,open('sound/bank.json','w'),separators=(',',':'))
