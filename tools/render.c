#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <omp.h>
typedef struct{float x,y,z;}V;
static inline V v(float x,float y,float z){return(V){x,y,z};}
static inline V add(V a,V b){return v(a.x+b.x,a.y+b.y,a.z+b.z);}
static inline V sub(V a,V b){return v(a.x-b.x,a.y-b.y,a.z-b.z);}
static inline V mul(V a,float s){return v(a.x*s,a.y*s,a.z*s);}
static inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
static inline float len(V a){return sqrtf(dot(a,a));}
static inline V nrm(V a){return mul(a,1/(len(a)+1e-9f));}
static inline float cl(float x,float a,float b){return x<a?a:x>b?b:x;}
static inline float mix(float a,float b,float t){return a+(b-a)*t;}
static inline V mixv(V a,V b,float t){return add(mul(a,1-t),mul(b,t));}
static V hex(int h){return v(powf((h>>16&255)/255.f,2.2),powf((h>>8&255)/255.f,2.2),powf((h&255)/255.f,2.2));}
static float hs(int x,int y,int z){unsigned n=x*374761393u+y*668265263u+z*2147483647u;n=(n^(n>>13))*1274126177u;return((n^(n>>16))&0xffff)/65535.f;}
static float ns(float x,float y,float z){int a=floorf(x),b=floorf(y),c=floorf(z);x-=a;y-=b;z-=c;x=x*x*(3-2*x);y=y*y*(3-2*y);z=z*z*(3-2*z);
 #define Q(k) mix(mix(hs(a,b,k),hs(a+1,b,k),x),mix(hs(a,b+1,k),hs(a+1,b+1,k),x),y)
 return mix(Q(c),Q(c+1),z);}
static float fbm(float x,float y,float z){return .5f*ns(x,y,z)+.3f*ns(x*2.1f,y*2.1f,z*2.1f)+.2f*ns(x*4.3f,y*4.3f,z*4.3f);}
/* ---- primitives ---- */
enum{CAP,ELL,BOX,CYL,TOR,BELL,HULL,PRI};
enum{CLOTH,WOOD,STONE,METAL,GLOW,GLASS,SKIN,MAIL,LEATHER,BONE,ROOF,THATCH,BRICK,PLASTER,LEAF,BARK};
typedef struct{V r0,r1,r2,t;}M; /* columns = axes */
typedef struct{int ty,mat;M m;V a,b;float r1,r2,k;V c;float bs;V bc;float ts;}P;
typedef struct{P p[700];int n;M m,st[16];int sp;V gc;float gr;}S;
static M I(){return(M){v(1,0,0),v(0,1,0),v(0,0,1),v(0,0,0)};}
static V rot(M*m,V p){return add(add(mul(m->r0,p.x),mul(m->r1,p.y)),mul(m->r2,p.z));}
static V app(M*m,V p){return add(rot(m,p),m->t);}
static void push(S*s){s->st[s->sp++]=s->m;} static void pop(S*s){s->m=s->st[--s->sp];}
static void tr(S*s,float x,float y,float z){s->m.t=app(&s->m,v(x,y,z));}
static void ro(S*s,char ax,float a){float c=cosf(a),n=sinf(a);M o=s->m;V x=v(1,0,0),y=v(0,1,0),z=v(0,0,1);
 if(ax=='z'){x=v(c,n,0);y=v(-n,c,0);}else if(ax=='y'){x=v(c,0,-n);z=v(n,0,c);}else{y=v(0,c,n);z=v(0,-n,c);}
 s->m.r0=rot(&o,x);s->m.r1=rot(&o,y);s->m.r2=rot(&o,z);}
static P*np(S*s,int ty,int mat,int col,float k,V c,float bs){P*p=&s->p[s->n++];memset(p,0,sizeof*p);p->ty=ty;p->mat=mat;p->c=hex(col);p->k=k;p->m=s->m;p->bc=app(&s->m,c);p->bs=bs;p->ts=1;return p;}
static void cap(S*s,V a,V b,float r1,float r2,int mat,int col,float k){P*p=np(s,CAP,mat,col,k,mul(add(a,b),.5),len(sub(a,b))/2+fmaxf(r1,r2));p->a=a;p->b=b;p->r1=r1;p->r2=r2;}
static void ell(S*s,V c,V r,int mat,int col,float k){push(s);tr(s,c.x,c.y,c.z);P*p=np(s,ELL,mat,col,k,v(0,0,0),fmaxf(r.x,fmaxf(r.y,r.z)));p->a=r;pop(s);}
static void box(S*s,V c,V h,float r,int mat,int col){push(s);tr(s,c.x,c.y,c.z);P*p=np(s,BOX,mat,col,0,v(0,0,0),len(h)+r);p->a=h;p->r1=r;pop(s);}
/* cylinder / cone on z, radius r1 at -h, r2 at +h */
static void cyl(S*s,V c,float h,float r1,float r2,int mat,int col){push(s);tr(s,c.x,c.y,c.z);P*p=np(s,CYL,mat,col,0,v(0,0,0),sqrtf(h*h+fmaxf(r1,r2)*fmaxf(r1,r2)));p->a=v(h,0,0);p->r1=r1;p->r2=r2;pop(s);}
static void tor(S*s,V c,float R,float r,int mat,int col){push(s);tr(s,c.x,c.y,c.z);P*p=np(s,TOR,mat,col,0,v(0,0,0),R+r);p->r1=R;p->r2=r;pop(s);}
static void bell(S*s,float sc,int mat,int col){P*p=np(s,BELL,mat,col,0,v(0,0,.5f*sc),sc*.95f);p->r1=sc;}
static void hull(S*s,V r,float th,int mat,int col){P*p=np(s,HULL,mat,col,0,v(0,0,0),fmaxf(r.x,r.y)+th);p->a=r;p->r1=th;}
static float ed(P*q,V w){float b=len(sub(w,q->bc))-q->bs;if(b>.35f)return b;V d=sub(w,q->m.t),p=v(dot(d,q->m.r0),dot(d,q->m.r1),dot(d,q->m.r2));
 switch(q->ty){
 case CAP:{V ba=sub(q->b,q->a),pa=sub(p,q->a);float h=cl(dot(pa,ba)/(dot(ba,ba)+1e-9f),0,1);return len(sub(pa,mul(ba,h)))-mix(q->r1,q->r2,h);}
 case ELL:{V r=q->a;float k0=len(v(p.x/r.x,p.y/r.y,p.z/r.z)),k1=len(v(p.x/r.x/r.x,p.y/r.y/r.y,p.z/r.z/r.z));return k0*(k0-1)/(k1+1e-6f);}
 case BOX:{V e=v(fabsf(p.x)-q->a.x,fabsf(p.y)-q->a.y,fabsf(p.z)-q->a.z);V o=v(fmaxf(e.x,0),fmaxf(e.y,0),fmaxf(e.z,0));return len(o)+fminf(fmaxf(e.x,fmaxf(e.y,e.z)),0)-q->r1;}
 case PRI:{V a=q->a;float l=hypotf(a.y,a.z);float d=(fabsf(p.y)*a.z+p.z*a.y-a.y*a.z)/l;return fmaxf(fmaxf(d,fabsf(p.x)-a.x),-p.z);}
 case CYL:{float h=q->a.x,t=cl((p.z+h)/(2*h),0,1),r=mix(q->r1,q->r2,t);if(q->b.x>0)r*=1+q->b.x*(1-t*.8f)*sinf(q->b.y*atan2f(p.y,p.x)+q->b.z);float dx=sqrtf(p.x*p.x+p.y*p.y)-r,dz=fabsf(p.z)-h;float sl=(q->r1-q->r2)/(2*h);dx/=sqrtf(1+sl*sl);return fminf(fmaxf(dx,dz),0)+hypotf(fmaxf(dx,0),fmaxf(dz,0))-.01f;}
 case TOR:{float a=sqrtf(p.x*p.x+p.y*p.y)-q->r1;return hypotf(a,p.z)-q->r2;}
 case BELL:{float s=q->r1,z=p.z/s,r=hypotf(p.x,p.y)/s;float zz=cl(z,0,1);float R=.36f+.3f*powf(1-zz,3)-(zz>.8f?.36f*powf((zz-.8f)/.2f,2):0);R+=.018f*(fabsf(zz-.22f)<.025f||fabsf(zz-.62f)<.025f);float dx=r-R,dz=fmaxf(-z,z-1);return(fminf(fmaxf(dx*.75f,dz),0)+hypotf(fmaxf(dx*.75f,0),fmaxf(dz,0)))*s*.85f;}
 case HULL:{V r=q->a;float px=p.x/r.x,w=r.y*sqrtf(fmaxf(1-px*px*px*px*.0f-px*px,.0f))+.001f;float k0=len(v(p.x/r.x,p.y/r.y,p.z/r.z)),k1=len(v(p.x/r.x/r.x,p.y/r.y/r.y,p.z/r.z/r.z));float d=k0*(k0-1)/(k1+1e-6f);(void)w;d=fabsf(d)-q->r1;return fmaxf(d,-p.z);}
 }return 9;}
static void bound(S*s){V a=v(99,99,99),b=v(-99,-99,-99);for(int i=0;i<s->n;i++){P*q=&s->p[i];a=v(fminf(a.x,q->bc.x),fminf(a.y,q->bc.y),fminf(a.z,q->bc.z));b=v(fmaxf(b.x,q->bc.x),fmaxf(b.y,q->bc.y),fmaxf(b.z,q->bc.z));}s->gc=mul(add(a,b),.5f);s->gr=0;for(int i=0;i<s->n;i++)s->gr=fmaxf(s->gr,len(sub(s->p[i].bc,s->gc))+s->p[i].bs);}
static float scene(S*s,V p,V*c,int*mat){float d=9;if(!c){V o=sub(p,s->gc);float g=dot(o,o),R=s->gr+.15f;if(g>R*R)return sqrtf(g)-s->gr;}V col=v(0,0,0);int m=0;for(int i=0;i<s->n;i++){P*q=&s->p[i];{V o=sub(p,q->bc);float R=d+q->k+q->bs;if(R>0&&dot(o,o)>R*R)continue;}float e=ed(q,p);if(q->k>0&&i){float h=cl(.5f+.5f*(d-e)/q->k,0,1);if(c&&h>0)col=mixv(col,q->c,h);if(h>.5f)m=q->mat|i<<8;d=mix(d,e,h)-q->k*h*(1-h);}else if(e<d){d=e;col=q->c;m=q->mat|i<<8;}}if(c){*c=col;*mat=m;}return d;}
static V L;
static float tex(int m,V p,V*c){float n=fbm(p.x*7+3,p.y*7,p.z*7);switch(m){
 case CLOTH:{float a=fbm(p.x*13,p.y*13,p.z*2.5f);return .42f+.85f*a+.25f*(ns(p.x*40,p.y*40,p.z*40)-.5f);}
 case MAIL:return .5f+.5f*fabsf(sinf(p.z*62))*fabsf(sinf((p.x+p.y)*55+3.14f*floorf(p.z*20)))+.3f*n;
 case METAL:{float r=fbm(p.x*5+8,p.y*5,p.z*5);if(r>.56f)*c=mixv(*c,hex(0x4a2f1e),cl((r-.56f)*7,0,.75f));return .55f+.7f*n+.35f*(ns(p.x*12,p.y*12,p.z*55)-.5f);}
 case LEATHER:return .5f+.8f*n;
 case SKIN:return .7f+.5f*n;
 case BONE:return .55f+.7f*fbm(p.x*14,p.y*14,p.z*9);
 case WOOD:{float g=(p.x+p.y)*4.2f,f=g-floorf(g);return(.45f+.95f*fbm((p.x+p.y)*22,p.z*2.5f,floorf(g)*5))*(f<.1f?.45f:1);}
 case BARK:return .35f+1.1f*fbm(p.x*17,p.y*17,p.z*4);
 case STONE:{float a=fbm(p.x*6,p.y*6,p.z*6);if(ns(p.x*3+9,p.y*3,p.z*3)>.62f)*c=mixv(*c,hex(0x39452a),.6f);float k=fabsf(fbm(p.x*4+5,p.y*4,p.z*4)-.5f);return(.4f+1.05f*a)*(k<.012f?.5f:1);}
 case BRICK:{float z=p.z*4.6f,r=floorf(z),u=(p.x+p.y*1.01f)*2.6f+(((int)r)&1)*.5f,a=z-r,b=u-floorf(u);float t=hs((int)floorf(u),(int)r,3);if(ns(p.x*2,p.y*2,p.z*3+5)>.66f)*c=mixv(*c,hex(0x39452a),.5f);return(a<.12f||b<.07f)?.3f:(.55f+.5f*t)*(.6f+.8f*fbm(p.x*11,p.y*11,p.z*11));}
 case PLASTER:{float a=fbm(p.x*2.5f,p.y*2.5f,p.z*1.2f);return(.45f+.95f*a)*(ns(p.x*16,p.y*16,p.z*16)>.8f?.8f:1);}
 case ROOF:{float s=p.y*4.6f+.12f*ns(p.x*9,0,1),r=floorf(s),u=p.x*4.5f+(((int)r)&1)*.5f,a=s-r,b=u-floorf(u);if(ns(p.x*2,p.y*2,p.z*2)>.64f)*c=mixv(*c,hex(0x3c4526),.65f);return(a<.2f?.4f:b<.09f?.5f:1)*(.5f+.75f*hs((int)floorf(u),(int)r,7))*(.75f+.5f*n);}
 case THATCH:{float s=fabsf(p.y)*2.2f+.3f*ns(p.x*5,0,2),a=s-floorf(s);return(.35f+1.15f*fbm(p.x*30,p.z*4,p.y*4))*(a<.13f?.5f:1);}
 case LEAF:return .3f+1.3f*fbm(p.x*12,p.y*12,p.z*9);
 }return 1;}
static float shd(S*s,V p){float r=1;for(float t=.05f;t<6;){{V o=sub(add(p,mul(L,t)),s->gc);if(dot(o,L)>0&&dot(o,o)>s->gr*s->gr)break;}float d=scene(s,add(p,mul(L,t)),0,0);if(d<.004f)return 0;r=fminf(r,34*d/t);t+=cl(d*.9f,.03f,.5f);}return r;}
static float PX=45.2548f;static int NS=2;
/* mode 0 iso, 1 = portrait (yawed front view) ; tex = surface detail */
static void render(S*s,unsigned char*o,int stride,int w,int h,int ax,int ay,int mode,int tx_,int ground){
 bound(s);V D,R,U;float C=cosf(M_PI/6),sq=sqrtf(.5f);
 if(!mode){D=v(-C*sq,-C*sq,-.5f);R=v(sq,-sq,0);U=v(-.5f*sq,-.5f*sq,C);}else{D=v(-.97f,-.0f,-.24f);D=nrm(D);R=v(0,-1,0);R=mul(R,-1);U=v(D.z*-1.f*-1.f,0,-D.x);U=nrm(U);}
 for(int y=0;y<h;y++)for(int x=0;x<w;x++){V acc=v(0,0,0);int hit=0;float sh=0;int N=NS;
  for(int j=0;j<N;j++)for(int i=0;i<N;i++){float u=(x-ax+(i+.5f)/N)/PX,q=(y-ay+(j+.5f)/N)/PX;V ro_=add(add(mul(R,u),mul(U,-q)),mul(D,-12));float t=0,d=1;int st=0;V p=ro_;int miss=0;{V o=sub(ro_,s->gc);float b=dot(o,D),q2=dot(o,o)-b*b;if(q2>s->gr*s->gr*1.02f)miss=1;else t=fmaxf(0,-b-s->gr);}
   if(!miss)
   for(;st<110&&t<24;st++){p=add(ro_,mul(D,t));if(ground&&p.z<-.01f&&st)break;d=scene(s,p,0,0);if(d<.004f)break;t+=d*.85f;}
   float tg=(ro_.z)/-D.z;
   if(d<.004f&&(!ground||p.z>-.03f)){V c;int m;scene(s,p,&c,&m);float e=.006f;float d0=scene(s,p,0,0);V n=nrm(v(scene(s,v(p.x+e,p.y,p.z),0,0)-d0,scene(s,v(p.x,p.y+e,p.z),0,0)-d0,scene(s,v(p.x,p.y,p.z+e),0,0)-d0));
    {P*q=&s->p[m>>8];m&=255;V o=sub(p,q->m.t);c=mul(c,tex(m,v(dot(o,q->m.r0)/q->ts,dot(o,q->m.r1)/q->ts,dot(o,q->m.r2)/q->ts),&c));}
    V out;if(m==GLOW)out=mul(c,1.5f);else{float df=fmaxf(dot(n,L),0);if(df>0)df*=shd(s,add(p,mul(n,.02f)));float ao=cl(scene(s,add(p,mul(n,.12f)),0,0)/.12f,.25f,1);float sky=.5f+.5f*n.z;V am=mixv(v(.10f,.09f,.10f),v(.33f,.36f,.42f),sky);
     V li=add(mul(v(1.9f,1.75f,1.5f),df),mul(am,ao));float rim=powf(1-fabsf(dot(n,D)),3);li=add(li,mul(v(.10f,.11f,.13f),rim*ao));
     out=v(c.x*li.x,c.y*li.y,c.z*li.z);V hv=nrm(sub(L,D));float sp=powf(fmaxf(dot(n,hv),0),m==METAL?22:m==MAIL?14:m==GLASS?50:10);out=add(out,mul(v(1,.95f,.85f),sp*(m==METAL?.6f:m==MAIL?.3f:m==GLASS?.9f:m==LEATHER?.1f:.02f)*(df>0?1:.2f)));}
    acc=add(acc,out);hit++;}
   else if(ground&&!mode){V g=add(ro_,mul(D,tg));if(shd(s,add(g,v(0,0,.012f)))<.5f)sh++;}
  }
  unsigned char*q=o+(y*stride+x)*4;if(hit*2>=N*N){acc=mul(acc,1.f/hit);float*f=&acc.x;for(int k=0;k<3;k++){float a=f[k];a=a*(1+a*.12f)/(1+a*.55f)*1.22f;q[k]=cl(powf(a,1/2.2f)*255,0,255);}q[3]=255;}
  else if(sh*2>=N*N){q[0]=6;q[1]=6;q[2]=9;q[3]=130;}else q[0]=q[1]=q[2]=q[3]=0;}
}

static void robe(S*s,V c,float h,float r1,float r2,float am,float n,float ph,int col){cyl(s,c,h,r1,r2,CLOTH,col);P*p=&s->p[s->n-1];p->b=v(am,n,ph);p->bs*=1.15f;}
static void pri(S*s,V c,V a,int mat,int col){push(s);tr(s,c.x,c.y,c.z);np(s,PRI,mat,col,0,v(0,0,a.z/2),len(a))->a=a;pop(s);}
/* ---- people ---- */
typedef struct{int kind,cl,cl2,leg,skin,hair,at,wt;}H;
enum{KNIGHT,WITCH,MONK,MAN,WOMAN,GUARD,GHOUL,BONES,CULT,SEXTON,RAT,NECRO,IMP,GOLEM,WRAITH,PRIOR,MIRE,HOUND,BLOAT};
enum{AI,AW,AA,AD,AT};
static void face(S*s,H h,int beard){ /* z up, x forward, centre of skull */
 ell(s,v(0,0,.02f),v(.098f,.082f,.108f),SKIN,h.skin,0);ell(s,v(.03f,0,-.055f),v(.066f,.056f,.068f),SKIN,h.skin,.03f);
 cap(s,v(.09f,0,.025f),v(.112f,0,-.018f),.012f,.018f,SKIN,h.skin,.015f);cap(s,v(.082f,-.045f,.042f),v(.082f,.045f,.042f),.014f,.014f,SKIN,h.skin,.012f);
 for(int i=-1;i<=1;i+=2){ell(s,v(.083f,.034f*i,.02f),v(.013f,.015f,.008f),SKIN,0x1a1210,0);ell(s,v(.0f,.083f*i,.0f),v(.02f,.012f,.028f),SKIN,h.skin,0);}
 cap(s,v(.088f,-.022f,-.055f),v(.088f,.022f,-.055f),.007f,.007f,SKIN,0x5a3028,0);
 if(beard){ell(s,v(.052f,0,-.095f),v(.068f,.066f,.062f),BARK,h.hair,.006f);for(int i=0;i<9;i++){float q=(i-4)/4.f;cap(s,v(.062f-.045f*q*q,.066f*q,-.05f+.03f*q*q),v(.07f-.05f*q*q,.045f*q,-.135f+.04f*q*q),.026f,.014f,BARK,h.hair,.008f);}for(int i=-1;i<=1;i+=2)cap(s,v(.1f,.008f*i,-.036f),v(.084f,.04f*i,-.058f),.009f,.006f,BARK,h.hair,0);}}
static void body(S*s,H h,int an,float t){
 float w=t*6.2832f,sw=0,bob=0,lean=.03f,aR=.12f,aL=.1f,eR=.5f,eL=.4f,sR=.13f,sL=.13f,tw=0;int hk=h.kind,k=hk;if(hk==KNIGHT&&h.at<2)k=h.at?GUARD:MAN;if(hk==NECRO)k=WITCH;if(hk==IMP||hk==GOLEM||hk==MIRE||hk==BLOAT)k=GHOUL;if(hk==WRAITH||hk==PRIOR)k=CULT;int lea=hk==KNIGHT&&h.at==1,mel=hk==KNIGHT||hk==NECRO||k==KNIGHT||k==BONES||k==GHOUL||k==SEXTON||k==GUARD;int robed=k==WITCH||k==MONK||k==CULT||k==WOMAN;
 if(an==AI){bob=.008f*sinf(w);aR+=.03f*sinf(w);aL-=.03f*sinf(w);}
 if(an==AW){sw=.52f*sinf(w);bob=.022f*fabsf(cosf(w));lean=.09f;aR=-.42f*sinf(w)+.1f;aL=.42f*sinf(w)+.1f;tw=.11f*sinf(w);}
 if(an==AA||an==AT){float q=t<.4f?t/.4f:cl(1-(t-.4f)/.18f,-.2f,1);if(mel){aR=.35f+2.35f*q;eR=.25f+.5f*q;tw=.45f*q-.2f;lean=.24f*(1-q);sw=.22f;if(an==AT){aL=aR;eL=eR;tw=0;}}else{float u=t<.45f?t/.45f:1-(t-.45f)/.55f;aR=.2f+1.3f*u;aL=.2f+1.1f*u;eR=eL=.2f;lean=.08f*u;}}
 if(robed)sw*=.45f;
 if(k==GHOUL){lean+=.55f;aR+=.6f;aL+=.7f;eR=.7f;eL=.7f;}if(k==BONES)lean+=.1f;if(k==SEXTON){lean+=.3f;aR+=.35f;aL+=.35f;}
 if(hk==KNIGHT&&h.wt&&an!=AD){aL=.35f+.2f*(an==AA);eL=1.1f;}
 if(an==AD){float u=cl(t*1.1f,0,1);u*=u;tr(s,-.35f*u,0,.12f*u);ro(s,'y',-1.48f*u);aR=1.0f*u;aL=.7f*u;sR=sL=.6f*u;sw=.2f*u;}
 float hip=.80f+bob-(k==GHOUL?.13f:k==SEXTON?.06f:0);
 int lm=lea?LEATHER:k==KNIGHT||k==GUARD?METAL:k==BONES?BONE:k==GHOUL?SKIN:CLOTH;
 for(int i=-1;i<=1;i+=2){float a=sw*i,kn=fmaxf(0,-a)*1.0f+.08f+(an==AW?(robed?.12f:.4f)*fmaxf(0,cosf(w)*-i):0);if(k==GHOUL){a+=.35f;kn+=.75f;}
  V hp=v(0,.075f*i,hip),kk=add(hp,mul(v(sinf(a),.02f*i,-cosf(a)),.39f)),f=add(kk,mul(v(sinf(a-kn),0,-cosf(a-kn)),.36f));float th=k==BONES?.03f:k==GHOUL?.055f:.075f;
  cap(s,hp,kk,th,th*.75f,k==KNIGHT?MAIL:lm==METAL?CLOTH:lm,k==KNIGHT?0x5a5a5c:h.leg,0);cap(s,kk,f,th*.72f,th*.55f,lm,lm==METAL?0x7a7c80:h.leg,0);
  if(lm==METAL)ell(s,kk,v(.062f,.058f,.062f),METAL,0x8c8e92,0);
  int bt=k==BONES?0xa89c80:k==GHOUL?h.skin:0x2c2018;cap(s,add(f,v(0,0,.13f)),f,.05f,.045f,k==BONES?BONE:lm==METAL?METAL:LEATHER,lm==METAL?0x6a6c70:bt,0);cap(s,f,add(f,v(.13f,0,-.025f)),.045f,.032f,k==BONES?BONE:lm==METAL?METAL:LEATHER,lm==METAL?0x6a6c70:bt,0);}
 push(s);tr(s,0,0,hip);ro(s,'y',lean);ro(s,'z',tw);
 if(robed){push(s);ro(s,'y',-lean*.8f);float fl=an==AW?.02f*sinf(w*2):0;robe(s,v(-.01f,0,-.33f),.4f,.24f+fl,.135f,.11f,9,w*(an==AW?.5f:0),h.cl);if(k==CULT||(k!=WOMAN&&h.at==2)){box(s,v(.17f,0,-.3f),v(.012f,.06f,.36f),.01f,CLOTH,h.cl2);}pop(s);}
 if(k==SEXTON){push(s);ro(s,'y',-lean*.7f);robe(s,v(-.02f,0,-.2f),.32f,.25f,.17f,.16f,7,0,h.cl);pop(s);}
 if(k==KNIGHT){robe(s,v(0,0,-.13f),.2f,.19f,.15f,.09f,8,0,h.cl);}
 if(k==MAN||k==GUARD)robe(s,v(0,0,-.09f),.14f,.175f,.14f,.07f,8,0,h.cl);
 /* torso */
 if(k==BONES){cap(s,v(0,0,0),v(-.02f,0,.5f),.032f,.03f,BONE,h.skin,0);ell(s,v(0,0,0),v(.07f,.11f,.055f),BONE,h.skin,0);for(int i=0;i<5;i++){push(s);tr(s,.02f,0,.2f+.062f*i);ro(s,'y',.25f);tor(s,v(0,0,0),.105f+.012f*(i<3?i:4-i),.015f,BONE,h.skin);s->p[s->n-1].m.r1=mul(s->p[s->n-1].m.r1,.8f);pop(s);}cap(s,v(0,-.17f,.48f),v(0,.17f,.48f),.025f,.025f,BONE,h.skin,0);box(s,v(.03f,-.09f,.3f),v(.09f,.012f,.19f),.012f,CLOTH,h.cl);robe(s,v(0,0,-.1f),.13f,.13f,.1f,.25f,5,1,h.cl);}
 else{int tm=k==KNIGHT?CLOTH:k==GHOUL?SKIN:CLOTH;float g=hk==BLOAT?1.75f:k==GHOUL?.85f:k==SEXTON?1.25f:1;
  ell(s,v(0,0,.08f),v(.115f*g,.135f*g,.16f),tm,h.cl,0);ell(s,v(.005f,0,.33f),v(.125f*g,.175f*g,.2f),tm,h.cl,.07f);cap(s,v(-.01f,-.12f*g,.46f),v(-.01f,.12f*g,.46f),.07f*g,.07f*g,tm,k==KNIGHT?0x5a5a5c:h.cl,.05f);
  if(k!=GHOUL){push(s);tr(s,0,0,.05f);tor(s,v(0,0,0),.128f*g,.022f,LEATHER,0x33241a);pop(s);ell(s,v(.14f*g,0,.05f),v(.015f,.03f,.028f),METAL,0x8a7a50,0);}
  if(k==GHOUL){for(int i=0;i<5;i++)cap(s,v(.02f,-.12f,.22f+.05f*i),v(.105f,0,.2f+.05f*i),.012f,.012f,BONE,0x9a927c,.02f);for(int i=0;i<5;i++)ell(s,v(-.1f,0,.08f+.09f*i),v(.03f,.022f,.03f),BONE,0x9a927c,.02f);robe(s,v(0,0,-.08f),.13f,.14f,.11f,.25f,5,2,h.cl2);}}
 if(k==KNIGHT){box(s,v(.128f,0,.2f),v(.008f,.085f,.22f),.01f,CLOTH,h.cl);cap(s,v(.142f,-.0f,.36f),v(.142f,0,.18f),.014f,.014f,CLOTH,h.cl2,0);cap(s,v(.142f,-.05f,.24f),v(.142f,.0f,.3f),.012f,.012f,CLOTH,h.cl2,0);cap(s,v(.142f,.05f,.24f),v(.142f,.0f,.3f),.012f,.012f,CLOTH,h.cl2,0);
  push(s);tr(s,-.13f,0,.46f);ro(s,'y',an==AW?.3f:.1f);robe(s,v(-.02f,0,-.45f),.46f,.2f,.13f,.14f,7,w*.0f,0x22241f);pop(s);}
 if(k==CULT||((k==WITCH||k==MONK)&&h.at)){robe(s,v(0,0,.44f),.09f,.215f,.1f,.08f,9,1,h.cl2);}
 if(k==WOMAN){box(s,v(.16f,0,-.22f),v(.01f,.09f,.24f),.012f,CLOTH,h.cl2);cap(s,v(.09f,-.12f,.44f),v(.12f,0,.3f),.045f,.02f,CLOTH,h.cl2,0);cap(s,v(.09f,.12f,.44f),v(.12f,0,.3f),.045f,.02f,CLOTH,h.cl2,0);}
 if(k==MAN||k==GUARD){for(int i=-1;i<=1;i+=2)cap(s,v(.09f,.12f*i,.46f),v(.12f,-.05f*i,.12f),.018f,.018f,LEATHER,0x33241a,0);}
 if(k==MONK&&h.at){cap(s,v(.12f,.05f,.4f),v(.16f,0,.16f),.01f,.01f,WOOD,0x2a1c12,0);ell(s,v(.165f,0,.13f),v(.02f,.028f,.034f),METAL,0xa08a50,0);}
 if(k==SEXTON){push(s);tr(s,-.24f,0,.32f);ro(s,'y',-.12f);box(s,v(0,0,.05f),v(.045f,.2f,.32f),.02f,STONE,0x6c6a66);ell(s,v(0,0,.37f),v(.06f,.2f,.13f),STONE,0x6c6a66,0);pop(s);for(int i=0;i<7;i++){float y=-.24f+.08f*i,z=.56f+.02f*(i*5%4);if(i>1&&i<5)continue;cap(s,v(-.03f,y,.5f),v(-.03f,y,z),.022f,.02f,BONE,0xc8b890,0);ell(s,v(-.03f,y,z+.035f),v(.013f,.013f,.03f),GLOW,0xffa040,0);}for(int i=-1;i<=1;i+=2)for(int j=0;j<5;j++){push(s);tr(s,.13f-.01f*j,(.16f-.07f*j)*i,.42f-.07f*j);ro(s,'x',j&1?1.57f:.3f);tor(s,v(0,0,0),.028f,.011f,METAL,0x55504a);pop(s);}}
 if(hk==NECRO&&h.at==2){for(int i=-1;i<=1;i+=2){ell(s,v(0,.2f*i,.5f),v(.07f,.075f,.06f),BONE,0xb8ac8c,0);for(int j=0;j<3;j++)cap(s,v(-.03f+.03f*j,.22f*i,.52f),v(-.05f+.05f*j,.3f*i,.62f),.018f,.004f,BONE,0xb8ac8c,0);}ell(s,v(.16f,.07f,.02f),v(.035f,.035f,.042f),BONE,0xc4b898,0);}
 if(hk==GOLEM){for(int i=-1;i<=1;i+=2){for(int j=0;j<4;j++)cap(s,v(-.05f,.12f*i,.46f-.05f*j),v(-.16f-.03f*j,(.24f+.02f*j)*i,.62f-.12f*j),.04f,.008f,BONE,0xc4b898,0);ell(s,v(.02f,.2f*i,.5f),v(.1f,.1f,.095f),BONE,0xb0a488,0);ell(s,v(.1f,.2f*i,.51f),v(.02f,.02f,.02f),GLOW,0x58c890,0);}for(int j=0;j<4;j++){push(s);tr(s,.02f,0,.14f+.075f*j);tor(s,v(0,0,0),.15f,.022f,BONE,0xc4b898);pop(s);}ell(s,v(.09f,0,.28f),v(.05f,.05f,.06f),GLOW,0x3a9a68,0);}
 if(hk==MIRE){for(int i=0;i<14;i++){float q=i*.449f;cap(s,v(.12f*cosf(q),.17f*sinf(q),.4f-.02f*(i%3)),v(.15f*cosf(q),.21f*sinf(q),.12f-.05f*(i%4)),.04f,.012f,LEAF,i%2?0x4a5a30:0x3a4826,0);}for(int i=-1;i<=1;i+=2)ell(s,v(-.02f,.17f*i,.5f),v(.12f,.1f,.08f),LEAF,0x4a5a30,0);}
 /* arms */
 float sh=k==SEXTON?.235f:k==GHOUL?.16f:k==BONES?.18f:.195f;
 for(int i=-1;i<=1;i+=2){float a=i<0?aR:aL,e=i<0?eR:eL,sd=i<0?sR:sL;push(s);tr(s,0,sh*i,.46f);
  int am=lea?LEATHER:k==KNIGHT||k==GUARD?MAIL:k==BONES?BONE:k==GHOUL?SKIN:CLOTH,ac=am==LEATHER?0x4c3826:am==MAIL?0x606062:am==BONE||am==SKIN?h.skin:h.cl;float ar=k==BONES?.026f:k==GHOUL?.042f:k==SEXTON?.08f:.058f,gl=k==GHOUL?1.25f:1;
  if(k==KNIGHT||k==GUARD){int sm=lea?LEATHER:METAL;ell(s,v(0,.012f*i,.015f),v(.085f,.078f,.08f),sm,lea?0x5c4430:0x85878b,0);ell(s,v(0,.03f*i,-.045f),v(.075f,.06f,.05f),sm,lea?0x4a3626:0x707276,0);}
  ro(s,'x',sd*i);ro(s,'y',-a);cap(s,v(0,0,0),v(0,0,-.27f*gl),ar,ar*.82f,am,ac,0);tr(s,0,0,-.27f*gl);if(k==KNIGHT)ell(s,v(0,0,0),v(.05f,.05f,.05f),METAL,0x85878b,0);
  ro(s,'y',-e);cap(s,v(0,0,0),v(0,0,-.24f*gl),ar*.85f,ar*.65f,k==KNIGHT?METAL:am,k==KNIGHT?0x7a7c80:ac,0);if(robed&&k!=WOMAN)robe(s,v(0,0,-.17f),.09f,.085f,.055f,.1f,6,0,h.cl);
  if(k==MAN)cap(s,v(0,0,-.14f),v(0,0,-.23f),.048f,.044f,SKIN,h.skin,0);
  tr(s,0,0,-.27f*gl);ell(s,v(.005f,0,-.01f),v(.036f,.03f,.045f),k==KNIGHT?METAL:k==BONES?BONE:SKIN,k==KNIGHT?0x6a6c70:h.skin,0);
  if(k==GHOUL)for(int j=0;j<4;j++)cap(s,v(.01f,-.025f+.017f*j,-.04f),v(.055f,-.03f+.02f*j,-.13f),.011f,.004f,BONE,0x2a241c,0);
  if(i>0&&hk==KNIGHT&&h.wt==1){push(s);tr(s,.02f,.06f,.06f);ro(s,'y',a+e);ro(s,'x',1.5708f);cyl(s,v(0,0,0),.018f,.2f,.2f,WOOD,0x5c4228);tor(s,v(0,0,0),.2f,.018f,METAL,0x4e4a44);ell(s,v(0,0,-.03f),v(.05f,.05f,.035f),METAL,0x6a655c,0);pop(s);}
  if(i>0&&hk==KNIGHT&&h.wt==2){push(s);tr(s,.02f,.06f,.12f);ro(s,'y',a+e);ell(s,v(0,0,.02f),v(.19f,.04f,.27f),METAL,0x54565a,0);ell(s,v(0,.012f,.02f),v(.165f,.04f,.24f),WOOD,h.cl,0);ell(s,v(0,.045f,.04f),v(.05f,.03f,.05f),METAL,0x9a8a58,0);cap(s,v(0,.045f,.2f),v(0,.03f,-.18f),.013f,.01f,METAL,0x9a8a58,0);pop(s);}
  if(i<0){
   if(hk==KNIGHT&&h.wt==0){cap(s,v(-.08f,0,0),v(.2f,0,0),.02f,.026f,BARK,0x4a3524,0);cap(s,v(.2f,0,0),v(.44f,0,.01f),.03f,.055f,BARK,0x4a3524,0);for(int j=0;j<4;j++)ell(s,v(.28f+.05f*j,.035f*(j&1?1:-1),.03f),v(.022f,.022f,.022f),BARK,0x3a2818,0);}
   else if(hk==KNIGHT&&h.wt==1){ro(s,'y',.15f);cap(s,v(-.06f,0,0),v(.05f,0,0),.016f,.016f,LEATHER,0x33241a,0);cap(s,v(.055f,-.055f,0),v(.055f,.055f,0),.015f,.015f,METAL,0x5a544a,0);box(s,v(.25f,0,0),v(.19f,.006f,.022f),.006f,METAL,0x7c7a76);cap(s,v(.44f,0,0),v(.5f,0,0),.019f,.004f,METAL,0x7c7a76,0);}
   else if(k==KNIGHT||k==BONES||hk==KNIGHT){int c=k==BONES?0x5c4a3a:0xb4b8be;ro(s,'y',k==BONES?.0f:.15f);cap(s,v(-.07f,0,0),v(.05f,0,0),.016f,.016f,LEATHER,0x33241a,0);cap(s,v(.06f,-.08f,0),v(.06f,.08f,0),.017f,.017f,METAL,k==BONES?0x4a3c30:0x8a7a50,0);box(s,v(.34f,0,0),v(.28f,.006f,.026f),.006f,METAL,c);cap(s,v(.62f,0,0),v(.70f,0,0),.022f,.004f,METAL,c,0);ell(s,v(-.09f,0,0),v(.024f,.024f,.024f),METAL,0x8a7a50,0);}
   if(k==GUARD&&hk!=KNIGHT){cap(s,v(-.12f,0,0),v(.3f,0,0),.018f,.018f,WOOD,0x4a3424,0);box(s,v(.3f,0,.0f),v(.055f,.045f,.05f),.01f,METAL,0x5a5c60);}
   if(hk==NECRO){if(h.wt==0){cap(s,v(-.08f,0,0),v(.16f,0,0),.018f,.018f,WOOD,0x4a3424,0);V p=v(.16f,0,0);for(int j=1;j<7;j++){float q=j*.42f;V n=v(.16f+.13f*sinf(q),0,.13f-.13f*cosf(q));cap(s,p,n,.02f-.002f*j,.018f-.002f*j,METAL,0x8c8e90,0);p=n;}}
     else if(h.wt==1){cap(s,v(-.12f,0,0),v(.34f,0,0),.022f,.018f,BONE,0xb8ac8c,0);ell(s,v(.4f,0,0),v(.055f,.048f,.055f),BONE,0xc4b898,0);ell(s,v(.43f,0,.02f),v(.02f,.03f,.02f),GLOW,0x58c890,0);}
     else{ro(s,'y',a+e-(an==AA?.9f*a:0));ro(s,'x',-sd*i);cap(s,v(0,0,-.72f),v(0,0,.7f),.022f,.024f,BARK,0x2e241c,0);V p=v(0,0,.68f);for(int j=1;j<8;j++){V n=v(.075f*j,0,.72f+.05f*sinf(j*.42f)-.012f*j*j*.42f);cap(s,p,n,.036f-.004f*j,.032f-.004f*j,METAL,0x9a9ea2,0);p=n;}ell(s,v(-.02f,0,.72f),v(.05f,.045f,.055f),BONE,0xc4b898,0);ell(s,v(.02f,0,.73f),v(.02f,.032f,.016f),GLOW,0x58c890,0);}}
   if((k==WITCH&&hk!=NECRO)||(k==CULT&&hk!=WRAITH)){ro(s,'y',a+e-(an==AA?.35f*a:0));ro(s,'x',-sd*i);float tp=k==WITCH&&!h.wt?.38f:.72f;cap(s,v(0,0,-.72f),v(0,0,tp),.02f,.026f,BARK,0x3c2c20,0);if(k==WITCH&&!h.wt){cap(s,v(0,0,.36f),v(.03f,.05f,.5f),.024f,.012f,BARK,0x3c2c20,0);}else if(k==WITCH&&h.wt==1){push(s);tr(s,0,0,.8f);ro(s,'y',1.5708f);tor(s,v(0,0,0),.075f,.016f,METAL,0x7a7468);pop(s);for(int j=0;j<3;j++)cap(s,v(0,-.05f+.05f*j,.73f),v(0,-.06f+.06f*j,.62f),.009f,.012f,BONE,0xb0a488,0);}else if(k==WITCH){for(int j=0;j<3;j++){float q=j*2.09f;cap(s,v(0,0,.7f),v(.075f*cosf(q),.075f*sinf(q),.8f),.018f,.013f,BARK,0x3c2c20,0);cap(s,v(.075f*cosf(q),.075f*sinf(q),.8f),v(.03f*cosf(q),.03f*sinf(q),.92f),.013f,.006f,BARK,0x3c2c20,0);}ell(s,v(0,0,.8f),v(.04f,.04f,.05f),GLOW,0xff7a28,0);}else{ell(s,v(0,0,.79f),v(.06f,.05f,.068f),BONE,0xb0a488,0);for(int j=-1;j<=1;j+=2){ell(s,v(.05f,.022f*j,.79f),v(.014f,.014f,.016f),GLOW,0x9ad84a,0);cap(s,v(0,.045f*j,.83f),v(-.02f,.13f*j,.95f),.018f,.005f,BONE,0x6a5e48,0);}}}
   if(k==MONK&&!h.wt){cap(s,v(-.16f,0,0),v(.42f,0,0),.02f,.03f,BARK,0x5a4028,0);}
   else if(k==MONK&&h.wt==1){cap(s,v(-.1f,0,0),v(.28f,0,0),.017f,.017f,WOOD,0x4a3424,0);cap(s,v(.28f,0,0),v(.4f,0,0),.04f,.045f,METAL,0x5a5650,0);}
   else if(k==MONK){cap(s,v(-.1f,0,0),v(.3f,0,0),.017f,.017f,WOOD,0x4a3424,0);ell(s,v(.36f,0,0),v(.05f,.05f,.05f),METAL,0x6c6e72,0);for(int j=0;j<6;j++){float q=j*1.047f;box(s,v(.36f,.05f*cosf(q),.05f*sinf(q)),v(.045f,.012f,.012f),.006f,METAL,0x8c8e92);}}
   if(k==SEXTON){ro(s,'y',an==AT||an==AA?-.1f:.9f);cap(s,v(-.45f,0,0),v(.5f,0,0),.026f,.026f,BARK,0x3a2a1e,0);cap(s,v(-.45f,-.09f,0),v(-.45f,.09f,0),.024f,.024f,BARK,0x3a2a1e,0);box(s,v(.66f,0,0),v(.17f,.13f,.014f),.012f,METAL,0x5e5a54);cap(s,v(.8f,-.1f,0),v(.86f,0,0),.03f,.01f,METAL,0x8a8680,0);cap(s,v(.8f,.1f,0),v(.86f,0,0),.03f,.01f,METAL,0x8a8680,0);}
  }else if(k==MONK&&h.wt==2){ro(s,'y',a+e);ro(s,'x',-sd*i);for(int j=0;j<4;j++)ell(s,v(0,0,-.05f-.045f*j),v(.01f,.01f,.02f),METAL,0x9a8a58,0);cyl(s,v(0,0,-.27f),.04f,.05f,.04f,METAL,0x9a8a58);ell(s,v(0,0,-.225f),v(.028f,.028f,.03f),GLOW,0xffb050,0);}
  pop(s);}
 /* head */
 push(s);tr(s,.015f,0,.655f);ro(s,'y',-lean*.7f);
 if(k!=BONES)cap(s,v(-.01f,0,-.16f),v(0,0,-.05f),.052f,.05f,k==KNIGHT?MAIL:SKIN,k==KNIGHT?0x606062:h.skin,0);
 if(k==KNIGHT){ell(s,v(0,0,.03f),v(.115f,.105f,.135f),METAL,0x8c8e92,0);cap(s,v(.03f,0,-.05f),v(.05f,0,-.08f),.085f,.075f,METAL,0x7a7c80,.02f);cap(s,v(.107f,-.055f,.035f),v(.107f,.055f,.035f),.012f,.012f,CLOTH,0x050505,0);cap(s,v(.12f,0,.02f),v(.135f,0,-.09f),.016f,.012f,METAL,0xa0a2a6,0);for(int j=0;j<3;j++)for(int i=-1;i<=1;i+=2)ell(s,v(.115f,.04f*i,-.025f-.03f*j),v(.012f,.009f,.009f),CLOTH,0x050505,0);tor(s,v(0,0,-.13f),.09f,.03f,MAIL,0x606062);}
 else if(k==BONES){ell(s,v(0,0,.03f),v(.1f,.082f,.095f),BONE,h.skin,0);box(s,v(.05f,0,-.045f),v(.035f,.035f,.035f),.012f,BONE,h.skin);box(s,v(.05f,0,-.095f),v(.032f,.034f,.012f),.01f,BONE,h.skin);for(int i=-1;i<=1;i+=2){ell(s,v(.085f,.035f*i,.018f),v(.024f,.023f,.024f),CLOTH,0x060504,0);ell(s,v(.1f,.035f*i,.018f),v(.007f,.008f,.008f),GLOW,0xff5a20,0);}ell(s,v(.098f,0,-.022f),v(.012f,.011f,.016f),CLOTH,0x060504,0);ell(s,v(-.01f,0,.07f),v(.108f,.094f,.075f),METAL,0x5a4c40,0);tor(s,v(-.01f,0,.055f),.1f,.014f,METAL,0x4a3c30);}
 else if(k==GHOUL){ell(s,v(0,0,.02f),v(.1f,.078f,.095f),SKIN,h.skin,0);ell(s,v(.06f,0,-.055f),v(.06f,.05f,.05f),SKIN,h.skin,.02f);ell(s,v(.105f,0,-.05f),v(.02f,.036f,.022f),SKIN,0x120606,0);for(int i=-1;i<=1;i+=2){ell(s,v(.085f,.033f*i,.022f),v(.02f,.02f,.018f),SKIN,0x0c0806,0);ell(s,v(.1f,.033f*i,.022f),v(.007f,.008f,.008f),GLOW,0xd8d070,0);cap(s,v(-.01f,.075f*i,.01f),v(-.05f,.11f*i,.07f),.02f,.005f,SKIN,h.skin,0);}for(int i=0;i<4;i++)cap(s,v(-.06f,-.04f+.027f*i,.07f),v(-.13f,-.05f+.033f*i,-.06f),.014f,.005f,BARK,0x2a2620,0);}
 else if(k==SEXTON){ell(s,v(0,0,0),v(.125f,.115f,.15f),CLOTH,0x8a7450,0);cap(s,v(-.02f,0,.12f),v(-.07f,0,.2f),.05f,.03f,CLOTH,0x7a6444,.04f);tor(s,v(0,0,-.12f),.09f,.02f,BARK,0x3a2a1e);for(int i=-1;i<=1;i+=2){ell(s,v(.112f,.045f*i,.025f),v(.02f,.024f,.014f),CLOTH,0x080604,0);ell(s,v(.122f,.045f*i,.025f),v(.01f,.014f,.007f),GLOW,0xff6a20,0);}for(int j=0;j<4;j++)cap(s,v(.118f,-.036f+.024f*j,-.045f),v(.118f,-.036f+.024f*j,-.075f),.006f,.006f,CLOTH,0x1a120a,0);}
 else{face(s,h,(k==WITCH&&hk!=NECRO)||k==MONK||k==GUARD||(k==MAN));
  if(k==WITCH&&!h.at){ell(s,v(-.028f,0,.04f),v(.095f,.092f,.1f),BARK,h.hair,0);cap(s,v(-.06f,0,0),v(-.07f,0,-.15f),.075f,.04f,BARK,h.hair,.03f);}
  if((k==WITCH&&h.at)||k==CULT){for(int j=0;j<9;j++){float q=j/8.f*3.1416f;V a=v(.05f,.112f*cosf(q),.0f+.135f*sinf(q)),b=v(-.06f,.095f*cosf(q),.0f+.12f*sinf(q));cap(s,a,b,.03f,.04f,CLOTH,h.cl2,.03f);}ell(s,v(-.06f,0,.02f),v(.09f,.1f,.13f),CLOTH,h.cl2,.03f);cap(s,v(-.1f,0,.1f),v(-.17f,0,.04f),.05f,.02f,CLOTH,h.cl2,.04f);for(int i=-1;i<=1;i+=2)cap(s,v(.04f,.112f*i,.0f),v(.03f,.1f*i,-.13f),.03f,.04f,CLOTH,h.cl2,.03f);if(k==CULT){ell(s,v(.055f,0,-.0f),v(.06f,.085f,.11f),CLOTH,0x070606,0);for(int i=-1;i<=1;i+=2)ell(s,v(.112f,.03f*i,.015f),v(.01f,.013f,.008f),GLOW,0x9ad84a,0);}}
  if(k==MONK){tor(s,v(-.028f,0,.045f),.076f,.021f,BARK,h.hair);ell(s,v(-.06f,0,-.13f),v(.09f,.12f,.06f),CLOTH,h.cl2,0);}
  if(k==MAN){ell(s,v(-.02f,0,.055f),v(.098f,.09f,.085f),BARK,h.hair,0);if(hk!=KNIGHT)ell(s,v(-.015f,0,.085f),v(.11f,.1f,.062f),CLOTH,h.cl2,0);}
  if(k==GUARD)ell(s,v(-.025f,0,.05f),v(.095f,.09f,.095f),BARK,h.hair,0);
  if(k==WOMAN){ell(s,v(-.03f,0,.04f),v(.1f,.096f,.105f),CLOTH,h.cl2,0);cap(s,v(-.07f,0,0),v(-.09f,0,-.18f),.075f,.05f,CLOTH,h.cl2,.04f);}}
 if(hk==IMP){for(int i=-1;i<=1;i+=2){cap(s,v(.02f,.05f*i,.09f),v(-.02f,.12f*i,.17f),.026f,.018f,BONE,0x3a2c24,0);cap(s,v(-.02f,.12f*i,.17f),v(.05f,.13f*i,.25f),.018f,.004f,BONE,0x3a2c24,0);}}
 if(hk==MIRE){for(int i=-1;i<=1;i+=2){V p=v(0,.05f*i,.09f);for(int j=1;j<5;j++){V n=v(-.03f*j,(.05f+.05f*j)*i,.09f+.07f*j);cap(s,p,n,.03f-.004f*j,.026f-.004f*j,BARK,0x4a3c2c,0);if(j>1)cap(s,n,add(n,v(.09f,.02f*i,.05f)),.016f,.004f,BARK,0x4a3c2c,0);p=n;}}}
 if(hk==PRIOR){for(int j=0;j<7;j++){float q=j*.8976f;V p=v(-.03f+.1f*cosf(q),.1f*sinf(q),.13f);cap(s,p,add(p,v(0,0,.09f+.02f*(j%3))),.016f,.014f,BONE,0xd0c4a0,0);ell(s,add(p,v(0,0,.13f+.02f*(j%3))),v(.012f,.012f,.026f),GLOW,0xffa040,0);}}
 pop(s);pop(s);}
static void rat(S*s,H h,int an,float t){float w=t*6.2832f,q=an==AA?sinf(t*3.14f):0,u=0;if(an==AD){u=cl(t*1.2f,0,1);tr(s,0,0,.12f*u);ro(s,'x',1.9f*u);}
 float b=an==AI?.006f*sinf(w):an==AW?.02f*fabsf(sinf(w)):0;int hd=h.kind==HOUND;if(hd)tr(s,0,0,.09f);push(s);tr(s,.1f*q,0,.17f+b);ro(s,'y',-.22f*q);int c=h.cl;
 ell(s,v(-.13f,0,.02f),v(.2f,.125f,.135f),BARK,c,0);ell(s,v(.08f,0,.02f),v(.16f,.1f,.11f),BARK,c,.07f);ell(s,v(.24f,0,.05f),v(.1f,.068f,.07f),BARK,c,.04f);cap(s,v(.27f,0,.04f),v(.38f,0,.0f+.03f*q),.045f,.018f,SKIN,h.skin,.03f);ell(s,v(.395f,0,.002f),v(.014f,.016f,.013f),SKIN,0x2a1412,0);
 for(int i=-1;i<=1;i+=2){ell(s,v(.19f,.06f*i,.115f),v(.018f,.035f,.04f),SKIN,h.skin,0);ell(s,v(.3f,.04f*i,.07f),v(.011f,.011f,.011f),GLOW,0xc03018,0);for(int j=0;j<2;j++){float x=j?-.2f:.12f,l=an==AW?.09f*sinf(w+j*3.14f+(i>0?1.6f:0)):0;cap(s,v(x,.085f*i,-.03f),v(x+l*.5f,.105f*i,-.1f),.04f,.024f,BARK,c,.02f);cap(s,v(x+l*.5f,.105f*i,-.1f),v(x+l+.05f,.105f*i,hd?-.25f:-.158f),.02f,.012f,SKIN,h.skin,0);}cap(s,v(.36f,.01f*i,-.012f),v(.365f,.01f*i,-.045f),.007f,.004f,BONE,0xd8cca0,0);}
 V p=v(-.3f,0,.02f);for(int j=0;j<(hd?2:6);j++){V n=v(-.3f-.075f*(j+1),.05f*sinf(j*1.1f+w),-.05f-.015f*j);cap(s,p,n,.024f-.003f*j,.021f-.003f*j,SKIN,h.skin,0);p=n;}pop(s);}
/* ---- output ---- */
static void wr(const char*n,unsigned char*b,int w,int h){char f[200];sprintf(f,"../raw/%s_%dx%d.rgba",n,w,h);FILE*o=fopen(f,"wb");fwrite(b,4,w*(size_t)h,o);fclose(o);}
static void sc_(S*s,float sc){for(int i=0;i<s->n;i++){P*p=&s->p[i];p->ts=sc;p->m.t=mul(p->m.t,sc);p->bc=mul(p->bc,sc);p->bs*=sc;p->a=mul(p->a,sc);if(p->ty!=CYL)p->b=mul(p->b,sc);p->r1*=sc;p->r2*=sc;p->k*=sc;}}
static void sheet(const char*nm,H h,float sc,int fs,int ay){static int F[]={4,8,6,5,6};int na=h.kind==SEXTON||h.kind==PRIOR||h.kind==MIRE?5:4,nf=0;for(int i=0;i<na;i++)nf+=F[i];int w=nf*fs,hh=8*fs;unsigned char*b=calloc(w*hh,4);
 #pragma omp parallel for schedule(dynamic)
 for(int job=0;job<nf*8;job++){int d=job/nf,f=job%nf,a=0,ff=f;while(ff>=F[a]){ff-=F[a];a++;}float t=a==AD?(ff+1.f)/F[a]:a>=AA?(ff+.5f)/F[a]:(float)ff/F[a];S*s=malloc(sizeof(S));s->n=s->sp=0;s->m=I();ro(s,'z',d*M_PI/4);if(h.kind==RAT||h.kind==HOUND)rat(s,h,a,t);else body(s,h,a,t);sc_(s,sc);render(s,b+(d*fs*w+f*fs)*4,w,fs,fs,fs/2,ay,0,1,1);free(s);}
 wr(nm,b,w,hh);free(b);fprintf(stderr,"%s\n",nm);}
static void single(const char*n,S*s,int w,int h,int ax,int ay,int mode,int gr){if(gr)w+=70;unsigned char*b=calloc(w*h,4);
 #pragma omp parallel for schedule(dynamic)
 for(int y=0;y<h;y++){S*q=malloc(sizeof(S));memcpy(q,s,sizeof(S));render(q,b+y*w*4,w,w,1,ax,ay-y,mode,1,gr);free(q);}
 char f[80];sprintf(f,"%s@%d,%d",n,ax,ay);wr(f,b,w,h);free(b);fprintf(stderr,"%s ",n);}
static S*nw(S*s){s->n=s->sp=0;s->m=I();return s;}
static S G0;
static void beam(S*s,V a,V b){cap(s,a,b,.05f,.05f,BARK,0x33251b,0);}
static void house(const char*n,int yaw,int roof,int rc,int wall){S*s=nw(&G0);ro(s,'z',yaw*M_PI/2);float X=1.45f,Y=1.05f,Z=1.75f;
 box(s,v(0,0,.22f),v(X+.04f,Y+.04f,.22f),.02f,BRICK,0x5e5a54);box(s,v(0,0,1.05f),v(X-.03f,Y-.03f,.72f),.01f,PLASTER,wall);
 pri(s,v(0,0,Z-.08f),v(X-.03f,Y-.03f,1.38f),PLASTER,wall);
 push(s);tr(s,0,0,Z-.22f);{/* roof shell: two slabs */for(int i=-1;i<=1;i+=2){push(s);tr(s,0,.66f*i,.78f);ro(s,'x',-.92f*i);box(s,v(0,0,0),v(X+.22f,1.12f,.055f),.02f,roof,rc);P*p=&s->p[s->n-1];/* texture runs down the slope */V y=p->m.r1;V z=p->m.r2;(void)y;(void)z;p->mat=roof;pop(s);}cap(s,v(-X-.24f,0,1.62f),v(X+.24f,0,1.62f),.07f,.07f,BARK,0x2c2119,0);}pop(s);
 for(int i=-1;i<=1;i+=2){for(int j=0;j<4;j++)beam(s,v(-X+X*2*j/3.f,Y*i,.42f),v(-X+X*2*j/3.f,Y*i,Z));beam(s,v(-X,Y*i,Z),v(X,Y*i,Z));beam(s,v(-X,Y*i,1.08f),v(X,Y*i,1.08f));beam(s,v(-X,Y*i,.48f),v(-X/3,Y*i,1.08f));
  beam(s,v(X*i,0,.42f),v(X*i,0,3.0f));beam(s,v(X*i,-Y,Z),v(X*i,Y,Z));beam(s,v(X*i,-Y,1.08f),v(X*i,Y,1.08f));beam(s,v(X*i,-Y*.55f,Z),v(X*i,0,2.4f));beam(s,v(X*i,Y*.55f,Z),v(X*i,0,2.4f));}
 /* door on +y and on +x whichever faces camera */
 box(s,v(.0f,Y+.02f,.72f),v(.27f,.035f,.62f),.01f,WOOD,0x3a281b);beam(s,v(-.32f,Y+.03f,.1f),v(-.32f,Y+.03f,1.42f));beam(s,v(.32f,Y+.03f,.1f),v(.32f,Y+.03f,1.42f));beam(s,v(-.36f,Y+.03f,1.42f),v(.36f,Y+.03f,1.42f));ell(s,v(.19f,Y+.07f,.7f),v(.03f,.03f,.03f),METAL,0x77746c,0);
 for(int i=0;i<2;i++){push(s);if(i)tr(s,1.0f,Y+.01f,1.4f);else{tr(s,X+.01f,.55f,1.4f);ro(s,'z',-1.5708f);}box(s,v(0,0,0),v(.2f,.03f,.2f),.01f,GLOW,0xb86a22);for(int j=-1;j<=1;j++)cap(s,v(.2f*j,.035f,-.22f),v(.2f*j,.035f,.22f),.025f,.025f,BARK,0x2c2119,0);for(int j=-1;j<=1;j++)cap(s,v(-.22f,.035f,.21f*j),v(.22f,.035f,.21f*j),.022f,.022f,BARK,0x2c2119,0);pop(s);}
 box(s,v(-.85f,-.35f,2.6f),v(.2f,.2f,1.05f),.02f,BRICK,0x5e5a54);box(s,v(-.85f,-.35f,3.68f),v(.25f,.25f,.05f),.02f,STONE,0x55524c);
 box(s,v(0,Y+.35f,.05f),v(.42f,.3f,.05f),.03f,STONE,0x5a5750);
 single(n,s,320,330,150,235,0,1);}
static void pine(const char*n,int sd,float hgt,int c){S*s=nw(&G0);srand(sd);cap(s,v(0,0,0),v(0,0,hgt*.9f),.12f,.03f,BARK,0x33271d,0);int L_=9;for(int i=0;i<L_;i++){float f=i/(float)L_,z=.55f+f*(hgt-.6f),r=(1-f)*.95f*(.85f+.02f*(rand()%15))+.1f;int nb=9-i/2;for(int j=0;j<nb;j++){float a=j*6.283f/nb+i*.7f+.01f*(rand()%40),q=r*(.75f+.01f*(rand()%35));V e=v(q*cosf(a),q*sinf(a),z-.24f*q);cap(s,v(.0f,0,z+.12f),e,.09f,.035f,LEAF,c,0);cap(s,mul(add(v(0,0,z+.1f),e),.5f),add(e,v(-.1f*sinf(a),.1f*cosf(a),-.09f)),.08f,.02f,LEAF,c,0);cap(s,mul(add(v(0,0,z+.1f),e),.5f),add(e,v(.1f*sinf(a),-.1f*cosf(a),-.09f)),.08f,.02f,LEAF,c,0);}}cap(s,v(0,0,hgt-.35f),v(0,0,hgt+.1f),.07f,.01f,LEAF,c,0);single(n,s,130,240,58,200,0,1);}
static void br(S*s,V p,V d,float l,float r,int n){V e=add(p,mul(d,l));cap(s,p,e,r,r*.68f,BARK,0x4a3f36,0);if(!n)return;int k=2+(rand()%2);for(int i=0;i<k;i++){V q=nrm(v(d.x+(rand()%200-100)*.0085f,d.y+(rand()%200-100)*.0085f,d.z*.75f+(rand()%100)*.004f));br(s,e,q,l*(.62f+.002f*(rand()%100)),r*.66f,n-1);}}
static void grave(S*s,V p,float yaw,int k){push(s);tr(s,p.x,p.y,p.z);ro(s,'z',yaw);ell(s,v(.45f,0,-.02f),v(.55f,.27f,.1f),BARK,0x3a2f22,0);ro(s,'y',k?.12f:-.09f);ro(s,'x',k?-.07f:.1f);if(k){box(s,v(0,0,.4f),v(.05f,.07f,.42f),.02f,STONE,0x6a6862);box(s,v(0,0,.55f),v(.05f,.25f,.065f),.02f,STONE,0x6a6862);}else{box(s,v(0,0,.28f),v(.055f,.23f,.3f),.02f,STONE,0x66645e);push(s);tr(s,0,0,.58f);ro(s,'y',1.5708f);cyl(s,v(0,0,0),.06f,.24f,.24f,STONE,0x66645e);pop(s);cap(s,v(.07f,-.1f,.5f),v(.07f,.1f,.5f),.012f,.012f,STONE,0x2c2a26,0);cap(s,v(.07f,-.12f,.4f),v(.07f,.12f,.4f),.012f,.012f,STONE,0x2c2a26,0);}pop(s);}
static void props(){S*s;house("houseA",0,THATCH,0x6e5a38,0x8a7c64);house("houseB",3,ROOF,0x4c4a4e,0x7c7264);house("houseC",0,ROOF,0x5a3a2c,0x857860);
 pine("pine",3,3.9f,0x2f3d27);pine("pineB",9,3.2f,0x38422a);
 s=nw(&G0);srand(21);br(s,v(0,0,0),nrm(v(.08f,-.05f,1)),1.05f,.13f,4);for(int i=0;i<4;i++)cap(s,v(0,0,.12f),v(.35f*cosf(i*1.6f),.35f*sinf(i*1.6f),-.02f),.09f,.03f,BARK,0x4a3f36,.04f);single("dead",s,170,190,80,150,0,1);
 s=nw(&G0);cap(s,v(0,0,0),v(0,0,1.75f),.05f,.04f,BARK,0x3c2c20,0);cap(s,v(0,-.0f,1.2f),v(.0f,0,1.75f),.065f,.075f,METAL,0x4a4642,0);cyl(s,v(0,0,1.85f),.1f,.06f,.14f,METAL,0x4a4642);ell(s,v(0,0,1.97f),v(.1f,.1f,.06f),GLOW,0xff7a20,0);for(int i=0;i<3;i++)cap(s,v(.0f,0,.0f),v(.16f*cosf(i*2.1f),.16f*sinf(i*2.1f),0),.05f,.03f,STONE,0x55524c,0);single("torch",s,70,120,28,98,0,1);
 s=nw(&G0);cyl(s,v(0,0,.18f),.17f,.2f,.26f,WOOD,0x5a4028);cyl(s,v(0,0,.53f),.17f,.26f,.2f,WOOD,0x5a4028);tor(s,v(0,0,.14f),.225f,.02f,METAL,0x4a4a4c);tor(s,v(0,0,.57f),.225f,.02f,METAL,0x4a4a4c);cyl(s,v(0,0,.7f),.01f,.18f,.18f,WOOD,0x3c2a1a);single("barrel",s,60,66,26,46,0,1);
 s=nw(&G0);ro(s,'z',.2f);box(s,v(0,0,.29f),v(.31f,.31f,.28f),.015f,WOOD,0x5c442c);box(s,v(.36f,.48f,.17f),v(.2f,.2f,.16f),.015f,WOOD,0x4c3826);for(int i=-1;i<=1;i+=2){beam(s,v(-.3f,.31f*i,.04f),v(.3f,.31f*i,.54f));beam(s,v(.31f*i,-.3f,.04f),v(.31f*i,.3f,.54f));}ell(s,v(-.05f,0,.66f),v(.24f,.18f,.13f),CLOTH,0x7a6844,0);single("crate",s,90,86,42,56,0,1);
 s=nw(&G0);for(int i=0;i<14;i++){float a=i*.4488f;push(s);tr(s,.52f*cosf(a),.52f*sinf(a),.35f);ro(s,'z',a);box(s,v(0,0,0),v(.09f,.115f,.35f),.02f,BRICK,0x66625a);pop(s);}cyl(s,v(0,0,.45f),.02f,.46f,.46f,GLASS,0x0c1214);for(int i=-1;i<=1;i+=2)beam(s,v(0,.55f*i,.6f),v(0,.55f*i,1.75f));beam(s,v(0,-.6f,1.5f),v(0,.6f,1.5f));push(s);tr(s,0,0,1.72f);ro(s,'z',1.5708f);pri(s,v(0,0,0),v(.8f,.5f,.5f),ROOF,0x4c3a2c);pop(s);cap(s,v(0,.1f,1.5f),v(0,.1f,.95f),.014f,.014f,CLOTH,0x6a5c40,0);cyl(s,v(0,.1f,.85f),.1f,.08f,.1f,WOOD,0x4c3826);single("well",s,130,140,60,104,0,1);
 s=nw(&G0);ro(s,'z',.5f);box(s,v(0,0,.6f),v(.7f,.38f,.04f),.01f,WOOD,0x54402a);for(int i=-1;i<=1;i+=2){box(s,v(0,.38f*i,.76f),v(.7f,.02f,.13f),.01f,WOOD,0x4c3826);cap(s,v(.7f,.28f*i,.58f),v(1.35f,.24f*i,.12f),.03f,.03f,BARK,0x4c3826,0);push(s);tr(s,-.15f,.48f*i,.42f);ro(s,'x',1.5708f);tor(s,v(0,0,0),.38f,.045f,WOOD,0x3c2c20);for(int j=0;j<4;j++){float a=j*.785f;cap(s,v(-.36f*cosf(a),-.36f*sinf(a),0),v(.36f*cosf(a),.36f*sinf(a),0),.025f,.025f,BARK,0x3c2c20,0);}pop(s);}for(int i=0;i<9;i++)ell(s,v(-.5f+.12f*i,.12f*(i%3-1),.78f+.05f*(i%2)),v(.24f,.18f,.14f),THATCH,0x7a6638,.05f);single("cart",s,150,110,68,66,0,1);
 s=nw(&G0);for(int i=0;i<4;i++)beam(s,v(i&1?.75f:-.75f,i&2?.42f:-.42f,0),v(i&1?.75f:-.75f,i&2?.42f:-.42f,i&2?1.55f:1.95f));for(int i=0;i<8;i++){push(s);tr(s,-.74f+.211f*i,0,1.76f+.02f*(i%2));ro(s,'x',-.42f);box(s,v(0,0,0),v(.105f,.64f,.012f),.012f,CLOTH,i%2?0x5c5444:0x4a2420);pop(s);}box(s,v(0,.15f,.66f),v(.72f,.32f,.035f),.01f,WOOD,0x54402a);for(int i=0;i<4;i++)beam(s,v(i&1?.65f:-.65f,i&2?.42f:-.1f,0),v(i&1?.65f:-.65f,i&2?.42f:-.1f,.64f));for(int i=0;i<7;i++){if(i%2)cap(s,v(-.55f+.18f*i,.15f,.7f),v(-.55f+.18f*i,.15f,.84f),.055f,.03f,GLASS,0x4a5a3a,0);else ell(s,v(-.55f+.18f*i,.2f,.75f),v(.09f,.08f,.07f),CLOTH,0x7a6844,0);}single("stall",s,140,150,68,108,0,1);
 s=nw(&G0);box(s,v(0,0,.36f),v(.5f,.42f,.36f),.03f,BRICK,0x5a564e);box(s,v(0,0,.74f),v(.3f,.24f,.02f),.01f,GLOW,0xff6a1a);for(int i=0;i<9;i++)ell(s,v(-.24f+.06f*i,.13f*(i%3-1),.76f),v(.07f,.06f,.05f),STONE,0x1c1816,0);box(s,v(-.38f,0,1.25f),v(.12f,.36f,.55f),.03f,BRICK,0x5a564e);push(s);tr(s,.85f,.5f,0);cyl(s,v(0,0,.22f),.22f,.17f,.15f,BARK,0x3c2c20);box(s,v(0,0,.52f),v(.2f,.075f,.06f),.02f,METAL,0x55565a);cap(s,v(.18f,0,.54f),v(.36f,0,.54f),.06f,.01f,METAL,0x55565a,0);pop(s);single("forge",s,140,140,60,95,0,1);
 s=nw(&G0);box(s,v(0,0,.45f),v(.85f,.6f,.05f),.01f,WOOD,0x4a3624);for(int i=0;i<4;i++)beam(s,v(i&1?.75f:-.75f,i&2?.5f:-.5f,0),v(i&1?.75f:-.75f,i&2?.5f:-.5f,.42f));cap(s,v(-.6f,0,.45f),v(-.6f,0,2.7f),.075f,.065f,BARK,0x33251b,0);cap(s,v(-.7f,0,2.65f),v(.5f,0,2.65f),.06f,.055f,BARK,0x33251b,0);cap(s,v(-.6f,0,2.15f),v(-.12f,0,2.62f),.045f,.045f,BARK,0x33251b,0);cap(s,v(.35f,0,2.62f),v(.35f,0,2.1f),.016f,.016f,CLOTH,0x7a6a48,0);push(s);tr(s,.35f,0,1.98f);ro(s,'x',1.5708f);tor(s,v(0,0,0),.11f,.017f,CLOTH,0x7a6a48);pop(s);single("gallows",s,150,190,66,150,0,1);
 s=nw(&G0);for(int j=-1;j<=1;j+=2)for(int i=0;i<(j<0?8:5);i++)box(s,v(0,.95f*j,.18f+.34f*i),v(.24f-.01f*(i%2),.26f-.015f*(i%2),.15f),.025f,STONE,i%2?0x6a675f:0x5e5b54);for(int i=0;i<4;i++){float a=.25f+.36f*i;push(s);tr(s,0,-.95f+.95f*(1-cosf(a))*.95f,2.75f+.75f*sinf(a)-.0f);ro(s,'x',-1.57f+a+1.57f);box(s,v(0,0,0),v(.22f,.15f,.19f),.02f,STONE,0x6a675f);pop(s);}ell(s,v(.6f,.5f,.08f),v(.28f,.22f,.18f),STONE,0x5e5b54,0);ell(s,v(.7f,-.2f,.06f),v(.18f,.2f,.14f),STONE,0x6a675f,0);single("ruin",s,170,220,80,175,0,1);
 s=nw(&G0);for(int i=0;i<16;i++){float a=i*.785f;int r=i/8;ell(s,v((.46f-.1f*r)*cosf(a+.3f*r),(.46f-.1f*r)*sinf(a+.3f*r),.12f+.2f*r),v(.2f,.19f,.14f),STONE,i%2?0x5e5b54:0x6a675f,0);}for(int i=0;i<9;i++){float a=i*.698f;cap(s,v(.34f*cosf(a),.34f*sinf(a),.3f),v(-.03f*cosf(a),-.03f*sinf(a),1.15f),.055f,.04f,BARK,0x3c2c20,0);}single("beacon",s,110,110,50,74,0,1);
 s=nw(&G0);ell(s,v(0,0,.1f),v(.5f,.4f,.4f),STONE,0x5c5a55,0);ell(s,v(.32f,.25f,.05f),v(.3f,.28f,.24f),STONE,0x66645e,.03f);ell(s,v(-.3f,-.05f,.3f),v(.24f,.27f,.32f),STONE,0x54524c,.03f);single("rock",s,100,80,48,52,0,1);
 s=nw(&G0);srand(4);for(int i=0;i<34;i++){float a=i*2.4f,r=.028f*sqrtf(i)*2;cap(s,v(r*cosf(a),r*sinf(a),0),v(2*r*cosf(a)+.04f,2*r*sinf(a),.28f+.03f*(rand()%9)),.022f,.006f,LEAF,i%3?0x5a5a36:0x7a6c40,0);}single("grass",s,60,60,28,42,0,1);
 s=nw(&G0);srand(6);for(int i=0;i<40;i++){float a=i*2.4f,z=.15f+.01f*i;cap(s,v(0,0,.05f),v(.4f*cosf(a)*(1-.012f*i),.4f*sinf(a)*(1-.012f*i),z+.1f),.02f,.012f,BARK,0x33291f,0);ell(s,v(.36f*cosf(a)*(1-.012f*i),.36f*sinf(a)*(1-.012f*i),z+.08f),v(.09f,.09f,.06f),LEAF,i%4?0x3c4428:0x54502c,0);}single("bush",s,80,80,36,56,0,1);
 for(int q=0;q<2;q++){s=nw(&G0);grave(s,v(0,0,0),q?.6f:.2f,q);single(q?"graveB":"graveA",s,90,80,40,52,0,1);}
 s=nw(&G0);box(s,v(0,0,.16f),v(.4f,.4f,.16f),.03f,STONE,0x55534e);cyl(s,v(0,0,.42f),.1f,.34f,.28f,STONE,0x605e58);for(int i=0;i<5;i++)cyl(s,v(.01f*(i%2),0,.68f+.36f*i),.17f,.25f,.25f,STONE,i%2?0x605e58:0x6a675f);box(s,v(0,0,2.42f),v(.32f,.32f,.09f),.03f,STONE,0x605e58);ell(s,v(.1f,0,2.52f),v(.2f,.24f,.14f),STONE,0x55534e,0);single("pillar",s,110,170,48,132,0,1);
 s=nw(&G0);srand(5);for(int i=0;i<9;i++){float a=i*2.4f,r=.13f*sqrtf(i),h=.12f+.03f*(rand()%8);cap(s,v(r*cosf(a),r*sinf(a),0),v(r*cosf(a),r*sinf(a),h),.045f,.035f,BONE,0xb8a880,0);ell(s,v(r*cosf(a),r*sinf(a),h+.07f),v(.018f,.018f,.04f),GLOW,0xffa040,0);}single("candles",s,60,50,28,34,0,1);
 s=nw(&G0);ro(s,'z',2.2f);box(s,v(0,0,.35f),v(.5f,.5f,.35f),.03f,BRICK,0x5e5b54);push(s);tr(s,0,0,.7f);H st={CULT,0x66645e,0x66645e,0x66645e,0x66645e,0x66645e};int n0=s->n;body(s,st,AI,0);for(int i=n0;i<s->n;i++){P*p=&s->p[i];if(p->mat!=GLOW)p->c=hex(0x66645e);p->mat=STONE;}pop(s);single("statue",s,120,180,54,140,0,1);
 for(int q=0;q<2;q++){s=nw(&G0);for(int j=-1;j<=1;j+=2){for(int i=0;i<5;i++)box(s,v(0,1.15f*j,.2f+.38f*i),v(.25f-.01f*(i%2),.25f-.01f*(i%2),.17f),.025f,STONE,i%2?0x5e5b54:0x6a675f);push(s);tr(s,0,1.15f*j,1.98f);pri(s,v(0,0,0),v(.32f,.32f,.35f),STONE,0x55534e);pop(s);}if(!q){for(int i=0;i<9;i++){cap(s,v(0,-.86f+.215f*i,.08f),v(0,-.86f+.215f*i,1.7f),.024f,.024f,METAL,0x3c3a38,0);cap(s,v(0,-.86f+.215f*i,1.7f),v(0,-.86f+.215f*i,1.86f),.04f,.004f,METAL,0x3c3a38,0);}for(int k=0;k<2;k++)cap(s,v(0,-.95f,.4f+1.0f*k),v(0,.95f,.4f+1.0f*k),.03f,.03f,METAL,0x3c3a38,0);}single(q?"gateO":"gate",s,190,190,95,130,0,1);}
}
static void icons(){S*s;PX=56;
 #define IC(n) single("icon_" n,s,56,56,28,28,1,0)
 s=nw(&G0);ell(s,v(0,0,.05f),v(.08f,.32f,.34f),METAL,0x6c6e72,0);cap(s,v(0,0,-.1f),v(0,0,-.4f),.2f,.03f,METAL,0x6c6e72,.08f);ell(s,v(.05f,0,.05f),v(.08f,.25f,.27f),WOOD,0x46502c,0);ell(s,v(.12f,0,.05f),v(.07f,.09f,.09f),METAL,0xa09058,0);IC("d1");
 s=nw(&G0);ell(s,v(0,0,.05f),v(.27f,.25f,.33f),METAL,0x8c8e92,0);cap(s,v(.05f,0,-.12f),v(.06f,0,-.24f),.2f,.17f,METAL,0x7a7c80,.04f);cap(s,v(.25f,-.14f,.06f),v(.25f,.14f,.06f),.03f,.03f,CLOTH,0x050505,0);cap(s,v(.28f,0,.03f),v(.28f,0,-.26f),.035f,.02f,METAL,0xa0a2a6,0);IC("d2");
 s=nw(&G0);for(int i=0;i<5;i++){push(s);tr(s,0,-.28f+.14f*i,.28f-.14f*i);ro(s,'x',.785f);if(i&1)ro(s,'z',1.2f);ro(s,'y',1.57f);tor(s,v(0,0,0),.09f,.03f,METAL,0x7a7670);pop(s);}IC("d3");
 s=nw(&G0);for(int i=0;i<11;i++){float a=i*.571f;cap(s,v(0,0,-.05f),v(0,.38f*cosf(a)*(i%2?.7f:1),-.05f+.4f*sinf(a)*(i%2?.7f:1)),.13f,.01f,GLOW,i%2?0xd84a10:0xa02808,.05f);}ell(s,v(.15f,0,-.05f),v(.15f,.15f,.15f),GLOW,0xffb040,0);IC("l1");
 s=nw(&G0);{V p[]={{0,-.3f,.36f},{0,.02f,.12f},{0,-.1f,.02f},{0,.3f,-.38f}};for(int i=0;i<3;i++){cap(s,p[i],p[i+1],.07f,.05f,GLOW,0x7030b0,0);cap(s,add(p[i],v(.1f,0,0)),add(p[i+1],v(.1f,0,0)),.025f,.02f,GLOW,0xe0b0ff,0);}}IC("l2");
 s=nw(&G0);for(int i=0;i<5;i++)cap(s,v(0,-.2f+.1f*i,-.34f),v(0,-.3f+.15f*i,.05f+.12f*(2-abs(i-2))),.08f,.01f,GLASS,i%2?0x6a90a8:0x9cc0d0,0);IC("l3");
 s=nw(&G0);cyl(s,v(0,0,.12f),.13f,.13f,.25f,METAL,0xa09058);cap(s,v(0,0,-.05f),v(0,0,-.25f),.045f,.045f,METAL,0xa09058,0);cyl(s,v(0,0,-.3f),.035f,.2f,.1f,METAL,0xa09058);ell(s,v(0,0,.26f),v(.21f,.21f,.05f),GLOW,0xa02020,0);IC("b1");
 s=nw(&G0);for(int i=-1;i<=1;i++){float h=i?.02f:.12f;cap(s,v(0,.19f*i,-.34f),v(0,.19f*i,h),.075f,.065f,BONE,0xc8b890,0);ell(s,v(0,.19f*i,h+.15f),v(.04f,.04f,.09f),GLOW,0xffa840,0);}IC("b2");
 s=nw(&G0);ell(s,v(0,0,.08f),v(.25f,.25f,.25f),BONE,0xb0a488,0);box(s,v(.06f,0,-.17f),v(.12f,.11f,.1f),.03f,BONE,0xb0a488);for(int i=-1;i<=1;i+=2)ell(s,v(.21f,.1f*i,.03f),v(.07f,.07f,.07f),CLOTH,0x060504,0);ell(s,v(.24f,0,-.08f),v(.03f,.03f,.045f),CLOTH,0x060504,0);for(int i=-1;i<=1;i++)cap(s,v(.2f,.05f*i,-.17f),v(.2f,.05f*i,-.26f),.01f,.01f,CLOTH,0x060504,0);IC("b3");
 s=nw(&G0);ell(s,v(0,0,-.12f),v(.23f,.23f,.23f),GLASS,0x8a1414,0);cyl(s,v(0,0,.14f),.1f,.08f,.08f,GLASS,0x7a7a70);cyl(s,v(0,0,.29f),.06f,.08f,.07f,BARK,0x6a4a2c);tor(s,v(0,0,.07f),.085f,.03f,LEATHER,0x4a3424);IC("tonic");PX=45.2548f;}
static float CX=52,CY=16;
static void ground(const char*mapf,const char*out,int fen){int W,HH;FILE*f=fopen(mapf,"r");fscanf(f,"%d %d",&W,&HH);static int g[96][96];for(int y=0;y<HH;y++)for(int x=0;x<W;x++)fscanf(f,"%d",&g[y][x]);fclose(f);
 #define G(x,y) (((x)<0||(y)<0||(x)>=W||(y)>=HH)?0:g[y][x])
 int w=(W+HH)*32,h=(W+HH)*16;unsigned char*b=malloc(w*h*4);
 #pragma omp parallel for schedule(dynamic,8)
 for(int py=0;py<h;py++)for(int px=0;px<w;px++){V acc=v(0,0,0);for(int ss=0;ss<4;ss++){float sx=px+.25f+.5f*(ss&1)-HH*32,sy=py+.25f+.5f*(ss>>1);float x=(sx/32+sy/16)/2,y=(sy/16-sx/32)/2;
   float n1=fbm(x*1.7f,y*1.7f,1),n2=fbm(x*1.7f+40,y*1.7f,2);float wx=x+(n1-.5f)*1.1f,wy=y+(n2-.5f)*1.1f;
   /* land field from a soft 5x5 kernel */float ls=0,lw=0,bw[8]={0};int cx=floorf(wx),cy=floorf(wy);for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){int t=G(cx+i,cy+j);float dx=wx-(cx+i+.5f),dy=wy-(cy+j+.5f),q=expf(-(dx*dx+dy*dy)*1.3f);lw+=q;if(t&&t!=4){ls+=q;}bw[t]+=q;}
   int ct=G((int)floorf(x),(int)floorf(y));V c;float df=1;(void)ls;
   #define SH(hf) {float e=.03f;float h0,hx,hy;{float X=x,Y=y;h0=hf;}{float X=x+e,Y=y;hx=hf;}{float X=x,Y=y+e;hy=hf;}V n=nrm(v(-(hx-h0)/e,-(hy-h0)/e,1));df=.3f+1.05f*fmaxf(dot(n,L),0);}
   int best=0;float bb=-1;for(int t=0;t<7;t++)if(t!=4&&bw[t]>bb){bb=bw[t];best=t;}float wt=bw[6]/lw;
   if(ct==4){float pl=x*3.0f,fr=pl-floorf(pl);c=mixv(hex(0x3c2d20),hex(0x6e573e),fbm(y*2,floorf(pl)*7.3f,x*11));df=(fr<.09f?.25f:1.f)*(.75f+.4f*hs(floorf(pl),3,1));float eg=y-floorf(y);if((G((int)floorf(x),(int)floorf(y)-1)!=4&&eg<.1f)||(G((int)floorf(x),(int)floorf(y)+1)!=4&&eg>.9f)){c=hex(0x2c2119);df=1.2f;}}
   else if(best==6){float wv=fbm(x*3.5f,y*.9f,5);c=mixv(hex(0x0c1416),hex(0x2c3a3a),wv*wv*1.5f);float cr=fbm(x*6,y*1.4f,7);if(cr>.68f)c=mixv(c,hex(0x7c8a88),.35f);if(wt<.6f)c=mixv(hex(0x241c14),c,cl((wt-.45f)*6,0,1));df=1;if(G((int)floorf(x),(int)floorf(y-.5f))==4)c=mul(c,.4f);}
   else if(best==0){SH(.09f*fbm(X*5,Y*5,1)+.04f*ns(X*17,Y*17,3))c=mixv(hex(0x1c1f14),hex(0x3c3a22),fbm(x*3,y*3,6));if(ns(x*19,y*19,2)>.8f)c=hex(0x4a3a22);df*=.8f;}
   else if(best==1){SH(.10f*fbm(X*3.2f,Y*3.2f,1)+.05f*fbm(X*11,Y*11,4))c=mixv(hex(0x3c2f22),hex(0x75614a),fbm(x*2.4f,y*2.4f,3)*1.25f-.1f);float pu=fbm(x*1.6f+9,y*1.6f,8);if(pu>.64f){c=mixv(c,hex(0x2a3134),.8f);df=.85f;}if(ns(x*15,y*15,4)>.86f)c=hex(0x7c766a);}
   else if(best==2){float gn=ns(x*20+y*6,y*20-x*6,1);SH(.07f*ns(X*15,Y*15,2)+.09f*fbm(X*2.4f,Y*2.4f,2))float q=fbm(x*1.0f,y*1.0f,6);c=mixv(hex(0x2c3320),hex(0x66623a),q*1.35f-.2f);c=mul(c,.6f+.8f*gn);if(fbm(x*1.9f+30,y*1.9f,4)>.62f)c=mixv(c,hex(0x4c3c28),.7f);}
   else{float sc=best==3?3.3f:1.05f;float X=x*sc,Y=y*sc;int ix=floorf(X),iy=floorf(Y);float d1=9,d2=9;int id=0;V dv=v(0,0,0);
    if(best==3){for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){float jx=ix+i+.5f+.6f*(hs(ix+i,iy+j,1)-.5f),jy=iy+j+.5f+.6f*(hs(ix+i,iy+j,2)-.5f);float d=hypotf(X-jx,Y-jy);if(d<d1){d2=d1;d1=d;id=(ix+i)*77+iy+j;dv=v(X-jx,Y-jy,0);}else if(d<d2)d2=d;}
     float ed=d2-d1,rc=hs(id,5,5);c=mixv(hex(0x4a4742),hex(0x857d70),rc);V n=nrm(v(dv.x*1.3f,dv.y*1.3f,1));df=(.25f+1.1f*fmaxf(dot(n,L),0))*(.55f+.9f*fbm(x*9,y*9,2));float mud=fbm(x*1.3f,y*1.3f,12);if(ed<.13f||mud>.66f){c=mixv(hex(0x2a2118),hex(0x4a3c2c),fbm(x*6,y*6,1));df=.8f;}}
    else{int r=iy;float ox=(r&1)*.5f;float u=X*.75f+ox,q=Y;int iu=floorf(u);float a=u-iu,b=q-r,e=fminf(fminf(a,1-a)*1.33f,fminf(b,1-b))+.03f*(ns(x*7,y*7,1)-.5f),rc=hs(iu,r,5);c=mixv(hex(0x3c3b3a),hex(0x6a6660),rc);SH(.05f*fbm(X*4,Y*4,1))df*=.55f+.9f*fbm(x*5,y*5,2);if(fabsf(fbm(x*2.2f+rc*9,y*2.2f,3)-.5f)<.011f)df*=.4f;if(e<.045f){c=hex(0x1e1d16);df=.8f;}else if(e<.09f)df*=1.2f;if(fbm(x*1.5f,y*1.5f,21)>.63f)c=mixv(c,hex(0x36401f),.65f);float R=hypotf(x-CX,y-CY);if(fen!=2&&(fabsf(R-3.2f)<.09f||fabsf(R-2.7f)<.04f)){c=hex(0x201c18);df*=.7f;}}}
   if(fen==3){float lu=(c.x+c.y+c.z)/3;c=mixv(c,v(lu*.98f,lu*.96f,lu*1.06f),.62f);c=mul(c,.9f);}else if(fen){float lu=(c.x+c.y+c.z)/3;c=mixv(c,v(lu*.82f,lu*1.08f,lu*.92f),.45f);c=mul(c,.92f);}df*=.7f+.6f*fbm(x*.45f,y*.35f,11);acc=add(acc,mul(c,df));}
  unsigned char*q=b+(py*w+px)*4;float*fa=&acc.x;for(int k=0;k<3;k++)q[k]=cl(powf(fa[k]/4*1.05f,1/2.2f)*255,0,255);q[3]=255;}
 wr(out,b,w,h);free(b);}


static void gicons(){S*s;PX=56;
 #undef IC
 #define IC(n) single("icon_" n,s,56,56,28,28,1,0);
 #define GL(n,m,c,c2) s=nw(&G0);for(int j=-1;j<=1;j+=2){push(s);tr(s,0,.15f*j,0);cap(s,v(0,0,-.32f),v(0,0,-.04f),.12f,.09f,m,c,0);tor(s,v(0,0,-.3f),.115f,.03f,m,c2);for(int f=0;f<4;f++)cap(s,v(0,-.06f+.04f*f,-.02f),v(0,-.075f+.05f*f,.2f-.03f*abs(f-1)),.032f,.024f,m,c,0);cap(s,v(.02f,-.07f*j,-.06f),v(.05f,-.12f*j,.07f),.03f,.024f,m,c,0);pop(s);}IC(n)
 #define BO(n,m,c,c2) s=nw(&G0);ro(s,'z',.9f);for(int j=-1;j<=1;j+=2){push(s);tr(s,.05f*j,.15f*j,0);cap(s,v(-.04f,0,.3f),v(-.03f,0,-.2f),.11f,.09f,m,c,0);cap(s,v(-.02f,0,-.24f),v(.2f,0,-.27f),.085f,.065f,m,c,0);tor(s,v(-.04f,0,.3f),.11f,.028f,m,c2);pop(s);}IC(n)
 #define TU(n,m,c,c2,rb) s=nw(&G0);ell(s,v(0,0,.02f),v(.12f,.22f,.28f),m,c,0);cap(s,v(0,-.17f,.2f),v(0,-.34f,-.04f),.09f,.075f,m,c,.03f);cap(s,v(0,.17f,.2f),v(0,.34f,-.04f),.09f,.075f,m,c,.03f);if(rb)robe(s,v(0,0,-.2f),.2f,.26f,.17f,.1f,9,0,c);else robe(s,v(0,0,-.22f),.13f,.22f,.17f,.08f,8,0,c);tor(s,v(0,0,-.08f),.17f,.022f,LEATHER,c2);ell(s,v(.09f,0,.27f),v(.06f,.08f,.06f),CLOTH,0x0a0806,0);
 GL("hands0",CLOTH,0x6a5a42,0x4a3c2a)GL("hands1",LEATHER,0x5c4028,0x3a281a)GL("hands2",METAL,0x85878b,0x606266)
 BO("feet0",CLOTH,0x6a5a42,0x4a3c2a)BO("feet1",LEATHER,0x5c4028,0x3a281a)BO("feet2",METAL,0x85878b,0x606266)
 TU("a_knight0",CLOTH,0x6e5e44,0x33241a,0)IC("a_knight0") TU("a_knight1",LEATHER,0x5e442c,0x2a1c12,0)for(int i=0;i<3;i++)ell(s,v(.12f,0,.12f-.08f*i),v(.015f,.015f,.015f),METAL,0x8a7a50,0);IC("a_knight1")
 TU("a_knight2",METAL,0x85878b,0x33241a,0)for(int j=-1;j<=1;j+=2)ell(s,v(.02f,.22f*j,.2f),v(.13f,.12f,.1f),METAL,0x9a9ca0,0);IC("a_knight2")
 TU("a_witch0",CLOTH,0x5c564a,0x33241a,1)IC("a_witch0") TU("a_witch1",CLOTH,0x4a4238,0x33241a,1)ell(s,v(0,0,.3f),v(.13f,.16f,.12f),CLOTH,0x3c352c,.03f);ell(s,v(.1f,0,.3f),v(.06f,.08f,.08f),CLOTH,0x060505,0);IC("a_witch1") TU("a_witch2",CLOTH,0x37324a,0x8a7a50,1)ell(s,v(0,0,.3f),v(.13f,.16f,.12f),CLOTH,0x4a4460,.03f);ell(s,v(.1f,0,.3f),v(.06f,.08f,.08f),CLOTH,0x060505,0);IC("a_witch2")
 TU("a_monk0",CLOTH,0x8a7854,0x5a4a30,1)IC("a_monk0") TU("a_monk1",CLOTH,0x5e4a34,0x8a7a58,1)IC("a_monk1") TU("a_monk2",CLOTH,0x5e4a34,0x8a7a58,1)box(s,v(.2f,0,-.06f),v(.01f,.07f,.3f),.01f,CLOTH,0xa89c80);IC("a_monk2")
 #define DG s=nw(&G0);ro(s,'x',.75f);
 DG cap(s,v(0,0,-.42f),v(0,0,.05f),.035f,.05f,BARK,0x5a4028,0);cap(s,v(0,0,.05f),v(0,0,.36f),.06f,.11f,BARK,0x5a4028,0);for(int i=0;i<5;i++)ell(s,v(.08f,.06f*(i&1?1:-1),.08f+.07f*i),v(.035f,.035f,.035f),BARK,0x3a2818,0);IC("w_knight0")
 DG box(s,v(0,0,.12f),v(.012f,.045f,.26f),.01f,METAL,0x8c8a84);cap(s,v(0,0,.36f),v(0,0,.44f),.04f,.005f,METAL,0x8c8a84,0);cap(s,v(0,-.12f,-.17f),v(0,.12f,-.17f),.03f,.03f,METAL,0x5a544a,0);cap(s,v(0,0,-.2f),v(0,0,-.36f),.03f,.03f,LEATHER,0x4a3020,0);IC("w_knight1")
 DG box(s,v(0,0,.12f),v(.012f,.055f,.3f),.01f,METAL,0xb4b8be);cap(s,v(0,0,.4f),v(0,0,.5f),.045f,.004f,METAL,0xb4b8be,0);box(s,v(.02f,0,.1f),v(.006f,.012f,.26f),.004f,METAL,0x7a7e84);cap(s,v(0,-.17f,-.2f),v(0,.17f,-.2f),.03f,.03f,METAL,0xa08a50,0);cap(s,v(0,0,-.22f),v(0,0,-.4f),.03f,.03f,LEATHER,0x33241a,0);ell(s,v(0,0,-.43f),v(.05f,.05f,.05f),METAL,0xa08a50,0);IC("w_knight2")
 DG cap(s,v(0,0,-.46f),v(0,0,.2f),.03f,.036f,BARK,0x5a4530,0);cap(s,v(0,0,.2f),v(0,.1f,.42f),.034f,.015f,BARK,0x5a4530,0);cap(s,v(0,0,.1f),v(0,-.1f,.22f),.022f,.01f,BARK,0x5a4530,0);IC("w_witch0")
 DG cap(s,v(0,0,-.46f),v(0,0,.24f),.03f,.034f,BARK,0x4c3826,0);push(s);tr(s,0,0,.36f);ro(s,'y',1.5708f);tor(s,v(0,0,0),.12f,.028f,METAL,0x8a8478);pop(s);for(int i=-1;i<=1;i++)cap(s,v(.04f,.05f*i,.24f),v(.04f,.07f*i,.1f),.014f,.02f,BONE,0xb0a488,0);IC("w_witch1")
 DG cap(s,v(0,0,-.46f),v(0,0,.2f),.03f,.036f,BARK,0x4c3826,0);for(int i=-1;i<=1;i+=2){cap(s,v(0,0,.2f),v(0,.12f*i,.32f),.03f,.024f,BARK,0x4c3826,0);cap(s,v(0,.12f*i,.32f),v(0,.05f*i,.48f),.024f,.01f,BARK,0x4c3826,0);}ell(s,v(.02f,0,.33f),v(.07f,.07f,.08f),GLOW,0xff7a28,0);IC("w_witch2")
 DG cap(s,v(0,0,-.44f),v(0,0,.4f),.035f,.055f,BARK,0x6a4c30,0);IC("w_monk0") DG cap(s,v(0,0,-.42f),v(0,0,.2f),.03f,.03f,WOOD,0x5a4028,0);cap(s,v(0,0,.18f),v(0,0,.36f),.09f,.1f,METAL,0x6a655c,0);tor(s,v(0,0,.18f),.09f,.02f,METAL,0x4a453c);IC("w_monk1")
 DG cap(s,v(0,0,-.42f),v(0,0,.24f),.03f,.03f,WOOD,0x5a4028,0);ell(s,v(0,0,.3f),v(.09f,.09f,.12f),METAL,0x8c8e92,0);for(int i=0;i<6;i++){float q=i*1.047f;box(s,v(.1f*cosf(q),.1f*sinf(q),.3f),v(.03f,.03f,.09f),.01f,METAL,0x9a9ca0);}IC("w_monk2")
 s=nw(&G0);push(s);tr(s,0,0,.08f);ro(s,'y',1.57f);tor(s,v(0,0,0),.24f,.022f,METAL,0x8a7a50);pop(s);ell(s,v(.03f,0,-.22f),v(.06f,.1f,.13f),METAL,0xa08a50,0);ell(s,v(.08f,0,-.22f),v(.03f,.055f,.075f),GLASS,0x3a5a34,0);IC("neck")
 s=nw(&G0);push(s);tr(s,0,0,-.08f);ro(s,'y',1.2f);tor(s,v(0,0,0),.22f,.045f,METAL,0xa08a50);pop(s);ell(s,v(.08f,0,.2f),v(.08f,.1f,.09f),GLASS,0x7a1a18,0);IC("ring")
 s=nw(&G0);for(int i=0;i<3;i++){push(s);tr(s,0,-.18f+.18f*i,-.05f*(i&1));cap(s,v(0,0,.18f),v(0,.03f,-.24f),.075f,.008f,BONE,0xc4b48c,0);pop(s);}IC("teeth")
 s=nw(&G0);{V p=v(0,-.32f,.22f);for(int j=0;j<9;j++){V n=v(0,-.32f+.08f*(j+1),.22f-.05f*j+.1f*sinf(j*1.1f));cap(s,p,n,.055f-.005f*j,.05f-.005f*j,SKIN,0x8a5a4c,0);p=n;}}IC("tail")
 s=nw(&G0);for(int i=0;i<4;i++){float q=i*.8f-1.2f;cap(s,v(0,.24f*sinf(q),-.28f+.02f*i),v(.02f*i,-.2f*sinf(q)+.05f,.26f),.04f,.035f,BONE,0xb0a488,0);ell(s,v(.02f*i,-.2f*sinf(q)+.05f,.28f),v(.055f,.06f,.045f),BONE,0xb0a488,0);}IC("bonepile")
 s=nw(&G0);ell(s,v(0,0,-.08f),v(.24f,.28f,.27f),LEATHER,0x6a4c30,0);cap(s,v(0,0,.14f),v(0,0,.26f),.1f,.13f,LEATHER,0x6a4c30,.05f);tor(s,v(0,0,.17f),.1f,.025f,CLOTH,0xa08a58);IC("bag")
 PX=45.2548f;NS=3;s=nw(&G0);ell(s,v(0,0,.11f),v(.17f,.15f,.13f),LEATHER,0x7a5a38,0);cap(s,v(0,0,.2f),v(.02f,0,.28f),.05f,.075f,LEATHER,0x7a5a38,.04f);tor(s,v(0,0,.22f),.052f,.015f,CLOTH,0xc0a868);ell(s,v(.17f,.1f,.02f),v(.035f,.035f,.012f),METAL,0xd8b85a,0);ell(s,v(.2f,-.02f,.015f),v(.03f,.03f,.01f),METAL,0xd8b85a,0);single("sack",s,50,40,24,26,0,1);}

static void face1(const char*nm,H g,float yaw){S*s=nw(&G0);NS=3;PX=205;tr(s,0,0,-1.47f);ro(s,'z',yaw);body(s,g,AI,0);single(nm,s,80,80,40,40,1,0);PX=45.2548f;NS=2;}
static void more(){S*s;
 H nec[3]={{NECRO,0x4c4844,0x3e3a36,0x26221e,0xc0ab98,0x1e1a18},{NECRO,0x34382e,0x2a2e26,0x1c1a16,0xc0ab98,0x1e1a18},{NECRO,0x1e2422,0x2c3a34,0x141412,0xc8b6a4,0x1e1a18}};
 for(int t=0;t<3;t++){for(int q=0;q<3;q++){H g=nec[t];g.at=t;g.wt=q;char nm[40];sprintf(nm,"necro%d%d",t,q);sheet(nm,g,1.02f,112,88);}char nm[40];sprintf(nm,"face_necro%d",t);H g=nec[t];g.at=t;face1(nm,g,.35f);}
 sheet("thrall",(H){BONES,0x24402e,0,0x8c8a70,0x9c9a80,0},.98f,112,88);
 sheet("imp",(H){IMP,0x7a2c1c,0x2a1a14,0x7a2c1c,0x8a3420,0},.74f,112,88);
 sheet("golem",(H){GOLEM,0x8c826a,0x2a2620,0x8c826a,0x9c927a,0},1.5f,160,124);
 sheet("wraith",(H){WRAITH,0x4a5860,0x36424a,0x20262a,0x6a7a80,0},1.08f,112,88);
 sheet("hound",(H){HOUND,0x3c342c,0,0,0x7a5a4a,0},1.75f,112,84);
 sheet("drowned",(H){GHOUL,0x50604a,0x2c3428,0x50604a,0x5c6c54,0},1.12f,112,88);
 sheet("prior",(H){PRIOR,0x8a8068,0x26201e,0x3a3228,0x8a7a68,0},1.85f,224,176);
 sheet("mire",(H){MIRE,0x4c5238,0x2c3420,0x4c5238,0x5a6044,0},2.1f,224,176);
 sheet("folk4",(H){WITCH,0x5a4430,0x4a3a2c,0x33281c,0xa07c60,0x5a5048,1,0},1.0f,112,88);
 NS=3;
 s=nw(&G0);box(s,v(0,0,.95f),v(.5f,.5f,.95f),0,BRICK,0x5c5850);box(s,v(0,0,1.93f),v(.52f,.52f,.06f),.01f,STONE,0x4c4a44);single("wall",s,80,150,40,110,0,0);
 s=nw(&G0);box(s,v(0,0,.16f),v(.5f,.5f,.16f),0,BRICK,0x4a4640);box(s,v(0,0,.35f),v(.52f,.52f,.04f),.01f,STONE,0x4c4a44);single("wallow",s,80,80,40,50,0,0);
 s=nw(&G0);box(s,v(0,0,.95f),v(.5f,.5f,.95f),0,BRICK,0x5c5850);box(s,v(0,0,1.93f),v(.52f,.52f,.06f),.01f,STONE,0x4c4a44);box(s,v(0,.5f,1.0f),v(.2f,.05f,.4f),.01f,CLOTH,0x4a1c18);cap(s,v(-.26f,.53f,1.45f),v(.26f,.53f,1.45f),.03f,.03f,BARK,0x33251b,0);single("wallb",s,80,150,40,110,0,0);
 s=nw(&G0);ro(s,'z',1.5708f);box(s,v(0,0,.95f),v(1.1f,.95f,.95f),.02f,BRICK,0x66625a);push(s);tr(s,0,0,1.85f);pri(s,v(0,0,0),v(1.25f,1.15f,.8f),ROOF,0x44424a);pop(s);box(s,v(1.1f,0,.75f),v(.06f,.42f,.72f),.01f,CLOTH,0x040404);for(int i=-1;i<=1;i+=2){cyl(s,v(1.28f,.62f*i,.85f),.85f,.14f,.12f,STONE,0x77736a);cap(s,v(1.3f,.24f*i,.05f),v(1.3f,.24f*i,1.4f),.02f,.02f,METAL,0x3c3a38,0);}box(s,v(1.28f,0,1.72f),v(.18f,.8f,.09f),.02f,STONE,0x77736a);box(s,v(1.45f,0,.06f),v(.35f,.55f,.06f),.02f,STONE,0x66625a);ell(s,v(1.36f,0,2.15f),v(.1f,.14f,.16f),BONE,0xb0a488,0);single("mausoleum",s,230,220,115,150,0,1);
 s=nw(&G0);for(int i=0;i<5;i++)box(s,v(-.36f+.18f*i,0,.24f-.055f*i),v(.09f,.55f,.24f-.05f*i),.005f,STONE,0x55524c-0x090908*i);for(int i=-1;i<=1;i+=2)box(s,v(0,.62f*i,.3f),v(.55f,.08f,.3f),.01f,BRICK,0x5c5850);box(s,v(.5f,0,.02f),v(.1f,.5f,.02f),0,CLOTH,0x030303);single("stairs",s,130,110,62,70,0,1);
 for(int o=0;o<2;o++){s=nw(&G0);ro(s,'z',.785f);box(s,v(0,0,.18f),v(.24f,.36f,.17f),.01f,WOOD,0x5a4028);push(s);tr(s,-.22f,0,.36f);if(o)ro(s,'y',-1.3f);tr(s,.22f,0,0);push(s);ro(s,'x',1.5708f);cyl(s,v(0,0,0),.36f,.24f,.24f,WOOD,0x64482e);pop(s);for(int i=-1;i<=1;i++){push(s);tr(s,0,.28f*i,0);ro(s,'x',1.5708f);cyl(s,v(0,0,0),.025f,.255f,.255f,METAL,0x7a6a40);pop(s);}pop(s);for(int i=-1;i<=1;i++)box(s,v(0,.28f*i,.18f),v(.255f,.025f,.18f),.005f,METAL,0x7a6a40);if(o)ell(s,v(0,0,.34f),v(.2f,.3f,.03f),METAL,0xc09840,0);single(o?"chestO":"chest",s,90,90,42,58,0,1);}
 s=nw(&G0);ro(s,'z',.3f);box(s,v(0,0,.2f),v(.8f,.3f,.2f),.02f,STONE,0x5c5a54);push(s);tr(s,.1f,.08f,.45f);ro(s,'z',.18f);box(s,v(0,0,0),v(.82f,.32f,.05f),.02f,STONE,0x6c6a62);pop(s);single("coffin",s,130,100,60,62,0,1);
 s=nw(&G0);cap(s,v(0,0,0),v(0,0,1.7f),.055f,.045f,BARK,0x4a3626,0);for(int i=0;i<2;i++){push(s);tr(s,0,0,1.5f-.32f*i);ro(s,'z',i?.5f:-.7f);box(s,v(.28f,0,0),v(.38f,.025f,.11f),.01f,WOOD,0x64482e);pop(s);}single("signpost",s,100,120,48,92,0,1);
 s=nw(&G0);srand(9);for(int i=0;i<26;i++){float a=i*2.4f,r=.05f*sqrtf(i);V p=v(r*cosf(a),r*sinf(a),0),e=v(1.5f*r*cosf(a)+.05f,1.5f*r*sinf(a),.6f+.02f*(rand()%20));cap(s,p,e,.018f,.01f,LEAF,i%3?0x5c6238:0x7a7040,0);if(i%3==0)cap(s,e,add(e,v(.01f,0,.14f)),.032f,.028f,BARK,0x4a3020,0);}single("reeds",s,80,90,38,70,0,1);
 s=nw(&G0);for(int i=0;i<9;i++){float a=i*.698f;ell(s,v(.36f*cosf(a),.36f*sinf(a),.05f),v(.12f,.11f,.09f),STONE,0x5e5b54,0);}for(int i=0;i<5;i++){float a=i*1.256f;cap(s,v(.24f*cosf(a),.24f*sinf(a),.05f),v(-.05f*cosf(a),-.05f*sinf(a),.24f),.05f,.04f,BARK,0x2a1e16,0);}single("campfire",s,90,70,40,40,0,1);
 s=nw(&G0);ro(s,'z',1.2f);pri(s,v(0,0,0),v(1.1f,.95f,1.35f),CLOTH,0x6a5c42);box(s,v(1.1f,0,.4f),v(.03f,.22f,.4f),.01f,CLOTH,0x0c0a08);for(int i=-1;i<=1;i+=2)cap(s,v(1.12f*i,0,0),v(1.12f*i,0,1.5f),.04f,.035f,BARK,0x3c2c20,0);single("tent",s,190,160,90,108,0,1);
 s=nw(&G0);cyl(s,v(0,0,.35f),.35f,.12f,.09f,STONE,0x55524c);cyl(s,v(0,0,.78f),.1f,.12f,.3f,METAL,0x4a4642);for(int i=0;i<9;i++)ell(s,v(.18f*cosf(i*.7f),.18f*sinf(i*.7f),.88f),v(.08f,.08f,.05f),i%3?STONE:GLOW,i%3?0x1c1614:0xff6a1a,0);single("brazier",s,80,90,36,64,0,1);
 for(int o=0;o<2;o++){s=nw(&G0);ro(s,'z',.3f);box(s,v(0,0,.1f),v(.34f,.34f,.1f),.02f,STONE,0x55524c);box(s,v(0,0,.42f),v(.22f,.22f,.26f),.03f,STONE,0x68645c);push(s);tr(s,0,0,.72f);ro(s,'y',-.35f);box(s,v(0,0,0),v(.27f,.27f,.045f),.02f,STONE,0x77726a);if(!o){cyl(s,v(0,0,.06f),.17f,.18f,.035f,GLOW,0xb01c14);cyl(s,v(0,0,.09f),.1f,.1f,.03f,STONE,0x6a100c);for(int i=0;i<4;i++)ell(s,v(.16f*cosf(i*1.7f),.16f*sinf(i*1.7f),.05f),v(.06f,.05f,.03f),STONE,0x8a1610,0);}else for(int i=0;i<5;i++)ell(s,v(.16f*cosf(i*1.3f),.16f*sinf(i*1.3f),.06f),v(.05f,.04f,.025f),STONE,0x4a1410,0);pop(s);single(o?"sealstoneO":"sealstone",s,80,90,40,66,0,1);}
 s=nw(&G0);box(s,v(0,0,.4f),v(.45f,.3f,.4f),.02f,WOOD,0x4c3826);box(s,v(0,0,.84f),v(.5f,.34f,.04f),.01f,WOOD,0x5c442c);for(int i=0;i<6;i++){cyl(s,v(-.38f+.15f*i,.05f*(i%3-1),.97f),.09f,.05f,.04f,GLASS,(int[]){0x7a1a18,0x3a5a34,0x6a5a20,0x34425a}[i%4]);}ell(s,v(.2f,-.15f,.95f),v(.07f,.06f,.07f),BONE,0xb0a488,0);single("bench",s,110,100,50,66,0,1);
 PX=56;
 #undef IC
 #define IC(n) single("icon_" n,s,56,56,28,28,1,0);
 #define STAR(n,m,c,c2,N,l) s=nw(&G0);for(int i=0;i<N;i++){float a=i*6.2832f/N+.3f;cap(s,v(0,0,0),v(0,l*cosf(a),l*sinf(a)),.09f,.012f,m,c,.03f);}ell(s,v(.1f,0,0),v(.12f,.12f,.12f),m,c2,0);IC(n)
 #define SKUL(x,y,z,r,c) ell(s,v(x,y,z),v(r,r,r),BONE,c,0);box(s,v(x+.02f,y,z-r*.9f),v(r*.5f,r*.42f,r*.35f),.02f,BONE,c);for(int i_=-1;i_<=1;i_+=2)ell(s,v(x+r*.85f,y+r*.4f*i_,z-r*.08f),v(r*.28f,r*.28f,r*.28f),CLOTH,0x050504,0);
 /* fourth abilities */
 s=nw(&G0);ro(s,'x',.6f);cap(s,v(0,0,-.4f),v(0,0,.1f),.035f,.035f,WOOD,0x5a4028,0);box(s,v(0,0,.22f),v(.1f,.24f,.13f),.02f,METAL,0x9a9ca0);ell(s,v(.1f,0,.22f),v(.03f,.07f,.07f),GLOW,0xe0b050,0);IC("d4")
 s=nw(&G0);{V p[]={{0,-.4f,.1f},{0,-.2f,.2f},{0,-.08f,-.02f},{0,.12f,.12f},{0,.2f,-.12f},{0,.4f,0}};for(int i=0;i<5;i++){cap(s,p[i],p[i+1],.05f,.04f,GLOW,0x4a70c0,0);cap(s,add(p[i],v(.1f,0,0)),add(p[i+1],v(.1f,0,0)),.018f,.014f,GLOW,0xd0e4ff,0);}ell(s,v(0,-.08f,-.02f),v(.09f,.09f,.09f),GLOW,0x90b8ff,0);ell(s,v(0,.2f,-.12f),v(.08f,.08f,.08f),GLOW,0x90b8ff,0);}IC("l4")
 s=nw(&G0);cap(s,v(0,0,-.36f),v(0,0,.02f),.14f,.12f,SKIN,0xb08c6c,0);for(int i=0;i<4;i++)cap(s,v(0,-.11f+.07f*i,.04f),v(0,-.17f+.11f*i,.34f-.05f*abs(i-1)),.04f,.03f,SKIN,0xb08c6c,0);cap(s,v(0,.13f,-.08f),v(0,.3f,.08f),.045f,.032f,SKIN,0xb08c6c,0);ell(s,v(.13f,0,-.08f),v(.04f,.08f,.08f),GLOW,0xe8c060,0);IC("b4")
 /* necromancer */
 s=nw(&G0);SKUL(0,0,.12f,.2f,0xc4b898)for(int i=-1;i<=1;i+=2){cap(s,v(-.05f,.3f*i,-.3f),v(-.05f,-.3f*i,-.08f),.04f,.04f,BONE,0xb0a488,0);}IC("n1")
 s=nw(&G0);for(int i=0;i<3;i++){float a=i*2.094f+.5f;V p=v(0,.0f,.0f);for(int j=1;j<9;j++){float q=a+j*.32f;V n=v(0,.045f*j*cosf(q),.045f*j*sinf(q));cap(s,p,n,.05f-.004f*j,.05f-.004f*j,GLOW,0x3f9a58,0);p=n;}}ell(s,v(.08f,0,0),v(.09f,.13f,.07f),GLOW,0xc8e8a0,0);ell(s,v(.16f,0,0),v(.03f,.03f,.06f),CLOTH,0x040404,0);IC("n2")
 s=nw(&G0);ell(s,v(0,0,-.06f),v(.18f,.2f,.2f),SKIN,0x9a3820,0);for(int i=-1;i<=1;i+=2){cap(s,v(0,.12f*i,.08f),v(0,.27f*i,.2f),.055f,.035f,BONE,0x3a2c24,0);cap(s,v(0,.27f*i,.2f),v(0,.22f*i,.38f),.035f,.008f,BONE,0x3a2c24,0);ell(s,v(.16f,.08f*i,-.02f),v(.03f,.045f,.025f),GLOW,0xffc040,0);}for(int i=0;i<4;i++)cap(s,v(.17f,-.07f+.047f*i,-.15f),v(.17f,-.07f+.047f*i,-.2f),.014f,.004f,BONE,0xe0d4b0,0);IC("n3")
 s=nw(&G0);ell(s,v(-.05f,0,-.12f),v(.2f,.36f,.24f),BONE,0x9c927a,0);SKUL(.1f,0,.14f,.13f,0xc4b898)for(int i=-1;i<=1;i+=2){SKUL(.05f,.3f*i,.06f,.09f,0xb0a488)for(int j=0;j<2;j++)cap(s,v(0,.28f*i,.12f),v(0,(.3f+.1f*j)*i,.36f-.1f*j),.035f,.006f,BONE,0xc4b898,0);}ell(s,v(.16f,0,-.16f),v(.05f,.07f,.07f),GLOW,0x58c890,0);IC("n4")
 /* signatures: three per class */
 s=nw(&G0);for(int i=-1;i<=1;i++){ell(s,v(.05f*(i==0),.22f*i,0),v(.07f,.16f,.28f),METAL,i?0x5c5e62:0x8c8e92,0);ell(s,v(.08f+.05f*(i==0),.22f*i,.02f),v(.04f,.05f,.06f),METAL,0xa09058,0);}IC("sd1")
 s=nw(&G0);cap(s,v(0,0,-.3f),v(0,0,-.16f),.035f,.035f,LEATHER,0x33241a,0);cap(s,v(0,-.15f,-.16f),v(0,.15f,-.16f),.03f,.03f,METAL,0xa09058,0);for(int i=0;i<7;i++)cap(s,v(0,.06f*sinf(i*2.1f),-.12f+.07f*i),v(0,.1f*sinf(i*2.1f+.6f),.02f+.07f*i),.09f-.01f*i,.015f,GLOW,i%2?0xe87020:0xc03c10,0);box(s,v(.08f,0,.1f),v(.01f,.035f,.26f),.01f,GLOW,0xffe0a0);IC("sd2")
 s=nw(&G0);tor(s,v(0,0,0),.001f,.001f,GLOW,0);push(s);ro(s,'y',1.2f);tor(s,v(0,0,0),.34f,.03f,GLOW,0xe0b050);tor(s,v(0,0,0),.22f,.02f,GLOW,0xe0b050);pop(s);cap(s,v(.1f,0,-.2f),v(.1f,0,.26f),.035f,.035f,GLOW,0xfff0c0,0);cap(s,v(.1f,-.14f,.1f),v(.1f,.14f,.1f),.035f,.035f,GLOW,0xfff0c0,0);IC("sd3")
 s=nw(&G0);for(int i=0;i<4;i++){float x=-.27f+.18f*i,z=.12f-.12f*(i%2);cap(s,v(0,x+.1f,z+.3f),v(0,x,z-.1f),.01f,.06f,GLOW,0xb83a10,0);ell(s,v(.04f,x,z-.12f),v(.075f,.075f,.075f),GLOW,0xffb040,0);}IC("sl1")
 STAR("sl2",GLASS,0x9cc8e0,0xe0f4ff,12,.4f)
 s=nw(&G0);for(int i=0;i<26;i++){float a=i*.5f,r=.05f+.013f*i;ell(s,v(0,r*cosf(a),r*sinf(a)),v(.05f,.05f,.05f),GLOW,i%3?0x4a60b0:0xc0d8ff,.03f);}IC("sl3")
 s=nw(&G0);ell(s,v(0,0,-.1f),v(.2f,.22f,.22f),GLOW,0xa01c1c,0);cap(s,v(0,0,.02f),v(0,0,.36f),.18f,.01f,GLOW,0xa01c1c,.05f);ell(s,v(.18f,-.07f,-.08f),v(.03f,.04f,.08f),GLOW,0xf09080,0);IC("sb1")
 s=nw(&G0);ell(s,v(-.05f,0,0),v(.05f,.36f,.36f),GLOW,0x5a4418,0);cap(s,v(.05f,0,-.28f),v(.05f,0,.02f),.08f,.07f,BONE,0xd0c4a0,0);ell(s,v(.05f,0,.15f),v(.05f,.05f,.11f),GLOW,0xffc050,0);IC("sb2")
 STAR("sb3",GLOW,0xc09030,0xfff0c0,8,.4f)
 s=nw(&G0);for(int i=0;i<3;i++){SKUL(.05f*(i==1),-.23f+.23f*i,i==1?.12f:-.02f,.115f,0xc4b898)cap(s,v(0,-.23f+.23f*i,-.16f),v(0,-.23f+.23f*i,-.36f),.03f,.03f,BONE,0xb0a488,0);}IC("sn1")
 s=nw(&G0);for(int i=0;i<9;i++){float a=i*.698f;cap(s,v(0,.1f*cosf(a),.1f*sinf(a)),v(0,.38f*cosf(a),.38f*sinf(a)),.09f,.012f,GLOW,0xa02c14,0);}ell(s,v(.1f,0,0),v(.13f,.13f,.13f),CLOTH,0x0a0404,0);IC("sn2")
 s=nw(&G0);push(s);tr(s,0,0,-.22f);bell(s,.46f,METAL,0x5a7a50);pop(s);ell(s,v(.05f,0,-.24f),v(.05f,.05f,.05f),METAL,0x3a4a34,0);IC("sn3")
 /* gear and materials */
 TU("a_necro0",CLOTH,0x4c4844,0x2a2420,1)IC("a_necro0") TU("a_necro1",CLOTH,0x3c4236,0x6a6a50,1)ell(s,v(0,0,.3f),v(.13f,.16f,.12f),CLOTH,0x30362c,.03f);ell(s,v(.1f,0,.3f),v(.06f,.08f,.08f),CLOTH,0x060505,0);IC("a_necro1")
 TU("a_necro2",CLOTH,0x26302c,0x8a8468,1)ell(s,v(0,0,.3f),v(.13f,.16f,.12f),CLOTH,0x32443c,.03f);ell(s,v(.1f,0,.3f),v(.06f,.08f,.08f),CLOTH,0x060505,0);for(int i=-1;i<=1;i+=2)for(int j=0;j<3;j++)cap(s,v(.04f,.2f*i,.2f),v(.04f,(.26f+.05f*j)*i,.36f-.08f*j),.03f,.006f,BONE,0xb8ac8c,0);IC("a_necro2")
 DG cap(s,v(0,0,-.42f),v(0,0,-.05f),.04f,.035f,WOOD,0x5a4028,0);{V p=v(0,0,-.05f);for(int j=1;j<8;j++){float q=j*.42f;V n=v(0,.2f-.2f*cosf(q),-.05f+.24f*sinf(q)+.04f*j);cap(s,p,n,.05f-.005f*j,.045f-.005f*j,METAL,0x9a9ca0,0);p=n;}}IC("w_necro0")
 DG cap(s,v(0,0,-.42f),v(0,0,.18f),.045f,.035f,BONE,0xb8ac8c,0);ell(s,v(0,0,.3f),v(.12f,.12f,.12f),BONE,0xc4b898,0);for(int i=-1;i<=1;i+=2)ell(s,v(.1f,.045f*i,.31f),v(.035f,.03f,.035f),GLOW,0x58c890,0);IC("w_necro1")
 s=nw(&G0);ro(s,'x',.5f);cap(s,v(0,0,-.46f),v(0,0,.36f),.028f,.03f,BARK,0x3a2c20,0);{V p=v(0,0,.36f);for(int j=1;j<8;j++){V n=v(0,-.065f*j,.36f+.06f*sinf(j*.5f)-.007f*j*j);cap(s,p,n,.06f-.006f*j,.052f-.006f*j,METAL,0xa0a4a8,0);p=n;}}ell(s,v(.02f,0,.36f),v(.06f,.06f,.07f),BONE,0xc4b898,0);IC("w_necro2")
 s=nw(&G0);for(int i=0;i<4;i++){push(s);tr(s,0,-.18f+.12f*i,-.1f+.09f*(i%2));ro(s,'x',.6f*i);box(s,v(0,0,0),v(.05f,.13f,.05f),.01f,METAL,0x7a7670);pop(s);}IC("m_iron")
 s=nw(&G0);for(int i=0;i<3;i++){push(s);tr(s,.03f*i,0,-.14f+.13f*i);ro(s,'x',.1f*i-.1f);box(s,v(0,0,0),v(.1f,.27f-.03f*i,.05f),.03f,CLOTH,i%2?0x7a6c50:0x8a7a5a);pop(s);}IC("m_cloth")
 s=nw(&G0);cyl(s,v(0,0,-.2f),.12f,.18f,.26f,WOOD,0x4a3626);cap(s,v(0,0,-.1f),v(0,0,.12f),.22f,.04f,BONE,0xd0c8b0,0);IC("m_bone")
 s=nw(&G0);cyl(s,v(0,0,-.2f),.12f,.18f,.26f,METAL,0x3a3634);for(int i=0;i<9;i++)ell(s,v(.1f*cosf(i),.18f*sinf(i*1.7f),-.05f+.02f*(i%4)),v(.08f,.08f,.06f),i%3?STONE:GLOW,i%3?0x241c1a:0xe05a18,0);IC("m_ash")
 s=nw(&G0);ell(s,v(0,0,-.05f),v(.17f,.2f,.24f),GLASS,0xa06a1c,0);ell(s,v(.05f,.13f,-.18f),v(.1f,.1f,.12f),GLASS,0xb87c24,.04f);ell(s,v(.15f,-.06f,.04f),v(.03f,.05f,.06f),GLOW,0xf0c070,0);IC("m_resin")
 s=nw(&G0);cyl(s,v(0,0,-.08f),.2f,.15f,.13f,GLASS,0x3a6a40);cyl(s,v(0,0,.2f),.08f,.06f,.06f,GLASS,0x7a8a70);cyl(s,v(0,0,.31f),.04f,.075f,.07f,BARK,0x6a4a2c);IC("elixir")
 s=nw(&G0);push(s);ro(s,'x',-.12f);box(s,v(0,0,0),v(.02f,.24f,.32f),.01f,CLOTH,0xb0a07a);for(int i=0;i<6;i++)box(s,v(.03f,-.02f*(i%2),.22f-.085f*i),v(.004f,.16f-.02f*(i%3),.011f),0,CLOTH,0x3a2c1c);pop(s);IC("page")
 PX=45.2548f;}
int main(int n,char**a){L=nrm(v(-.15f,.55f,1.0f));char*w=n>1?a[1]:"all";int all=!strcmp(w,"all");
 H h[]={{KNIGHT,0x3c4628,0xa89c70,0x5a5a5c,0xa08068,0},{WITCH,0x2a2632,0x3a3542,0x201c22,0xa8886c,0x77726a},{MONK,0x5e4a34,0x9a8e74,0x33281c,0xb08c6c,0x5c4430},{MAN,0x5e4c34,0x3c3428,0x3a3228,0xa07c60,0x3a2a1c},{WOMAN,0x4a3a3c,0x857a64,0x33281c,0xb08c70,0x4a3020},{GUARD,0x4a2c22,0x33281c,0x33302c,0x96745a,0x5a4028},{GHOUL,0x6c6a54,0x3a3226,0x6c6a54,0x747058,0},{BONES,0x3c2c24,0,0xa89c80,0xb0a488,0},{CULT,0x33201e,0x241614,0x1a1210,0x6a5a4c,0},{SEXTON,0x3a3428,0,0x2a241c,0x6c6450,0}};
 const char*N[]={"knight","witch","monk","folk1","folk2","folk3","ghoul","bones","cult","boss"};
 if(!strcmp(w,"test")){for(int i=0;i<10;i++){int fs=i==9?224:112;unsigned char*b=calloc(fs*4*fs,4);float ts[]={0,.25f,.3f,.7f};int an[]={0,1,2,2},di[]={1,2,1,0};for(int j=0;j<4;j++){S*s=nw(&G0);ro(s,'z',di[j]*M_PI/4);body(s,h[i],an[j],ts[j]);sc_(s,i==9?1.95f:1.04f);render(s,b+j*fs*4,fs*4,fs,fs,fs/2,i==9?176:88,0,1,1);}char q[40];sprintf(q,"t%d",i);wr(q,b,fs*4,fs);}}
 if(all||!strcmp(w,"chars")){for(int i=0;i<9;i++)sheet(N[i],h[i],1.04f,112,88);sheet("boss",h[9],1.95f,224,176);}
 if(all||!strcmp(w,"props")){NS=3;props();icons();PX=205;for(int i=0;i<3;i++){S*s=nw(&G0);tr(s,0,0,-1.47f);ro(s,'z',i==1?-.4f:.4f);body(s,h[i],AI,0);char q[40];sprintf(q,"face_%s",N[i]);single(q,s,80,80,40,40,1,0);}PX=45.2548f;}
 if(!strcmp(w,"gear")){
  int c1[3][3]={{0x6e5e44,0x5c4430,0x3c4628},{0x5c564a,0x463e34,0x2a2632},{0x8a7854,0x5e4a34,0x5e4a34}},c2[3][3]={{0x5a4a34,0x33281c,0xa89c70},{0x4a443a,0x3a332a,0x3a3542},{0x7a6a4a,0x6e5a40,0x9a8e74}};int rest[3][4]={{0x4a4030,0xa88466,0x3a2818,0},{0x2c2822,0xa8886c,0x77726a,0},{0x33281c,0xb08c6c,0x5c4430,0}};
  for(int i=0;i<3;i++)for(int t=0;t<3;t++){for(int q=0;q<3;q++){H g={i==0?KNIGHT:i==1?WITCH:MONK,c1[i][t],c2[i][t],rest[i][0],rest[i][1],rest[i][2],t,q};char nm[40];sprintf(nm,"%s%d%d",N[i],t,q);sheet(nm,g,1.04f,112,88);
    if(!q){NS=3;PX=205;S*s=nw(&G0);tr(s,0,0,-1.47f);ro(s,'z',i==1?-.4f:.4f);body(s,g,AI,0);sprintf(nm,"face_%s%d",N[i],t);single(nm,s,80,80,40,40,1,0);PX=45.2548f;NS=2;}}}
  H rt={RAT,0x4a3e32,0,0,0x9a6a5a,0};sheet("rat",rt,1.15f,112,88);NS=3;gicons();}
 if(all||!strcmp(w,"ground")){CX=83;CY=26;ground("map.txt","ground",0);}
 if(all||!strcmp(w,"fen")){CX=50;CY=21;ground("map_fen.txt","groundfen",1);}
 if(all||!strcmp(w,"priory")){CX=32;CY=12;ground("map_priory.txt","groundpriory",3);}
 if(all||!strcmp(w,"crypt"))ground("map_crypt.txt","groundcrypt",2);
 if(!strcmp(w,"more"))more();
 if(!strcmp(w,"more7")){
  sheet("warden",(H){SEXTON,0x2c3440,0,0x1e2228,0x5a6468,0},2.0f,224,176);sheet("tallow",(H){PRIOR,0x6a2a1c,0x2a1410,0x3a2018,0x9a8a78,0},1.9f,224,176);sheet("bell",(H){MIRE,0x2c444a,0x1a2a30,0x2c444a,0x4a6a70,0},2.15f,224,176);
  sheet("child",(H){MAN,0x5a6040,0x6a4a30,0x3a3228,0xb08c70,0x6a4a2c},.7f,112,88);sheet("girl",(H){WOMAN,0x6a3a34,0xa08c6c,0x33281c,0xb89478,0x4a3020},.7f,112,88);
  sheet("farmer",(H){MAN,0x6e6244,0x9a8248,0x4a3c28,0x9a7452,0x5a4028},1.06f,112,88);sheet("lady",(H){WOMAN,0x2e3c4a,0x8a7438,0x33281c,0xb89478,0x2a1c14},1.05f,112,88);
  sheet("digger",(H){MAN,0x33302c,0x1e1c1a,0x26221e,0x8a7058,0x1a1614},1.08f,112,88);sheet("elder",(H){MONK,0x5a5a58,0x7a7870,0x33302c,0xa88c74,0xb0aca0,0,0},.96f,112,88);
  sheet("priest",(H){MONK,0x201e20,0xb8b0a0,0x1a1614,0xb08c6c,0x6a6458,1,0},1.05f,112,88);sheet("watch",(H){KNIGHT,0x5a2620,0x9a8a58,0x3a3430,0xa08068,0x2a1c12,1,1},1.05f,112,88);
  sheet("nun",(H){WOMAN,0x2a2a30,0xc0b8a8,0x201c1c,0xb89c88,0x201c1c},1.03f,112,88);sheet("cook",(H){MAN,0x8a7a60,0xb0a48c,0x4a3c2c,0xb08460,0x3a2418},1.12f,112,88);
  sheet("dog",(H){HOUND,0x6a4c30,0,0,0x7a5a44,0},1.15f,112,84);
  NS=3;S*s;
  /* chapel: stone nave and a square tower */
  s=nw(&G0);{float X=1.9f,Y=1.15f,Z=1.9f;box(s,v(0,0,.15f),v(X+.08f,Y+.08f,.15f),.02f,STONE,0x55524c);box(s,v(0,0,Z/2),v(X,Y,Z/2),.01f,BRICK,0x66635b);pri(s,v(0,0,Z-.05f),v(X,Y,1.45f),BRICK,0x66635b);
   push(s);tr(s,0,0,Z-.2f);for(int i=-1;i<=1;i+=2){push(s);tr(s,0,.72f*i,.8f);ro(s,'x',-.92f*i);box(s,v(0,0,0),v(X+.15f,1.2f,.055f),.02f,ROOF,0x3c3e46);pop(s);}pop(s);
   push(s);tr(s,-X-.35f,0,0);box(s,v(0,0,2.1f),v(.8f,.8f,2.1f),.02f,BRICK,0x605d56);box(s,v(0,0,4.2f),v(.88f,.88f,.09f),.02f,STONE,0x4c4a44);pri(s,v(0,0,4.25f),v(.9f,.9f,1.5f),ROOF,0x3c3e46);cap(s,v(0,0,5.6f),v(0,0,6.3f),.035f,.03f,METAL,0x3c3a38,0);cap(s,v(0,-.2f,6.05f),v(0,.2f,6.05f),.03f,.03f,METAL,0x3c3a38,0);for(int i=0;i<2;i++){push(s);if(i)ro(s,'z',1.5708f);box(s,v(.81f,0,3.4f),v(.02f,.2f,.36f),.01f,CLOTH,0x060505);pop(s);}pop(s);
   for(int i=-1;i<=1;i++){box(s,v(-.2f+.85f*i,Y+.02f,1.15f),v(.16f,.03f,.42f),.01f,GLOW,0x9a5a20);cap(s,v(-.2f+.85f*i,Y+.06f,.75f),v(-.2f+.85f*i,Y+.06f,1.6f),.02f,.02f,METAL,0x2a2826,0);cyl(s,v(-.62f+.85f*i,Y+.12f,.75f),.75f,.12f,.08f,STONE,0x55524c);}
   box(s,v(X+.03f,0,.75f),v(.03f,.38f,.75f),.01f,WOOD,0x3a281b);box(s,v(X+.02f,0,1.62f),v(.05f,.5f,.1f),.01f,STONE,0x77736a);ell(s,v(X+.03f,0,2.3f),v(.03f,.26f,.26f),GLOW,0xa06424,0);box(s,v(X+.4f,0,.06f),v(.4f,.55f,.06f),.02f,STONE,0x66625a);}single("chapel",s,430,440,230,310,0,1);
  s=nw(&G0);ell(s,v(0,0,.3f),v(.75f,.7f,.75f),THATCH,0x7a6638,0);cap(s,v(0,0,.8f),v(0,0,1.25f),.25f,.06f,THATCH,0x7a6638,.1f);cap(s,v(.6f,.45f,0),v(.35f,.2f,1.2f),.025f,.025f,WOOD,0x4a3424,0);single("hay",s,110,110,50,72,0,1);
  for(int q=0;q<2;q++){s=nw(&G0);if(q)ro(s,'z',1.5708f);for(int i=-1;i<=1;i++)cap(s,v(.62f*i,0,0),v(.62f*i,0,.62f),.045f,.035f,BARK,0x4a3626,0);for(int k=0;k<2;k++)cap(s,v(-.75f,.02f,.26f+.24f*k),v(.75f,.02f,.28f+.22f*k),.03f,.03f,WOOD,0x54402a,0);single(q?"fenceB":"fenceA",s,90,80,42,54,0,1);}
  s=nw(&G0);srand(8);for(int j=-1;j<=1;j++){box(s,v(0,.5f*j,.03f),v(.95f,.14f,.05f),.04f,BARK,0x33271c);for(int i=0;i<6;i++){float x=-.8f+.32f*i;for(int k=0;k<5;k++){float a=k*1.257f+i;cap(s,v(x,.5f*j,.06f),v(x+.12f*cosf(a),.5f*j+.12f*sinf(a),.17f),.045f,.02f,LEAF,k%2?0x4a5a30:0x5a6a38,0);}ell(s,v(x,.5f*j,.13f),v(.07f,.07f,.06f),LEAF,0x6a7a48,0);}}single("crops",s,130,90,62,50,0,1);
  s=nw(&G0);ro(s,'z',.25f);box(s,v(0,0,.5f),v(.65f,.3f,.035f),.01f,WOOD,0x5c442c);for(int i=0;i<4;i++)beam(s,v(i&1?.55f:-.55f,i&2?.2f:-.2f,0),v(i&1?.55f:-.55f,i&2?.2f:-.2f,.47f));for(int i=-1;i<=1;i+=2){box(s,v(0,.58f*i,.28f),v(.6f,.11f,.03f),.01f,WOOD,0x4c3826);for(int k=-1;k<=1;k+=2)beam(s,v(.45f*k,.58f*i,0),v(.45f*k,.58f*i,.26f));}for(int i=0;i<3;i++)cyl(s,v(-.35f+.33f*i,.08f*(i%2?1:-1),.6f),.07f,.05f,.045f,WOOD,0x7a5a38);ell(s,v(.1f,.02f,.57f),v(.12f,.09f,.05f),THATCH,0x8a6a3c,0);single("table",s,110,90,50,56,0,1);
  s=nw(&G0);for(int i=-1;i<=1;i+=2)cap(s,v(0,.42f*i,0),v(0,.42f*i,1.45f),.045f,.04f,BARK,0x3c2c20,0);box(s,v(0,0,.95f),v(.03f,.45f,.33f),.01f,WOOD,0x5c442c);push(s);tr(s,0,0,1.42f);ro(s,'z',1.5708f);pri(s,v(0,0,0),v(.6f,.2f,.2f),ROOF,0x3a2c20);pop(s);box(s,v(.04f,-.2f,1.02f),v(.005f,.13f,.17f),0,CLOTH,0xb0a07a);box(s,v(.04f,.14f,.96f),v(.005f,.15f,.2f),0,CLOTH,0xa09068);box(s,v(.05f,.16f,1.06f),v(.004f,.1f,.02f),0,CLOTH,0x4a2018);single("board",s,90,110,42,82,0,1);
 }
 if(!strcmp(w,"more6")){sheet("rime",(H){CULT,0x46606c,0x74888f,0x3a4850,0x8aa0a8,0},1.0f,112,88);sheet("ash",(H){CULT,0x48180e,0x241a18,0x1a1210,0x3a2a24,0},1.0f,112,88);sheet("spit",(H){GHOUL,0x424c26,0x242a1a,0x424c26,0x4e5a2c,0},.92f,112,88);sheet("bloat",(H){BLOAT,0x50403c,0x2e2422,0x46382f,0x5e4a44,0},1.02f,112,88);sheet("charger",(H){BONES,0x5a1c16,0,0x8a7c68,0x988a74,0},1.24f,112,88);}}
