const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const ctx=new Proxy({},{get(){return ()=>ctx}});
const elements={}, listeners={};
const get=id=>elements[id]??={classList:{toggle(){}},setAttribute(){},style:{setProperty(){}},getContext:()=>ctx,getBoundingClientRect:()=>({width:960,height:600}),querySelector:()=>get('label'),addEventListener:(id,fn)=>listeners[id]=fn};
const env={document:{getElementById:get,createElement:get,addEventListener(){}},window:{},devicePixelRatio:1,URL,location:{href:'http://localhost/'},ResizeObserver:class{observe(){}},performance,localStorage:{map:new Map(),setItem(k,v){this.map.set(k,v)},getItem(k){return this.map.get(k)??null}},clearInterval,requestAnimationFrame(){},addEventListener:(id,fn)=>listeners[id]=fn,assert,console};
vm.runInNewContext(fs.readFileSync('game.js','utf8')+fs.readFileSync('audio.js','utf8')+`
function steps(n){for(let i=0;i<n&&state==='playing';i++)step()}
draw();start();steps(210);assert.equal(state,'ending');assert.equal(tick,210);draw();
start();keys.add('KeyD');steps(45);const x=player.x;keys.clear();steps(135);assert.equal(paths[0][45].x,x);assert.equal(paths.length,1);pause();steps(60);assert.equal(tick,180);running();player.shield=1;steps(55);assert.equal(player.shield,0);assert.equal(state,'playing');draw();
start();assert.equal(paths.length,0);for(let i=1;i<=20;i++){steps(179);player.shield=1;player.protection=tick+190;steps(1);if(i===5)assert(pickups.some(p=>p.type==='shield'))}assert.equal(tick,3600);assert.equal(state,'ending');console.log('PASS replay, collision, shield, reset, pause, pickup spawn, 60s win');
start();steps(209);player.dashPending=true;steps(1);
assert.equal(state,'playing');assert.equal(player.readyAt,509);
player.dashPending=true;steps(2);assert.equal(player.readyAt,509);
start();assert.equal(player.readyAt,0);console.log('PASS dash protection and cooldown');
checkRisk(player,0,48);checkRisk(player,0,56);assert.equal(player.calls,0);
checkRisk(player,0,80);checkRisk(player,0,90);assert.equal(player.calls,1);assert.ok(slowUntil>now);
console.log('PASS close-call exit and deduplication');
pause();home('endless');start();player.protection=10000;steps(6100);assert.equal(state,'playing');assert.equal(paths.length,32);assert.equal(bestKey(),'nova-endless');pause();home('classic');
console.log('PASS endless survival, path cap, separate best');
assert.deepEqual([0,9.99,10,25,60,90,120,130].map(tierIndex),[0,0,1,2,6,7,8,8]);console.log('PASS rank thresholds');
wallet.gems=14;assert.equal(equip(1),false);wallet.gems++;assert.equal(equip(1),true);assert.equal(wallet.gems,0);equip(0);equip(1);assert.equal(wallet.gems,0);assert.equal(wallet.skin,1);console.log('PASS shop balance and re-equip');
const path=Array.from({length:181},(_,i)=>({x:i,y:0}));
assert.equal(shadowPath(path,'Rush')[90].x,135);assert.equal(shadowPath(path,'Reverse')[1].x,179);
assert.deepEqual([3,15,30,45].map(variantAt),['Classic','Reverse','Rush','Phantom']);
console.log('PASS shadow variants and replay timing');
home('local');start();keys.add('KeyD');keys.add('ArrowUp');steps(10);
assert(player.x>.28);assert.equal(player.y,.5);assert(heroes[1].y<.5);assert.equal(heroes[1].x,.72);draw();
start();steps(210);assert.equal(resultTitle,'Draw!');assert.equal(paths.length,2);
start();player.shield=1;steps(210);assert.equal(resultTitle,'P1 wins!');
start();heroes[1].shield=1;steps(210);assert.equal(resultTitle,'P2 wins!');
matchup='coop';start();steps(210);assert.equal(resultTitle,'Team caught!');
start();heroes.forEach(p=>p.protection=5000);steps(3600);assert.equal(resultTitle,'Team win!');
console.log('PASS independent controls, simultaneous hits, both winners and co-op victory');
assert.equal(JSON.parse(localStorage.getItem('nova-shop')).skin,1);
start();heroes[1].dashPending=true;steps(3);assert.equal(player.readyAt,0);assert.equal(heroes[1].readyAt,300);
pause();home('classic');start();assert.equal(heroes.length,1);draw();console.log('PASS wallet save, independent dash timers and switching to solo');
`,env)
