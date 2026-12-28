import http.server,os,threading
os.makedirs('shots',exist_ok=True)
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
  def __init__(s,*a):super().__init__(*a,directory='web')
  def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',8124),Q);threading.Thread(target=sv.serve_forever,daemon=True).start()
BOT="""()=>{const b=__b;window.bot={dead:0,
 step(n,f){for(let i=0;i<n*20;i++){b.update(.05);for(const k of[0,1,2])if(b.L().tgt)b.cast(b.L(),k);if(b.heroes.every(h=>h.down)){this.dead++;for(const h of b.heroes){h.down=0;h.hp=h.mhp;h.an=0;h.x=11;h.y=24.5;h.tgt=null}for(const e of b.ents)if(e.team===2)e.tgt=null}if(f&&f())return +(i/20).toFixed(1)}return -1},
 near(fl){const l=b.L();return b.ents.filter(e=>e.team===2&&e.hp>0&&fl(e)).sort((p,q)=>Math.hypot(p.x-l.x,p.y-l.y)-Math.hypot(q.x-l.x,q.y-l.y))[0]},
 hunt(fl,stop,max){return this.step(max,()=>{if(stop&&stop())return true;const l=b.L();if(!l.tgt){for(const o of[...b.loots])if(Math.hypot(o.x-l.x,o.y-l.y)<6&&b.S.bag.length<b.cap())b.take(o);this.gear();const c=this.near(fl);if(!c)return !stop;l.tgt=c}})},
 gear(){const val=(k,eq)=>{const r=b.sheet(k,eq);return r.dps*4+r.hp*.25+r.arm};for(let i=0;i<b.S.bag.length;i++){const it=b.S.bag[i];if(it.k!=='gear'||b.S.lv<[1,2,4][it.t])continue;for(const h of b.heroes){if(it.cls&&it.cls!==h.k)continue;if(val(h.k,{...b.S.eq[h.k],[it.slot]:it})>val(h.k,b.S.eq[h.k])+1){b.equip(i,h.k);i=-1;break}}}for(const h of b.heroes){const a=b.S.at[h.k];while(a.pts){a.pts--;a[a.pts%2?'vi':h.d.main]++}}b.refit();b.S.bag=b.S.bag.filter(i=>i.k==='gear').slice(-6)},
 talk(){const o=b.ents.find(e=>e.name==='Reeve Halden');const q=b.S.q;o.talk();document.querySelector('#dlg .go').click();return[q,b.S.q]},
 st(){return{lv:b.S.lv,xp:b.S.xp,ag:b.S.pearls,hp:b.heroes.map(h=>h.mhp),dmg:b.heroes.map(h=>+h.dmg.toFixed(1)),red:b.heroes.map(h=>Math.round(h.red)),look:b.heroes.map(h=>h.look).join(),dead:this.dead}}}}"""
with sync_playwright() as p:
  br=p.chromium.launch(executable_path=os.environ.get('CHROME'));pg=br.new_page(viewport={'width':1280,'height':800})
  pg.on('pageerror',lambda e:print('ERR',e));pg.on('response',lambda r:print(r.status,r.url) if r.status>399 and 'favicon' not in r.url else 0)
  pg.goto('http://127.0.0.1:8124/');pg.wait_for_function("window.__b",timeout=60000);pg.click('#start');pg.wait_for_timeout(200);pg.click('#dlg .go');pg.wait_for_timeout(1500);pg.screenshot(path='shots/s1.png')
  pg.keyboard.press('c');pg.keyboard.press('b');pg.wait_for_timeout(400);pg.screenshot(path='shots/s2.png');pg.keyboard.press('Escape')
  pg.evaluate(BOT);ev=lambda n,s:print(n,pg.evaluate("()=>JSON.stringify("+s+")"))
  ev('talk','bot.talk()');ev('rats',"[bot.hunt(e=>e.k==='rat',()=>__b.S.q===2,240),bot.st()]")
  ev('talk','bot.talk()');ev('g','(bot.gear(),bot.st())');ev('ghouls',"[bot.hunt(e=>e.k==='ghoul',()=>__b.S.q===4,300),bot.st()]")
  ev('talk','bot.talk()');ev('g','(bot.gear(),bot.st())')
  for i,(x,y) in enumerate([(26,13),(38,32),(39,13.5)]):
    ev('fire%d'%i,"[bot.hunt(e=>e.tag==='b%d',null,300),(__b.goTo(__b.L(),%s,%s),bot.step(30,()=>!__b.L().path.length)),__b.light(%d),bot.st(),__b.S.lit]"%(i,x,y+1.2,i))
  pg.wait_for_timeout(500)
  pg.evaluate("()=>{__b.S.bag.splice(5);for(const a of [['neck','',2,3],['ring','',1,2],['hands','',2,2],['armour','witch',2,4],['weapon','monk',2,3],['feet','',1,1]])__b.S.bag.push(__b.make(...a));__b.S.at.knight.pts+=2}")
  pg.locator('#pos button').nth(0).click();pg.keyboard.press('c');pg.keyboard.press('b');pg.wait_for_timeout(200)
  pg.locator('#bag .sl').nth(pg.evaluate("__b.S.bag.length-6")).hover();pg.wait_for_timeout(300);pg.screenshot(path='shots/s3.png')
  n=pg.evaluate("__b.S.bag.length");eq0=pg.evaluate("JSON.stringify(__b.S.eq.knight.neck)")
  pg.locator('#bag .sl').nth(n-6).click(button='right');print('rclick equip',eq0,'->',pg.evaluate("JSON.stringify(__b.S.eq.knight.neck)"))
  m0=pg.evaluate("__b.S.at.knight.mi");pg.click('[data-at=mi]');print('attr',m0,pg.evaluate("__b.S.at.knight.mi"));pg.keyboard.press('Escape')
  pg.evaluate("()=>{const s=__b.ents.find(e=>e.name==='Gorm the Smith');for(const h of __b.heroes){h.x=s.x-1;h.y=s.y+.6;h.path=[]}__b.S.pearls+=400;__b.smith()}");pg.wait_for_timeout(900);pg.screenshot(path='shots/s4.png')
  a=pg.evaluate("[__b.S.pearls,__b.S.bag.length]");pg.click('[data-buy="0"]');b1=pg.evaluate("[__b.S.pearls,__b.S.bag.length]");pg.locator('#bag .sl').nth(0).click(button='right');print('buy/sell',a,b1,pg.evaluate("[__b.S.pearls,__b.S.bag.length]"));pg.keyboard.press('Escape')
  # drag: bag to ground, then bag to hero sheet
  pg.wait_for_timeout(200);pg.keyboard.press('b');pg.keyboard.press('c');pg.evaluate("()=>{__b.S.bag.unshift(__b.make('hands','',0,1));__b.toggle('#bag',true)}")
  def dragto(x,y):
    r=pg.locator('#bag .sl').nth(0).bounding_box();pg.mouse.move(r['x']+20,r['y']+20);pg.mouse.down();pg.mouse.move(x,y,steps=6);pg.mouse.up()
  dragto(200,250);h=pg.evaluate("__b.S.eq[__b.L().k].hands.n");print('drag equip',h);assert h=='Rag Wraps'
  n=pg.evaluate("[__b.S.bag.length,__b.loots.length]");dragto(640,300);n2=pg.evaluate("[__b.S.bag.length,__b.loots.length]");print('drag drop',n,n2);assert n2[0]==n[0]-1 and n2[1]==n[1]+1
  pg.keyboard.press('Escape')
  # right click on open ground must walk, on a foe must attack
  pg.wait_for_timeout(300);pos=pg.evaluate("[__b.L().x,__b.L().y]");pg.mouse.click(700,560,button='right');pg.wait_for_timeout(900);print('rclick walk',pos,pg.evaluate("[__b.L().x,__b.L().y]"))
  ev('grind',"[bot.hunt(e=>e.tag!=='add'&&!e.big,null,120),(bot.gear(),bot.st())]")
  ev('boss',"(()=>{bot.dead=0;for(const h of __b.heroes){h.x=48.2;h.y=17.6;h.hp=h.mhp}__b.L().tgt=__b.boss;const t=bot.step(14);return[t,__b.boss&&__b.boss.hp,bot.dead]})()");pg.wait_for_timeout(150);pg.screenshot(path='shots/s5.png')
  ev('boss',"[bot.hunt(e=>e.big,()=>!__b.boss,200),bot.st(),__b.loots.map(l=>l.items.map(i=>i.n+i.q))]")
  pg.set_viewport_size({'width':390,'height':780});pg.wait_for_timeout(300);pg.keyboard.press('c');pg.wait_for_timeout(300);pg.screenshot(path='shots/s6.png');pg.keyboard.press('b');pg.wait_for_timeout(300);pg.screenshot(path='shots/s7.png')
  pg.reload();pg.wait_for_function("window.__b");pg.click('#start');pg.wait_for_timeout(500);print('reload',pg.evaluate("[__b.S.lv,__b.S.bag.length,__b.S.q]"))
  assert pg.evaluate('__b.S.won')==1,'boss still alive'
