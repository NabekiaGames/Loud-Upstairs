# Turns the packed sounds of the GitHub repository back into mp3 files: python3 unpack.py path/to/sound out-folder
import sys,re,base64,pathlib
a,o=map(pathlib.Path,sys.argv[1:3]); o.mkdir(parents=True,exist_ok=True)
for f in a.glob('*.js'):
    v=re.fullmatch(r'LU\.audio\._give\("(\w+)",(.*)\);\s*',f.read_text(),re.S)
    if v[1]=='bank': (o/'bank.json').write_text(v[2])
    else: (o/(v[1]+'.mp3')).write_bytes(base64.b64decode(v[2].strip('"')))
