"""The Candle Priory: a burnt cloister on a hill, three lamps that should be out, and a hall."""
import json,math,random
W,H=64,56
random.seed(47)
g=[[0]*W for _ in range(H)]
el=lambda x,y,a,b,c,d:((x-a)/c)**2+((y-b)/d)**2
wob=lambda x,y:.13*math.sin(x*.7+y*.4)+.1*math.sin(y*.9-x*.4)
for y in range(H):
  for x in range(W):
    w=wob(x,y)
    if el(x,y,32,40,15,9)+w<1 or el(x,y,13,30,9,9)+w<1 or el(x,y,51,30,9,9)+w<1 or el(x,y,32,29,14,6)+w<1:g[y][x]=2
def rect(a,b,c,d,t):
  for y in range(b,d):
    for x in range(a,c):g[y][x]=t
def road(p,r=1.1):
  for(a,b),(c,d)in zip(p,p[1:]):
    n=int(math.hypot(c-a,d-b)*4)
    for i in range(n+1):
      x=a+(c-a)*i/n+.3*math.sin(i*.17);y=b+(d-b)*i/n+.3*math.sin(i*.13)
      for j in range(int(y-r),int(y+r)+1):
        for k in range(int(x-r),int(x+r)+1):
          if 0<=j<H and 0<=k<W and g[j][k]in(0,2)and math.hypot(k+.5-x,j+.5-y)<r+.2:g[j][k]=1
road([(32,55),(32,24)],1.4);road([(32,34),(20,31),(13,30)]);road([(32,34),(44,31),(51,30)])
rect(22,4,42,20,0);rect(24,5,41,19,5);rect(31,19,34,24,5);rect(26,24,39,33,5)      # hall, porch, garth
rect(8,25,17,33,5);rect(47,25,56,33,5)                                               # two side chapels, open to the air
props=[]
def P(k,x,y,r=0):props.append([k,round(x,2),round(y,2),r])
at_=lambda x,y:g[y][x]if 0<=x<W and 0<=y<H else 0
for y in range(3,20):                                                                # the hall keeps its walls
  for x in range(22,43):
    if at_(x,y):continue
    near=any(at_(x+i,y+j)==5 for i in(-1,0,1)for j in(-1,0,1))
    if not near:continue
    front=at_(x,y-1)==5 or at_(x-1,y)==5 or at_(x-1,y-1)==5
    P('wallow'if front else('wallb'if (x+y)%5==0 and at_(x,y+1)==5 else'wall'),x+.5,y+.5,0)
for x in(27,37.6):
  for y in(8.5,12.5,16.2):P('pillar',x,y,.5)
P('brazier',29.4,6.4,.35);P('brazier',35.4,6.4,.35)
for x,y in[(25,18),(39.8,18),(25.2,6),(39.6,6)]:P('candles',x,y,0)
for x,y in[(27,25.2),(37.6,25.2),(27,31.6),(37.6,31.6)]:P('pillar',x,y,.5)
P('statue',30,28.4,.7);P('ruin',22.6,29,0);P('ruin',41.8,27,0)
for x,y in[(9,26),(16,26),(9,32)]:P('pillar',x,y,.5)
for x,y in[(48,26),(55,26),(55,32)]:P('pillar',x,y,.5)
lamps=[(12.5,28),(51.5,28),(35,29)]
for x,y in lamps:P('brazier',x,y,.4)
P('tent',37,48.4,1.1);P('campfire',35.4,46.6,.45);P('signpost',30,51,.25);P('mausoleum',45.5,38.6,1.15)
for x,y in[(30,46),(34,36.2),(29.8,36.2),(20,32.4),(44,32.4),(42.6,40)]:P('torch',x,y,.18)
at=dict(start=[32,51.4],south=[32.2,54.4],crypt=[45.5,40.4],boss=[32.5,11],lamps=[list(l)for l in lamps],wen=[34.4,48.2],
 packs=[[32,41,'hound',3],[27,38,'bones',3],[38,38,'wraith',3],[13,31,'cult',2],[12,30,'wraith',2],[14,28,'bones',2],[51,31,'ash',2],[50,29,'charger',1],[53,30,'bones',2],[33,28,'rime',2],[31,30,'charger',1],[32,27,'cult',1],[32,22,'wraith',2],[21,30,'hound',2],[44,30,'spit',2]])
occ=[(p[1],p[2],p[3]+.7)for p in props]+[(v[0],v[1],1.4)for v in at.values()if isinstance(v[0],(int,float))]
def scat(n,box,ks,gap=.7):
  c=t=0
  while c<n and t<5000:
    t+=1;x=random.uniform(box[0],box[2]);y=random.uniform(box[1],box[3])
    if g[int(y)][int(x)]!=2 or any(math.hypot(x-a,y-b)<r+gap for a,b,r in occ):continue
    k=random.choice(ks);P(k,x,y,{'grass':0,'bush':0,'rock':.6,'graveA':.3,'graveB':.3}.get(k,.35));occ.append((x,y,.6));c+=1
scat(26,(17,33,48,50),['graveA','graveB','graveA','rock','dead','grass']);scat(36,(4,20,60,50),['dead','rock','grass','bush','graveB','grass','dead'])
walk=lambda x,y:0<=x<W and 0<=y<H and g[y][x]!=0
hall=lambda x,y:20<=x<=44 and 2<=y<=21
for y in range(-3,H+3):
  for x in range(-3,W+3):
    if walk(x,y)or hall(x,y):continue
    d=min([math.hypot(i,j)for j in range(-4,5)for i in range(-4,5)if walk(x+i,y+j)]or[9])
    if d<4.8 and random.random()<(.24 if y>36 else .4):P(random.choice(['dead','dead','pineB','pine']),x+random.random(),y+random.random(),0)
json.dump(dict(W=W,H=H,g=[''.join(map(str,r))for r in g],props=props,at=at),open('../web/priory.json','w'))
open('map_priory.txt','w').write(f"{W} {H}\n"+'\n'.join(' '.join(map(str,r))for r in g))
if __name__=='__main__':print(len(props));print('\n'.join(''.join(' :.#=o~'[c]for c in r)for r in g))
