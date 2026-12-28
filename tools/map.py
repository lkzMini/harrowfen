import json,math,random
W,H=60,44
random.seed(11)
g=[[0]*W for _ in range(H)]
el=lambda x,y,a,b,c,d:((x-a)/c)**2+((y-b)/d)**2
wob=lambda x,y:.13*math.sin(x*.9+y*.5)+.1*math.sin(y*1.1-x*.4)
for y in range(H):
  for x in range(W):
    w=wob(x,y)
    if el(x,y,31,23,13,15)+w<1 or el(x,y,13,22,11,13)+w<1:g[y][x]=2
    if el(x,y,12,22,5.6,6)+w*.8<1:g[y][x]=3
    if el(x,y,52,16,6.6,7.6)+w<1:g[y][x]=2
    if el(x,y,52,16,5.2,5.8)+w*.5<1:g[y][x]=5
def road(p,r=1.0):
  for(a,b),(c,d)in zip(p,p[1:]):
    n=int(math.hypot(c-a,d-b)*4)
    for i in range(n+1):
      x=a+(c-a)*i/n+.35*math.sin(i*.17);y=b+(d-b)*i/n+.35*math.sin(i*.13)
      for j in range(int(y-r),int(y+r)+1):
        for k in range(int(x-r),int(x+r)+1):
          if 0<=j<H and 0<=k<W and g[j][k]in(0,2) and math.hypot(k+.5-x,j+.5-y)<r+.2:g[j][k]=1
road([(1,22.5),(7,22.5)]);road([(17,22.5),(24,22),(31,23),(37,20),(42,19)]);road([(26,22),(26,15)],.8);road([(32,23),(36,29),(38,31)],.8);road([(37,20),(39,15)],.8)
for y in range(H):
  for x in(43,44,45):g[y][x]=6
  if y%7<3:g[y][42 if g[y][42]==0 else 43]=6
for y in(18,19):
  for x in range(42,48):g[y][x]=4
  g[y][46]=g[y][47]=4 if g[y][46]!=5 else 5
props=[]
def P(k,x,y,r=0):props.append([k,round(x,2),round(y,2),r])
for k,x,y in[('houseA',8.6,15.4),('houseB',14.6,14.8),('houseC',6.4,27.6),('houseA',12.6,30),('houseB',18.6,28.2),('houseC',19.8,16.4)]:P(k,x,y,1.75)
P('well',12.2,22.8,.75);P('cart',8,19.6,.8);P('stall',15.6,19.6,.8);P('forge',15.4,25.4,.8)
for x,y in[(9,23.6),(16.8,21.2),(11.6,18.2),(12.4,26.4),(3,21.2),(21.4,24),(41.4,17.4),(41.4,20.4)]:P('torch',x,y,.18)
for x,y in[(10.8,16.6),(11.3,17.1),(17,26.6),(9.2,28.8)]:P('barrel',x,y,.32)
for x,y in[(16.9,16.4),(9.6,26.2)]:P('crate',x,y,.45)
P('gallows',24,18.8,.6);P('ruin',33.5,14.6,0);P('ruin',28.5,31,0)
beac=[(26,13),(38,32),(39,13.5)]
for x,y in beac:P('beacon',x,y,.6)
for i in range(8):
  a=i/8*6.283+.4
  if abs(a-3.0)<.45:continue
  P('pillar',52.2+4.9*math.cos(a),16+5.3*math.sin(a),.5)
for x,y in[(49.5,12.8),(54.6,12.8),(55.2,19),(50,20)]:P('candles',x,y,0)
P('statue',55.6,15.9,.7)
P('gate',42.5,19,0)
occ=[(p[1],p[2],p[3]+.6)for p in props]+[(12,22,2)]+[(x,y,2.6)for x,y in beac]+[(41,18.5,2),(33.5,14.6,1.6),(28.5,31,1.6)]
def scat(n,box,ks,ok=(2,)):
  c=t=0
  while c<n and t<4000:
    t+=1;x=random.uniform(box[0],box[2]);y=random.uniform(box[1],box[3])
    if g[int(y)][int(x)]not in ok or any(math.hypot(x-a,y-b)<r+.7 for a,b,r in occ):continue
    if any(g[int(y+j)%H][int(x+i)%W]in(4,)for i in(-1,1)for j in(-1,1)):continue
    k=random.choice(ks);r={'grass':0,'bush':0,'rock':.6,'graveA':.3,'graveB':.3}.get(k,.35)
    P(k,x,y,r);occ.append((x,y,.7));c+=1
scat(10,(23,24,31,34),['graveA','graveB','graveA'])
scat(9,(47,9,57,23),['graveA','graveB'],(2,))
scat(34,(20,8,42,38),['dead','rock','grass','bush','dead','graveB','grass','pine'])
scat(16,(3,9,23,34),['pine','grass','bush','grass','dead'])
walk=lambda x,y:0<=x<W and 0<=y<H and g[y][x]not in(0,6)
for y in range(-3,H+3):
  for x in range(-3,W+3):
    t=g[y][x]if 0<=x<W and 0<=y<H else 0
    if t:continue
    d=min([math.hypot(i,j)for j in range(-5,6)for i in range(-5,6)if walk(x+i,y+j)]or[9])
    if d<6 and random.random()<(.62 if d<2.5 else .42):P(random.choice(['pine','pine','pineB','dead']),x+random.random(),y+random.random(),0)
json.dump(dict(W=W,H=H,g=[''.join(map(str,r))for r in g],props=props,beacons=beac),open('../web/map.json','w'))
open('map.txt','w').write(f"{W} {H}\n"+'\n'.join(' '.join(map(str,r))for r in g))
print(len(props));print('\n'.join(''.join(' :.#=o~'[c]for c in r)for r in g))
