"""Drives the real page: menu, options, windows, trading, talents, saving. Needs: pip install playwright"""
import http.server,os,threading
from playwright.sync_api import sync_playwright
os.makedirs('shots',exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
  def __init__(s,*a):super().__init__(*a,directory='web')
  def log_message(s,*a):pass
Q.extensions_map={**Q.extensions_map,'.js':'text/javascript'}
sv=http.server.ThreadingHTTPServer(('127.0.0.1',8124),Q);threading.Thread(target=sv.serve_forever,daemon=True).start()
errs=[]
with sync_playwright() as p:
  br=p.chromium.launch(executable_path=os.environ.get('CHROME'));pg=br.new_page(viewport={'width':1280,'height':800})
  pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('response',lambda r:errs.append(f'{r.status} {r.url}')if r.status>399 and'favicon'not in r.url else 0)
  bar=lambda:pg.evaluate("document.querySelector('#bar').offsetHeight")
  shot=lambda n:(pg.wait_for_timeout(350),errs.append(f'bar covers the world in {n}')if bar()>230 else 0,pg.screenshot(path=f'shots/{n}.png'));J=pg.evaluate
  pg.goto('http://127.0.0.1:8124/');pg.wait_for_function('window.__h',timeout=60000);pg.wait_for_timeout(1200);shot('01-title')
  pg.click('text=Options');shot('02-options');pg.locator('[data-o=music]').fill('0.2');pg.locator('[data-o=quality]').select_option('low');assert J('__h.opt.light')==False;pg.locator('[data-o=quality]').select_option('high');pg.click('text=Done')
  pg.click('text=Play alone');pg.click('text=New world >> nth=0');shot('03-party');pg.click('button:has-text("Begin")');pg.wait_for_timeout(400);pg.click('#dlg .go');pg.wait_for_timeout(1500);shot('04-village')
  S="__h.net.sim";P=S+".players.get('me')";H=S+".act("+P+")"
  z0=J('__h.opt.zoom');pg.mouse.move(640,300);pg.mouse.wheel(0,-300);pg.wait_for_timeout(200);assert J('__h.opt.zoom')>z0,'zoom';J("__h.setOpt('zoom',1)")
  a=J(f'[{H}.x,{H}.y]');pg.keyboard.down('a');pg.wait_for_timeout(700);pg.keyboard.up('a');b=J(f'[{H}.x,{H}.y]');assert abs(a[0]-b[0])+abs(a[1]-b[1])>.5,'keys';pg.mouse.click(560,430,button='right');pg.wait_for_timeout(900);assert J(f'[{H}.x,{H}.y]')!=b,'right click'
  # give the party experience and gear, then use the windows like a player
  J("()=>{const s=__h.net.sim,p=s.players.get('me');for(const h of p.heroes)for(let i=0;i<60;i++)s.gainXp(h,400);p.silver=2000;for(const k in p.mats)p.mats[k]=30;for(const c of p.classes)p.bag.push(Object.assign({},...[{}]))&&p.bag.pop();p.dirty=true}")
  pg.keyboard.press('k');pg.wait_for_timeout(300);
  for i in range(8):
    o=pg.locator('.ta.open');
    if not o.count():break
    o.first.click();pg.wait_for_timeout(90)
  shot('05-talents');assert J(f'Object.keys({P}.chars.knight.tal).length')>1
  pg.keyboard.press('c');pg.click('[data-at=vi]');pg.wait_for_timeout(200);pg.keyboard.press('b');shot('06-hero')
  for who,act,n in[('Gorm the Smith','gorm','07-smith'),('Hesper the Ragpicker','hesper','08-materials'),('Aldous the Apothecary','aldous','09-potions'),('Marta the Pedlar','marta','10-pedlar'),('Pell','pell','10b-rings')]:
    J(f"()=>{{const s=__h.net.sim,h=s.act(s.players.get('me')),n=s.zone('parish').ents.find(e=>e.act==='{act}');h.x=n.x+.9;h.y=n.y+.7;h.path=[];s.cmd('me',{{t:'use',npc:n.id}})}}");pg.wait_for_selector('#shop.show');pg.wait_for_timeout(300)
    m=J(f'{P}.silver');pg.locator('[data-buy]:not([disabled])').first.click();pg.wait_for_timeout(250);assert J(f'{P}.silver')<m,who;shot(n)
    if act=='gorm':
      pg.locator('#bag .sl').first.click();pg.wait_for_selector('#tip .go');shot('07b-forge');pg.click('#tip [data-do=forge]');pg.wait_for_timeout(250);assert J(f'{P}.bag[0].up')==1,'forge';k=J(f'{P}.bag.length');pg.locator('#bag .sl').first.click(button='right');pg.wait_for_timeout(200);assert J(f'{P}.bag.length')==k-1,'sell'
    pg.keyboard.press('Escape')
  J("()=>{const s=__h.net.sim,p=s.players.get('me'),h=s.act(p);[h.x,h.y]=s.zone('parish').geo.at.stash;h.y+=1;h.path=[];s.cmd('me',{t:'use',use:'stash'})}");pg.wait_for_selector('#stash.show');shot('11-stash');pg.keyboard.press('Escape')
  # fight with every ability of every class, in a crypt
  J("()=>{const s=__h.net.sim,p=s.players.get('me');s.w.q=8;s.w.lit=[1,1,1];s.w.reach=[4,0,0];s.gate(s.zone('parish'));s.w.pages=4;for(const h of p.heroes){const T={knight:'k5',witch:'w15',monk:'m5',necro:'n_5'}[h.cls];h.c.tal[T]=1;s.refit(h);h.hp=h.mhp}s.dirtyAll();const h=s.act(p);s.travel(p,h,{id:'crypt',to:'crypt1'})}");pg.wait_for_timeout(1500);shot('12-crypt')
  J("()=>{const s=__h.net.sim,p=s.players.get('me'),h=s.act(p),z=h.z;for(let i=0;i<7;i++)s.foe(z,['bones','wraith','cult','hound','drowned','bones','ghoul'][i],h.x+1.5+Math.cos(i)*1.4,h.y+Math.sin(i)*1.4,8).tgt=h}");pg.wait_for_timeout(700);pg.mouse.move(700,330)
  for i in range(4):
    for k in'12345':pg.keyboard.press(k);pg.wait_for_timeout(420)
    if i==1:shot('13-fight')
    pg.keyboard.press('Tab')
  shot('14-fight');pg.keyboard.press('m');shot('15-cryptmap');pg.keyboard.press('m');pg.keyboard.press('j');shot('16-journal');pg.keyboard.press('Escape')
  J("()=>{const s=__h.net.sim,p=s.players.get('me');for(const h of p.heroes)h.hp=h.mhp;s.travel(p,s.act(p),{id:'x',to:'priory'})}");pg.wait_for_timeout(1500);shot('16b-priory');pg.keyboard.press('m');shot('16c-priorymap');pg.keyboard.press('m')
  J("()=>{const s=__h.net.sim,p=s.players.get('me'),z=s.zone('priory');s.w.lamps=[1,1,1];s.wake(z);s.dirtyAll();for(const h of p.heroes){h.x=31+h.i*.7;h.y=14;h.path=[]}const b=z.boss;b.tgt=p.heroes[0];b.on=true;b.rites=[[1,'share',99,.3],[1,'candles',99,3.9]]}");pg.wait_for_timeout(1500);shot('17-prioress')
  J("()=>{const s=__h.net.sim,p=s.players.get('me');for(const h of p.heroes){h.hp=h.mhp;h.down=0}s.zone('priory').boss.on=false;s.w.q=11;s.travel(p,s.act(p),{id:'x',to:'fen'})}");pg.wait_for_timeout(1500);shot('18-fen');pg.keyboard.press('m');shot('19-fenmap');pg.keyboard.press('m')
  J("()=>{const s=__h.net.sim,p=s.players.get('me'),z=s.zone('fen');for(const h of p.heroes){h.x=48+h.i*.6;h.y=22.5;h.path=[];h.hp=h.mhp}z.boss.rites=[];z.boss.on=true;z.boss.tgt=p.heroes[0];z.boss.rites=[[1,'spread',99,.2],[1,'raise',99,4]]}");pg.wait_for_timeout(1700);shot('20-mire')
  # the crypt's new furniture: seals, traps, and a portal there and back
  J("()=>{const s=__h.net.sim,p=s.players.get('me');for(const h of p.heroes){h.hp=h.mhp;h.down=0;h.stun=0}s.zone('fen').boss.on=false;s.w.q=13;s.travel(p,s.act(p),{id:'x',to:'crypt6'});const z=s.act(p).z,u=z.geo.uses.find(u=>u.t==='seal');z.ents=z.ents.filter(e=>e.team!==2);for(const h of p.heroes){h.x=u.x-1.2-h.i*.4;h.y=u.y+.9;h.path=[]}z.geo.traps.push({k:'spikes',x:u.x-3.2,y:u.y+1,r:.75,per:1.7,ph:0},{k:'jet',x:u.x-2.4,y:u.y+3,r:.95,per:1.6,ph:0},{k:'vent',x:u.x-4.4,y:u.y+3,r:1.35,per:2.5,ph:0})}");pg.wait_for_timeout(1300);shot('24-traps');shot('24b-traps')
  J("()=>{const s=__h.net.sim,z=s.act(s.players.get('me')).z,u=z.geo.uses.find(u=>u.t==='seal');s.cmd('me',{t:'use',use:u.id})}");pg.wait_for_timeout(1900);assert J("__h.net.sim.act(__h.net.sim.players.get('me')).z.seals")==1,'seal';shot('25-seal')
  J("()=>{const s=__h.net.sim,p=s.players.get('me'),h=s.act(p);h.z.ents=h.z.ents.filter(e=>e.team!==2);h.z.geo.traps=[];for(const q of p.heroes){q.hp=q.mhp;q.stun=0;q.down=0}}");pg.wait_for_timeout(500);pg.keyboard.press('h');pg.wait_for_timeout(1500);shot('26-cast');pg.wait_for_timeout(2300);assert J(f'!!{P}.portal'),'portal';shot('27-portal')
  J("()=>__h.net.sim.cmd('me',{t:'use',portal:'me'})");pg.wait_for_timeout(1500);assert J(f'{H}.z.id')=='parish','to town';shot('28-town-portal');J("()=>__h.net.sim.cmd('me',{t:'use',portal:'me'})");pg.wait_for_timeout(1500);assert J(f'{H}.z.id')=='crypt6','and back';assert not J(f'!!{P}.portal'),'portal closes'
  J("()=>{const s=__h.net.sim,p=s.players.get('me'),h=s.act(p),z=h.z;['rime','ash','spit','bloat','charger','hound','rime'].forEach((k,i)=>{const e=s.foe(z,k,h.x+Math.cos(i)*2.6,h.y+Math.sin(i)*2.6,16);e.tgt=h});for(const q of p.heroes)q.mhp=q.hp=9000}");pg.wait_for_timeout(2600);shot('29-foes');pg.wait_for_timeout(900);shot('30-foes');pg.keyboard.press('m');shot('31-map');pg.keyboard.press('m')
  # red ground, worn gear, the notice board and the wide village
  J("()=>{const s=__h.net.sim,p=s.players.get('me'),h=s.act(p);h.z.ents=h.z.ents.filter(e=>e.team!==2);h.z.marks=[];const b=s.foe(h.z,'warden',h.x+2.4,h.y+1,14);h.z.boss=b;b.tgt=h;b.on=true;b.rites=[[1,'cross',99,.1]];b.sp=0}");pg.wait_for_timeout(1000);shot('32-red')
  J("()=>{const s=__h.net.sim,p=s.players.get('me');const z=s.act(p).z;z.boss=null;z.marks=[];z.ents=z.ents.filter(e=>e.team!==2);for(const h of p.heroes){h.hp=h.mhp;h.down=0}s.D_={...s.D_,wear:60};for(let i=0;i<2;i++)s.wear(p.heroes[0]);s.wear(p.heroes[1]);s.travel(p,s.act(p),{id:'x',to:'parish'});const h=s.act(p);h.x=26;h.y=37;h.path=[]}");pg.wait_for_timeout(1700);assert pg.locator('.wear.bad').count()==1,'broken gear shows';shot('33-village');pg.keyboard.press('c');pg.wait_for_timeout(200);pg.locator('#hero [data-eq=weapon]').hover();shot('34-broken');pg.keyboard.press('Escape')
  J("()=>{const s=__h.net.sim,p=s.players.get('me'),h=s.act(p),n=s.zone('parish').ents.find(e=>e.act==='gorm');h.x=n.x-.9;h.y=n.y+.7;h.path=[];s.cmd('me',{t:'use',npc:n.id})}");pg.wait_for_selector('#shop.show');shot('35-mend');pg.locator('[data-buy]').first.click();pg.wait_for_timeout(300);assert pg.locator('.wear').count()==0,'mended';pg.keyboard.press('Escape')
  J("()=>{const s=__h.net.sim,h=s.act(s.players.get('me'));h.x=22;h.y=31.4;h.path=[];s.cmd('me',{t:'use',use:'board'})}");pg.wait_for_selector('#journal.show');shot('36-road');pg.keyboard.press('Escape');pg.keyboard.press('m');shot('37-map');pg.keyboard.press('m')
  J("()=>{const s=__h.net.sim,p=s.players.get('me'),h=s.act(p),n=s.zone('parish').ents.find(e=>e.act==='carter');h.x=n.x-1;h.y=n.y+1;h.path=[];s.cmd('me',{t:'use',npc:n.id})}");pg.wait_for_selector('#dlg.show');shot('38-carter');pg.click('#dlg .go:last-child')
  fps=J("()=>new Promise(r=>{let n=0,t=performance.now();const f=()=>{if(++n<90)requestAnimationFrame(f);else r(90000/(performance.now()-t))};f()})");print('fps, software rendering',round(fps))
  pg.keyboard.press('Escape');shot('21-pause');lv=J(f'{P}.chars.knight.lv');pg.click('text=Save and quit');pg.wait_for_timeout(500);pg.reload();pg.wait_for_function('window.__h');pg.click('text=Continue');pg.wait_for_timeout(700);assert J(f'{P}.chars.knight.lv')==lv,'save'
  # as many worlds as anybody wants, and files of them
  pg.keyboard.press('Escape');pg.click('text=Save and quit');pg.wait_for_timeout(300)
  for i in range(5):
    pg.click('text=Worlds');pg.click('text=New world');pg.fill('[name=title]',f'World number {i+2}');
    if i%2:pg.check('[value=grim]')
    if i==1:shot('39-new')
    pg.click('#menuS button:has-text("Begin")');pg.wait_for_timeout(300);pg.click('#dlg .go');pg.keyboard.press('Escape');pg.click('text=Save and quit');pg.wait_for_timeout(300)
  pg.click('text=Worlds');assert pg.locator('.slot').count()==6,'endless saves';shot('40-worlds')
  with pg.expect_download() as d:pg.locator('[data-go=export]').first.click()
  f=d.value.path();pg.on('filechooser',lambda c:c.set_files(f));pg.click('text=Load from file');pg.wait_for_timeout(500);assert pg.locator('.slot').count()==7,'load from file'
  pg.click('text=Back');pg.click('text=Continue');pg.wait_for_timeout(500);pg.click('#dlg .go')
  pg.set_viewport_size({'width':390,'height':780});pg.wait_for_timeout(500);shot('22-phone');pg.click('[data-m=hero]');shot('23-phone-hero')
  assert not errs,errs;print('browser test passed')
