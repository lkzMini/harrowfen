"""The Sunken Fen: boardwalks, mud islands and a drowned abbey."""
import json,math,random
W,H=60,44
random.seed(29)
g=[[0]*W for _ in range(H)]
el=lambda x,y,a,b,c,d:((x-a)/c)**2+((y-b)/d)**2
wob=lambda x,y:.16*math.sin(x*.8+y*.6)+.12*math.sin(y*1.2-x*.5)
for y in range(H):
  for x in range(W):
    if el(x,y,30,22,28,19)+wob(x,y)*.4<1:g[y][x]=6
isles=[(8,22,5.5,5),(19,13,5,4),(20,31,5.5,4.5),(32,22,6,5),(34,9,4.5,3.5),(35,35,5,3.6),(49,21,8.5,8)]
for i,(a,b,c,d) in enumerate(isles):
  for y in range(H):
    for x in range(W):
      if el(x,y,a,b,c,d)+wob(x,y)<1:g[y][x]=2 if math.sin(x*.7+i)*math.cos(y*.6)>-.35 else 1
for y in range(H):
  for x in range(W):
    if el(x,y,50,21,5.8,5.6)+wob(x,y)*.4<1:g[y][x]=5
def walk(a,b):
  (x0,y0),(x1,y1)=a,b;xm=(x0+x1)//2
  pts=[(x,y0)for x in range(min(x0,xm),max(x0,xm)+2)]+[(xm,y)for y in range(min(y0,y1),max(y0,y1)+2)]+[(x,y1)for x in range(min(x1,xm),max(x1,xm)+2)]
  for x,y in pts:
    for i in(0,1):
      for j in(0,1):
        if 0<=x+i<W and 0<=y+j<H and g[y+j][x+i]in(0,6):g[y+j][x+i]=4
for a,b in[((9,21),(18,13)),((9,22),(19,31)),((19,13),(32,20)),((20,31),(32,23)),((20,12),(34,9)),((21,32),(35,35)),((33,21),(45,20))]:walk(a,b)
props=[]
def P(k,x,y,r=0):props.append([k,round(x,2),round(y,2),r])
P('signpost',4.4,22.4,.25);P('tent',9.5,19.6,1.1);P('campfire',8.3,22.6,.45)
for x,y in[(6.6,20),(12.4,22.8),(30,20.2),(43.6,18.6),(43.6,22.6)]:P('torch',x,y,.18)
for i in range(9):
  a=i/9*6.283+.35
  if abs(a-3.14)<.5:continue
  P('pillar',50+5.2*math.cos(a),21+5*math.sin(a),.5)
P('ruin',46.6,16.4,0);P('ruin',47,26.4,0);P('statue',54.4,20.8,.7)
P('chest',34.2,7.6,.4);P('chest',36.6,35.6,.4);P('chest',19.6,33.6,.4)
occ=[(p[1],p[2],p[3]+.8)for p in props]+[(50,21,4)]
c=t=0
while c<95 and t<9000:
  t+=1;x=random.uniform(2,58);y=random.uniform(3,41)
  if g[int(y)][int(x)]not in(1,2)or any(math.hypot(x-a,y-b)<r+.6 for a,b,r in occ):continue
  k=random.choice(['reeds','reeds','reeds','grass','bush','dead','rock','graveB'])
  P(k,x,y,{'dead':.35,'rock':.6,'graveB':.3}.get(k,0));occ.append((x,y,.5));c+=1
c=t=0
while c<70 and t<9000:
  t+=1;x=random.uniform(2,58);y=random.uniform(3,41)
  if g[int(y)][int(x)]==6 and any(g[min(H-1,max(0,int(y)+j))][min(W-1,max(0,int(x)+i))]in(1,2)for i in(-1,1)for j in(-1,1)):P('reeds',x,y,0);c+=1
walkable=lambda x,y:0<=x<W and 0<=y<H and g[y][x]!=0
for y in range(-3,H+3):
  for x in range(-3,W+3):
    if walkable(x,y):continue
    d=min([math.hypot(i,j)for j in range(-4,5)for i in range(-4,5)if walkable(x+i,y+j)]or[9])
    if d<4.5 and random.random()<.42:P(random.choice(['pine','dead','pineB','dead']),x+random.random(),y+random.random(),0)
json.dump(dict(W=W,H=H,g=[''.join(map(str,r))for r in g],props=props,beacons=[]),open('../web/fen.json','w'))
open('map_fen.txt','w').write(f"{W} {H}\n"+'\n'.join(' '.join(map(str,r))for r in g))
print(len(props));print('\n'.join(''.join(' :.#=o~'[c]for c in r)for r in g))
