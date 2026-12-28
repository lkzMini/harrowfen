'use strict';
{
const $=s=>document.querySelector(s),cv=$('#c'),g=cv.getContext('2d',{alpha:false}),hud=$('#h'),hg=hud.getContext('2d'),lc=document.createElement('canvas'),lg=lc.getContext('2d');
const R=Math.random,H=Math.hypot,WET=c=>c==='0'||c==='6',rnd=(a,b)=>a+R()*(b-a),pick=a=>a[R()*a.length|0],clamp=(v,a,b)=>v<a?a:v>b?b:v;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
/* ---------- data ---------- */
const FR=[4,8,6,5,6],ST=[0,4,12,18,23]; // idle walk attack die toll
const HERO={
 knight:{name:'Aldric',role:'Knight',main:'mi',hp:190,dmg:15,rng:1.35,rate:1.15,ab:[
  {n:'Shield Slam',i:'d1',cd:8,d:'Slam: hurts and stuns everything close by'},{n:'Iron Vigil',i:'d2',cd:16,d:'Take 60% less damage for 6 seconds'},{n:'Chain Haul',i:'d3',cd:12,d:'Drag nearby enemies to you'}]},
 witch:{name:'Corvane',role:'Hedge Sorcerer',main:'wi',hp:105,dmg:17,rng:5.6,rate:1.3,shot:'#ff7a28',ab:[
  {n:'Cinderburst',i:'l1',cd:7,d:'Burning blast around your target'},{n:'Witchbolt',i:'l2',cd:10,d:'One heavy bolt that keeps burning'},{n:'Grave Rime',i:'l3',cd:14,d:'Freeze enemies around you'}]},
 monk:{name:'Osric',role:'Barrow Monk',main:'wi',hp:120,dmg:11,rng:5.2,rate:1.2,shot:'#e0c070',ab:[
  {n:'Blood Chalice',i:'b1',cd:5,d:'Heal the most wounded friend'},{n:'Vigil Candles',i:'b2',cd:15,d:'Heal the whole party over 6 seconds'},{n:'Dread Hush',i:'b3',cd:13,d:'Wound your target and leave it stupefied'}]}};
const FOE={rat:{name:'Grave Rat',lv:1,hp:32,dmg:6,rng:.95,rate:1.2,sp:2.3,xp:10,p:1},ghoul:{name:'Fen Ghoul',lv:2,hp:85,dmg:13,rng:1.1,rate:1.3,sp:2.1,xp:16,p:2},bones:{name:'Barrow Bones',lv:4,hp:205,dmg:25,rng:1.25,rate:1.5,sp:1.9,xp:32,p:4},
 cult:{name:'Grave Cultist',lv:4,hp:145,dmg:26,rng:5,rate:1.9,sp:1.8,xp:36,p:6,shot:'#8ac83a'},boss:{name:'The Black Sexton',lv:6,hp:6600,dmg:66,rng:2.3,rate:1.9,sp:1.35,xp:300,p:80}};
/* ---------- gear: three makes, five grades ---------- */
const UNLOCK=[1,2,4],SLOTS=[['weapon','Weapon'],['armour','Armour'],['hands','Hands'],['feet','Feet'],['neck','Neck'],['ring','Ring']],ATTR={mi:'Might',wi:'Wits',vi:'Vigour',lu:'Luck'};
const GRADE=[['Battered','#8f887a'],['Common','#d8ccb0'],['Fine','#8fae5a'],['Rare','#6f9cc4'],['Relic','#d08a3c']],REQ=[1,2,4];
const WEP={knight:[['Gnarled Club',6],['Militia Sword and Shield',11],['Longsword and Kite Shield',18]],witch:[['Crooked Stick',7],['Bone-Hung Staff',12],['Emberhead Staff',20]],monk:[['Walking Cudgel',5],['Iron-Shod Mace',9],['Flanged Mace and Censer',15]]};
const ARM={knight:[['Ragged Tunic',4],['Boiled Leathers',16],['Plate Harness and Helm',38]],witch:[['Threadbare Smock',2],['Hedge Robe',7],['Night-Dyed Robe',15]],monk:[['Sackcloth',3],['Novice Habit',10],['Barrow Habit',22]]};
const MISC={hands:[['Rag Wraps',1],['Leather Gloves',4],['Iron Gauntlets',9]],feet:[['Foot Wraps',1],['Leather Boots',4],['Iron Sabatons',9]],neck:[['Cord Charm',0],['Bronze Amulet',0],['Warden Amulet',0]],ring:[['Bent Ring',0],['Bronze Ring',0],['Signet of the Fen',0]]};
const JUNK={tail:['Rat Tail',2],teeth:['Ghoul Teeth',4],bonepile:['Old Bones',7]};
function make(slot,cls,t,q){const d=slot==='weapon'?WEP[cls][t]:slot==='armour'?ARM[cls][t]:MISC[slot][t],it={k:'gear',slot,cls:slot==='weapon'||slot==='armour'?cls:'',t,q,n:d[0],st:{}};if(slot==='weapon')it.dmg=Math.round(d[1]*(.9+q*.1));else if(d[1])it.arm=Math.round(d[1]*(.9+q*.1));
 let pts=Math.round((t+1)*(q<1?0:q===1?.5:q*1.2)+(slot==='neck'||slot==='ring'?t+1:0));const main=cls?HERO[cls].main:0;while(pts-->0){const a=main&&R()<.5?main:pick(['mi','wi','vi','lu']);it.st[a]=(it.st[a]||0)+1}
 it.v=Math.round((3+t*9)*(.5+q*.6));return it}
const junk=k=>({k:'junk',i:k,n:JUNK[k][0],v:JUNK[k][1],q:0});
const icon=it=>'art/icon_'+(it.k==='junk'?it.i:it.slot==='weapon'?'w_'+it.cls+it.t:it.slot==='armour'?'a_'+it.cls+it.t:it.slot==='neck'||it.slot==='ring'?it.slot:it.slot+it.t)+'.png';
const iname=it=>it.k==='junk'||it.q===1?it.n:GRADE[it.q][0]+' '+it.n;
const BASE={knight:{mi:8,wi:3,vi:9,lu:4},witch:{mi:3,wi:9,vi:5,lu:5},monk:{mi:5,wi:7,vi:7,lu:4}};
function fresh(){const eq={},at={};for(const k in HERO){eq[k]={weapon:make('weapon',k,0,1),armour:make('armour',k,0,1)};eq[k].weapon.st={};eq[k].armour.st={};at[k]={mi:0,wi:0,vi:0,lu:0,pts:0}}return{v:2,lv:1,xp:0,pearls:0,tonics:2,q:0,kills:0,lit:[0,0,0],won:0,bags:1,bag:[],eq,at}}
const cap=()=>12+8*(S.bags-1);
/* all numbers a hero fights with come from here */
function sheet(k,eq=S.eq[k]){const b=BASE[k],r={};for(const a in ATTR){r[a]=b[a]+S.at[k][a]+(a===HERO[k].main||a==='vi'?S.lv-1:0);for(const x in eq)if(eq[x])r[a]+=eq[x].st[a]||0}
 r.wd=eq.weapon?eq.weapon.dmg:2;r.arm=0;for(const x in eq)if(eq[x])r.arm+=eq[x].arm||0;r.hp=46+S.lv*9+r.vi*7;r.dmg=r.wd*(1+r[HERO[k].main]*.045);r.crit=Math.min(50,3+r.lu*.9);r.red=Math.min(75,r.arm/(r.arm+34+S.lv*11)*100);r.dps=r.dmg/HERO[k].rate*(1+r.crit*.008);return r}
function refit(){for(const h of heroes){const f=h.mhp?h.hp/h.mhp:1,r=sheet(h.k);h.mhp=r.hp;h.hp=h.down?0:Math.max(1,r.hp*f);h.dmg=r.dmg;h.crit=r.crit;h.red=r.red;const e=S.eq[h.k];h.look=h.k+(e.armour?e.armour.t:0)+(e.weapon?e.weapon.t:0);need1(h.look)}}
function need1(k){if(img[k])return;const i=new Image();i.onload=()=>img[k]=i;i.src=`art/${k}.png`}
function stow(it){if(S.bag.length>=cap())return false;S.bag.push(it);return true}
function give(it,quiet){if(stow(it)){if(!quiet)log('Received: '+iname(it));return}drop(L().x,L().y,[it]);log('Your bags are full. '+iname(it)+' lies at your feet','bad')}
function equip(i,k){const it=S.bag[i];if(!it||it.k!=='gear')return;if(it.cls)k=it.cls;if(S.lv<REQ[it.t])return log('Requires level '+REQ[it.t]+': '+it.n,'bad');const old=S.eq[k][it.slot];S.bag.splice(i,1);S.eq[k][it.slot]=it;if(old)S.bag.splice(i,0,old);tone(180,.12,'square',.05,120);log(HERO[k].name+' puts on '+iname(it));refit();save();ui();wins()}
function unequip(k,slot){const it=S.eq[k][slot];if(!it)return;if(!stow(it))return log('Your bags are full','bad');S.eq[k][slot]=null;refit();save();ui();wins()}
function sell(i){const it=S.bag[i];if(!it)return;S.bag.splice(i,1);S.pearls+=it.v;tone(700,.08,'triangle',.06,900);log(`Sold ${iname(it)} for ${it.v} silver`);save();ui();wins()}
/* loot sacks on the ground */
let loots=[];
function drop(x,y,items){if(!items.length)return;const l={x:x+rnd(-.3,.3),y:y+rnd(-.3,.3),items};if(solid(l.x,l.y,.1)){l.x=x;l.y=y}l.p=['sack',l.x,l.y,0];loots.push(l)}
function take(l){while(l.items.length){const it=l.items[0];if(!stow(it)){log('Your bags are full. Sell something or buy a satchel','bad');wins();return}l.items.shift();log('Looted: '+iname(it));num(L(),iname(it),it.k==='junk'?GRADE[0][1]:GRADE[it.q][1])}loots=loots.filter(o=>o!==l);tone(420,.08,'triangle',.06,600);save();wins()}
const rollQ=b=>{const r=R()+b;return r>1.08?4:r>.93?3:r>.7?2:r>.3?1:0};
function spoils(e){const o=[],any=(t,q)=>{const sl=pick(['weapon','armour','hands','feet','neck','ring','armour','weapon']);return make(sl,pick(Object.keys(HERO)),t,q)};
 if(e.big){o.push(make('armour','knight',2,4),any(2,3),any(2,3+(R()<.4)));return o}
 if(e.k==='rat'){if(R()<.35)o.push(junk('tail'));if(R()<.17)o.push(any(0,rollQ(0)))}else if(e.k==='ghoul'){if(R()<.4)o.push(junk('teeth'));if(R()<.28)o.push(any(R()<.55?1:0,rollQ(.02)))}else{if(R()<.35)o.push(junk('bonepile'));if(R()<.45)o.push(any(R()<.3?2:1,rollQ(.08)))}return o}
const TOWN=['Grimwald','Edda','Tam Halfpenny','Radulf','Osgyth','Wulfric','Maud','Hobb','Isolt','Cuthbert'];
const SAY=['anyone up for the watchfires?','selling 3 ghoul teeth, slightly used','brb, plague','LF monk for the heath','the dogs stopped barking again','nice helm','do NOT go past the gate alone','who dug up my grandfather','lag or fog?','one more run then bed','need 1 more for sexton, bring candles','is it always raining here'];
/* ---------- state ---------- */
let W,HH,G,props,beacons,art,img={},block,VW=640,VH=400,scale=2,cam={x:0,y:0},T=0,run=false,pause=true,shake=0,snd=true,hover=null;
let ents=[],heroes=[],folk=[],shots=[],fx=[],txt=[],zones=[],lead=0,boss=null,bossT={},marker=null,zoneName='';
let S;
const need=()=>40+S.lv*70,iso=(x,y)=>[(x-y)*32,(x+y)*16],L=()=>heroes[lead];
const cell=(x,y)=>x<0||y<0||x>=W||y>=HH?1:block[(y|0)*W+(x|0)];
const solid=(x,y,r=.22)=>{if(cell(x-r,y-r)||cell(x+r,y-r)||cell(x-r,y+r)||cell(x+r,y+r))return true;for(const p of near(x,y))if(H(x-p[1],y-p[2])<p[3]+r*.6)return true;return false};
let buckets;const near=(x,y)=>buckets[(y>>2)*16+(x>>2)]||[];
function rebucket(){buckets=[];for(const p of props){if(!p[3])continue;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const k=((p[2]>>2)+j)*16+(p[1]>>2)+i;(buckets[k]=buckets[k]||[]).push(p)}}}
function gate(){const open=S.lit.every(Boolean);for(const y of[18,19])block[y*W+42]=open?0:1;for(const p of props)if(p[0].startsWith('gate'))p[0]=open?'gateO':'gate'}
/* A* on the tile grid, 8 directions */
let nav;function buildNav(){nav=new Uint8Array(W*HH);for(let y=0;y<HH;y++)for(let x=0;x<W;x++)nav[y*W+x]=solid(x+.5,y+.5,.24)?1:0}
function clear(a,b,x,y){const d=H(x-a,y-b),n=Math.ceil(d/.2);for(let i=1;i<=n;i++)if(solid(a+(x-a)*i/n,b+(y-b)*i/n))return false;return true}
function path(a,b,x,y){if(clear(a,b,x,y))return[[x,y]];
 const near1=(px,py)=>{let c=(py|0)*W+(px|0);if(!nav[c])return c;let bd=9e9,bc=-1;for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){const u=(px|0)+i,v=(py|0)+j;if(u<0||v<0||u>=W||v>=HH||nav[v*W+u])continue;const d=H(u+.5-px,v+.5-py);if(d<bd){bd=d;bc=v*W+u}}return bc};
 const s=near1(a,b),e=near1(x,y);if(s<0||e<0)return[];const gs=new Float32Array(W*HH).fill(1e9),fr=new Int32Array(W*HH).fill(-1),done=new Uint8Array(W*HH),open=[s],f=new Float32Array(W*HH);gs[s]=0;const ex=e%W,ey=e/W|0;let best=s,bh=1e9,ok=0;
 while(open.length){let k=0;for(let i=1;i<open.length;i++)if(f[open[i]]<f[open[k]])k=i;const c=open[k];open[k]=open[open.length-1];open.pop();if(done[c])continue;done[c]=1;const cx=c%W,cy=c/W|0,h=H(cx-ex,cy-ey);if(h<bh){bh=h;best=c}if(c===e){ok=1;break}
  for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){if(!i&&!j)continue;const u=cx+i,v=cy+j;if(u<0||v<0||u>=W||v>=HH)continue;const n=v*W+u;if(nav[n]||done[n]||(i&&j&&(nav[cy*W+u]||nav[v*W+cx])))continue;const q=gs[c]+(i&&j?1.414:1);if(q<gs[n]){gs[n]=q;fr[n]=c;f[n]=q+H(u-ex,v-ey);open.push(n)}}}
 const p=[];for(let c=ok?e:best;c>=0&&c!==s;c=fr[c])p.push([c%W+.5,(c/W|0)+.5]);p.reverse();if(ok&&!solid(x,y))p.push([x,y]);
 const o=[];let px=a,py=b;for(let i=0;i<p.length;i++){if(i<p.length-1&&clear(px,py,...p[i+1]))continue;o.push(p[i]);[px,py]=p[i]}return o}
/* ---------- entities ---------- */
function ent(k,x,y,o){const e={k,x,y,dir:1,an:0,at:R()*9,hp:1,mhp:1,cd:0,path:[],stun:0,burn:0,slow:0,flash:0,think:R(),...o};ents.push(e);return e}
function mkHero(k,i){const d=HERO[k];return ent(k,10.6+i*.9,24.6+i*.3,{team:1,d,i,hp:0,mhp:0,cds:[0,0,0],shield:0,hot:0,down:0,sp:3.1})}
function foe(k,x,y,keep){const d=FOE[k];return ent(k,x,y,{team:2,d,hx:x,hy:y,mhp:d.hp,hp:d.hp,sp:d.sp,big:k==='boss',keep})}
function scatter(k,n,x,y,r,tag){for(let i=0,t=0;i<n&&t<200;t++){const a=x+rnd(-r,r),b=y+rnd(-r,r);if(solid(a,b,.35))continue;foe(k,a,b).tag=tag;i++}}
function populate(){ents=[];folk=[];loots=[];heroes=Object.keys(HERO).map(mkHero);refit();
 const npc=(k,x,y,name,talk,dir=1)=>ent(k,x,y,{team:0,name,talk,npc:1,dir});
 npc('folk1',13.4,21.4,'Reeve Halden',odda);npc('folk2',15.2,20.9,'Marta the Pedlar',shop,2);npc('folk3',14.2,25.6,'Gorm the Smith',smith,1);npc('folk2',9.2,21.7,'Widow Aske',()=>talk('Widow Aske','I buried my husband in the autumn. In the winter he knocked. The sexton had sold me a very shallow grave.',[['We are sorry']]),1);
 for(const n of TOWN){let x,y,t=0;do{x=rnd(7,17);y=rnd(16,28)}while(solid(x,y,.3)&&++t<99);folk.push(ent(pick(['folk1','folk2','folk3']),x,y,{team:0,name:n,sim:1,sp:rnd(1.4,2.6),think:rnd(0,6)}))}
 scatter('rat',5,21.5,21.5,2);scatter('rat',5,20.5,25.5,2.4);scatter('rat',4,10,32.4,2);scatter('ghoul',4,28,25,2.4);scatter('ghoul',5,31,26,4);scatter('ghoul',4,32,18,3);
 beacons.forEach(([x,y],i)=>{if(!S.lit[i]){scatter('bones',2+(i>0),x,y+(i===1?-2:2),2.2,'b'+i);if(i)scatter('cult',i,x-1,y+(i===1?-2:2),2.4,'b'+i)}});
 boss=S.won?null:foe('boss',52,16);bossT={}}
/* ---------- effects ---------- */
let AC,master;function audio(){if(AC)return;try{AC=new(window.AudioContext||webkitAudioContext)();master=AC.createGain();master.gain.value=snd?.5:0;master.connect(AC.destination);
 const n=AC.createBufferSource(),b=AC.createBuffer(1,AC.sampleRate*4,AC.sampleRate),d=b.getChannelData(0);let l=0;for(let i=0;i<d.length;i++){l=l*.98+(R()*2-1)*.02;d[i]=l*4}n.buffer=b;n.loop=true;const f=AC.createGain(),o=AC.createOscillator(),og=AC.createGain();f.gain.value=.05;o.frequency.value=.12;og.gain.value=.03;o.connect(og).connect(f.gain);n.connect(f).connect(master);n.start();o.start();setInterval(tune,3400)}catch(e){AC=null}}
function tone(f,d=.12,ty='square',v=.06,to=0,w=0){if(!AC||!snd)return;const t=AC.currentTime+w,o=AC.createOscillator(),q=AC.createGain();o.type=ty;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+d);q.gain.setValueAtTime(v,t);q.gain.exponentialRampToValueAtTime(.0004,t+d);o.connect(q).connect(master);o.start(t);o.stop(t+d)}
let step=0;function tune(){if(pause||document.hidden)return;const far=L()&&L().x>45,sc=far?[73.4,77.8,110,116.5,146.8]:[146.8,164.8,174.6,220,233.1,261.6];step++;tone(sc[step*2%sc.length]/2,2.6,'triangle',.05);for(let i=0;i<3;i++)if(R()<.35)tone(pick(sc),1.6,'triangle',.035,0,i*.65)}
const num=(e,s,c)=>txt.push({x:e.x+rnd(-.15,.15),y:e.y,z:e.big?130:70,s:String(s),c,t:0});
const ring=(x,y,r,c,d=.5)=>fx.push({x,y,r,c,d,t:0});
function spark(x,y,z,c,n=8){for(let i=0;i<n;i++)fx.push({p:1,x,y,z,vx:rnd(-1.6,1.6),vy:rnd(-1.6,1.6),vz:rnd(20,90),c,d:rnd(.3,.7),t:0})}
function bub(e,s){e.say=s;e.sayT=3.6}
function log(s,c='sys',who){const p=document.createElement('p');p.className=c;p.textContent=(who?who+': ':'')+s;const l=$('#log');l.append(p);while(l.children.length>14)l.firstChild.remove()}
const cheer=(i,s)=>{const h=heroes[i];if(h&&!h.down){bub(h,s);log(s,'party',h.d.name)}};
/* ---------- combat ---------- */
const alive=(t)=>ents.filter(e=>e.team===t&&e.hp>0&&!e.down);
function hurt(e,v,src){if(e.hp<=0||e.down)return;const cr=src&&src.crit&&R()*100<src.crit;if(cr)v*=1.8;if(e.red)v*=1-e.red/100;if(e.shield>0)v*=.4;v=Math.max(1,Math.round(v*rnd(.88,1.12)));e.hp-=v;e.flash=.12;e.sleep=0;num(e,cr?v+'!':v,e.team===1?'#e05a40':cr?'#f0b040':'#e8dcc0');spark(e.x,e.y,28,e.team===1?'#a82418':e.k==='boss'?'#d8b45a':'#6a1410',4);tone(e.team===1?150:240,.07,'square',.03,90);
 if(e.team===2&&!e.tgt){e.tgt=src;for(const o of alive(2))if(!o.tgt&&!o.big&&H(o.x-e.x,o.y-e.y)<3)o.tgt=src}
 if(e.team===2&&src&&(src.k==='knight'||R()<.1))e.tgt=src;
 if(e.hp<=0)die(e)}
function heal(e,v){if(e.down)return;v=Math.round(Math.min(v,e.mhp-e.hp));if(v>0){e.hp+=v;num(e,'+'+v,'#8cc070');spark(e.x,e.y,20,'#c8b060',5)}}
function die(e){e.hp=0;e.an=3;e.at=0;e.path=[];
 if(e.team===1){e.down=1;e.dt=0;log(e.d.name+' is down','bad');tone(220,.5,'sawtooth',.05,60);if(heroes.every(h=>h.down))setTimeout(wipe,1600);else if(e===L())setLead(heroes.findIndex(h=>!h.down));return}
 e.dead=0;S.xp+=e.d.xp;drop(e.x,e.y,spoils(e));const p=e.d.p+(R()*3|0);S.pearls+=p;num(e,'+'+p+' silver','#d0d0c8');tone(520,.1,'triangle',.06,780);
 if(S.q===1&&e.k==='rat'||S.q===3&&e.k==='ghoul'){S.kills++;if(S.kills>=(S.q===1?8:10)){S.q++;S.kills=0;log('Return to Reeve Halden for your reward');tell()}}
 if(R()<.09&&!e.big){S.tonics++;log('Found a tonic')}
 levels();
 if(e.big){S.won=1;S.q=7;boss=null;zones=[];for(const o of alive(2))if(o.tag==='add')die(o);banner('The Black Sexton is buried');log('The Black Sexton falls. Bring word to the reeve.');cheer(2,'rest now, old man. somebody has to');[262,330,392,523,659].forEach((f,i)=>tone(f,.8,'triangle',.09,0,i*.18))}
 save();ui()}
function levels(){while(S.xp>=need()){S.xp-=need();S.lv++;for(const k in S.at)S.at[k].pts+=3;refit();for(const h of heroes){if(!h.down)h.hp=h.mhp;ring(h.x,h.y,1.4,'#d8b45a',.9)}banner('Level '+S.lv);log('The party reaches level '+S.lv+'. Each hero has 3 points to spend (C)');UNLOCK.forEach((u,i)=>{if(u===S.lv)log('New abilities: '+heroes.map(h=>h.d.ab[i].n).join(', '))});[196,247,294,392].forEach((f,i)=>tone(f,.35,'triangle',.08,0,i*.1));ui();wins()}}
function wipe(){zones=[];shots=[];heroes.forEach((h,i)=>{h.down=0;h.hp=h.mhp;h.an=0;h.x=10.6+i*.9;h.y=24.6+i*.3;h.path=[];h.tgt=null});for(const e of alive(2)){e.tgt=null;e.x=e.hx;e.y=e.hy;e.hp=e.mhp;if(e.tag==='add')e.hp=0,e.dead=9}bossT={};centre();banner('You wake in Harrowfen');save()}
function shoot(a,b,v,c,o={}){shots.push({x:a.x,y:a.y,z:44,b,v,c,src:a,...o})}
function swing(e,t){e.an=2;e.at=0;e.cd=e.d.rate;face(e,t.x,t.y);e.hit={t,at:.24}}
function strike(e,t){const v=(e.team===1?e.dmg:e.d.dmg);if(e.d.shot)shoot(e,t,v,e.d.shot);else if(t.hp>0&&H(t.x-e.x,t.y-e.y)<e.d.rng+(t.big?1.4:.9)){hurt(t,v,e)}}
const face=(e,x,y)=>{const a=Math.atan2(y-e.y,x-e.x);e.dir=(Math.round(a/(Math.PI/4))+8)%8};
const foesNear=(x,y,r)=>alive(2).filter(e=>H(e.x-x,e.y-y)<r+(e.big?1:0));
function cast(h,i){if(h.down||h.cds[i]>0||h.stun>0||pause)return false;if(S.lv<UNLOCK[i]){if(h===L()&&h.byHand)num(h,'Learned at level '+UNLOCK[i],'#b0a080');return false}let t=h.tgt&&h.tgt.hp>0?h.tgt:null;if(!t)t=foesNear(h.x,h.y,7).sort((a,b)=>H(a.x-h.x,a.y-h.y)-H(b.x-h.x,b.y-h.y))[0];const k=h.d.ab[i].i,p=h.dmg/h.d.dmg;
 if('l1 l2 b3'.includes(k)){if(!t){if(h===L())num(h,'No target','#fff');return false}face(h,t.x,t.y)}
 if(k==='d1'){ring(h.x,h.y,2.6,'#b0a080');shake=6;tone(90,.35,'square',.1,35);for(const e of foesNear(h.x,h.y,2.6)){hurt(e,24*p,h);e.stun=e.big?.4:1.6;e.tgt=h}}
 if(k==='d2'){h.shield=6;tone(300,.4,'triangle',.08,500)}
 if(k==='d3'){ring(h.x,h.y,6,'#8a8680',.6);tone(400,.5,'sine',.1,120);for(const e of foesNear(h.x,h.y,6)){e.tgt=h;if(e.big)continue;for(let n=0;n<40&&H(e.x-h.x,e.y-h.y)>1.1;n++){const nx=e.x+(h.x-e.x)*.08,ny=e.y+(h.y-e.y)*.08;if(solid(nx,ny))break;e.x=nx;e.y=ny}e.slow=2}}
 if(k==='l1'){ring(t.x,t.y,2.3,'#e06a20');spark(t.x,t.y,20,'#d8b45a',24);tone(180,.4,'sawtooth',.07,50);for(const e of foesNear(t.x,t.y,2.3))hurt(e,34*p,h)}
 if(k==='l2')shoot(h,t,44*p,'#9a50e0',{burn:4,big:1}),tone(500,.3,'sawtooth',.06,140);
 if(k==='l3'){ring(h.x,h.y,3.6,'#8fb0c0');tone(1200,.4,'triangle',.07,700);for(const e of foesNear(h.x,h.y,3.6)){hurt(e,10*p,h);if(!e.big)e.stun=2.6,e.ice=2.6;else e.slow=3}}
 if(k==='b1'){const w=heroes.filter(x=>!x.down).sort((a,b)=>a.hp/a.mhp-b.hp/b.mhp)[0];heal(w,w.mhp*.45);ring(w.x,w.y,.9,'#c8a850');tone(523,.4,'sine',.09,784)}
 if(k==='b2'){for(const w of heroes)if(!w.down)w.hot=6;ring(h.x,h.y,4,'#d8b060',.8);[392,494,587].forEach(f=>tone(f,.7,'triangle',.05))}
 if(k==='b3'){hurt(t,16*p,h);if(!t.big&&t.hp>0){t.stun=4.5;t.sleep=1;bub(t,'zzz')}tone(660,.6,'sine',.08,330)}
 h.cds[i]=h.d.ab[i].cd;h.an=2;h.at=0;h.cd=Math.max(h.cd,.5);return true}
function use(i){const h=L();h.byHand=1;cast(h,i);h.byHand=0}
function tonic(){if(pause)return;const h=L();if(S.tonics<1||h.down||h.hp>=h.mhp)return;S.tonics--;heal(h,h.mhp*.5);tone(600,.2,'sine',.08,900);save();ui()}
/* ---------- movement and minds ---------- */
function goTo(e,x,y){e.path=path(e.x,e.y,x,y)}
function walk(e,dt){if(!e.path.length)return false;const[tx,ty]=e.path[0],d=H(tx-e.x,ty-e.y),s=e.sp*(e.slow>0?.45:1)*dt;if(d<=s+.03){e.path.shift();if(!solid(tx,ty,.18)){e.x=tx;e.y=ty}return e.path.length>0}return slide(e,(tx-e.x)/d*s,(ty-e.y)/d*s)}
function slide(e,dx,dy){const x=e.x,y=e.y;face(e,x+dx,y+dy);if(!solid(x+dx,y+dy,.18)){e.x+=dx;e.y+=dy}else if(!solid(x+dx,y,.18))e.x+=dx;else if(!solid(x,y+dy,.18))e.y+=dy;else{e.path=[];return false}return true}
function setAn(e,moving){if(e.an===2||e.an===4){if(e.at*(e.an===4?4:12)<6)return}const n=moving?1:0;if(e.an!==n){e.an=n;e.at=0}}
function engage(e,t,dt){const d=H(t.x-e.x,t.y-e.y),r=e.d.rng+(t.big?.9:0);if(d<=r&&(!e.d.shot||clear(e.x,e.y,t.x,t.y)||d<1.5)){e.path=[];if(e.cd<=0)swing(e,t);else if(e.an!==2)face(e,t.x,t.y);return false}
 e.rep=(e.rep||0)-dt;if(e.rep<=0||!e.path.length){e.rep=.45;goTo(e,t.x,t.y)}return walk(e,dt)}
const keys={};
function hero(h,dt){for(let i=0;i<3;i++)h.cds[i]=Math.max(0,h.cds[i]-dt);h.shield-=dt;if(h.hot>0){h.hot-=dt;h.ht=(h.ht||0)-dt;if(h.ht<=0){h.ht=1;heal(h,h.mhp*.07)}}
 const fight=alive(2).some(e=>e.tgt);
 if(h.down){h.dt+=dt;const healer=heroes.some(x=>!x.down);if(healer&&(h.dt>14||(!fight&&h.dt>3))){h.down=0;h.hp=h.mhp*.4;h.an=0;const l=L();h.x=l.x;h.y=l.y;ring(h.x,h.y,1,'#c8a850');log(h.d.name+' is back up')}return}
 if(!fight)h.hp=Math.min(h.mhp,h.hp+h.mhp*.05*dt);
 if(h.stun>0)return setAn(h,false);
 if(h.tgt&&h.tgt.hp<=0)h.tgt=null;let mv=false;const l=L();
 if(h===l){let kx=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0),ky=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0);
  if(kx||ky){h.tgt=h.goal=null;h.path=[];const wx=kx+ky*1.0,wy=ky-kx,m=H(wx,wy);mv=slide(h,wx/m*h.sp*dt,wy/m*h.sp*dt)}
  else if(h.tgt)mv=engage(h,h.tgt,dt);
  else{mv=walk(h,dt);if(h.goal&&H(h.goal.x-h.x,h.goal.y-h.y)<1.7){const q=h.goal;h.goal=null;h.path=[];mv=false;face(h,q.x,q.y);if(q.talk){face(q,h.x,h.y);q.talk()}else if(q.use)q.use()}
   if(!mv&&!h.path.length&&!h.goal){const a=alive(2).filter(e=>e.tgt&&H(e.x-h.x,e.y-h.y)<h.d.rng+1).sort((a,b)=>H(a.x-h.x,a.y-h.y)-H(b.x-h.x,b.y-h.y))[0];if(a)h.tgt=a}}
 }else{const z=zones.find(z=>H(z.x-h.x,z.y-h.y)<z.r+.3);
  if(z){let a=Math.atan2(h.y-z.y,h.x-z.x)||0;h.tgt=null;for(const o of[0,.7,-.7,1.4,-1.4])if(!solid(h.x+Math.cos(a+o)*.4,h.y+Math.sin(a+o)*.4)){a+=o;break}mv=slide(h,Math.cos(a)*h.sp*dt,Math.sin(a)*h.sp*dt)}
  else{const far=H(l.x-h.x,l.y-h.y);if(far>9){h.tgt=null;if(far>16){h.x=l.x;h.y=l.y}}
   else if(!h.tgt||R()<dt*.6)h.tgt=l.tgt||alive(2).filter(e=>e.tgt&&H(e.x-l.x,e.y-l.y)<8).sort((a,b)=>H(a.x-h.x,a.y-h.y)-H(b.x-h.x,b.y-h.y))[0]||null;
   h.think-=dt;if(h.think<=0){h.think=.5;const low=heroes.some(x=>!x.down&&x.hp<x.mhp*.62);if(h.k==='monk'){if(low)cast(h,0);if(heroes.filter(x=>x.hp<x.mhp*.75).length>1)cast(h,1)}
    if(h.tgt&&H(h.tgt.x-h.x,h.tgt.y-h.y)<6){if(h.k==='knight'){if(foesNear(h.x,h.y,2.4).length)cast(h,0);if(h.hp<h.mhp*.6)cast(h,1);if(alive(2).some(e=>e.tgt&&e.tgt!==h))cast(h,2)}else if(h.k==='witch'){cast(h,R()<.5?0:1);if(foesNear(h.x,h.y,2).length)cast(h,2)}}}
   if(h.tgt)mv=engage(h,h.tgt,dt);else{const a=h.i*2.1+1,gx=l.x+Math.cos(a)*1.1,gy=l.y+Math.sin(a)*1.1;if(H(gx-h.x,gy-h.y)>(h.path.length?.3:1)){h.rep=(h.rep||0)-dt;if(h.rep<=0){h.rep=.3;goTo(h,solid(gx,gy)?l.x:gx,solid(gx,gy)?l.y:gy)}}mv=walk(h,dt)}}}
 h.cd-=dt;setAn(h,mv)}
function enemy(e,dt){if(e.burn>0){e.burn-=dt;e.bt=(e.bt||0)-dt;if(e.bt<=0){e.bt=1;hurt(e,5+S.lv*3,null);if(e.hp<=0)return}}
 if(e.stun>0){setAn(e,false);return}e.cd-=dt;
 if(e.tgt&&(e.tgt.down||e.tgt.hp<=0))e.tgt=null;
 if(!e.tgt){let b=null,bd=e.big?5.5:3.8;for(const h of heroes)if(!h.down){const d=H(h.x-e.x,h.y-e.y);if(d<bd){bd=d;b=h}}if(b&&clear(e.x,e.y,b.x,b.y)){e.tgt=b;if(e.big&&!bossT.on){bossT={on:1,toll:5,ph:1};banner('The Black Sexton');log('Get off the marked ground before the spade falls!','bad');cheer(0,'keep off the marks. he is mine')}}}
 let mv=false;
 if(e.tgt&&H(e.x-e.hx,e.y-e.hy)>(e.big?9:13)){e.tgt=null;e.back=1;goTo(e,e.hx,e.hy)}
 if(e.big&&bossT.on&&e.tgt&&e.hp>0){bossT.toll-=dt;const f=e.hp/e.mhp;if(f<.66&&bossT.ph===1||f<.33&&bossT.ph===2){bossT.ph++;for(let i=0;i<3;i++){const a=i*2.1+R(),n=foe(i?'ghoul':'bones',e.x+Math.cos(a)*2.6,e.y+Math.sin(a)*2.6);n.tag='add';n.tgt=pick(heroes);ring(n.x,n.y,1,'#c8a850')}cheer(1,'more of them, from the ground!')}
  if(bossT.toll<=0){bossT.toll=f<.33?6:8.5;e.an=4;e.at=0;e.cd=2.2;e.path=[];zones.push({x:e.x,y:e.y,r:3.1,t:0,d:1.7,v:85});if(f<.66)for(const h of heroes)if(!h.down&&H(h.x-e.x,h.y-e.y)>2.4)zones.push({x:h.x,y:h.y,r:1.4,t:0,d:1.9,v:60});[98,196.6,277].forEach(q=>tone(q,2.4,'sine',.13))}}
 if(e.tgt){if(e.an!==4||e.at*4>=6)mv=engage(e,e.tgt,dt)}
 else if(e.back){mv=walk(e,dt);e.hp=Math.min(e.mhp,e.hp+e.mhp*.3*dt);if(!mv){e.back=0;if(e.big)bossT={}}}
 else{e.think-=dt;if(e.think<=0){e.think=rnd(2,6);const x=e.hx+rnd(-1.5,1.5),y=e.hy+rnd(-1.5,1.5);if(!solid(x,y,.35)&&clear(e.x,e.y,x,y))e.path=[[x,y]]}const s=e.sp;e.sp*=.45;mv=walk(e,dt);e.sp=s}
 setAn(e,mv)}
function villager(e,dt){if(e.npc)return setAn(e,false);e.think-=dt;if(e.think<=0){e.think=rnd(4,12);if(R()<.35){const s=pick(SAY);bub(e,s);if(H(e.x-L().x,e.y-L().y)<14)log(s,/sell/.test(s)?'trade':'say',e.name)}else{const x=rnd(5,19),y=rnd(15,29);if(!solid(x,y,.3))goTo(e,x,y)}}setAn(e,walk(e,dt))}
function update(dt){T+=dt;shake=Math.max(0,shake-dt*20);
 for(const e of ents){e.at+=dt;e.flash-=dt;e.stun-=dt;e.slow-=dt;e.ice=(e.ice||0)-dt;if(e.sayT>0)e.sayT-=dt;if(e.hit&&e.an===2&&e.at>=e.hit.at){const h=e.hit;e.hit=null;if(e.hp>0)strike(e,h.t)}
  if(e.team===2&&e.hp<=0){e.dead+=dt;continue}if(e.team===1)hero(e,dt);else if(e.team===2)enemy(e,dt);else villager(e,dt)}
 for(let i=0;i<ents.length;i++){const a=ents[i];if(!a.team||a.hp<=0||a.down)continue;for(let j=i+1;j<ents.length;j++){const b=ents[j];if(!b.team||b.hp<=0||b.down)continue;const dx=b.x-a.x,dy=b.y-a.y,d=H(dx,dy)||.01,m=(a.big||b.big?1.1:.5);if(d<m){const p=(m-d)*.5*Math.min(1,dt*10);if(!b.big&&!solid(b.x+dx/d*p,b.y+dy/d*p)){b.x+=dx/d*p;b.y+=dy/d*p}if(!a.big&&!solid(a.x-dx/d*p,a.y-dy/d*p)){a.x-=dx/d*p;a.y-=dy/d*p}}}}
 const back=[];ents=ents.filter(e=>{if(e.team===2&&e.hp<=0&&e.dead>6&&!e.gone){e.gone=1}if(e.gone&&(e.k==='ghoul'||e.k==='rat')&&!e.tag&&e.dead>45){back.push(e);return false}return!(e.gone&&(e.k!=='ghoul'&&e.k!=='rat'||e.tag))});for(const e of back)if(H(e.hx-L().x,e.hy-L().y)>7)foe(e.k,e.hx,e.hy);else{e.dead=30;ents.push(e)}
 shots=shots.filter(s=>{const dx=s.b.x-s.x,dy=s.b.y-s.y,d=H(dx,dy),v=9*dt;if(d<v+.15){hurt(s.b,s.v,s.src);if(s.burn&&s.b.hp>0)s.b.burn=s.burn;spark(s.x,s.y,30,s.c,6);return false}s.x+=dx/d*v;s.y+=dy/d*v;s.z+=(30-s.z)*dt*3;if(R()<.5)fx.push({p:1,x:s.x,y:s.y,z:s.z,vx:0,vy:0,vz:0,c:s.c,d:.25,t:0});return s.b.hp>0&&!s.b.down});
 zones=zones.filter(z=>{z.t+=dt;if(z.t<z.d)return true;ring(z.x,z.y,z.r,'#d8b45a',.5);shake=8;tone(80,.5,'square',.08,30);for(const h of heroes)if(!h.down&&H(h.x-z.x,h.y-z.y)<z.r){hurt(h,z.v,boss);h.stun=.8}return false});
 fx=fx.filter(f=>{f.t+=dt;if(f.p){f.x+=f.vx*dt;f.y+=f.vy*dt;f.vz-=200*dt;f.z=Math.max(0,f.z+f.vz*dt)}return f.t<f.d});txt=txt.filter(t=>(t.t+=dt)<1);
 const l=L(),z=l.x<20?'Harrowfen':l.x>44?'The Burial Yard':'Barrow Heath';if(z!==zoneName){zoneName=z;banner(z);if(z==='The Burial Yard'&&boss)cheer(2,'fresh earth. all of it')}
 const[tx,ty]=iso(l.x,l.y);cam.x+=(tx-cam.x)*Math.min(1,dt*7);cam.y+=(ty-cam.y)*Math.min(1,dt*7)}
/* ---------- story ---------- */
const QUEST=[['Empty graves','Speak with Reeve Halden by the well'],['Vermin first','Kill grave rats at the edge of the village'],['Vermin first','Return to Reeve Halden'],['Teeth in the dark','Slay fen ghouls on the heath to the east'],['Teeth in the dark','Return to Reeve Halden'],['The three watchfires','Slay the guards, then click a cold watchfire to light it'],['The iron gate','Cross the bridge to the east and face the Black Sexton'],['Turned earth','Return to Reeve Halden'],['Harrowfen sleeps','You finished the prototype. The heath is still yours to roam']];
function tell(){const q=QUEST[S.q];$('#quest b').textContent=q[0];$('#quest span').textContent=q[1]+(S.q===1?` (${S.kills}/8)`:S.q===3?` (${S.kills}/10)`:S.q===5?` (${S.lit.filter(Boolean).length}/3)`:'')}
function talk(h,p,opts){pause=true;const d=$('#dlg');d.querySelector('h2').textContent=h;d.querySelector('p').textContent=p;const b=d.querySelector('.pl>div');b.replaceChildren(...opts.map(([t,f,dis])=>{const k=document.createElement('button');k.className='go';k.textContent=t;k.disabled=!!dis;k.onclick=()=>{d.classList.remove('show');pause=false;f&&f();save();ui()};return k}));d.classList.add('show');b.querySelector('button:not(:disabled)')?.focus()}
function reward(xp,ag,items){S.pearls+=ag;S.xp+=xp;log(`Reward: ${ag} silver, ${xp} experience`);items.forEach(it=>give(it));levels()}
function odda(){const n='Reeve Halden';if(S.q===0)talk(n,'You came to fight the dead in that? A club and a torn shirt? Prove you can hold it by the right end. Rats have grown fat on our graves. Kill eight at the edge of the village and I will find you something to wear.',[['Rats it is',()=>{S.q=1;cheer(0,'we have to start somewhere')}],['Not yet']]);
 else if(S.q===1)talk(n,'East side of the village, by the mud road. South of the last house too. Mind your ankles.',[['We go']]);
 else if(S.q===2)talk(n,'Eight tails. Good. These leathers belonged to my brother. He is not using them, and lately I check. Now the real work: ghouls on the heath. Put ten back in the dirt.',[['Take the leathers',()=>{S.q=3;reward(45,15,[make('armour','knight',1,1)])}]]);
 else if(S.q===3)talk(n,'East, along the mud road. You will smell them before you see them.',[['We go']]);
 else if(S.q===4)talk(n,'You are starting to look like trouble. Arm yourselves properly, all three. Our fathers kept watchfires on the heath: north, south and far east. Robed folk put them out. Light them and the old gate will answer.',[['Take the weapons',()=>{S.q=5;reward(70,25,[make('weapon','knight',1,2),make('weapon','witch',1,1),make('weapon','monk',1,1)])}]]);
 else if(S.q===5)talk(n,'Kill whatever guards the fire, then light it. Gorm sells better steel if you have the silver.',[['Three fires, understood']]);
 else if(S.q===6)talk(n,'So it was our own sexton. Forty years he dug for us. Now he digs the other way. Spend your points and your silver before you cross. When he lifts that spade, do not be standing on marked ground.',[['We will bury him']]);
 else if(S.q===7)talk(n,'Then it is over, or as over as such things get. Take this. The dead were not using it.',[['Take 100 silver',()=>{S.q=8;S.pearls+=100}]]);
 else talk(n,'Keep the fires lit.',[['We will']])}
let store=null;
function shop(){openShop('Marta the Pedlar','Do not ask what makes the tonic red.',[['Red Tonic','art/icon_tonic.png',10,'Heals half your health',()=>S.tonics++],...(S.bags<4?[['Satchel','art/icon_bag.png',20+S.bags*20,'Adds 8 slots to your bags',()=>S.bags++]]:[]),...stock('marta',[['hands','',0],['feet','',0],['neck','',0],['ring','',0],['neck','',1],['ring','',1]])])}
function smith(){openShop('Gorm the Smith','Steel is cheaper than a coffin.',stock('gorm',Object.keys(HERO).flatMap(k=>S.lv<4?[['weapon',k,1],['armour',k,1]]:[['weapon',k,2],['armour',k,2]]).concat(S.lv<4?[['hands','',1],['feet','',1]]:[['hands','',2],['feet','',2]])))}
const stocks={};function stock(w,l){const key=w+(S.lv<4?0:1),o=stocks[key]=stocks[key]||l.map(a=>make(...a,1));return o.map(it=>[it.n,icon(it),Math.round(it.v*(it.t===2?4.6:3.2)),it,()=>{stocks[key]=o.filter(x=>x!==it);S.bag.push(it)}])}
function light(i){if(S.lit[i])return;if(S.q<5){log('Reeve Halden will know how to light this','bad');num(L(),'Not yet','#e8dcc0');return}if(alive(2).some(e=>e.tag==='b'+i&&H(e.x-beacons[i][0],e.y-beacons[i][1])<7)){log('Slay the guards around the watchfire first','bad');num(L(),'Guards nearby!','#fff');return}
 S.lit[i]=1;const[x,y]=beacons[i];ring(x,y,3,'#ffb060',1);spark(x,y,60,'#d8b45a',30);[330,440,554].forEach((f,k)=>tone(f,.5,'triangle',.08,0,k*.12));log('A watchfire burns again');S.xp+=30;levels();if(S.lit.every(Boolean)){if(S.q<6)S.q=6;gate();buildNav();banner('The iron gate stands open')}save();ui()}
let vig=null,bt;function banner(s){const z=$('#zone');z.textContent=s;z.style.opacity=1;clearTimeout(bt);bt=setTimeout(()=>z.style.opacity=0,2200)}
/* ---------- saving ---------- */
const KEY='harrowfen2';function save(){try{localStorage.setItem(KEY,JSON.stringify({...S,x:L().x,y:L().y}))}catch(e){}}
function load(){try{const s=JSON.parse(localStorage.getItem(KEY));if(s)return s;
 const o=JSON.parse(localStorage.getItem('harrowfen1'));if(!o)return null; // saves from the first version keep their story and level
 const n=fresh();n.lv=o.lv||1;n.xp=o.xp||0;n.pearls=(o.pearls||0)+50*((o.atk||0)+(o.arm||0));n.tonics=o.tonics||2;n.lit=o.lit||n.lit;n.won=o.won||0;n.q=[0,3,5,6,6,7,8][o.q]||0;n.kills=o.crabs%6||0;n.x=o.x;n.y=o.y;const t=n.lv>=4?2:n.lv>=2?1:0;for(const k in HERO){n.eq[k].weapon=make('weapon',k,t,1);n.eq[k].armour=make('armour',k,t,1);n.at[k].pts=3*(n.lv-1)}return n}catch(e){return null}}
/* ---------- drawing ---------- */
function size(){const w=innerWidth,h=innerHeight,d=Math.min(devicePixelRatio||1,3);scale=Math.max(1,Math.round(h*d/470));if(w*d/scale<400)scale=Math.max(1,Math.floor(w*d/400));VW=Math.ceil(w*d/scale);VH=Math.ceil(h*d/scale);cv.width=VW;cv.height=VH;hud.width=VW*scale;hud.height=VH*scale;lc.width=Math.ceil(VW/4);lc.height=Math.ceil(VH/4);vig=null;g.imageSmoothingEnabled=false}
const glowC={};function glow(c){if(glowC[c])return glowC[c];const k=document.createElement('canvas');k.width=k.height=64;const q=k.getContext('2d'),m=q.createRadialGradient(32,32,2,32,32,32);m.addColorStop(0,c);m.addColorStop(1,'transparent');q.fillStyle=m;q.fillRect(0,0,64,64);return glowC[c]=k}
let taken=[];
/* text sits on a sharp layer above the low-resolution world */
function label(t,x,y,c,sz=15,avoid){hg.font='700 '+sz*.82*scale+"px Almendra,serif";const w=hg.measureText(t).width/scale;if(avoid){for(const r of taken)if(Math.abs(r[0]-x)<(r[2]+w)/2+3&&Math.abs(r[1]-y)<13)return;taken.push([x,y,w])}hg.textAlign='center';hg.lineJoin='round';hg.lineWidth=3*scale;hg.strokeStyle='rgba(8,7,6,.9)';hg.strokeText(t,x*scale,y*scale);hg.fillStyle=c;hg.fillText(t,x*scale,y*scale)}
function oval(x,y,r,c,lw,fill){g.beginPath();g.ellipse(x,y,r*45.25,r*22.6,0,0,7);if(fill){g.fillStyle=fill;g.fill()}if(c){g.strokeStyle=c;g.lineWidth=lw;g.stroke()}}
const fsOf=e=>e.k==='boss'?224:112,ayOf=e=>e.k==='boss'?176:88;
function fire(x,y,w,k){for(let i=0;i<12;i++){const q=(T*1.7+i/12+k)%1,r=Math.max(1,Math.round((1-q)*w*.6));g.fillStyle=q<.25?'#ffe0a0':q<.5?'#ff9a30':q<.8?'#c8480e':'#5a2010';g.globalAlpha=q>.8?.6:1;g.fillRect(Math.round(x-r/2+Math.sin(i*4+T*6+k)*w*.28*(1-q*.4)),Math.round(y-q*w*2.1),r,r)}g.globalAlpha=1}
/* darkness: ambient dusk with warm pools, never fully black */
function dusk(X,Y,list){lg.globalCompositeOperation='source-over';lg.globalAlpha=1;lg.fillStyle=zoneName==='The Burial Yard'?'#a2a2b0':'#b4b4b8';lg.fillRect(0,0,lc.width,lc.height);lg.globalCompositeOperation='lighter';const p=(x,y,r,c,a)=>{lg.globalAlpha=a;lg.drawImage(glow(c),(x-r)/4,(y-r*.72)/4,r/2,r*.36)};
 const l=L();p(X(l.x,l.y),Y(l.x,l.y)-20,250,'#8a8074',.75);for(const[,o,x,y]of list){const f=.06*Math.sin(T*9+x);if(Array.isArray(o)){const k=o[0];if(k==='torch')p(x,y-30,190,'#e08a40',.75+f);else if(k==='beacon'&&S.lit[o[4]])p(x,y-20,300,'#f09040',.9+f);else if(k==='candles')p(x,y-12,110,'#d08840',.6+f);else if(k==='forge')p(x,y-30,150,'#e06a28',.7+f);else if(k.startsWith('house'))p(x+(k==='houseB'?-40:50),y-40,130,'#b06a30',.5)}else if(o.big&&o.hp>0)p(x,y-60,190,'#c86a30',.6+f)}
 for(const q of shots)p(X(q.x,q.y),Y(q.x,q.y)-20,90,q.c,.7);for(const f of fx)if(!f.p)p(X(f.x,f.y),Y(f.x,f.y),f.r*80,f.c,.5*(1-f.t/f.d));
 g.globalCompositeOperation='multiply';g.imageSmoothingEnabled=true;g.drawImage(lc,0,0,lc.width*4,lc.height*4);g.imageSmoothingEnabled=false;g.globalCompositeOperation='source-over';
 if(!vig){vig=g.createRadialGradient(VW/2,VH/2,VH*.35,VW/2,VH/2,Math.max(VW,VH)*.68);vig.addColorStop(0,'rgba(6,6,8,0)');vig.addColorStop(1,'rgba(6,6,8,.5)')}g.fillStyle=vig;g.fillRect(0,0,VW,VH);
 if(!calm){g.fillStyle='#a0a8b0';g.globalAlpha=.16;for(let i=0;i<110;i++){const x=((i*137.5-T*70-cam.x*1.1)%VW+VW)%VW,y=((i*89.3+T*(420+i%5*40)-cam.y*1.1)%VH+VH)%VH;g.fillRect(x|0,y|0,1,7)}g.globalAlpha=1}}
function draw(){const ox=Math.round(VW/2-cam.x+(shake&&!calm?rnd(-shake,shake)/2:0)),oy=Math.round(VH/2-cam.y+(VH>300?14:0)+(shake&&!calm?rnd(-shake,shake)/2:0));
 hg.clearRect(0,0,hud.width,hud.height);taken=[];g.fillStyle='#0c0d09';g.fillRect(0,0,VW,VH);const gx=HH*32;g.drawImage(img.ground,ox-gx,oy);
 const X=(x,y)=>ox+(x-y)*32,Y=(x,y)=>oy+(x+y)*16;
 /* moving light on the water */
 g.fillStyle='#8c9c98';for(let i=0;i<260;i++){const a=(i*7919%1000)/1000,b=(i*6101%997)/997,x=(a*VW*1.5+ox*1+99999*VW)%VW,y=(b*VH*1.5+oy+99999*VH)%VH,sx=x-ox,sy=y-oy,wx=(sx/32+sy/16)/2,wy=(sy/16-sx/32)/2;if(!(wx>0&&wy>0&&wx<W&&wy<HH)||G[wy|0][wx|0]!=='6')continue;const p=Math.sin(T*1.6+i*1.7);if(p>.2){const w=Math.round(p*9);g.globalAlpha=p*.3;g.fillRect((x-w/2)|0,y|0,w,1);if(p>.8)g.fillRect((x-w/4)|0,(y|0)+1,w/2,1)}}g.globalAlpha=1;
 for(const z of zones){const x=X(z.x,z.y),y=Y(z.x,z.y);oval(x,y,z.r,'#a01810',2,'rgba(120,14,8,.42)');oval(x,y,z.r*z.t/z.d,'#d8b070',1,'rgba(160,30,14,.4)')}
 if(marker&&(marker.t-=.016)>0)oval(X(marker.x,marker.y),Y(marker.x,marker.y),.16+marker.t*.5,'#e8dcc0',1);
 const l=L();if(!document.body.classList.contains('t'))for(const h of heroes)if(!h.down)oval(X(h.x,h.y),Y(h.x,h.y),.32,h===l?'#c8a860':'#6a7a6a',1);
 if(l.tgt)oval(X(l.tgt.x,l.tgt.y),Y(l.tgt.x,l.tgt.y),l.tgt.big?.8:.4,'#b03020',2);
 for(const f of fx)if(!f.p){g.globalAlpha=1-f.t/f.d;oval(X(f.x,f.y),Y(f.x,f.y),f.r*Math.sqrt(f.t/f.d),f.c,3)}g.globalAlpha=1;
 const list=[];const vis=(x,y,m)=>x>-m&&x<VW+m&&y>-60&&y<VH+m;
 for(const p of props){const x=X(p[1],p[2]),y=Y(p[1],p[2]);if(vis(x,y,160))list.push([p[1]+p[2],p,x,y])}for(const l of loots){const x=X(l.x,l.y),y=Y(l.x,l.y);if(vis(x,y,60))list.push([l.x+l.y-.3,l.p,x,y])}for(const e of ents){if(e.gone)continue;const x=X(e.x,e.y),y=Y(e.x,e.y);if(vis(x,y,120))list.push([e.x+e.y-(e.hp<=0?.6:0),e,x,y])}
 list.sort((a,b)=>a[0]-b[0]);const lx=X(l.x,l.y),ly=Y(l.x,l.y);
 for(const[,o,x,y]of list){
  if(Array.isArray(o)){const m=art[o[0]],tall=m[1]>125;const hide=tall&&o[1]+o[2]>l.x+l.y&&Math.abs(x-lx)<m[0]*.32&&y-ly<m[3]&&y>ly;if(hide)g.globalAlpha=.5;g.drawImage(img[o[0]],Math.round(x-m[2]),Math.round(y-m[3]));g.globalAlpha=1;
   if(o[0]==='beacon'&&S.lit[o[4]])fire(x,y-16,17,o[1]);else if(o[0]==='torch')fire(x,y-76,7,o[1]);
   continue}
  const e=o,s=fsOf(e),ay=ayOf(e),n=FR[e.an];let f=e.an<2?Math.floor(e.at*(e.an?9*(e.sp/2.6):4))%n:Math.min(n-1,Math.floor(e.at*(e.an===4?4:e.an===3?9:12)));if(e.hp<=0&&!e.team)f=0;
  if(e.team===2&&e.dead>4)g.globalAlpha=clamp(6-e.dead,0,2)/2;
  if(e.flash>0&&!e.big)g.filter='brightness(1.6)';else if(e.ice>0)g.filter='hue-rotate(40deg) brightness(1.5) saturate(.6)';
  g.drawImage(e.team===1?(img[e.look]?img[e.shown=e.look]:img[e.shown]||img[e.k+'00']):img[e.k],(ST[e.an]+f)*s,e.dir*s,s,s,Math.round(x-s/2),Math.round(y-ay),s,s);g.filter='none';g.globalAlpha=1;
  if(e.shield>0){g.globalAlpha=.5+.2*Math.sin(T*8);g.strokeStyle='#d8b45a';g.lineWidth=2;g.beginPath();g.ellipse(x,y-28,20,34,0,0,7);g.stroke();g.globalAlpha=1}
  if(e.burn>0&&R()<.3)spark(e.x,e.y,20,'#ff8a4a',1)}
 dusk(X,Y,list);
 g.globalCompositeOperation='lighter';for(const p of props){const x=X(p[1],p[2]),y=Y(p[1],p[2]);if(!vis(x,y,120))continue;if(p[0]==='torch'){g.globalAlpha=.3;g.drawImage(glow('#d86a20'),x-26,y-108,52,52)}else if(p[0]==='beacon'&&S.lit[p[4]]){g.globalAlpha=.4+.05*Math.sin(T*9);g.drawImage(glow('#d86a20'),x-60,y-86,120,100)}}
 for(const s of shots){const x=X(s.x,s.y),y=Y(s.x,s.y)-s.z,r=s.big?22:14;g.globalAlpha=1;g.drawImage(glow(s.c),x-r,y-r,r*2,r*2)}g.globalAlpha=1;g.globalCompositeOperation='source-over';
 for(const s of shots){g.fillStyle='#fff';g.fillRect((X(s.x,s.y)|0)-2,(Y(s.x,s.y)-s.z|0)-2,4,4)}
 for(const f of fx)if(f.p){g.fillStyle=f.c;g.fillRect(X(f.x,f.y)|0,(Y(f.x,f.y)-f.z)|0,2,2)}
 if(!document.body.classList.contains('t')){
 for(const[,e,x,y]of list){if(Array.isArray(e)||e.hp<=0&&e.team||e.down)continue;const top=y-(e.big?150:e.k==='rat'?34:e.k==='ghoul'?62:78);
  if(e.team===2&&!e.big&&(e.hp<e.mhp||e===hover)){g.fillStyle='#0b0a08';g.fillRect(x-15|0,top|0,30,4);g.fillStyle='#a82418';g.fillRect((x-14)|0,(top|0)+1,28*e.hp/e.mhp,2)}
  if(e.npc||e.sim||e===hover)label(e.name||e.d.name+' '+(e.team===2?e.d.lv:''),Math.round(x),Math.round(top-3),e.npc?'#d8b45a':e.team===2?'#d86a50':'#a8b4b8',14,true);
  if(e.talk===odda&&[0,2,4,7].includes(S.q)){const b=Math.round(top-20+Math.sin(T*4)*2);g.fillStyle='#0b0a08';g.beginPath();g.moveTo(x-7,b);g.lineTo(x,b-9);g.lineTo(x+7,b);g.lineTo(x,b+9);g.fill();g.fillStyle='#d8b45a';g.beginPath();g.moveTo(x-5,b);g.lineTo(x,b-7);g.lineTo(x+5,b);g.lineTo(x,b+7);g.fill()}
  if(e.sayT>0)label(e.say,clamp(x,90,VW-90),Math.round(top-(e.npc||e.sim?18:6)),'#e8dcc0',14,true)}
 for(const l of loots){const b=l.items.reduce((a,b)=>(b.k==='gear'?b.q+1:0)>(a.k==='gear'?a.q+1:0)?b:a);label(iname(b)+(l.items.length>1?' +'+(l.items.length-1):''),Math.round(X(l.x,l.y)),Math.round(Y(l.x,l.y)-26),b.k==='junk'?GRADE[0][1]:GRADE[b.q][1],14,true)}
 for(const t of txt){g.globalAlpha=clamp(2-t.t*2,0,1);label(t.s,Math.round(X(t.x,t.y)),Math.round(Y(t.x,t.y)-t.z-t.t*24),t.c,18)}g.globalAlpha=1}
 beacons.forEach(([x,y],i)=>{if(S.q===5&&!S.lit[i]&&H(x-l.x,y-l.y)<8)label('Cold watchfire',Math.round(X(x,y)),Math.round(Y(x,y)-74),'#e8dcc0')})}
const mc=$('#mini canvas'),mg=mc.getContext('2d');
function dots(q,f,r){const d=(x,y,c,s)=>{const[a,b]=f(x,y);q.fillStyle='#0b0a08';q.fillRect(a-s-1,b-s-1,s*2+2,s*2+2);q.fillStyle=c;q.fillRect(a-s,b-s,s*2,s*2)};for(const e of alive(2))if(r||H(e.x-L().x,e.y-L().y)<14)d(e.x,e.y,e.big?'#e04020':'#a82418',e.big?r+3:r?2:1);beacons.forEach((b,i)=>d(b[0],b[1],S.lit[i]?'#ff9a30':'#6a665e',r?5:3));for(const e of ents)if(e.npc)d(e.x,e.y,'#d8b45a',r?3:2);for(const h of heroes)d(h.x,h.y,h===L()?'#fff':'#8a9a8a',r?4:2)}
function mini(){const[x,y]=iso(L().x,L().y);mg.imageSmoothingEnabled=false;mg.fillStyle='#0c0d09';mg.fillRect(0,0,100,100);mg.filter='brightness(1.5)';mg.drawImage(img.ground,x+HH*32-450,y-450,900,900,0,0,100,100);mg.filter='none';dots(mg,(a,b)=>{const[p,q]=iso(a,b);return[50+(p-x)/9,50+(q-y)/9]},0)}
function bigMap(){const c=$('#map canvas'),q=c.getContext('2d'),sx=500,sy=190,sw=2640,k=c.width/sw;q.filter='brightness(1.35) sepia(.35)';q.drawImage(img.ground,sx,sy,sw,c.height/k,0,0,c.width,c.height);const f=(a,b)=>{const[p,r]=iso(a,b);return[(p+HH*32-sx)*k,(r-sy)*k]};for(const p of[...props].sort((a,b)=>a[1]+a[2]-b[1]-b[2]))if(/house|pine|gate|pillar|dead|gallows|ruin/.test(p[0])){const[a,b]=f(p[1],p[2]),m=art[p[0]];q.drawImage(img[p[0]],a-m[2]*k,b-m[3]*k,m[0]*k,m[1]*k)}q.filter='none';dots(q,f,1);q.font="700 30px Almendra,serif";q.textAlign='center';for(const[n,x,y]of[['Harrowfen',13,12],['Barrow Heath',31,30],['The Burial Yard',52,9]]){const[a,b]=f(x,y);q.lineWidth=7;q.strokeStyle='#0b0a08';q.strokeText(n,a,b);q.fillStyle='#e0cfa0';q.fillText(n,a,b)}}
/* ---------- interface ---------- */
function bars(){heroes.forEach((h,i)=>{const b=$('#pos').children[i];b.querySelector('i i').style.width=h.hp/h.mhp*100+'%';b.classList.toggle('down',!!h.down);b.classList.toggle('on',i===lead)});
 const h=L();[...$('#abs').children].forEach((b,i)=>{if(i<3)b.querySelector('s').style.transform=`scaleY(${h.cds[i]/h.d.ab[i].cd})`});
 const t=boss&&bossT.on?boss:h.tgt&&h.tgt.hp>0?h.tgt:hover&&hover.team===2&&hover.hp>0?hover:null;$('#boss').style.display=t?'block':'none';if(t){$('#boss b').textContent=`${t.d.name}, level ${t.d.lv}`;$('#boss i i').style.width=Math.max(0,t.hp/t.mhp*100)+'%'}
 $('#xp i').style.width=S.xp/need()*100+'%'}
function ui(){tell();$('#pearls').textContent=`Level ${S.lv}  ·  ${S.pearls} silver`;$('#xp').title=`Experience ${S.xp} / ${need()}`;const h=L();$('#abs').innerHTML=h.d.ab.map((a,i)=>{const k=S.lv<UNLOCK[i];return`<button class="ab${k?' lock':''}" title="${a.n}: ${a.d}${k?'. Learned at level '+UNLOCK[i]:''}" aria-label="${a.n}: ${a.d}"><img src="art/icon_${a.i}.png" alt=""><s></s><b>${i+1}</b>${k?`<u>Lv ${UNLOCK[i]}</u>`:''}</button>`}).join('')+`<button class="ab" title="Tonic: heal half your health" aria-label="Tonic, ${S.tonics} left"><img src="art/icon_tonic.png" alt=""><b>4</b><em>${S.tonics}</em></button>`;
 [...$('#abs').children].forEach((b,i)=>b.onclick=()=>{i<3?use(i):tonic();b.blur()});heroes.forEach((h,i)=>{const b=$('#pos').children[i],f=`art/face_${h.k}${S.eq[h.k].armour?S.eq[h.k].armour.t:0}.png`,m=b.querySelector('img');b.querySelector('span').textContent=S.lv;if(m.getAttribute('src')!==f)m.src=f;b.classList.toggle('pts',S.at[h.k].pts>0)});$('[data-m=hero]').classList.toggle('hot',heroes.some(h=>S.at[h.k].pts>0));bars()}
/* ---------- windows: hero sheet, bags, shop ---------- */
let who=0;const isOpen=id=>$(id).classList.contains('show');
function toggle(id,on){const w=$(id),v=on===undefined?!isOpen(id):on;w.classList.toggle('show',v);hideTip();if(!v&&id==='#shop')store=null;if(!v&&id==='#bag'&&store)toggle('#shop',false);if(v&&id==='#hero'){who=lead;if(innerWidth<760){$('#bag').classList.remove('show');toggle('#shop',false)}}if(v&&id==='#bag'&&innerWidth<760)$('#hero').classList.remove('show');wins()}
function cellHtml(it,d){const low=it&&it.k==='gear'&&S.lv<REQ[it.t];return`<button class="sl${it?' q'+(it.k==='junk'?0:it.q):''}${low?' low':''}" ${d} aria-label="${it?iname(it):'Empty slot'}">${it?`<img src="${icon(it)}" alt="">`:''}</button>`}
function wins(){if(isOpen('#hero')){const h=heroes[who],k=h.k,r=sheet(k),A=S.at[k],f=v=>Math.round(v);
  $('#hero .tabs').innerHTML=heroes.map((h,i)=>`<button data-w="${i}" class="${i===who?'on':''}">${h.d.name}${S.at[h.k].pts?` (${S.at[h.k].pts})`:''}</button>`).join('');
  $('#hero h2').textContent=h.d.name;$('#hero .sub').textContent=`Level ${S.lv} ${h.d.role}. ${S.xp} of ${need()} experience`;
  const sl=n=>`<div>${cellHtml(S.eq[k][n],`data-eq="${n}"`)}<small>${SLOTS.find(x=>x[0]===n)[1]}</small></div>`;$('#hero .l').innerHTML=sl('weapon')+sl('hands')+sl('ring');$('#hero .r').innerHTML=sl('armour')+sl('feet')+sl('neck');
  $('#hero .at').innerHTML=`<p>${A.pts?`<b>${A.pts} points to spend</b>`:'No points to spend'}</p>`+Object.entries(ATTR).map(([a,n])=>`<div title="${{mi:'Knights hit harder',wi:'Sorcerers and monks hit harder',vi:'7 health each',lu:'Critical chance'}[a]}"><span>${n}</span><b>${r[a]}</b><button data-at="${a}" ${A.pts?'':'disabled'} aria-label="Raise ${n}">+</button></div>`).join('');
  $('#hero .st').innerHTML=[['Health',`${f(h.hp)} / ${r.hp}`],['Damage per hit',f(r.dmg)],['Damage per second',r.dps.toFixed(1)],['Armour',`${r.arm} (${f(r.red)}% less)`],['Critical chance',f(r.crit)+'%'],['Attack speed',(1/h.d.rate).toFixed(2)+' /s']].map(([a,b])=>`<div><span>${a}</span><b>${b}</b></div>`).join('');doll()}
 if(isOpen('#bag')){let o='',n=0;for(let b=0;b<S.bags;b++){const c=b?8:12;o+=`<h3>${b?'Satchel '+b:'Backpack'}</h3><div class="grid">`;for(let i=0;i<c;i++,n++)o+=cellHtml(S.bag[n],`data-i="${n}"`);o+='</div>'}$('#bag .in').innerHTML=o;$('#bag .sub').textContent=`${S.bag.length} of ${cap()} slots used. ${S.pearls} silver`;$('#bag .hint').textContent=store?'Right-click an item to sell it':'Right-click an item to equip it'}
 if(isOpen('#shop')&&store){$('#shop h2').textContent=store.n;$('#shop .sub').textContent=store.t;$('#shop .in').innerHTML=store.l.map(([n,ic,c,it],i)=>`<div class="row" data-s="${i}"><img src="${ic}" alt=""><span>${n}<small>${typeof it==='string'?it:(it.cls?HERO[it.cls].name:'Anyone')+', level '+REQ[it.t]}</small></span><button class="go" data-buy="${i}" ${S.pearls<c?'disabled':''}>${c} silver</button></div>`).join('')}}
function openShop(n,t,l){store={n,t,l,x:L().x,y:L().y,re:n[0]==='M'?shop:smith};$('#shop').classList.add('show');if(innerWidth<760)$('#hero').classList.remove('show');toggle('#bag',true)}
function doll(){if(!isOpen('#hero'))return;const c=$('#hero canvas'),q=c.getContext('2d'),h=heroes[who],i=img[h.look]||img[h.k+'00'];q.imageSmoothingEnabled=false;q.clearRect(0,0,c.width,c.height);q.drawImage(i,(Math.floor(T*4)%4)*112,112,112,112,0,0,112,112)}
/* item tips: hover shows, click pins with buttons (works by touch) */
let pin=null;function hideTip(){$('#tip').style.display='none';pin=null}
function tip(it,ev,src,p){if(!it){if(!pin)hideTip();return}if(pin&&!p)return;const k=it.cls||heroes[who].k,cur=it.k==='gear'&&src.i!==undefined||src.shop?S.eq[k][it.slot]:null,line=x=>[x.dmg?`${x.dmg} weapon damage`:'',x.arm?`${x.arm} armour`:'',...Object.entries(x.st||{}).map(([a,v])=>`+${v} ${ATTR[a]}`)].filter(Boolean);
 let o=`<b class="q${it.k==='junk'?0:it.q}">${iname(it)}</b>`;if(it.k==='junk')o+='<p>Worthless to you. Marta or Gorm will buy it.</p>';else{o+=`<p class="dim">${SLOTS.find(x=>x[0]===it.slot)[1]}, ${it.cls?HERO[it.cls].name+' only':'anyone'}</p>`+line(it).map(x=>`<p>${x}</p>`).join('')+`<p class="${S.lv<REQ[it.t]?'no':'dim'}">Requires level ${REQ[it.t]}</p>`;
  if(cur!==null||src.i!==undefined||src.shop){const a=sheet(k),b=sheet(k,{...S.eq[k],[it.slot]:it}),d=[['damage',b.dmg-a.dmg],['health',b.hp-a.hp],['armour',b.arm-a.arm],['% critical',b.crit-a.crit]].filter(x=>Math.abs(x[1])>=.5);o+=`<p class="dim">If ${HERO[k].name} ${cur?'swaps '+iname(cur):'wears it'}:</p>`+(d.length?d.map(([n,v])=>`<p class="${v>0?'up':'no'}">${v>0?'+':''}${Math.round(v)} ${n}</p>`).join(''):'<p>No change</p>')}}
 o+=`<p class="dim">Sells for ${it.v} silver</p>`;if(p){pin=src;if(src.i!==undefined)o+=(store?'<button class="go" data-do="sell">Sell</button>':(it.k==='gear'?`<button class="go" data-do="equip">Equip on ${HERO[k].name}</button>`:'')+'<button class="go" data-do="toss">Throw away</button>');else if(src.eq)o+='<button class="go" data-do="off">Take off</button>'}
 const t=$('#tip');t.innerHTML=o;t.style.display='block';t.style.pointerEvents=p?'auto':'none';const w=t.offsetWidth,hh=t.offsetHeight;t.style.left=clamp(ev.clientX+16+w>innerWidth?ev.clientX-w-12:ev.clientX+16,4,innerWidth-w-4)+'px';t.style.top=clamp(ev.clientY-20,4,Math.max(4,innerHeight-hh-4))+'px'}
const spot=t=>{const b=t.closest?.('[data-i],[data-eq],[data-s]');if(!b)return null;if(b.dataset.i!==undefined)return{i:+b.dataset.i,it:S.bag[+b.dataset.i]};if(b.dataset.eq)return{eq:b.dataset.eq,it:S.eq[heroes[who].k][b.dataset.eq]};const x=store&&store.l[+b.dataset.s];return x&&typeof x[3]==='object'?{shop:1,it:x[3]}:null};
for(const id of['#hero','#bag','#shop']){const w=$(id);w.onpointermove=e=>{if(e.pointerType==='touch'||!S)return;const p=spot(e.target);tip(p&&p.it,e,p||{})};w.onpointerleave=()=>{if(!pin)hideTip()};
 w.oncontextmenu=e=>{e.preventDefault();const p=spot(e.target);if(!p||!p.it)return;hideTip();if(p.i!==undefined){if(store)sell(p.i);else if(p.it.k==='gear')equip(p.i,heroes[who].k);else log('Sell this to Marta or Gorm')}else if(p.eq)unequip(heroes[who].k,p.eq)};
 w.onclick=e=>{const d=e.target.dataset;if(d.x!==undefined)return toggle(id,false);if(d.w!==undefined){who=+d.w;hideTip();return wins()}if(d.at){const a=S.at[heroes[who].k];if(a.pts>0){a.pts--;a[d.at]++;tone(330,.08,'triangle',.06,440);refit();save();ui();wins()}return}
  if(d.buy!==undefined){const x=store.l[+d.buy];if(S.pearls<x[2])return;if(typeof x[3]==='object'&&S.bag.length>=cap())return log('Your bags are full','bad');S.pearls-=x[2];x[4]();tone(500,.08,'triangle',.06,350);log('Bought: '+x[0]);save();ui();hideTip();store.re();return}
  const p=spot(e.target);if(p&&p.it){pin=null;tip(p.it,e,p,true)}else hideTip()}}
/* mouse drag: onto the hero sheet equips, onto the shop sells, onto the ground drops, onto the bags takes off */
let drag=null;const ghost=$('#ghost');
for(const id of['#hero','#bag'])$(id).addEventListener('pointerdown',e=>{if(e.pointerType==='touch'||e.button)return;const p=spot(e.target);if(p&&p.it)drag={p,x:e.clientX,y:e.clientY,on:false}});
addEventListener('pointermove',e=>{if(!drag)return;if(!drag.on&&H(e.clientX-drag.x,e.clientY-drag.y)>6){drag.on=true;hideTip();ghost.src=icon(drag.p.it);ghost.style.display='block'}if(drag.on){$('#tip').style.display='none';ghost.style.transform=`translate(${e.clientX-26}px,${e.clientY-26}px)`}});
addEventListener('pointerup',e=>{const d=drag;drag=null;ghost.style.display='none';if(!d||!d.on)return;swallow=performance.now();const t=document.elementFromPoint(e.clientX,e.clientY),in_=q=>t&&t.closest(q),k=heroes[who].k,{p}=d;
 if(p.i!==undefined&&S.bag[p.i]!==p.it)return;
 if(p.i!==undefined){if(in_('#shop')&&store)sell(p.i);else if(in_('#hero')){if(p.it.k==='gear')equip(p.i,k)}else if(t===cv){S.bag.splice(p.i,1);drop(L().x,L().y,[p.it]);log('Dropped '+iname(p.it));save();wins()}else{const o=t&&t.closest('#bag [data-i]');if(o){const j=+o.dataset.i;if(S.bag[j]){[S.bag[p.i],S.bag[j]]=[S.bag[j],S.bag[p.i]];wins()}}}}
 else if(in_('#bag'))unequip(k,p.eq)});
addEventListener('pointercancel',()=>{drag=null;ghost.style.display='none'});let swallow=-1e9;
addEventListener('click',e=>{if(performance.now()-swallow<60){e.stopPropagation();e.preventDefault()}},true);
$('#tip').onclick=e=>{const a=e.target.dataset.do,p=pin;if(!a||!p)return;hideTip();if(a==='sell')sell(p.i);if(a==='equip')equip(p.i,heroes[who].k);if(a==='off')unequip(heroes[who].k,p.eq);if(a==='toss'){log('Threw away '+iname(S.bag[p.i]));S.bag.splice(p.i,1);save();wins()}};
function setLead(i){if(!heroes[i]||heroes[i].down)return;lead=i;L().path=[];L().goal=null;ui()}
function centre(){[cam.x,cam.y]=iso(L().x,L().y)}
const HELP=()=>talk('How to play','You start with rags and a club. Loot sacks, spend silver and level up to change that. Gear you wear shows on your heroes. Press C for the hero sheet and B for your bags. Right-click attacks, loots, talks, and equips items, or drag them; right-click a companion to open their sheet. Click the ground to walk, an enemy to fight, a person to talk, a cold watchfire to light it. WASD or arrows also move you. Keys 1, 2, 3 use abilities and 4 drinks a tonic. Tab, or a portrait, switches hero; the other two fight on their own. L hides the log, M opens the map. Hover an ability to see what it does.',[['Got it']]);
function menu(m){if(m==='hero')toggle('#hero');if(m==='bag')toggle('#bag');if(m==='log')$('#log').hidden=!$('#log').hidden,$('#log').style.display=$('#log').hidden?'none':'';if(m==='map'){const d=$('#map');if(d.classList.toggle('show')){pause=true;bigMap()}else pause=false}if(m==='snd'){snd=!snd;if(master)master.gain.value=snd?.5:0;$('[data-m=snd]').textContent=snd?'Sound':'Muted'}if(m==='help')HELP()}
$('#menu').onclick=e=>{const m=e.target.dataset.m;if(m&&!pause){menu(m);if(m!=='help')e.target.blur()}};$('#mini').onclick=()=>{if(!pause)menu('map')};$('#map .go').onclick=()=>menu('map');
function at(ev){const r=cv.getBoundingClientRect(),px=(ev.clientX-r.left)/r.width*VW-VW/2+cam.x,py=(ev.clientY-r.top)/r.height*VH-VH/2-(VH>300?14:0)+cam.y;return{px,py,x:(px/32+py/16)/2,y:(py/16-px/32)/2}}
function under(p){let b=null,bd=1e9;for(const e of ents){if(e.team===1||e.hp<=0&&e.team||e.sim)continue;const[x,y]=iso(e.x,e.y),h=e.big?66:e.k==='rat'?10:33,w=e.big?48:e.k==='rat'?24:21,dx=(p.px-x)/w,dy=(p.py-(y-h))/(h+8),d=dx*dx+dy*dy;if(d<1.15&&d<bd){bd=d;b=e}}
 if(!b)for(const l of loots){const[x,y]=iso(l.x,l.y);if(Math.abs(p.px-x)<30&&p.py<y+12&&p.py>y-36)b={x:l.x,y:l.y,use:()=>take(l)}}if(!b)beacons.forEach(([x,y],i)=>{const[a,c]=iso(x,y);if(Math.abs(p.px-a)<26&&p.py<c+18&&p.py>c-66)b={x,y,use:()=>light(i),bc:1}});return b}
/* right button: attack, loot, talk, inspect a companion, chat with a villager, or walk */
function mate(p){for(const e of ents){if(e.team===2||e.npc)continue;const[x,y]=iso(e.x,e.y);if(Math.abs(p.px-x)<19&&p.py<y+8&&p.py>y-72)return e}return null}
cv.oncontextmenu=e=>e.preventDefault();
let held=false,last=0;
cv.onpointerdown=ev=>{hideTip();if(pause||!run)return;if(ev.button===2){const p=at(ev),e=under(p),m=e?null:mate(p);if(m&&m.team===1){toggle('#hero',true);who=heroes.indexOf(m);return wins()}if(m){bub(m,pick(SAY));face(m,L().x,L().y);return log(m.say,'say',m.name)}}held=true;act(ev);cv.setPointerCapture?.(ev.pointerId)};cv.onpointerup=cv.onpointercancel=()=>held=false;
cv.onpointermove=ev=>{if(!run||pause)return;const p=at(ev);hover=under(p);cv.style.cursor=hover?'pointer':'crosshair';if(held&&performance.now()-last>180&&!L().tgt&&!L().goal)act(ev,true)};
function act(ev,drag){last=performance.now();const p=at(ev),h=L();if(h.down)return;const e=drag?null:under(p);h.goal=null;if(e){if(e.team===2){h.tgt=e;return}h.tgt=null;h.goal=e;goTo(h,e.x,e.y);return}h.tgt=null;goTo(h,clamp(p.x,.5,W-.5),clamp(p.y,.5,HH-.5));if(!drag)marker={x:p.x,y:p.y,t:.5}}
addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(!run||e.ctrlKey||e.metaKey||e.altKey)return;if($('#map').classList.contains('show')){if(k==='m'||k==='escape')menu('map');return}if(pause){if(k==='escape')$('#dlg .go:last-child')?.click();return}
 if(/^[1-3]$/.test(k))use(k-1);else if(k==='4')tonic();else if(k==='tab'){e.preventDefault();for(let i=1;i<3;i++){const n=(lead+i)%3;if(!heroes[n].down){setLead(n);break}}}else if(k==='c')toggle('#hero');else if(k==='b'||k==='i')toggle('#bag');else if(k==='escape'){for(const w of['#hero','#bag','#shop'])if(isOpen(w))toggle(w,false)}else if(k==='m')menu('map');else if(k==='l')menu('log');else{keys[k]=1;if(k.startsWith('arrow'))e.preventDefault()}});
addEventListener('keyup',e=>delete keys[e.key.toLowerCase()]);addEventListener('blur',()=>{for(const k in keys)delete keys[k];held=false});addEventListener('resize',size);addEventListener('pagehide',()=>run&&save());
/* ---------- boot ---------- */
let prev=0,tick=0;function frame(t){requestAnimationFrame(frame);const dt=Math.min(.05,(t-prev)/1000||0);prev=t;if(!run){if(!calm)T+=dt;for(const e of folk){e.at+=dt;villager(e,dt)}for(const h of heroes)h.at+=dt;draw();return}if(!pause)update(dt);draw();if(++tick%4===0){bars();mini();doll();if(store&&H(L().x-store.x,L().y-store.y)>4)toggle('#shop',false)}if(tick%600===0&&!pause)save()}
function begin(again){audio();const s=!again&&load();S=s?Object.assign(fresh(),s):fresh();gate();buildNav();populate();if(s&&s.x&&!solid(s.x,s.y))heroes.forEach((h,i)=>{h.x=s.x;h.y=s.y});document.body.classList.remove('t');$('#title').remove();run=true;pause=false;centre();ui();log('You arrive in Harrowfen');if(!s)HELP();else save()}
async function boot(){S=fresh();size();document.body.classList.add('t');const m=await(await fetch('map.json')).json();art=await(await fetch('art.json')).json();W=m.W;HH=m.H;G=m.g;props=m.props;beacons=m.beacons;let b=0;for(const p of props)if(p[0]==='beacon')p[4]=b++;
 block=new Uint8Array(W*HH);for(let y=0;y<HH;y++)for(let x=0;x<W;x++)block[y*W+x]=WET(G[y][x])?1:0;rebucket();
 const names=[...new Set(['ground','knight00','witch00','monk00','rat','sack','folk1','folk2','folk3','ghoul','bones','cult','boss','gate','gateO',...props.map(p=>p[0])])];let n=0;const st=$('#start');
 await Promise.all(names.map(k=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>{img[k]=i;st.textContent=`Loading ${++n} of ${names.length}`;ok()};i.onerror=()=>no(Error(k));i.src=`art/${k}.png`})));
 try{await document.fonts.load('700 14px Almendra')}catch(e){}
 $('#pos').innerHTML=Object.entries(HERO).map(([k,d])=>`<button class="po" title="${d.name}, ${d.role}" aria-label="Play as ${d.name}, ${d.role}"><img src="art/face_${k}0.png" alt=""><i><i></i></i><span></span></button>`).join('');[...$('#pos').children].forEach((x,i)=>x.onclick=()=>{setLead(i);x.blur()});
 S=load()||fresh();gate();buildNav();populate();[cam.x,cam.y]=iso(12.6,22.4);const s=load();st.textContent=s?'Continue':'Set out';st.disabled=false;st.onclick=()=>begin(false);if(s){$('#fresh').hidden=false;$('#fresh').onclick=()=>begin(true)}
 if(/^(localhost|127\.)/.test(location.hostname))window.__b={use,equip,make,refit,sheet,take,toggle,levels,cap,shop,smith,get loots(){return loots},get S(){return S},get ents(){return ents},get heroes(){return heroes},get boss(){return boss},update,L,cast,light,path,solid,goTo,talk};requestAnimationFrame(frame)}
boot().catch(e=>{$('#start').textContent='Could not load. Reload the page.';console.error(e)});
}
