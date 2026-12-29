import glob,re,os,json,numpy as np
from PIL import Image
meta={}
for f in sorted(glob.glob('../raw/*.rgba')):
  if re.match(r'(knight|witch|monk|face_(knight|witch|monk))[_@]',os.path.basename(f)):continue  # superseded by the gear tiers
  b=os.path.basename(f);n,ax,ay,w,h=re.match(r'(.+?)(?:@(\d+),(\d+))?_(\d+)x(\d+)\.rgba',b).groups();w=int(w);h=int(h)
  a=np.fromfile(f,np.uint8).reshape(h,w,4)
  if n.startswith('ground'):
    Image.fromarray(a[:,:,:3].copy()).save(f'../web/art/{n}.webp',quality=84,method=6);continue
  op=a[:,:,3]==255;sh=(a[:,:,3]>0)&~op
  up=np.vstack([np.zeros((1,w),bool),sh[:-1]]);dn=np.vstack([sh[1:],np.zeros((1,w),bool)]);u2=np.vstack([np.zeros((2,w),bool),sh[:-2]]);d2=np.vstack([sh[2:],np.zeros((2,w),bool)])
  sh&=(up&dn)|(up&u2)|(dn&d2)
  lf=np.hstack([np.zeros((h,1),bool),sh[:,:-1]]);rt=np.hstack([sh[:,1:],np.zeros((h,1),bool)]);l2=np.hstack([np.zeros((h,2),bool),sh[:,:-2]]);r2=np.hstack([sh[:,2:],np.zeros((h,2),bool)])
  sh&=(lf&rt)|(lf&l2)|(rt&r2)
  px=a[op][:,:3];N=64
  px=px.copy();yy,xx=np.nonzero(op);B=np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])/16-.47
  px=np.clip(px.astype(np.int16)+(B[yy%4,xx%4]*(9 if not n.startswith('face') else 6)).astype(np.int16)[:,None],0,255).astype(np.uint8)
  if re.match(r'(knight|witch|monk|necro)\d',n) or n in('rat','thrall','imp','golem','wraith','hound','drowned','prior','mire','folk4','rime','ash','spit','bloat','charger','warden','tallow','bell','child','girl','farmer','lady','digger','elder','priest','watch','nun','cook','dog','witch','monk','folk1','folk2','folk3','ghoul','bones','cult','boss'):px=np.clip(px*1.22+5,0,255).astype(np.uint8)
  small=Image.fromarray(px[::max(1,len(px)//60000)][None].copy()).quantize(N,method=Image.MEDIANCUT,dither=0)
  q=Image.fromarray(px[None].copy()).quantize(palette=small,dither=0)
  idx=np.zeros((h,w),np.uint8);idx[op]=np.asarray(q)[0]+2;idx[sh]=1
  pal=(small.getpalette()+[0]*768)[:N*3]
  im=Image.fromarray(idx,'P');im.putpalette([0,0,0,6,6,9]+pal)
  im.save(f'../web/art/{n}.png',transparency=bytes([0,130]+[255]*N))
  if ax:meta[n]=[w,h,int(ax),int(ay)]
json.dump(meta,open('../web/art.json','w'))
