import os,json
from PIL import Image,ImageDraw
from pathlib import Path as P
t=P(os.environ['T'])
rows=json.load(open('manifest.json'))
for theme in ['light','dark']:
 for n in range(2):
  img=Image.new('RGB',(1200,1100),'#aaa')
  for k,r in enumerate(rows[n*20:n*20+20]):
   for j,v in enumerate(['desktop','tablet','phone']):
    x=k%4*300+[0,155,244][j];y=k//4*220
    a=Image.open(t/'style'/r['id']/f'index-{v}-{theme}.png')
    a.thumbnail(([154,88,55][j],190))
    img.paste(a,(x,y+20))
    ImageDraw.Draw(img).text((k%4*300,y),r['id'],fill='black')
  img.save(f'{theme}{n}.png')
 a=Image.open(t/'audit-fixed/landing-a'/f'sheet-index-{theme}.png')
 a.thumbnail((750,490));a.save('landing-'+theme+'.png')
