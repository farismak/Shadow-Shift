"use strict";
const $ = id => document.getElementById(id);
const canvas = $('game'), ctx = canvas.getContext('2d');
const TAU = 2*Math.PI, ice = '#53f9ff', pink = '#ff426b', mint='#55ffc0';
const clamp=(n,l,h)=>Math.max(l,Math.min(h,n));

const mix=(a,b,f)=>a+(b-a)*f;
const clock=t=>t.toFixed(2).padStart(5,'0');
const number=n=>String(n).padStart(2,'0');
const keys=new Set();
let W,H,U,bg, state='intro', now=0, previous=0, lag=0;
let player,heroes=[],paths=[],pickups=[],particles=[],gems=0,tick=0,resultTitle="";
let noticeEnd=0, best=0, endMessage='', finishTime=0, lastHit=0;
const rate=60, cycle=3*rate, limit=60*rate;
const params=new URL(location.href).searchParams;
const target=Number(params.get('beat'));
const modes=['classic','endless','local'];
let matchup='versus';
const local=()=>mode==='local';
const timed=()=>mode==='classic'||(local()&&matchup==='coop');
const partnerSkin=()=>wallet.skin===1?0:1;
let mode=params.get('mode')==='endless'?'endless':'classic';
const challenge=target>0&&Number.isFinite(target);
const isWin=()=>timed()&&tick===limit;
const bestKey=()=>local()?'nova-'+matchup:mode==='classic'?'nova-best':'nova-endless';
function home(nextMode){
 if(state==='playing'||state==='ending')return;
 $('rank').hidden=true;$('modes').hidden=false;
 state='intro';mode=nextMode;tick=gems=0;paths=[];best=0;
 try{best=Number(localStorage.getItem(bestKey()))||0}catch{}
 for(const key of modes){
  $(key).disabled=false;
  $(key).setAttribute('aria-pressed',String(mode===key))
 }
 $('goal').textContent=mode==='classic'?'SURVIVE 60s':'ENDLESS';
 $('heading').innerHTML=mode==='classic'?'Survive <em>60s</em>':'Go <em>Endless</em>';
 $('description').textContent=mode==='classic'?'Dodge the shadows that copy your moves.':'No time limit. How long can you last?';
 if(challenge&&mode===(params.get('mode')||'classic'))$('description').textContent='Friend challenge • Beat '+clock(target)+' seconds!';
 $('overlay').className='intro';$('overlay').hidden=false;
 $('menu').hidden=$('share').hidden=true;
 $('duo').hidden=!local();$('partners').hidden=!local();
 if(local()){
  const coop=matchup==='coop';
  $('heading').innerHTML=coop?'Team <em>up</em>':'Face <em>off</em>';
  $('description').textContent=coop?'Both players must survive 60 seconds.':'Shared shadows. Last one standing wins.';
  $('partners').innerHTML=window.matchMedia?.('(pointer: coarse)').matches?'<span>P1 · Drag left side</span><i></i><span>P2 · Drag right side</span>':'<span>P1 · WASD + F</span><i></i><span>P2 · Arrows + Enter</span>';
  $('goal').textContent=coop?'CO-OP 60s':'VERSUS';
  $('overlay').className='intro local';
  $('versus').setAttribute('aria-pressed',String(!coop));
  $('coop').setAttribute('aria-pressed',String(coop));
 }
 $('play').querySelector('span').textContent='Play now';hud()
}
for(const key of modes)$(key).onclick=()=>home(key);
$('menu').onclick=()=>home(mode);
for(const id of ['coop','versus'])$(id).onclick=()=>{matchup=id;home('local')};
function ellipse(c,x,y,w,h,color){
 c.beginPath();c.ellipse(x,y,w,h,0,0,TAU);c.fillStyle=color;c.fill();
}
function glow(c,x,y,r,color){
 const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'transparent');
 ellipse(c,x,y,r,r,g);
}
function poly(c,points,color){
 c.beginPath();for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
 c.closePath();c.fillStyle=color;c.fill();
}
function stroke(c,color,w){c.strokeStyle=color;c.lineWidth=w;c.lineCap='round';c.stroke()}
function line(c,x,y,x2,y2,color,w){c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);stroke(c,color,w)}
function ring(c,x,y,r,color,w){c.beginPath();c.arc(x,y,r,0,TAU);stroke(c,color,w)}
function star(c,x,y,r,col){poly(c,[x,y-r,x+r*.23,y-r*.24,x+r,y,x+r*.23,y+r*.24,x,y+r,x-r*.23,y+r*.24,x-r,y,x-r*.23,y-r*.24],col)}
function shade(c,x,y,r,a,b){const g=c.createLinearGradient(x,y,x,y+r);g.addColorStop(0,a);g.addColorStop(1,b);return g}
const skins=[
 ['Nova',0,'#53f9ff','#00cef5','#d8ffff'],
 ['Mochi',15,'#ff9ed5','#f14da4','#fff0fb'],
 ['Volt',35,'#b9ff71','#65d342','#f2ffc8'],
 ['Orbit',60,'#c696ff','#915aff','#eedcff'],
 ['Ember',100,'#ff956a','#fa5523','#ffeddc'],
 ['Sol',180,'#ffdc56','#ff9b00','#fff9bf']
];
let wallet={gems:0,owned:[0],skin:0};
try{
 const saved=JSON.parse(localStorage.getItem('nova-shop'));
 if(saved&&Number.isSafeInteger(saved.gems)&&saved.gems>=0&&Array.isArray(saved.owned)&&saved.owned.includes(saved.skin)&&skins[saved.skin])wallet=saved
}catch{}
function saveWallet(){
 try{localStorage.setItem('nova-shop',JSON.stringify(wallet));return true}catch{return false}
}
function equip(index){
 const cost=skins[index][1];
 if(!wallet.owned.includes(index)){
  if(wallet.gems<cost)return false;
  wallet.gems-=cost;wallet.owned.push(index)
 }
 wallet.skin=index;saveWallet();return true
}
function showCatalog(){
 $('balance').textContent='♦ '+wallet.gems;
 $('catalog').replaceChildren();
 skins.forEach(([name,price],i)=>{
  const card=document.createElement('button'),preview=document.createElement('canvas');
  preview.width=preview.height=160;
  sprite(preview.getContext('2d'),80,90,51,true,0,'',0,i);
  const tag=document.createElement('small');
  tag.textContent=i===wallet.skin?'Equipped':wallet.owned.includes(i)?'Equip':'♦ '+price;
  card.setAttribute('aria-pressed',String(i===wallet.skin));
  card.append(preview,name,tag);
  card.onclick=()=>{
   if(!equip(i)){$('shopInfo').textContent='Collect '+(price-wallet.gems)+' more gems to unlock '+name+'.';return}
   $('shopInfo').textContent=saveWallet()?name+' equipped!':'Storage unavailable. Changes are session only.';
   sound('gem');showCatalog();hud()
  };
  $('catalog').append(card)
 })
}
$('shop').onclick=()=>{if(state==='playing'||state==='ending')return;showCatalog();$('shopInfo').textContent='';$('store').showModal()};
$('back').onclick=()=>$('store').close();
function sprite(c,x,y,size,hero,angle=0,mood='',stamp=0,skin=wallet.skin){
 c.save();c.translate(x,y);c.rotate(angle);c.scale(size/32,size/32);
 if(hero){
  const [, ,ice,base,high]=skins[skin];
  for(const sign of [-1,1]){
   c.save();c.scale(sign,1);
   if(skin===1)ellipse(c,21,-27,13,14,ice);
   else if(skin===2||skin===4)poly(c,[7,-20,30,-40,26,-6],ice);
   else {line(c,14,-18,23,-42,ice,14);line(c,14,-22,23,-42,high,6)}
   if(skin===3)ellipse(c,23,-42,8,8,base);
   ellipse(c,29,10+Math.sin(stamp*9)*4,8,10,ice);
   ellipse(c,12,26,10,8,base);c.restore()
  }
  ellipse(c,0,-1,32,30,shade(c,0,-31,60,high,base));
  if(skin===5)poly(c,[-16,-24,-20,-41,-7,-34,0,-49,7,-34,20,-41,16,-24],'#ffb22b');
  ellipse(c,0,0,25,20,'#090e30');
  for(const sign of [-1,1]){
   const ex=sign*11;
   if(mood==='grin'){
    c.beginPath();c.moveTo(ex-5,-1);c.quadraticCurveTo(ex,-11,ex+5,-1);stroke(c,'white',3.4)
   }else if(stamp%4>3.86&&mood!=='fear')line(c,ex-4,-2,ex+4,-2,'white',3);
   else{
    ellipse(c,ex,-3,mood==='fear'?6:5,mood==='fear'?9:7,'#f9ffff');
    ellipse(c,ex+1,-3,2.2,3.9,'#66eaff');ellipse(c,ex-1,-6,1.8,2,'white')
   }
   ellipse(c,sign*16,7,4,2.3,'#ff8ec1');
  }
  if(mood==='fear') ellipse(c,0,10,4.1,5.2,ice);
  else{c.beginPath();c.moveTo(-5,7);c.quadraticCurveTo(0,mood==='grin'?17:14,5,7);stroke(c,ice,2.6)}
 }else{
  for(const s of [-1,1]){
   poly(c,[s*31,-35,s*27,-3,s*7,-19],'#ff6485');
   poly(c,[s*21,8,s*29,32,s,19],pink)
  }
  ellipse(c,0,0,31,29,shade(c,0,-30,60,'#ff8095','#ff124e'));
  ellipse(c,0,1,27,24,'#ae1241');ellipse(c,0,3,24,21,'#360d2d');
  for(const s of [-1,1]){
   poly(c,[21*s,-10,3*s,0,7*s,7,17*s,5],'#ff482e');
   line(c,17*s,-5,6*s,1,'#fff9dd',4.5);line(c,5*s,13,0,10,pink,2.4)
  }
 }
 c.restore()
}
sprite($('mini').getContext('2d'),45,46,36,false);
function jewel(x,y,r){
 const c=ctx;c.save();c.translate(x,y);c.scale(r/20,r/20);
 glow(c,0,0,55,'#ffb51b42');
 poly(c,[-21,-6,-11,-17,11,-17,21,-6,0,19],'#ff9820');
 poly(c,[-21,-6,-11,-17,11,-17,21,-6],'#ffc239');
 poly(c,[-21,-6,-11,-17,0,-17,-8,-6],'#ffffe3');
 poly(c,[-21,-6,-8,-6,0,19],'#ffcb3d');
 poly(c,[-8,-6,0,-17,8,-6,0,19],'#fff291');
 poly(c,[-8,-6,0,-17,8,-6],'white');
 star(c,12,-14,4+2*Math.sin(5*now),'white');c.restore()
}
function resize(){
 const r=canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);
 W=r.width;H=r.height;U=Math.min(W,H)/600;
 canvas.width=Math.round(W*d);canvas.height=Math.round(H*d);
 ctx.setTransform(d,0,0,d,0,0);
 bg=document.createElement('canvas');bg.width=canvas.width;bg.height=canvas.height;
 const c=bg.getContext('2d');c.scale(d,d);
 c.fillStyle='#0b1430';c.fillRect(0,0,W,H);
 glow(c,W*.45,H*.43,Math.max(W,H)*.71,'#283977');
 glow(c,W*.85,H,380*U,'#6438ac38');
 const grid=Math.max(23,38*U);
 for(let y=H/2-Math.ceil((H+W)/grid)*grid;y<H+W;y+=grid){
  for(const s of [1,-1])line(c,0,y+s*W*.289,W,y-s*W*.289,'#a4caff15',1)
 }
 for(const q of [110,117,250,390])ring(c,W*.5,H*.5,q*U,'#91bbff1a',1.4);
 for(let i=1;i<155;i++){
  const x=(i*0.61803399%1)*W,y=(Math.sin(i*347)*.5+.5)*H;
  if(i%5===0) star(c,x,y,2.8,'#cddeff99');else ellipse(c,x,y,.95,.95,'#bedbff66')
 }
}
new ResizeObserver(resize).observe(canvas);resize();
function trail(arr,hero,kind="Classic"){
 if(arr.length<2)return;
 const c=ctx, rgb=hero?'45,249,255':({Reverse:'67,138,255',Rush:'255,158,57',Phantom:'193,100,255'})[kind]||'255,54,96', n=arr.length-1;
 // Draw continuous tapered ribbons instead of piling up transparent dots.
 for(const [radius,opacity] of [[17,.12],[9,.22],[3,.54]]){
  for(let i=1;i<=n;i++){
   const a=arr[i-1],b=arr[i],f=i/n;
   line(c,a.x,a.y,b.x,b.y,'rgba('+rgb+','+opacity*f+')',Math.max(.5,2*radius*f*U));
  }
 }
 for(let i=2;i<n;i+=5)star(c,arr[i].x+Math.sin(i)*12*U,arr[i].y+Math.cos(i*7)*16*U,3*U,hero?ice:variants[kind].color)
}
function intro(){
 const slim=W<H, x=W/2,y=H*.30;
 const units=Math.min(H/580,W/780),r=Math.min(H*.088,W*.095);
 const arrangements=[
 [.195,.29, .03,.04, .33,-.03, -.21],
 [.79,.24, .98,.55, .70,.51, .18],
 [.15,.74, .04,.42, .29,.59, .2],
 [.845,.77,.64,.96,.95,.98, -.17]
 ];
 for(let i=0;i<arrangements.length;i++){
  let [a,b,d,e,f,g,tilt]=arrangements[i];
  if(slim){a=i%2?.865:.135;b=i<2?.22:.78}
  const tx=W*a+Math.cos(now*1.6+i*2)*10*units,ty=H*b+Math.sin(now*1.65+i*3)*15*units;
  const points=[];
  for(let j=0;j<=38;j++){
   let u=j/38,v=1-u;
   points.push({x:W*(d*v*v+2*f*v*u)+tx*u*u,y:H*(e*v*v+2*g*v*u)+ty*u*u})
  }
  trail(points,false);glow(ctx,tx,ty,112*units,'#ff345a64');
  sprite(ctx,tx,ty,Math.max(16,units*(i===1?33:29)),false,tilt+Math.sin(now+i)*.07)
 }
 for(const [a,b] of [[.115,.50],[.69,.135],[.775,.565],[.35,.865]]){
  jewel(W*(b===.565&&(slim||local()||W<800)?.925:a),H*b+Math.sin(2*now+20*a)*5,Math.max(11,18*units))
 }
 const py=y+Math.sin(now*2.4)*6*U;
 glow(ctx,x,py,r*3.3,'#00eaff65');
 for(let i=0;i<12;i++){
  const a=i*2.4,d=r*(1.5+.75*Math.sin(i+i*.73)**2);
  star(ctx,x+Math.cos(a)*d,py+Math.sin(a)*d*.68,2+Math.cos(now*3+i)*1.7,ice)
 }
 if(local()){
  sprite(ctx,x-r,py,r*.76,true,.14,'',now);
  sprite(ctx,x+r,py,r*.76,true,-.14,'grin',now,partnerSkin())
 }else sprite(ctx,x,py,r,true,.075*Math.sin(now*1.8),now%6>5.4?'grin':'',now)
}
function sound(kind){soundtrack.effect(kind)}
const tiers=[
 [0,'Bronze','#ffb285'],[10,'Silver','#c9d9ef'],[20,'Gold','#ffdc62'],
 [30,'Platinum','#60f3df'],[40,'Diamond','#64bcff'],[50,'Master','#d792ff'],
 [60,'Grandmaster','#ff95ad'],[90,'Legendary','#ff904e'],[120,'Shadow God','#ffe36e']
];
function tierIndex(seconds){return tiers.findLastIndex(row=>seconds>=row[0])}
function updateRank(){
 const t=tick/rate,i=tierIndex(t),next=tiers[i+1];
 $('tier').textContent=tiers[i][1];
 $('rank').style.setProperty('--tier',tiers[i][2]);
 $('promotion').textContent=next&&!isWin()?clock(next[0]-t)+'s to '+next[1]:'Top rank';
}
function hud(){
 if(state!=='intro')updateRank();
 $('shop').disabled=state==='playing'||state==='ending';
 $('gems').textContent=number(state==='intro'?wallet.gems:gems);$('best').textContent=clock(best)+'s';
 $('time').textContent=clock(tick/rate);$('elapsed').style.width=((timed()?tick:tick%limit)/limit*100)+'%';
 $('count').textContent=number(paths.length);
 $('next').textContent=isWin()?'Complete':'Next in '+((cycle-tick%cycle)/rate).toFixed(1)+'s'
}
function notice(msg,seconds=1.2){$('toast').textContent=msg;noticeEnd=now+seconds}
function burst(p,color,count=16){
 const q=screenPoint(p);
 for(let i=0;i<count;i++){
  const a=Math.random()*TAU,speed=(Math.random()*175+45)*U;
  particles.push({...q,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,start:now,color})
 }
}
const screenPoint=p=>({x:p.x*W,y:p.y*H});
const sep=(p,q)=>Math.hypot((p.x-q.x)*W,(p.y-q.y)*H)/U;
function spawn(type){
 let p;
 for(let i=0;i<80;i++){
  p={x:.1+.8*Math.random(),y:.1+.8*Math.random(),type};
  if(heroes.every(h=>sep(h,p)>145) && pickups.every(q=>sep(q,p)>105))break;
 }
 pickups.push(p)
}
const dashTicks=12, cooldown=rate*5;

function resetDash(p){
 p.dx=1;p.dy=0;p.dashUntil=p.readyAt=0;p.dashPending=false;
}
function move(p,vx,vy){
 const length=Math.hypot(vx,vy);
 if(tick>=p.dashUntil&&length>0){p.dx=vx/length;p.dy=vy/length}
 if(p.dashPending&&tick>=p.readyAt){
  p.readyAt=tick+cooldown;p.dashUntil=tick+dashTicks;
  sound('dash');burst(p,ice,9)
 }
 p.dashPending=false;
 const distance=tick<p.dashUntil?15*U:Math.min(485*U/rate,length);
 if(length||tick<p.dashUntil){
  p.x=clamp(p.x+p.dx*distance/W,27*U/W,1-27*U/W);
  p.y=clamp(p.y+p.dy*distance/H,34*U/H,1-27*U/H);
 }
}
function dashRing(p,q){
 const ready=tick>=p.readyAt;
 ctx.beginPath();
 ctx.arc(q.x,q.y,36*U,-Math.PI/2,-Math.PI/2+TAU*(ready?1:1-(p.readyAt-tick)/cooldown));
 stroke(ctx,ready?'#8efaff88':ice,2*U);
 if(tick<p.dashUntil)glow(ctx,q.x,q.y,88*U,'#ffffffaa');
}
function clearControls(){
 keys.clear();
 for(const p of heroes){
  p.pointer=p.touch=p.lastTap=null;p.dashPending=false
 }
}
function createHero(x,id){
 const p={id,x,y:.5,shield:0,protection:0,happy:0,route:[{x,y:.5}],tail:[]};
 resetDash(p);resetRisk(p);if(id===2)p.dx=-1;
 return p
}
function running(){
 state='playing';previous=performance.now();lag=0;$('pause').disabled=false;
 $('overlay').hidden=true;$('toast').textContent='';clearControls();soundtrack.play()
}
function start(){
 $('rank').hidden=false;$('modes').hidden=true;
 soundtrack.reset();for(const key of modes)$(key).disabled=true;
 $('duo').hidden=true;
 paths=[];particles=[];pickups=[];tick=gems=slowUntil=0;lastHit=-1;
 player=createHero(local()?.28:.5,1);heroes=[player];
 if(local())heroes.push(createHero(.72,2));
 for(let i=0;i<4;i++)spawn('gem');
 running();hud()
}
function panel(title,desc,cta){
 $('menu').hidden=false;$('overlay').className='';$('overlay').hidden=false;
 $('heading').textContent=title;$('description').textContent=desc;
 $('play').querySelector('span').textContent=cta;$('share').hidden=state!=='done'||local();
 $('share').textContent='Challenge a friend ↗';$('toast').textContent='';$('pause').disabled=true;clearControls()
}
function pause(){
 if(state!=='playing')return;
 soundtrack.stop();state='paused';$('shop').disabled=false;panel('Paused',clock(tick/rate)+'s survived • '+gems+' gems collected','Resume')
}
function finish(win,hits=[]){
 soundtrack.stop();state='ending';finishTime=now;$('pause').disabled=true;clearControls();notice('',0);
 const elapsed=clock(tick/rate)+'s';
 const calls=heroes.reduce((sum,p)=>sum+p.calls,0);
 if(win){resultTitle=local()?'Team win!':'You survived!';endMessage='60 seconds survived!'}
 else{
  lastHit=hits[0].index;
  const path=paths[lastHit];
  const age=Math.floor(tick/cycle)*3-path.origin;
  resultTitle='Caught! '+elapsed;
  if(local())resultTitle=matchup==='coop'?'Team caught!':hits.length===2?'Draw!':'P'+(3-hits[0].p.id)+' wins!';
  endMessage=(local()?elapsed+' • ':'')+path.kind+' shadow • '+age+'s ago'
 }
 endMessage+=' • '+gems+' gems • '+tiers[tierIndex(tick/rate)][1]+' • '+calls+' close calls • '+(gems+calls)*50+' pts';
 if(challenge&&mode===(params.get('mode')||'classic')&&tick/rate>target)endMessage+=' Challenge beaten!';
 if(tick/rate>best){best=tick/rate;try{localStorage.setItem(bestKey(),String(best))}catch{}}
 for(const p of (win?heroes:hits.map(hit=>hit.p)))burst(p,win?goldColor:ice,62);
 sound(win?'shield':'hit');hud()
}
const goldColor='#ffd34a';
let slowUntil=0;
function resetRisk(p){
 p.calls=0;p.lastCall=-rate;p.close=new Set()
}
function checkRisk(p,index,d){
 if(d<=37){p.close.delete(index);return}
 if(d<=57)p.close.add(index);
 if(d<72||!p.close.delete(index)||tick-p.lastCall<rate*.65)return;
 p.calls++;p.lastCall=tick;
 slowUntil=now+.19;
 burst(p,'#fff7ac',8);sound('near');
 notice('Close call!  +50 pts',.76)
}
// Bake movement changes once, keeping rendering and hit tests on the same samples.
const variants={
 Classic:{color:pink,filter:'none'},
 Reverse:{color:'#659aff',filter:'hue-rotate(230deg)'},
 Rush:{color:'#ffa039',filter:'hue-rotate(47deg)'},
 Phantom:{color:'#d98aff',filter:'hue-rotate(290deg)'}
};
function variantAt(seconds){
 if(seconds>=45&&seconds%15===0)return 'Phantom';
 if(seconds>=30&&seconds%12===6)return 'Rush';
 if(seconds>=15&&seconds%9===6)return 'Reverse';
 return 'Classic'
}
function shadowPath(source,kind){
 let path=source.slice();
 if(kind==='Reverse')path.reverse();
 if(kind==='Rush'){
  path=source.map((_,i)=>{
   // 1.5x through the first half of the cycle, then coast without teleporting.
   const f=i<=cycle/2?i*1.5:cycle*.5+i*.5;
   const a=source[Math.floor(f)],b=source[Math.ceil(f)];
   return {x:mix(a.x,b.x,f%1),y:mix(a.y,b.y,f%1)}
  })
 }
 path.kind=kind;return path
}
function advance(p){
 const arrows=!local()||p.id===2,letters=p.id===1;
 const held=(arrow,letter)=>Number((arrows&&keys.has('Arrow'+arrow))||(letters&&keys.has('Key'+letter)));
 const dx=held('Right','D')-held('Left','A'),dy=held('Down','S')-held('Up','W');
 let vx=dx*W,vy=dy*W;
 if(!dx&&!dy&&p.pointer){vx=(p.pointer.x-p.x)*W;vy=(p.pointer.y-p.y)*H}
 move(p,vx,vy);
 const sample={x:p.x,y:p.y};
 p.route.push(sample);p.tail.push(sample);if(p.tail.length>28)p.tail.shift()
}
function checkHits(p,phase){
 if(phase<30||tick<p.protection||tick<=p.dashUntil){p.close.clear();return null}
 for(let i=0;i<paths.length;i++){
  const d=sep(paths[i][phase],p);
  checkRisk(p,i,d);
  if(d>37)continue;
  if(p.shield){
   p.shield=0;p.protection=tick+rate;burst(p,mint);sound('shield');notice('Shield broken!',.8);return null
  }
  return {p,index:i}
 }
 return null
}
function step(){
 heroes.forEach(advance);tick++;
 if(isWin()){finish(true);return}
 if(tierIndex(tick/rate)!==tierIndex((tick-1)/rate))notice('Rank up • '+tiers[tierIndex(tick/rate)][1]);
 const phase=tick%cycle;
 if(!phase){
  const kind=variantAt(tick/rate);
  sound('spawn');
  for(const p of heroes){
   const path=shadowPath(p.route,kind);path.origin=tick/rate-3;
   paths.push(path);p.route=[{x:p.x,y:p.y}]
  }
  if(paths.length>32)paths.splice(0,heroes.length);
  if(tick%(15*rate)===0){
   pickups=pickups.filter(p=>p.type!=='shield');spawn('shield');notice('Shield available!')
  }else if(paths.length===1)notice('Your first shadow!',1);
  if(kind!=='Classic')notice(kind+' shadow'+(tick%(15*rate)===0?' + shield!':'!'))
 }
 for(let i=pickups.length-1;i>=0;i--){
  const q=pickups[i];
  const collector=heroes.reduce((a,b)=>sep(q,a)<=sep(q,b)?a:b);
  if(sep(q,collector)>36)continue;
  pickups.splice(i,1);collector.happy=tick+26;sound(q.type);
  if(q.type==='gem'){gems++;wallet.gems++;saveWallet();spawn('gem');burst(q,goldColor)}
  else{collector.shield=1;notice('Shield active');burst(q,mint)}
 }
 // Resolve both players on the same tick so simultaneous hits are a draw.
 const hits=heroes.map(p=>checkHits(p,phase)).filter(Boolean);
 if(hits.length){finish(false,hits);return}
 hud()
}
function drawHero(p,phase){
 const q=screenPoint(p),skin=p.id===1?wallet.skin:partnerSkin();
 const near=paths.some(path=>sep(path[phase],p)<125);
 trail(p.tail.map(screenPoint),true);glow(ctx,q.x,q.y,85*U,skins[skin][2]+'77');
 const tilt=clamp((p.x-(p.tail[0]?.x??p.x))*1.8,-.2,.2);
 sprite(ctx,q.x,q.y,25*U,true,tilt,tick<p.happy?'grin':near?'fear':'',tick/rate,skin);
 if(now<slowUntil)ring(ctx,q.x,q.y,(50+(slowUntil-now)*190)*U,"#ffedac88",2);
 dashRing(p,q);
 if(p.shield||p.protection>tick){
  ellipse(ctx,q.x,q.y,42*U,42*U,'#4bffbb26');ring(ctx,q.x,q.y,42*U,mint,2.4)
 }
 if(local()){
  ctx.fillStyle=skins[skin][2];ctx.textAlign='center';ctx.font='bold '+Math.max(12,15*U)+'px sans-serif';
  ctx.fillText('P'+p.id,q.x,q.y<60*U?q.y+46*U:q.y-44*U)
 }
}
function draw(){
 ctx.drawImage(bg,0,0,W,H);
 if(state==='intro'){intro();return}
 const phase=tick%cycle;
 for(const p of pickups){
  const {x,y}=screenPoint(p);
  if(p.type==='gem')jewel(x,y,(16+Math.sin(now*4+x))*U);
  else{
   ctx.save();ctx.translate(x,y);ctx.scale(U,U);glow(ctx,0,0,55,'#55ffc089');ring(ctx,0,0,26,mint,2);
   poly(ctx,[-14,-10,0,-16,14,-10,12,7,0,18,-12,7],mint);ctx.restore()
  }
 }

 for(let i=0;i<paths.length;i++){
  const path=paths[i],q=screenPoint(path[phase]);

  const {kind}=path,{color,filter}=variants[kind];
  ctx.save();
  if(phase<30)ctx.globalAlpha=.4;
  trail(path.slice(Math.max(0,phase-28),phase+1).map(screenPoint),false,kind);
  glow(ctx,q.x,q.y,66*U,color+'55');
  ctx.save();
  if(kind==='Phantom')ctx.globalAlpha*=.66+.34*Math.cos(phase*.085);
  ctx.filter=filter;
  sprite(ctx,q.x,q.y,21*U,false,.12*Math.sin(3*now+i));ctx.restore();
  if(kind!=='Classic'){
   ctx.fillStyle=color;ctx.textAlign='center';ctx.font='bold '+Math.max(12,17*U)+'px sans-serif';
   ctx.fillText(({Reverse:'↶',Rush:'»',Phantom:'◌'})[kind],q.x,q.y-26*U);
   if(kind==='Phantom')ring(ctx,q.x,q.y,23*U,color,1.6)
  }
  ctx.restore();
  if(state==='ending'&&i===lastHit)ring(ctx,q.x,q.y,35*U,pink,2)
 }
 if(phase>132&&!isWin()){
  for(const path of [...paths,...heroes.map(p=>p.route)]){
   const kind=path.kind||variantAt((tick-phase+cycle)/rate);
   const q=screenPoint(!path.kind&&kind==='Reverse'?path.at(-1):path[0]);
   ring(ctx,q.x,q.y,(19+(180-phase)*.42)*U,variants[kind].color,2);
   ellipse(ctx,q.x,q.y,4*U,4*U,pink)
  }
 }
 if(state==='playing'||state==='paused')heroes.forEach(p=>drawHero(p,phase));
 particles=particles.filter(p=>now-p.start<.58);
 for(const p of particles){
  const t=now-p.start;star(ctx,p.x+p.vx*t,p.y+p.vy*t,5*U*(1-t/.58),p.color)
 }
}
function frame(ms){
 now=ms/1000;
 if(state==='playing'){
  lag+=clamp(ms-previous,0,100)*(now<slowUntil?.48:1);
  while(lag>=1000/rate&&state==='playing'){lag-=1000/rate;step()}
 }
 previous=ms;
 if(state==='ending'&&now-finishTime>.58){
  state='done';$('shop').disabled=false;panel(resultTitle,endMessage,'Play again')
 }
 if(now>=noticeEnd&&$('toast').textContent)$('toast').textContent='';
 draw();requestAnimationFrame(frame)
}
$('play').onclick=()=>{if(state==='paused')running();else start();$('play').blur()};
$('pause').onclick=pause;
$('help').onclick=()=>{pause();$('rules').showModal()};
$('close').onclick=()=>$('rules').close();
$('share').onclick=async()=>{
 const url=new URL(location.href);url.searchParams.set('mode',mode);url.searchParams.set('beat',clock(tick/rate));
 const text='I survived '+clock(tick/rate)+'s in Shadow Shift. Can you beat me?';
 try{
  if(navigator.share)await navigator.share({title:'Shadow Shift',text,url:url.href});
  else {await navigator.clipboard.writeText(text+' '+url.href);$('share').textContent='Challenge copied!'}
 }catch(e){if(e.name!=='AbortError')window.prompt('Copy challenge',url.href)}
};
addEventListener('keydown',e=>{
 if($('rules').open||$('store').open||e.ctrlKey||e.metaKey||e.altKey)return;
 if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyW','KeyA','KeyS','KeyD'].includes(e.code)){
  e.preventDefault();if(state==='intro')start();keys.add(e.code);if(player)player.pointer=null
 }
 if(e.repeat){if(e.code==='Space'||(local()&&e.code==='Enter'))e.preventDefault();return}
 if(state==='playing'){
  if((!local()&&e.code.startsWith('Shift'))||(local()&&e.code==='KeyF'))player.dashPending=true;
  if(local()&&(e.code==='Slash'||e.code==='Enter'||e.code==='NumpadEnter')){e.preventDefault();heroes[1].dashPending=true}
 }
 if(e.code==='KeyN')$('music').click();
 if(e.code==='KeyM')$('audio').click();
 if(e.code==='Escape'||e.code==='Space'){
  e.preventDefault();
  if(state==='playing')pause();else if(state==='paused'||(e.code==='Space'&&(state==='intro'||state==='done')))$('play').click()
 }
});
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
function point(e){
 const r=canvas.getBoundingClientRect();return {x:clamp((e.clientX-r.left)/W,0,1),y:clamp((e.clientY-r.top)/H,0,1)}
}
canvas.addEventListener('pointerdown',e=>{
 if(state!=='playing')return;
 const q=point(e),p=heroes[local()&&q.x>=.5?1:0];
 if(e.pointerType==='mouse'){if(!local())player.pointer=q;return}
 if(p.touch)return;
 canvas.setPointerCapture(e.pointerId);
 p.touch={...q,id:e.pointerId};p.pointer={x:p.x,y:p.y};
 if(p.lastTap&&e.timeStamp-p.lastTap.at<310&&sep(q,p.lastTap)<95){
  p.dashPending=true;p.lastTap=null
 }else p.lastTap={...q,at:e.timeStamp}
});
canvas.addEventListener('pointermove',e=>{
 if(state!=='playing')return;
 const q=point(e);
 if(e.pointerType==='mouse'){if(!local())player.pointer=q;return}
 const p=heroes.find(h=>h.touch?.id===e.pointerId);
 if(!p)return;
 p.pointer??={x:p.x,y:p.y};
 for(const k of ['x','y'])p.pointer[k]=clamp(p.pointer[k]+(q[k]-p.touch[k])*1.35,0,1);
 p.touch={...q,id:e.pointerId}
});
for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>{
 const p=heroes.find(h=>h.touch?.id===e.pointerId);
 if(p){p.touch=null;p.pointer=null}
});
home(mode);requestAnimationFrame(frame);
