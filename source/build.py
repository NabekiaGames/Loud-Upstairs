"""python3 build.py            builds index.html next to the sound folder
python3 build.py release    also builds the GitHub folder, which runs by opening index.html, with the sounds packed into scripts.
                            In the GitHub repository, run it as python3 source/build.py release after a change in source/src"""
import re,sys,json,importlib.util,base64,hashlib,shutil,pathlib
r=pathlib.Path(__file__).resolve().parent; s=r/'src'; rd=lambda n:(s/n).read_text(encoding='utf-8')
head='''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Loud Upstairs</title>
<meta name="claude:search" content="Loud Upstairs is a band management game with a story in eight chapters. The player picks a genre and topic, sends cartoon musicians to write, record and mix songs in a room above a laundry, plays a tapping solo minigame, outgrows rival record labels and climbs the charts city after city. Bright cartoon studio seen at an angle. Similar to other music tycoon and simulation games.">
<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Lilita+One&family=Nunito:wght@700;800;900&display=swap">
<style>
'''
def page(extra=''):
    parts=[(n,rd(n+'.js')+(extra if n=='config' else '')) for n in 'config core data story chars scene audio engine saves ui ui2 main'.split()]
    js=''.join(f'\n<script>\n{re.sub(r"</(script)",r"<\\/\1",t,flags=re.I)}\n</script>' for _,t in parts)
    return head+rd('ui.css')+'\n</style></head><body>\n'+rd('shell.html')+js+'\n</body></html>\n'
if r.name!='source': out=page(); (r/'index.html').write_text(out,encoding='utf-8',newline='\n'); print(len(out))
build=int(re.search(r"build:(\d+)",rd('config.js')).group(1)); sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
def finish(d):   # the packed page (the pixel version since build 5), and the list the Windows app checks for updates
    spec=importlib.util.spec_from_file_location('pixelbuild',r/'pixel'/'build.py'); pixel=importlib.util.module_from_spec(spec); spec.loader.exec_module(pixel)
    (d/'index.html').write_text(pixel.page('\nLU.config.packed = true;\n'),encoding='utf-8',newline='\n')
    lines=[f"{build} {sha(d/'index.html')}"]+[f"{sha(f)} sound/{f.name}" for f in sorted((d/'sound').glob('*.js'))]
    (d/'version.txt').write_text('\n'.join(lines)+'\n',newline='\n'); print('build',build,len(lines),'files',round(sum((d/x).stat().st_size for x in ['index.html',*[l.split()[1] for l in lines[1:]]])/1e6,1),'MB')
if 'release' in sys.argv:
    if r.name=='source': finish(r.parent)          # inside the GitHub repository: the sounds are already packed next door
    else:
        d=r/'repo'; (d/'sound').mkdir(parents=True,exist_ok=True)
        give=lambda n,v:(d/'sound'/(n+'.js')).write_text('LU.audio._give('+json.dumps(n)+','+v+');\n',newline='\n')
        bank=json.loads((r/'sound'/'bank.json').read_text(encoding='utf-8')); give('bank',json.dumps(bank,separators=(',',':')))
        for n in bank['packs']: give(n,'"'+base64.b64encode((r/'sound'/(n+'.mp3')).read_bytes()).decode()+'"')
        shutil.copy(r/'CREDITS.md',d/'CREDITS.md'); o=d/'source'; shutil.rmtree(o,ignore_errors=True); o.mkdir(); shutil.copy(r/'build.py',o/'build.py')
        for k in ('src','tools','test','pixel'): shutil.copytree(r/k,o/k,ignore=shutil.ignore_patterns('*.png','__pycache__','chars','scene','lead') if k=='test' else shutil.ignore_patterns('__pycache__','index.html','sound'))
        finish(d)
