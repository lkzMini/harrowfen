"""PC, phone and tablet sizes: windows fit the screen, the column stands beside the world, and every key has a touch equivalent."""
import http.server,os,threading
from playwright.sync_api import sync_playwright
OUT='shots'; os.makedirs(OUT,exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
  def __init__(s,*a):super().__init__(*a,directory='web')
  def log_message(s,*a):pass
Q.extensions_map={**Q.extensions_map,'.js':'text/javascript'}
sv=http.server.ThreadingHTTPServer(('127.0.0.1',8125),Q);threading.Thread(target=sv.serve_forever,daemon=True).start()
SIZES=[('pc1920',1920,1080,False),('pc1280',1280,720,False),('phone844',844,390,True),('phone667',667,375,True),('portrait',390,780,True),('tablet',1024,768,True)]
BOX="""sel=>{const e=document.querySelector(sel);if(!e||getComputedStyle(e).display==='none')return null;const r=e.getBoundingClientRect();return [Math.round(r.left),Math.round(r.top),Math.round(r.right),Math.round(r.bottom),e.scrollHeight,e.clientHeight]}"""
with sync_playwright() as p:
  br=p.chromium.launch(executable_path=os.environ.get('CHROME'))
  for name,w,h,touch in SIZES:
    cx=br.new_context(viewport={'width':w,'height':h},has_touch=touch,is_mobile=touch);pg=cx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));J=pg.evaluate
    pg.goto('http://127.0.0.1:8125/');pg.wait_for_function('window.__h',timeout=60000);pg.wait_for_timeout(600)
    tap=(lambda s:pg.tap(s)) if touch else (lambda s:pg.click(s))
    shot=lambda n:(pg.wait_for_timeout(350),pg.screenshot(path=f'{OUT}/{name}-{n}.png'))
    tap('text=Play alone');tap('text=New world >> nth=0');tap('button:has-text("Begin")');pg.wait_for_timeout(300);shot('intro');tap('#dlg .go');pg.wait_for_timeout(1200)
    J("()=>{const s=__h.net.sim,p=s.players.get('me');p.silver=900;for(const q of [2,3,4,4]){s.give(p,{k:'gear',slot:'ring',cls:'',il:5,q,n:'Bronze Ring',st:{vi:2},fx:{},up:0,v:20})}s.mat(p,'iron',2);s.say(p,'A page of the ledger: The first stone (J)');const h=s.act(p);s.dropLoot(h.z,h.x+1.5,h.y,[{k:'junk',i:'tail',n:'Rat Tail',v:2,q:0}],p)}")
    pg.wait_for_timeout(500);shot('play')
    info={k:J(BOX,k) for k in ['#bar']};assert J("document.querySelectorAll('#loot li').length")==5,'loot list'
    if touch and w>h: assert info['#bar'][3]-info['#bar'][1]<=100,f'{name}: the bar is too tall'
    fit=lambda ids,n:[errs.append(f'{i} off screen in {n}: {b}') for i in ids for b in [J(BOX,i)] if b and (b[0]<0 or b[1]<0 or b[2]>w or b[3]>h)]
    if touch: tap('[data-m=bag]')
    else: pg.keyboard.press('b')
    shot('bags');fit(['#bag'],'bags')
    pg.locator('#bag .sl[data-i="0"]').tap() if touch else pg.locator('#bag .sl[data-i="0"]').click();shot('tip');fit(['#tip'],'tip');tap('#bag h2');tap('#bag .cl')
    tap('[data-m=hero]');shot('hero');fit(['#hero'],'hero');tap('#hero .cl')
    J("()=>{const s=__h.net.sim,p=s.players.get('me'),h=s.act(p),n=s.zone('parish').ents.find(e=>e.act==='gorm');h.x=n.x-.9;h.y=n.y+.7;h.path=[];s.cmd('me',{t:'use',npc:n.id})}");pg.wait_for_selector('#shop.show');shot('shop');fit(['#shop','#bag'],'shop');tap('#shop .cl');tap('#bag .cl')
    tap('[data-m=map]') if J(BOX,'[data-m=map]') else tap('#mini');shot('map');fit(['#map>div','#map .go'],'map');tap('#map .go')
    if touch:
      tap('[data-m=log]');shot('log');assert J(BOX,'#say'),'log opens';tap('[data-m=log]');assert not J(BOX,'#say'),'log closes'
      assert not J(BOX,'#zoom'),'zoom buttons hidden'
      cdp=cx.new_cdp_session(pg);z0=J('__h.opt.zoom');T=lambda t,pts:cdp.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(pts)]})
      cx0,cy0=w*.45,h*.45;T('touchStart',[(cx0-30,cy0)]);T('touchStart',[(cx0-30,cy0),(cx0+30,cy0)])
      for d in range(40,160,20):T('touchMove',[(cx0-d,cy0),(cx0+d,cy0)])
      T('touchEnd',[]);pg.wait_for_timeout(200);assert J('__h.opt.zoom')>z0,'pinch zooms';J("__h.setOpt('zoom',1)")
      tap('[data-m=bag]');t=pg.inner_text('#bag .hint');assert 'Tap' in t and 'Right' not in t,t;tap('#bag .cl')
      # a held portrait chooses whom to heal, a tap on your own hero leads it
      po=pg.locator('#pos .po').nth(1).bounding_box();x,y=po['x']+po['width']/2,po['y']+po['height']/2;me=J('__h.V.me');T('touchStart',[(x,y)]);pg.wait_for_timeout(700);T('touchEnd',[]);pg.wait_for_timeout(300);assert J('__h.V.me')==me,'holding does not switch';assert 'chosen' in pg.inner_text('#toast'),pg.inner_text('#toast')
      pg.locator('#pos .po').nth(1).tap();pg.wait_for_timeout(500);assert J('__h.V.me')!=me,'tap leads'
      J("()=>{const s=__h.net.sim,p=s.players.get('me');s.w.q=8;s.w.lit=[1,1,1];s.travel(p,s.act(p),{id:'x',to:'priory'})}");pg.wait_for_timeout(1200);shot('priory')
      tap('[data-m=home]');pg.wait_for_timeout(3800);assert J("!!__h.net.sim.players.get('me').portal"),'home button opens a portal'
      tap('[data-m=menu]');shot('pause');tap('text=Return to the game')
    else:
      cv=J(BOX,'#c');assert cv[0]>0 and J(BOX,'#col')[2]==cv[0],'column beside the world';tap('[data-m=bag]');tap('#bag .cl')
    assert not errs,errs
    cx.close()
print('touch and layout test passed')
