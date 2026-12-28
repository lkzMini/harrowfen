"""Stone texture for the interface panels."""
import numpy as np
from PIL import Image
rng=np.random.default_rng(3);n=256
def noise(f):
  a=rng.random((f,f));y,x=np.mgrid[0:n,0:n]*f/n;i=y.astype(int);j=x.astype(int);u=y-i;w=x-j;u=u*u*(3-2*u);w=w*w*(3-2*w)
  A=lambda p,q:a[p%f,q%f];return (A(i,j)*(1-u)+A(i+1,j)*u)*(1-w)+(A(i,j+1)*(1-u)+A(i+1,j+1)*u)*w
h=noise(6)*.4+noise(14)*.3+noise(40)*.2+noise(110)*.25
cr=np.abs(noise(7)-.5+.12*(noise(30)-.5))<.012;h=h-.35*cr
d=(np.roll(h,1,0)-h)+(np.roll(h,1,1)-h);v=np.clip(52+34*(h-.55)-150*d,14,120)
Image.fromarray(np.stack([v*1.02,v*.98,v*.93],2).astype(np.uint8)).quantize(40,dither=Image.FLOYDSTEINBERG).save('../web/art/stone.png')
