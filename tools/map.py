"""Harrowfen and its heath: a wide village around a market square, the heath, the gate and the burial yard."""
import json,math,random
W,H=92,64
random.seed(11)
g=[[0]*W for _ in range(H)]
el=lambda x,y,a,b,c,d:((x-a)/c)**2+((y-b)/d)**2
wob=lambda x,y:.11*math.sin(x*.6+y*.35)+.09*math.sin(y*.8-x*.3)
for y in range(H):
  for x in range(W):
    w=wob(x,y)
    if el(x,y,24,32,21,20)+w<1 or el(x,y,58,31,16.5,20)+w<1:g[y][x]=2
    if el(x,y,24,32,9.6,8.6)+w*.6<1:g[y][x]=3
    if el(x,y,83,26,7.4,8.4)+w<1:g[y][x]=2
    if el(x,y,83,26,5.4,6)+w*.5<1:g[y][x]=5
def road(p,r=1.0,over=(0,2)):
  for(a,b),(c,d)in zip(p,p[1:]):
    n=int(math.hypot(c-a,d-b)*4)
    for i in range(n+1):
      x=a+(c-a)*i/n+.35*math.sin(i*.17);y=b+(d-b)*i/n+.35*math.sin(i*.13)
      for j in range(int(y-r),int(y+r)+1):
        for k in range(int(x-r),int(x+r)+1):
          if 0<=j<H and 0<=k<W and g[j][k]in over and math.hypot(k+.5-x,j+.5-y)<r+.2:g[j][k]=1
road([(0,32),(16,32)],1.5);road([(24,0),(24,24)],1.5);road([(33,32),(44,32),(52,30),(60,31),(68,27),(73,26)],1.4)
road([(56,31),(55,18)],.9);road([(60,31),(64,41),(66,46)],.9);road([(68,27),(70,17)],.9);road([(18,38),(13,43)],.9);road([(17,27),(12,22)],.9);road([(31,37),(35,41)],.9);road([(24,40),(24,46)],.9);road([(31,27),(35,23)],.9)
for y in range(H):
  for x in(74,75,76):g[y][x]=6
  if y%7<3:g[y][73 if g[y][73]==0 else 74]=6
for y in(25,26):
  for x in range(73,79):g[y][x]=4
  g[y][77]=g[y][78]=4 if g[y][78]!=5 else 5
props=[]
def P(k,x,y,r=0):props.append([k,round(x,2),round(y,2),r])
# homes stand around the square with a street's width between them
for k,x,y in[('houseA',9.4,24.6),('houseB',31.6,17.6),('houseC',38.2,22.2),('houseA',40,38.6),('houseC',33.4,45.4),('houseB',19,48.2),('houseA',8.2,38.2),('houseC',26.8,14.4),('houseB',7.2,29.4),('houseA',27.6,48.6)]:P(k,x,y,1.75)
# chapel with its own small yard, north-west
P('chapel',16.4,17.6,1.75);P('',14.2,17.6,1.35);P('',18,17.6,1.2)
for x,y in[(11.4,17.2),(11.2,19.6),(20.6,20),(12.6,14.6)]:P('graveA',x,y,.3)
# square: well in the middle, reeve and notice board beside it
P('well',24,32,.75);P('board',21.2,29.8,.35)
# market along the west side
P('stall',16.8,28.6,.8);P('stall',15.6,31.2,.8);P('stall',16.6,34.6,.8);P('cart',13.6,35.6,.8)
for x,y in[(15.2,27.4),(14.4,33)]:P('crate',x,y,.45)
# smithy on the east side
P('forge',32.6,34.8,.8);P('barrel',34.4,33.8,.32);P('barrel',34.9,34.4,.32);P('crate',34.6,36.4,.45)
# apothecary, north-east
P('bench',30.6,25.8,.5);P('barrel',32,25,.32)
# inn yard, south, with the stash
P('table',22.4,42.4,.6);P('table',26.4,43,.6);P('barrel',20.4,44.6,.32);P('barrel',20.9,45.2,.32)
# carter by the east road
P('cart',38.6,29.6,.8);P('hay',40.6,28,.6);P('signpost',36.8,33.6,.25)
# farm, south-west
for x,y in[(12.4,42.4),(12.4,44.8),(15,46.2)]:P('crops',x,y,0)
for x in(10.8,12.4,14):P('fenceA',x,40.8,.3)
for y in(42,43.6,45.2):P('fenceB',9.8,y,.3)
P('hay',9.6,34.8,.6);P('hay',16.6,42.8,.6)
for x,y in[(20.4,26.6),(28.2,26.4),(17.6,38),(30.4,38),(33.6,30.4),(14.8,30),(24.8,40.4),(18.8,21),(6,31),(25.6,8),(41.8,33.4),(72.2,24.2),(72.2,28)]:P('torch',x,y,.18)
P('gallows',47,27.4,.6);P('ruin',60.5,17.6,0);P('ruin',52.5,42,0);P('statue',4.2,33.8,0)
beac=[(55,16),(66,48),(70,15.5)]
for x,y in beac:P('beacon',x,y,.6)
for i in range(8):
  a=i/8*6.283+.4
  if abs(a-3.0)<.45:continue
  P('pillar',83.2+5.2*math.cos(a),26+5.6*math.sin(a),.5)
for x,y in[(80.5,22.6),(85.8,22.6),(86.4,29.2),(81,30.2)]:P('candles',x,y,0)
P('statue',87,25.9,.7);P('gate',73.5,26,0)
at=dict(start=[24,35.4],well=[24,32],crypt=[83.2,20.6],west=[1.4,32.4],north=[24.4,1.4],stash=[19.4,41.4],portal=[28.4,35.6],gate=[[73,25],[73,26]],boss=[83,27],carter=[36.4,31],
 halden=[25.8,33.6],aske=[11.6,26.6],marta=[18.2,29.6],pell=[17,32.2],hesper=[18,35.6],gorm=[31.4,35.8],aldous=[29.4,26.6],colm=[19.6,19.6],berta=[24.4,41.4],ysolde=[34.8,30.4],nan=[21.6,33.6],
 rats=[[44,37],[43,26],[24,50.4]],ghouls=[[52,34],[60,36],[62,24],[64,33]])
occ=[(p[1],p[2],p[3]+.6)for p in props]+[(24,32,2)]+[(x,y,2.6)for x,y in beac]+[(72,26,2),(60.5,17.6,1.6),(52.5,42,1.6)]+[(v[0],v[1],1)for v in at.values()if isinstance(v[0],(int,float))]
def scat(n,box,ks,ok=(2,),gap=.7):
  c=t=0
  while c<n and t<4000:
    t+=1;x=random.uniform(box[0],box[2]);y=random.uniform(box[1],box[3])
    if g[int(y)][int(x)]not in ok or any(math.hypot(x-a,y-b)<r+gap for a,b,r in occ):continue
    if any(g[int(y+j)%H][int(x+i)%W]in(4,)for i in(-1,1)for j in(-1,1)):continue
    k=random.choice(ks);r={'grass':0,'bush':0,'rock':.6,'graveA':.3,'graveB':.3}.get(k,.35)
    P(k,x,y,r);occ.append((x,y,.7));c+=1
scat(12,(48,36,62,48),['graveA','graveB','graveA']);scat(10,(77,17,90,35),['graveA','graveB'])
scat(46,(45,12,72,50),['dead','rock','grass','bush','dead','graveB','grass','pine'])
scat(26,(4,12,42,52),['grass','bush','grass','grass'],gap=.3);scat(7,(4,12,42,52),['pine','dead'],gap=2.2)
walk=lambda x,y:0<=x<W and 0<=y<H and g[y][x]not in(0,6)
for y in range(-3,H+3):
  for x in range(-3,W+3):
    t=g[y][x]if 0<=x<W and 0<=y<H else 0
    if t:continue
    d=min([math.hypot(i,j)for j in range(-5,6)for i in range(-5,6)if walk(x+i,y+j)]or[9])
    # the near side of the village stays open, so the wood never closes over the houses
    front=x<44 and y>32
    if d<6 and random.random()<((.3 if front else .6)if d<2.5 else(.24 if front else .4)):P(random.choice(['pine','pine','pineB','dead']),x+random.random(),y+random.random(),0)
json.dump(dict(W=W,H=H,g=[''.join(map(str,r))for r in g],props=props,at=at),open('../web/map.json','w'))
open('map.txt','w').write(f"{W} {H}\n"+'\n'.join(' '.join(map(str,r))for r in g))
if __name__=='__main__':print(len(props));print('\n'.join(''.join(' :.#=o~'[c]for c in r)for r in g))
