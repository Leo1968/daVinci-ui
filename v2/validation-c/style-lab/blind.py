import json,random,os,shutil
from pathlib import Path as P
from PIL import Image,ImageDraw
t=P(os.environ['T'])
rows=json.load(open('manifest.json'))
rng=random.Random(1228)
arms=[0]*10+[1]*10
rng.shuffle(arms)
for x in (0,1):
 ids=[rows[2*i+(x^arm)]['id'] for i,arm in enumerate(arms)]
 rng.shuffle(ids)
 for n in range(5):
  img=Image.new('RGB',(1600,1080),'white')
  for i,k in enumerate(ids[n*4:n*4+4]):
   f=t/'style'/k/'index-desktop-light.png'
   d=P('screens');d.mkdir(exist_ok=True)
   shutil.copyfile(f,d/(k+'.png'))
   a=Image.open(f);a.thumbnail((795,506))
   left,top=i%2*800,i//2*540
   img.paste(a,(left,top+24));ImageDraw.Draw(img).text((left+8,top+3),k,fill='black')
  img.save(t/'blind'/f'{x}-{n}.png')
