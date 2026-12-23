# sheet.py out.png cols width files... : puts screenshots side by side
import sys
from PIL import Image
o,c,w,*f=sys.argv[1:]; c=int(c); w=int(w); im=[Image.open(x).convert('RGB') for x in f]; im=[i.resize((w,i.height*w//i.width),Image.LANCZOS) for i in im]
h=max(i.height for i in im); r=-(-len(im)//c); s=Image.new('RGB',(c*(w+6),r*(h+6)),'white')
for k,i in enumerate(im): s.paste(i,(k%c*(w+6),k//c*(h+6)))
s.save(o)
