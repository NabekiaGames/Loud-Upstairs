import numpy as np,sys,wave,glob
B=[31,63,125,250,500,1000,2000,4000,8000,14000]
# typical finished records, relative to the 125 Hz band (dB per octave band)
REF=[-8,-1,0,-1.5,-3,-5,-7.5,-10,-14,-20]
print('%-12s'%'', *['%6d'%b for b in B],'  crest width'); print('%-12s'%'typical',*['%6.1f'%x for x in REF])
for f in sys.argv[1:] or sorted(glob.glob('/tmp/wav/*.wav')):
    w=wave.open(f); a=np.frombuffer(w.readframes(w.getnframes()),'<i2').reshape(-1,2)/32768; m=a.mean(1); n=8192; X=np.zeros(n//2+1); h=np.hanning(n)
    for i in range(0,len(m)-n,n//2): X+=(np.abs(np.fft.rfft(a[i:i+n,0]*h))**2+np.abs(np.fft.rfft(a[i:i+n,1]*h))**2)
    fr=np.fft.rfftfreq(n,1/44100); L=[10*np.log10(X[(fr>=b/1.414)&(fr<b*1.414)].sum()+1e-9) for b in B]; L=np.array(L)-np.mean(L[1:8])+np.mean(REF[1:8])
    side=(a[:,0]-a[:,1])/2; print('%-12s'%f.split('/')[-1][:-4],*['%6.1f'%x for x in L],'  %.1f  %.2f'%(20*np.log10(np.abs(m).max()/np.sqrt((m**2).mean())),np.sqrt((side**2).mean()/((m**2).mean()+1e-12))))
