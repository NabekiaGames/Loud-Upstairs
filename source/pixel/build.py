"""python3 pixel/build.py   builds the pixel version into pixel/index.html, from the same game code and saves as the first one.
Only drawing files are swapped (kit, icons, chars) and colours and lettering are changed on the way. The room is the first
version's angled room from src/scene.js, redrawn on a coarse grid by grid.js and the iso-*.js pieces. scene-front.js is the
earlier room seen from the front, kept but not used."""
import re,sys,shutil,pathlib,urllib.parse
P=pathlib.Path(__file__).resolve().parent; r=P.parent; src=lambda n:(r/'src'/n).read_text(encoding='utf-8'); px=lambda n:(P/'src'/n).read_text(encoding='utf-8')
C=dict(re.findall(r"(\w):'(#[0-9a-f]{6})'",re.search(r"const C = \{(.*?)\}",px('kit.js')).group(1))); rgb=lambda h:[int(h[i:i+2],16) for i in (1,3,5)]
def near(h,ok=None):
    R,G,B=rgb(h); best=None
    for k,v in C.items():
        if ok and k not in ok: continue
        x,y,z=rgb(v); m=(R+x)/2; dl=(R*.3+G*.59+B*.11)-(x*.3+y*.59+z*.11); d=(2+m/256)*(R-x)**2+4*(G-y)**2+(2+(255-m)/256)*(B-z)**2+dl*dl*2
        if best is None or d<best[0]: best=(d,v)
    return best[1]
FIX={**dict.fromkeys('#54e08e #3fd487 #3fdc8b #37c979 #2fc573 #35d07f #4fe08a #a9f5cb #bdf3d7'.split(),'l'),**dict.fromkeys('#2fa866 #1b8a4e'.split(),'g'),**dict.fromkeys('#ff4a3d #ff5a4c #ff2d2d #ff6b5e #c21f3a #b3261a'.split(),'r'),'#ffb8ae':'p'}
full=lambda h:h if len(h)>5 else '#'+''.join(c*2 for c in h[1:])
def css(t):
    t=re.sub(r'url\("data:image[^"]*"\)','none',t); t=re.sub(r'#([0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{4}|[0-9a-fA-F]{3})\b',lambda m:(lambda h:(C[FIX[h[:7].lower()]] if h[:7].lower() in FIX else near(h[:7]))+h[7:])(full(m.group(0))),t)
    size=lambda n:15 if n<=20 else 20 if n<=30 else 30 if n<=40 else 40
    t=re.sub(r'(font-size:|font:[^;{}]*?)(\d+(?:\.\d+)?)px',lambda m:m.group(1)+str(size(float(m.group(2))))+'px',t)
    return re.sub(r'text-shadow:(?!none)[^;}]*','text-shadow:0 2px 0 var(--ink)',t)
def rows(grid,s=1):
    out=[]
    for y,row in enumerate(grid):
        x=0
        while x<len(row):
            k=row[x]; n=1
            while x+n<len(row) and row[x+n]==k: n+=1
            if k in C: out.append(f"<path d='M{x} {y}h{n}v1h-{n}z' fill='{C[k]}'/>")
            x+=n
    return 'data:image/svg+xml,'+urllib.parse.quote(f"<svg xmlns='http://www.w3.org/2000/svg' width='{len(grid[0])*3}' height='{len(grid)*3}' viewBox='0 0 {len(grid[0])} {len(grid)}' shape-rendering='crispEdges'>"+''.join(out)+'</svg>',safe="/:=' ")
wall=['r'*15+'m'+'r'*15+'m']+['o'*0+'r'*15+'m'+'r'*15+'m']*6+['m'*32]+['r'*7+'m'+'r'*15+'m'+'r'*8]*7+['m'*32]; wall[1]='o'*3+'r'*12+'m'+'r'*15+'m'
def sock(a,b,c): return [x.replace('x','k') for x in ('....ss....','....ss....','.kkkkkkkk.','.k'+c*6+'k.','.k'+c*6+'k.','.k'+a*4+b*2+'k.','.k'+a*4+b*2+'k.','.k'+a*4+b*2+'k.','.k'+a*4+b*2+'k.','.k'+a*4+b*2+'kkkk','.k'+a*6+b*2+a+'k','.k'+a*8+b+'k','..k'+a*6+b+'kk','...kkkkkkk.')]
def shirt(a,b): return ['.....s........s.....','.....s........s.....','...kkkkkkkkkkkkkk...','..k'+a*4+'kkkkkk'+a*4+'k..','.k'+a*16+'k.','k'+a*18+'k','k'+a*3+'k'+a*10+'k'+a*3+'k','.kkkk'+a*3+'www'+a*4+'kkkk.']+['....k'+a*3+w+a*3+b+'k....' for w in ('w'+a+'w','www','w'+a+'w')]+['....k'+a*9+b+'k....']*5+['....k'+b*10+'k....','....kkkkkkkkkkkk....']
def line():
    g=[['.']*160 for _ in range(23)]
    for x,s in ((6,sock('y','o','r')),(24,sock('y','o','r')),(42,shirt('b','n')),(68,sock('l','g','w')),(86,sock('p','v','w')),(102,shirt('r','m')),(128,sock('c','b','y')),(144,sock('w','A','r'))):
        for j,row in enumerate(s):
            for i,k in enumerate(row):
                if k!='.' and x+i<160: g[j][x+i]=k
    return [''.join(a) for a in g]
def need(t,a,b):
    assert t.count(a)==1,(t.count(a),a[:70]); return t.replace(a,b)
def iso(t):
    # The first version's room, seen from above at an angle, drawn on a grid where one square is two of its units
    def cut(a,b,new):
        nonlocal t
        i=t.index(a); assert t.count(a)==1,a; j=t.index(b,i); t=t[:i]+new+t[j:]
    t=need(t,"let cv=null","let out=null, OX=null, cv=null")
    cut("function spr(key,bx,fn){","const blit =",px('iso-sprites.js'))
    cut("function resize(w,h,dpr){","function pan(dx)",px('iso-view.js'))
    cut("let shell=null;","// stage lamps hang",px('iso-bake.js'))
    cut("function floatSprite(f){","function fx(kind,o)",px('iso-floats.js'))
    cut("function energyBar(c,x,y,e){","function blit2(",px('iso-energy.js'))
    cut("function init(canvas){","const musicianPos=",px('iso-init.js'))
    t=need(t,"if(!LU.chars||!LU.chars.fan) return;","")
    t=need(t,"energyBar(c,e.sx,e.sy-(e.m.barY||118),e.m.energy??7)","energyBar(c,e.sx,e.sy-tall(e),e.m.energy??7)")
    t=need(t,"energyBar(c,p.x,p.y-122,e.m.energy??7)","energyBar(c,p.x,p.y-tall(e),e.m.energy??7)")
    t=need(t,"y=e.sy-132-f.t*46","y=e.sy-tall(e)-18-f.t*46")
    t=need(t,"LU.chars.fan(g,seed,{x:uu,y:h+30-r*13+uu*.5-hop,scale:FAN,t,excited:wild});","fan(g,seed,uu,h+30-r*13+uu*.5-hop,wild&&Math.sin(t*5+seed)>-.3);")
    t=need(t,"crowd={q:mk(w*V.k*1.02,(h+w*.5)*V.k*1.02)}","crowd={q:mk(w*V.k,(h+w*.5)*V.k)}")
    t=need(t,"drawBits(c,dt); c.setTransform(1,0,0,1,0,0); }","drawBits(c,dt); c.setTransform(1,0,0,1,0,0); show(); }")
    t=need(t,"const FONT = s => `${s}px \"Lilita One\",\"Baloo 2\",Impact,\"Arial Black\",sans-serif`;","const FONT = s => `${s}px \"Loud Pixel\",monospace`;")
    t=need(t,"statIcon,statIconURL,itemIcon,icons:Object.keys(ICON)","statIcon:IC.statIcon,statIconURL:IC.statIconURL,itemIcon:IC.itemIcon,icons:IC.ids")
    return t.replace("const {clamp,lerp,rng} = LU;","const {clamp,lerp,rng} = LU, IC = LU.pxIcons, PX = LU.px;",1)
def script(n):
    if n in ('kit','icons'): return px(n+'.js')
    if n=='pchars': return px('chars.js')
    if n=='grid': return px('grid.js')
    if n=='pscene': return iso(src('scene.js'))
    t=src(n+'.js')
    if n in ('core','data','story'): t=re.sub(r"(color|dark):'(#[0-9a-f]{6})'",lambda m:f"{m.group(1)}:'{near(m.group(2),'v y l r b'.split() if n=='core' and m.group(1)=='color' else None if m.group(1)=='dark' else 'oylpcsAb')}'",t)
    if n=='ui':
        t=need(t,"const ic = (n,size=20) => h('span.ic'","const ic = (n,size=20) => LU.pxIcons.ui(n,size), ic0 = (n,size=20) => h('span.ic'")
        i=t.index("function face(tier,size=30){"); j=t.index("const label",i) if "const label" in t[i:i+1600] else None
        t=need(t,"function face(tier,size=30){","function face(tier,size=30){ return LU.pxIcons.face(tier,size,tier==null?'Not tried yet':FACES[tier]); }\nfunction face0(tier,size=30){")
        t=need(t,"return pic(c,size,size,'item'); }","return c?pic(c,c.width/dpr(),c.height/dpr(),'item'):pic(c,size,size,'item'); }")
        t=need(t,"width:size,height:size,draggable:'false'","width:LU.pxIcons.snap(size,dpr()),height:LU.pxIcons.snap(size,dpr()),draggable:'false'")
    if n=='ui': t=need(t,"full(p,104,132,'idle')","full(p,86,108,'idle')")   # everybody at two pixels a square
    if n=='ui2': t=need(t,"row('Lilita One and Nunito','Google Fonts, SIL Open Font License 1.1')","row('Loud Pixel','Drawn square by square for this game')")
    return t
head='''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Loud Upstairs in pixels</title>
<meta name="claude:search" content="Loud Upstairs in pixels is a pixel art version of a band management game with a story in eight chapters. The player picks a genre and topic, sends musicians to write, record and mix songs in a brick room above a laundry seen from above at an angle, plays a tapping solo minigame and climbs the charts city after city. Drawn in a small set of colours like a classic 16-bit game.">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
'''
def page(extra=''):   # extra goes at the end of config; with it the page is the one players download, named plainly
  js=''.join(f'\n<script>\n{re.sub(r"</(script)",r"<\\/\1",script(n)+(extra if n=="config" else ""),flags=re.I)}\n</script>' for n in 'config core data story chars kit icons pchars grid pscene audio engine saves ui ui2 main'.split())
  style=px('font.css')+css(src('ui.css'))+'\n'+px('pixel.css').replace('BRICKS',rows(wall)).replace('SOCKS',rows(line()))
  h=head.replace('Loud Upstairs in pixels','Loud Upstairs') if extra else head
  return h+style+'\n</style></head><body>\n'+src('shell.html')+js+'\n</body></html>\n'
if __name__=='__main__':
  out=page(); (P/'index.html').write_text(out,encoding='utf-8',newline='\n')
  if not (P/'sound').exists():
    try: (P/'sound').symlink_to(r/'sound')
    except OSError: shutil.copytree(r/'sound',P/'sound')   # Windows without link rights
  print(len(out))
