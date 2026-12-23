# Builds sound/*.mp3 and sound/bank.json from free sample libraries cloned next to this project (see CREDITS.md).
# Each instrument is one mp3 holding all its notes end to end. Every mp3 starts with a click, which the game finds after decoding,
# so the notes line up whatever padding the mp3 format adds.
import numpy as np,subprocess,glob,re,json,os,sys
H='/home/claude/'; Z=H+'sfzinstruments/'; V=H+'sgossner/vsco-2-ce/'; C=H+'sgossner/vcsl/'; SR=44100; N=dict(c=0,d=2,e=4,f=5,g=7,a=9,b=11)
def load(f,ch=1):
    r=subprocess.run(['ffmpeg','-v','error','-i',f,'-ac',str(ch),'-ar',str(SR),'-f','f32le','-'],capture_output=True); a=np.frombuffer(r.stdout,'f4').copy()
    if not len(a): raise SystemExit('empty '+f)
    return a
def note(s,rx=r'(?:^|_|\s)([A-Ga-g])(#|b)?(-?\d)(?=[_.])'):
    m=re.search(rx,os.path.basename(s))
    if not m: return None
    n=N[m[1].lower()]+(1 if m[2]=='#' else -1 if m[2]=='b' else 0); return n+12*(int(m[3])+1)
def f0err(a,midi):   # how far (in semitones, any octave) the recording is from its label
    i=int(.18*SR) if len(a)>.6*SR else int(.04*SR); w=min(8192,len(a)-i-1)
    x=a[i:i+w]*np.hanning(w); F=np.abs(np.fft.rfft(x,1<<17))
    ac=np.fft.irfft(np.abs(np.fft.rfft(x,1<<15))**2); ac/=ac[0]; best=None
    for k in (2,1,0,-1):
        P=SR/(440*2**((midi+12*k-69)/12)); lo,hi=int(P*2**(-.9/12)),int(P*2**(.9/12))+2
        if hi>=w*.7: continue
        j=lo+int(np.argmax(ac[lo:hi])); v=ac[j]/(1-j/w*.9)
        if 0<j<len(ac)-1: d=(ac[j-1]-ac[j+1])/(2*(ac[j-1]-2*ac[j]+ac[j+1])+1e-12)
        else: d=0
        if j<=0: continue
        if best is None or v>best[0]*1.12: best=(v,k,12*np.log2(P/(j+d)))
    return best
def onset(a,th=.012,pre=.002):
    p=np.abs(a).max(); i=int(np.argmax(np.abs(a)>p*th)); return a[max(0,i-int(pre*SR)):]
def fade(a,s=.03):
    n=min(len(a),int(s*SR)); a=a.copy(); a[-n:]*=np.linspace(1,0,n)**1.5; return a
def loopify(a,ls=.9,end=3.2):   # find a loop whose ends match, and blend them so it cannot click
    L=len(a)/SR
    if L<1.1: return a,None
    end=min(end,L-.12); ls=min(ls,end*.45); s=int(ls*SR); w=int(.09*SR); ref=a[s-w:s]; lo=int((end-.35*(end-ls))*SR); seg=a[lo-w:int(end*SR)]
    c=np.correlate(seg,ref,'valid'); en=np.sqrt(np.convolve(seg**2,np.ones(w),'valid')*(ref**2).sum()+1e-9); e=lo+int(np.argmax(c/en)); e=min(e,int(end*SR)); a=a.copy(); g=np.linspace(0,1,w)
    r1=np.sqrt((a[e-w:e]**2).mean()); r0=np.sqrt((ref**2).mean()); a[e-w:e]=a[e-w:e]*np.sqrt(1-g)+ref*np.sqrt(g)*min(1.5,r1/(r0+1e-9)*.5+.5); return a[:e+int(.02*SR)],(s/SR,e/SR)
PACK={}; META=dict(sr=SR,packs={},inst={},drums={}); LOG=[]
def add(pack,a):
    p=PACK.setdefault(pack,[np.zeros(int(.05*SR),'f4'),np.r_[.95,-.95,.9,-.9,np.zeros(int(.12*SR)-4)].astype('f4')]); t=sum(map(len,p))/SR; p+=[a.astype('f4'),np.zeros(int(.05*SR),'f4')]; return round(t,5)
def inst(name,files,length=3,loop=None,mode='rms',lo=0,hi=127,step=3,layers=None,rr=1,pack=None,rx=None,tune=True,offs=None,eq=None):
    '''files: list of (path, layer number). Keeps about one note per `step` semitones.'''
    lay={}
    files=[x for x in files if (note(x[0],rx) if rx else note(x[0])) is not None]
    if not files: LOG.append('NOTHING for '+name); return
    for f,v in files: lay.setdefault(v,{}).setdefault(note(f,rx) if rx else note(f),[]).append(f)
    ks=[]
    some=[(f,n) for v in lay for n in lay[v] for f in lay[v][n][:1]][::max(1,sum(map(len,lay.values()))//9)]
    for f,n in some: r=f0err(onset(load(f)),n); ks.append(r[1] if r else 0)
    k=max(set(ks),key=ks.count) if offs is None else offs; lay={v:{n+12*k:x for n,x in d.items()} for v,d in lay.items()}; vs=sorted(lay); out=[]; bad=[]
    for vi,v in enumerate(vs):
        ns=[n for n in sorted(lay[v]) if lo<=n<=hi]; keep=[]
        for n in ns:
            if not keep or n-keep[-1]>=step: keep.append(n)
        for i,n in enumerate(keep):
            zl=0 if i==0 else (keep[i-1]+n)//2+1; zh=127 if i==len(keep)-1 else (n+keep[i+1])//2
            for f in sorted(lay[v][n])[:rr if type(rr) is int else rr[vi]]:
                a=onset(load(f)); r=f0err(a,n) if tune else None; cents=0
                if r and r[0]>.35 and abs(r[2])<.6 and r[1] in(0,1,-1): cents=r[2]
                else: bad.append(n)
                if eq: a=eq(a)
                a=a[:int(length*SR)]; lp=None
                if loop: a,lp=loopify(a,*loop)
                if mode=='rms': seg=a[int(.12*SR):int(.9*SR)] if len(a)>.5*SR else a; g=.12/(np.sqrt((seg**2).mean())+1e-9); g=min(g,.95/np.abs(a).max())
                else: g=.8/np.abs(a).max()
                a=(a if lp else fade(a,min(.25,len(a)/SR*.3)))*g; t=add(pack or name,a); z=[zl,zh,round(vi/len(vs),2),round((vi+1)/len(vs),2),t,round(len(a)/SR,4),round(n+cents,3)]
                if lp: z+=[round(t+lp[0],5),round(t+lp[1],5)]
                out.append(z)
    META['inst'][name]=dict(p=pack or name,z=out); LOG.append(f'{name}: {len(out)} notes {min(z[6] for z in out):.0f}-{max(z[6] for z in out):.0f}, label octave {k:+d}, {len(vs)} layers, unsure {sorted(set(bad))}')
def mix(parts):
    A=[(onset if False else (lambda x:x))(load(f))*g for f,g in parts]; n=max(map(len,A)); o=np.zeros(n,'f4')
    for a in A: o[:len(a)]+=a
    return o
def drum(kit,name,layers,length,gain=1,th=.03):
    '''layers: quiet to loud, each a list of alternates, each a list of (microphone file, level)'''
    out=[]; n=len(layers)
    for i,alts in enumerate(layers):
        for parts in alts:
            a=onset(mix(parts),th,.001)[:int(length*SR)]; a=fade(a,min(.3,length*.4))*(.85*gain/np.abs(a).max()); out.append([round(i/n,2),round((i+1)/n,2),add(kit,a),round(len(a)/SR,4)])
    META['drums'].setdefault(kit,{})[name]=out
g=lambda p:sorted(glob.glob(p.replace('[','[[]') if '[' in p else p)); L=lambda p,v=0:[(f,v) for f in g(p)]
# ---------- keys
S=Z+'splendidgrandpiano/Samples/'; inst('piano',L(S+'Mp *.flac',0)+[(f,1) for f in g(S+'M[Ff] *.flac')+g(S+'Mf *.flac')+g(S+'MF *.flac')]+L(S+'FF *.flac',2),3.6,mode='peak',lo=28,hi=98,step=5,rx=r'\s([A-G])(#|b)?(\d)')
inst('honky',L(C+'Chordophones/Zithers/Upright Piano, Knight/Sustains/Player_vl2_rr1_*.wav'),2.4,mode='peak',lo=36,hi=90,step=5)
E_=[f for f in g(Z+'jlearman.jrhodes3c/jRhodes3c-looped-flac-sfz/*-mono.flac')]; 
def rho():
    d={}
    for f in E_: m=re.search(r'__([A-G]b?\d)_(\d+)-',f); d.setdefault(m[1],[]).append((int(m[2]),f))
    o=[]
    for n,l in d.items():
        l=sorted(l,key=lambda x:x[0]); 
        lv=sorted(((np.abs(load(f)).max(),f) for _,f in l)); o.append((lv[max(0,len(lv)//2-1)][1],0)); o.append((lv[-1][1],1))
    return o
inst('ep',rho(),3.2,mode='peak',lo=28,hi=96,step=4,rx=r'__([A-G])(#|b)?(\d)')
I='Idiophones/Struck Idiophones/'; inst('vibes',L(C+I+'Vibraphone/Soft Mallets/*_v2_rr1_*.wav') or L(C+I+'Vibraphone/Soft Mallets/*.wav'),2.6,mode='peak',step=4); inst('glock',L(C+I+'Glockenspiel/glock_medium*.wav'),1.8,mode='peak',step=4); inst('marimba',L(C+I+'Marimba/*_loud_*.wav'),1.2,mode='peak',step=4)
F=C+'Aerophones/Free Aerophones/Harmonica-Hohner-Super64/Sustains/'; inst('harmonica',L(F+'Vib/*.wav'),4,(1,3.4),step=3,lo=48,hi=96); inst('reeds',L(F+'Normal/*.wav'),4,(1,3.2),step=3,lo=40,hi=96)
# ---------- guitars and basses
inst('steel',L(Z+'discord-sfz-gm-bank/Discord GM/Melodic/026-Acoustic Guitar (steel)/*.wav'),3,mode='peak',step=3,rx=r'_([A-G])(#|b)?(\d)_1\.')
E1=Z+'karoryfer.emilyguitar/notes/'; inst('emily',L(E1+'*_mp_rr[12].wav',0)+L(E1+'*_f_rr[12].wav',1) if 0 else [(f,0) for f in glob.glob(E1+'*_mp_rr[12].wav')]+[(f,1) for f in glob.glob(E1+'*_f_rr[12].wav')],2.6,mode='peak',step=3,rr=(1,2))
A1=Z+'karoryfer.shinyguitar/Samples/'; inst('jazzgtr',[(f,0) for f in glob.glob(A1+'electric/*_vl3_rr[12]_2.wav')],2,mode='peak',step=3,rr=1); inst('archtop',[(f,0) for f in glob.glob(A1+'acoustic/*_vl3_rr1_*.wav')],2.2,mode='peak',step=3)
G1=Z+'karoryfer.growlybass/'; inst('bass',[(f,0) for f in glob.glob(G1+'sustain/*_p_rr[12].wav')]+[(f,1) for f in glob.glob(G1+'sustain/*_f_rr[12].wav')],1.9,mode='peak',lo=24,hi=62,step=3,rr=(1,2)); inst('bassshort',[(f,0) for f in glob.glob(G1+'staccato/*_rr[12].wav')],.7,mode='peak',lo=24,hi=68,step=3,rr=2)
inst('upright',[(f,0) for f in glob.glob(Z+'karoryfer.meatbass/Samples/pizz/*_vl3_rr[12].wav')],2.2,mode='peak',lo=24,hi=62,step=3,rr=2)
inst('banjo',[(f,0) for f in g(C+'Chordophones/Composite Chordophones/Strumstick/Finger/*_vl1_rr1.wav')],1.6,mode='peak',step=2)
# ---------- winds and strings
inst('trumpet',L(V+'Brass/Trumpet/susvib/*_v1_*.wav',0),3.4,(1,3),step=3); inst('trumpetshort',L(V+'Brass/Trumpet/stac/*_v[1]_rr1.wav',0) if 0 else [(f,0) for f in glob.glob(V+'Brass/Trumpet/stac/*_v2_rr[12].wav')] or [(f,0) for f in glob.glob(V+'Brass/Trumpet/stac/*_v1_rr[12].wav')],.6,step=3,rr=2)
inst('mutetpt',L(V+'Brass/Trumpet/harmonM-sus/*.wav'),3.2,(1,2.9),step=3); inst('trombone',L(V+'Brass/Tenor Trombone/sus/*_v2_1.wav') ,3.2,(1,2.8),step=3); inst('tromboneshort',L(V+'Brass/Tenor Trombone/stac/*_v3_rr1.wav'),.6,step=3); inst('tuba',L(V+'Brass/Tuba/sus/*_v2_rr1_Mid.wav') if len(g(V+'Brass/Tuba/sus/*_v2_rr1_Mid.wav'))>3 else L(V+'Brass/Tuba/sus/*_v1_rr1_Mid.wav'),1.6,step=3); inst('tubashort',L(V+'Brass/Tuba/stac/*_v2_rr1_Sum.wav'),.6,step=3)
R=C+'Aerophones/Reed Aerophones/Tenor Saxophone/'; inst('tenor',L(R+'Vibrato/*.wav'),3.6,(1.2,3.2),step=3); inst('tenorshort',L(R+'Staccato/*_vl2_*.wav'),.6,step=3); inst('alto',[(f,0) for f in glob.glob(Z+'karoryfer.weresax/Samples/alto/*_f_rr1_dnm.wav')],3,(1,2.7),step=3)
inst('clarinet',L(V+'Woodwinds/Clarinet/susLong/*.wav'),3.4,(1,3),step=3); inst('flute',L(V+'Woodwinds/Flute/susvib/*_1.wav'),3.2,(1,2.9),step=3); inst('fiddle',L(V+'Strings/Solo Violin/Arco Vib/*_f.wav'),3.4,(1,3),step=3)
inst('violins',L(V+'Strings/Violin Section/susVib/*_v1*.wav'),4.6,(1.3,4.2),step=4); inst('lowstr',L(V+'Strings/Cello Section/susvib/*_v1_*.wav'),4.6,(1.3,4.2),step=4); inst('stringshort',L(V+'Strings/Violin Section/Spic/*_rr1.wav') or L(V+'Strings/Violin Section/Spic/*.wav'),.5,step=4)
O=Z+'legato_vocal_tutorial/Samples/'; vo=glob.glob(O+'vowel_sustain/a/*rr[12].wav') or glob.glob(O+'vowel_sustain/a/*.wav'); inst('voice',[(f,0) for f in sorted(vo)],3.4,(1,3),step=2,rr=2); inst('voiceshort',[(f,0) for f in sorted(glob.glob(O+'vowel_short/a/*_rr[12].wav'))],.5,step=2,rr=2)
# ---------- drums
B=Z+'karoryfer.big-rusty-drums/Samples/'
def rusty(name,path,stem,mics,vls,length,rrs=(1,2,3),gain=1,ext='flac'): drum('rock',name,[[[(f'{B}{path}/{m}/{stem}_vl{v}_rr{r}.{ext}',l) for m,l in mics] for r in rrs if os.path.exists(f'{B}{path}/{mics[0][0]}/{stem}_vl{v}_rr{r}.{ext}')] for v in vls],length,gain)
stem=lambda p:re.sub(r'_vl.*','',os.path.basename(sorted(glob.glob(B+p+'/*_vl*'))[0]))
rusty('k','kick_24/kick',stem('kick_24/kick/kick'),[('kick',1),('oh',.5),('sn',.25)],(4,8,12),.8); 
for nm,p,mics,vls,ln in [('s','snare_14/center',[('top',1),('btm',.5),('oh',.8)],(3,6,10),.8),('rs','snare_14/rimshot',[('top',1),('btm',.5),('oh',.9)],(3,6),.8),('ss','snare_14/sidestick',[('top',1),('oh',.8)],(2,4),.4),('h','hihat_14/tc',[('cl',.6),('oh',1)],(2,4,7),.22),('ho','hihat_14/open',[('cl',.6),('oh',1)],(2,5),1.3),('hh','hihat_14/ho',[('cl',.6),('oh',1)],(2,4),.8),('t1','tom_14/center',[('cl',1),('oh',.6)],(3,6),1),('t2','tom_15/center',[('cl',1),('oh',.6)],(3,6),1.1),('t3','tom_18/center',[('cl',1),('oh',.6)],(3,7),1.3),('crash','crash_17/cr',[('oh',1),('cl',.3)],(3,5),2.8),('ride','ride_22/rd',[('oh',1),('cl',.4)],(2,4),1.6),('bell','ride_22/bl',[('oh',1),('cl',.4)],(3,),1.4),('china','china_18/cn',[('oh',1),('cl',.3)],(4,),2)]:
    if not glob.glob(B+p+'/*'):
        alt=[d for d in glob.glob(B+p.split('/')[0]+'/*')]; print('missing',p,[os.path.basename(x) for x in alt]); continue
    rusty(nm,p,stem(p+'/'+mics[0][0]),mics,vls,ln,(1,2,3) if nm in 'k s h rs' else (1,2))
drum('brush','s',[[[(f,1) for f in [x]+[x.replace('/top/','/oh/')]] for x in g(B+f'snare_14/brush/top/sn_b_vl{v}_rr[12].flac'.replace('[12]','*'))[:2]] for v in (2,5,8)],.5); drum('brush','stir',[[[(x,1)] for x in glob.glob(B+'snare_14/bstir/top/sn_stir_dl3_rr*.wav')[:3]]],.6)
D=Z+'virtuosity_drums/Samples/'
def virt(name,files,length,mics): drum('studio',name,[[[(D+m+'/'+(d+'/'+m+'_'+f)+'.flac',l) for m,l in mics if os.path.exists(D+m+'/'+d+'/'+m+'_'+f+'.flac')] for d,f in alts] for alts in files],length)
virt('k',[[('kick',f'kick_snon_vl{v}_rr{r}') for r in (1,2,3)] for v in (2,3,4)],.7,[('kickmic',1),('mid',.7)])
virt('s',[[('snare',f'snare_center_vl{v+j}') for j in (0,1,2)] for v in (6,17,30)],.7,[('snaremic',1),('mid',.8),('oh',.5)]); virt('rs',[[('snare',f'snare_rimshot_vl{v}') for v in (4,5)],[('snare',f'snare_rimshot_vl{v}') for v in (8,9)]],.7,[('snaremic',1),('mid',.8),('oh',.5)]); virt('ss',[[('snare',f'snare_crossstick_vl{v}') for v in (5,6)],[('snare',f'snare_crossstick_vl{v}') for v in (13,14)]],.4,[('snaremic',1),('mid',.8),('oh',.4)])
virt('h',[[('hh',f'hh_closed_vl{v}_rr{r}') for r in (1,2,3)] for v in (1,2,3)],.25,[('oh',1),('mid',.6)]); virt('ho',[[('hh',f'hh_open_vl{v}_rr{r}') for r in (1,2)] for v in (1,3)],1.2,[('oh',1),('mid',.6)]); virt('hp',[[('hh',f'hh_pedal_vl{v}_rr1') for v in (1,2)]],.25,[('oh',1),('mid',.8)])
virt('ride',[[('ride',f'ride_ride_vl{v}_rr{r}') for r in (1,2)] for v in (1,2,3)] if glob.glob(D+'mid/ride/mid_ride_ride_vl1_rr1*') else [[('flatride',f'flatride_ride_vl{v}_rr{r}') for r in (1,2)] for v in (1,2,3)],1.6,[('oh',1),('mid',.6)]); virt('bell',[[('ride',f'ride_bell_vl2_rr{r}') for r in (1,2)]],1.3,[('oh',1),('mid',.6)]); virt('crash',[[('crash',f'crash_crash_vl{v}_rr1')] for v in (2,3)],2.6,[('oh',1),('mid',.5)])
for nm,d in (('t1','htom'),('t3','ltom')):
    q=sorted(glob.glob(D+f'mid/{d}/*_vl*')); vs=sorted({int(re.search(r'_vl(\d+)',f)[1]) for f in q}); st=re.sub(r'_vl.*','',os.path.basename(q[0]))[4:]; pick=[vs[len(vs)//3],vs[-2 if len(vs)>2 else -1]]; virt(nm,[[(d,os.path.basename(f)[4:-5]) for f in q if re.sub(r'_vl.*','',os.path.basename(f))[4:]==st and f'_vl{v}_' in f.replace('.flac','_')][:2] for v in pick],1,[('mid',1),('oh',.6)])
M=C+'Membranophones/Struck Membranophones/'; one=lambda k,n,fs,l,gain=1:drum(k,n,[[[(f,1)] for f in fs]],l,gain)
J=C+I; one('perc','congaH',g(M+'Conga/Quinto_HitN_v3_*'),.6); one('perc','congaL',g(M+'Conga/Conga_HitN_v3_*')+g(M+'Conga/Tumba_HitN_v3_*'),.8); one('perc','slap',g(M+'Conga/Quinto_HitFM1_v2_*'),.4); one('perc','bongo',g(M+'Bongos/BongoH_Hit1_v3_*'),.5); one('perc','tamb',g(J+'Tambourine 1/Tamb1_Hit_v*'),.4); one('perc','shake',g(J+'Shaker, Small/Mid_ShakerHighFaster_Down_*')+g(J+'Shaker, Small/Mid_ShakerHighFaster_Up_*'),.18); one('perc','clave',g(J+'Claves/Claves1_Hit_v3*')+g(J+'Claves/Claves1_Hit_v2*'),.3); one('perc','cowbell',g(J+'Cowbells/Cowbell1_Normal_v*'),.5); one('perc','clap',g(J+'Claps/Clap_rr*'),.5)
Q=H+'sonic-pi-net/sonic-pi/etc/samples/'; qs=lambda *n:[Q+x+'.flac' for x in n]
for n,f,l in [('k808',['bd_808'],1.2),('khouse',['bd_haus'],.5),('ktek',['bd_tek'],.5),('kfat',['bd_fat'],.6),('sn',['sn_dolf'],.5),('snlo',['elec_lo_snare'],.4),('snhi',['elec_hi_snare'],.4),('hat',['hat_zild','hat_raw'],.14),('hato',['drum_cymbal_open'],.6),('tick',['elec_tick'],.1),('blip',['elec_blip2'],.2),('scratch',['vinyl_scratch'],.4),('hiss',['vinyl_hiss'],5),('zap',['elec_twip'],.3)]: one('elec',n,qs(*f),l)
print('\n'.join(LOG)); tot=0
for f in glob.glob('sound/*'): os.remove(f)
for p,l in PACK.items():
    a=np.concatenate(l); r=subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-b:a','128k' if p in('rock','studio','perc','elec','brush') else '96k','sound/%s.mp3'%p],input=a.tobytes()); META['packs'][p]=round(len(a)/SR,2); tot+=os.path.getsize('sound/%s.mp3'%p)
json.dump(META,open('sound/bank.json','w'),separators=(',',':')); print('total MB',tot/1e6,{p:round(os.path.getsize('sound/%s.mp3'%p)/1e3) for p in PACK}); print({k:{n:len(z) for n,z in v.items()} for k,v in META['drums'].items()})
