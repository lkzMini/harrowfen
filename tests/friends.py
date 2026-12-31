"""Two browsers enter a dedicated server through the real menus."""
import os,shutil,subprocess,tempfile,time
from playwright.sync_api import sync_playwright
os.makedirs('shots',exist_ok=True);d=tempfile.mkdtemp();sv=subprocess.Popen(['node','server/server.mjs','--port','7802','--data',d,'--password','tallow','--name','Our parish','--config','/nonexistent','--console'],stdin=subprocess.PIPE,stdout=subprocess.DEVNULL);time.sleep(1.2);errs=[]
try:
  with sync_playwright() as p:
    br=p.chromium.launch(executable_path=os.environ.get('CHROME'));P=[]
    for n,c in(('Ana','knight'),('Beto','necro')):
      g=br.new_context(viewport={'width':1280,'height':800}).new_page();g.on('pageerror',lambda e:errs.append(str(e)));g.goto('http://127.0.0.1:7802/');g.wait_for_function('window.__h',timeout=60000);g.click('text=Enter Our parish');g.fill('[name=name]',n);g.fill('[name=word]','tallow');g.click('text=Connect');g.wait_for_selector('.classes')
      if c=='necro':assert g.locator('[value=knight]').is_disabled();g.screenshot(path='shots/24-lobby.png')
      g.locator(f'[value={c}]').check();g.click('button:has-text("Enter")');g.wait_for_selector('#pos .po');P.append(g)
    a,b=P;a.wait_for_timeout(800);assert a.locator('#pos .po').count()==2;a.keyboard.press('Enter');a.keyboard.type('hola, vamos al este');a.keyboard.press('Enter');b.wait_for_timeout(500);assert'hola, vamos al este'in b.inner_text('#log');x=b.evaluate('[__h.Rn.me().x,__h.Rn.me().y]');b.keyboard.down('d');b.wait_for_timeout(900);b.keyboard.up('d');b.wait_for_timeout(300);y=b.evaluate('[__h.Rn.me().x,__h.Rn.me().y]');assert abs(x[0]-y[0])+abs(x[1]-y[1])>.8;b.keyboard.press('1');b.wait_for_timeout(700);a.screenshot(path='shots/25-friends.png')
    b.close();a.wait_for_timeout(700);assert a.locator('#pos .po').count()==1;sv.stdin.write(b'stop\n');sv.stdin.flush();a.wait_for_selector('.title',timeout=8000);assert'saved'in a.inner_text('#menuS');assert not errs,errs;print('friends test passed')
finally:
  sv.kill();shutil.rmtree(d,ignore_errors=True)
