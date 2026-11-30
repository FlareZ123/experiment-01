'use strict';
// Paper-only constructive opening policies for the frozen Hood counts.
// One ordinary draw, no mulligan bonuses, no opponent actions beyond named flags.
// Policy sees its own hand and board; deck contents become known after a search.
// Each target gets its own policy/starting priority; never equate paired unions
// with a single realized playing policy or these outputs with game win rates.
const BASE={V:4,MAX:4,CLE:2,LELE:1,TD:1,LAT:1,DIA:1,MIM:1,GIR:1,MAR:1,RAD:1,
 LILLIE:2,IONO:1,TEAM:1,RAI:1,ACER:1,GUZ:1,MT:4,FOG:4,VS:2,QB:1,HB:1,BC:1,
 FB:1,NS:1,STAMP:1,FLOAT:1,FSS:1,SKY:1,DIM:1,E:11,RANGER:1,HOOD:2,ARVEN:1};
const BASIC=new Set(['V','CLE','LELE','TD','LAT','DIA','MIM','GIR','MAR','RAD','G','W','K']);
const PSY=new Set(['V','CLE','LELE','TD','LAT','MIM','GIR','MAR','G']);
const DRAGON=new Set(['DIA','RAD']);
const LOCKS={
 clear:{},thorns:{box:true},item:{item:true},item_thorns:{item:true,box:true},
 garb:{box:true,star:true},garb_item:{box:true,star:true,item:true},
 tools_off:{tools:true,star:true}
};
function makeDeck(v){
 const deck=Object.entries(BASE).flatMap(([k,n])=>Array(n).fill(k));
 if(v!=='base')for(const mod of v.split('+')){const [a,cut='IONO']=mod.split('_');const i=deck.indexOf(cut);if(i<0)throw Error('missing cut '+cut);deck[i]=a;}
 if(deck.length!==60)throw Error('deck length');return deck;
}
function rng(seed){
 let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;};
}
function shuffle(a,r){for(let i=a.length-1;i>0;i--){let j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function opening(v,seed){
 const r=rng(seed);let d;
 do{d=shuffle(makeDeck(v),r)}while(!d.slice(0,7).some(c=>BASIC.has(c)));
 return {hand:d.slice(0,7),prizes:d.slice(7,13),deck:d.slice(13),r};
}
function solve(v,target,seed,lockName='clear',opt={}){
 const flags=LOCKS[lockName];if(!flags)throw Error(lockName);
 const {hand:h,prizes:p,deck:d,r}=opening(v,seed);
 const init=h.slice(),discard=[],bench=[],trace=[],tools=new Map();
 const adaptive=target==='auto', added=v==='base'?[]:v.split('+').map(x=>x.split('_')[0]), specialist=added.find(x=>['G','W'].includes(x))||null;
 if(adaptive)target=specialist&&init.includes(specialist)?specialist:'V';
 let fallbackUsed=false;
 const strategy=opt.strategy||'target';
 const kFirst=added.includes('K')&&(!specialist||!init.includes(specialist))&&(opt.kPriority===true||opt.kPriority==='safe'&&(init.includes('FLOAT')||init.includes('LAT')));
 const priority=[...(kFirst?['K']:[]),target,'V','LAT','CLE','MIM','GIR','MAR','DIA','TD','K','W','G','LELE','RAD'];
 let active=priority.find(c=>h.includes(c)),support=false,star=false,known=false,energy=false,switched=false;
 const take=(a,c)=>{let i=a.indexOf(c);if(i<0)throw Error('missing '+c);a.splice(i,1);};
 take(h,active);trace.push('start:'+active);
 if(opt.backup){const backup=['V','LAT','CLE','MIM','GIR','MAR','DIA','TD','K','G','W','LELE','RAD'].find(c=>h.includes(c));if(backup){take(h,backup);bench.push(backup);trace.push('setup_backup:'+backup);}}
 const setupBodies=1+bench.length;h.push(d.shift());
 if(active==='K'&&!flags.box){h.push(...d.splice(0,2));trace.push('RunErrand');}
 const has=c=>h.includes(c), inplay=c=>active===c||bench.includes(c);
 const possible=c=>!known||d.includes(c);
 const room=()=>bench.length<5;
 function play(c){take(h,c);discard.push(c);trace.push(c);}
 function put(c){if(!room()||!BASIC.has(c))return false;take(h,c);bench.push(c);trace.push('bench:'+c);return true;}
 function search(c){known=true;const ok=d.includes(c);if(ok){take(d,c);h.push(c);trace.push('get:'+c);}shuffle(d,r);return ok;}
 function seekMulti(items){known=true;for(const c of items)if(c&&d.includes(c)){take(d,c);h.push(c);trace.push('get:'+c);}shuffle(d,r);}
 function cost(exclude){
  const protectedCards=new Set([target,...added,'E','V','MAX','LAT','LELE','FLOAT','FSS','FOG','QB','MT','HB','BC','NS','ARVEN','GUZ','LILLIE','IONO']);
  let c=h.find(x=>x!==exclude&&!protectedCards.has(x));
  if(c)return c;
  return h.find(x=>x!==exclude&&h.filter(y=>y===x).length>1)||null;
 }
 // Slots are physical board instances, not species names. No switching until
 // terminal move, so these slot identities stay stable throughout search.
 function slotV(){
  let i=bench.findIndex((c,i)=>c==='V'&&!tools.has('b'+i));
  if(i>=0)return 'b'+i;
  if(active==='V'&&!tools.has('a'))return 'a';
  return null;
 }
 function host(){return slotV()!==null||(has('V')&&room());}
 function starFor(c){
  if(flags.star||flags.tools||star||!has('FSS')||!possible(c)||!host())return false;
  let slot=slotV();
  const avoidActive=slot==='a'&&target!=='V'&&!free()&&!has('GUZ')&&has('FLOAT');
  if((!slot||avoidActive)&&has('V')&&room()){put('V');slot='b'+(bench.length-1);}
  if(!slot||(slot==='a'&&avoidActive))return false;
  take(h,'FSS');tools.set(slot,'FSS');star=true;trace.push('FSS');search(c);return true;
 }
 function itemFor(c){
  if(flags.item)return false;
  if(has('NS')&&discard.includes(c)&&(BASIC.has(c)||c==='E')){play('NS');take(discard,c);h.push(c);trace.push('recover:'+c);return true;}
  if(possible(c)){
   if(has('FOG')&&(PSY.has(c)||c==='E')){play('FOG');search(c);return true;}
   if(has('MT')&&(PSY.has(c)||DRAGON.has(c))&&cost('MT')){const x=cost('MT');take(h,x);discard.push(x);trace.push('discard:'+x);play('MT');search(c);return true;}
   if(has('QB')&&BASIC.has(c)&&cost('QB')){const x=cost('QB');take(h,x);discard.push(x);trace.push('discard:'+x);play('QB');search(c);return true;}
   if(has('BC')&&has('NS')&&(BASIC.has(c)||c==='E')){play('BC');known=true;if(d.includes(c)){take(d,c);discard.push(c);trace.push('compress:'+c);}shuffle(d,r);return true;}
  }
  if(has('HB')&&BASIC.has(c)&&(!known||!d.includes(c))){take(h,'HB');if(p.includes(c)){take(p,c);h.push(c);p.push('HB');trace.push('HB:'+c);}else {discard.push('HB');trace.push('HB:miss');}shuffle(p,r);return true;}
  return false;
 }
 function fetch(c){return itemFor(c)||starFor(c);}
 function targetReady(){return active===target||bench.includes(target);}
 function free(){return active===target||(!flags.box&&inplay('LAT'))||tools.get('a')==='FLOAT';}
 function mobNeeded(){return active!==target&&!free();}
 function need(){return !targetReady()&&!has(target)?target:mobNeeded()&&!flags.box&&!inplay('LAT')&&!has('LAT')?'LAT':!has('E')?'E':null;}
 function chooseArven(){
  if(!has('ARVEN')||support)return false;
  let missing=need(), item=null,tool=null;
  // Decide to use the Supporter before revealing the deck. Selection, but
  // not the decision to play Arven, may depend on actual deck contents.
  if(!missing&&!mobNeeded())return false;
  play('ARVEN');support=true;known=true;
  if(!flags.item){
   const order=missing==='E'?['FOG']:missing&&BASIC.has(missing)?
     (PSY.has(missing)?['FOG','MT','QB','HB']:['QB','HB','MT']):['FOG','QB','MT','HB'];
   if(missing&&!d.includes(missing)&&BASIC.has(missing))order.unshift('HB');
   for(const c of order){if(d.includes(c)&&!has(c)){item=c;break;}}
  }
  if(!flags.tools){
   if(mobNeeded()&&!tools.has('a')&&!has('FLOAT')&&d.includes('FLOAT'))tool='FLOAT';
   else if(!star&&!flags.star&&!has('FSS')&&d.includes('FSS'))tool='FSS';
  }
  seekMulti([item,tool]);return true;
 }
 function tag(){
  if(flags.box||support||!has('LELE')||!room())return false;
  if(!put('LELE'))return false;
  let c;
  if(mobNeeded()&&targetReady()&&has('E')&&opt.oppBench!==false&&d.includes('GUZ'))c='GUZ';
  else if(d.includes('ARVEN')&&!has('ARVEN'))c='ARVEN';
  else if(opt.draw!==false&&d.includes('LILLIE')&&!has('LILLIE'))c='LILLIE';
  else if(opt.oppBench!==false&&d.includes('GUZ')&&!has('GUZ'))c='GUZ';
  else if(opt.draw!==false&&d.includes('IONO')&&!has('IONO'))c='IONO';
  known=true;if(c)search(c);else shuffle(d,r);trace.push('WonderTag');return true;
 }
 function drawSupport(){
  if(support||opt.draw===false)return false;
  const c=has('LILLIE')?'LILLIE':has('IONO')?'IONO':null;
  if(!c)return false;
  play(c);support=true;
  if(c==='LILLIE'){d.push(...h.splice(0));shuffle(d,r);for(let i=0;i<8&&d.length;i++)h.push(d.shift());}
  else {d.push(...shuffle(h.splice(0),r));for(let i=0;i<6&&d.length;i++)h.push(d.shift());}
  trace.push('draw:'+c);return true;
 }
 function move(){
  if(active===target)return true;
  if(!bench.includes(target))return false;
  if(!free()){
   if(support||!has('GUZ')||opt.oppBench===false)return false;
   play('GUZ');support=true;trace.push('guzma_switch');
  }else trace.push('retreat');
  const old=active;take(bench,target);bench.push(old);active=target;switched=true;return true;
 }
 let success=false;
 if(adaptive&&specialist){
  if(opt.policy==='specialist-first')target=specialist;
  else if(inplay(specialist)||(has(specialist)&&(active===specialist||(!flags.box&&(inplay('LAT')||has('LAT')))||(!flags.tools&&has('FLOAT'))||(!support&&has('GUZ')&&opt.oppBench!==false))))target=specialist;
  else target='V';
 }
 for(let i=0;i<80;i++){
  if(targetReady()&&has('E')&&(free()||(!support&&has('GUZ')&&opt.oppBench!==false))){
   if(!move())throw Error('move');take(h,'E');energy=true;trace.push('attach:E');success=true;break;
  }
  if(!targetReady()&&has(target)&&room()){put(target);continue;}
  if(mobNeeded()&&!flags.box&&has('LAT')&&!inplay('LAT')&&room()){put('LAT');continue;}
  if(mobNeeded()&&!flags.tools&&has('FLOAT')&&!tools.has('a')){take(h,'FLOAT');tools.set('a','FLOAT');trace.push('FLOAT');continue;}
  let goals=[];
  if(!targetReady())goals.push(target);
  if(mobNeeded()&&!flags.box&&!inplay('LAT'))goals.push('LAT');
  if(!has('E'))goals.push('E');
  if(strategy==='energy')goals.sort((a,b)=>Number(b==='E')-Number(a==='E'));
  if(strategy==='mobility')goals.sort((a,b)=>Number(b==='LAT')-Number(a==='LAT'));
  if(goals.some(c=>fetch(c)))continue;
  if(has('FSS')&&!star&&!flags.star&&!flags.tools&&!host()&&possible('V')&&room()&&fetch('V'))continue;
  if(tag())continue;
  if(chooseArven())continue;
  if(drawSupport())continue;
  if(!support&&!flags.box&&!inplay('LELE')&&room()&&fetch('LELE'))continue;
  if(adaptive&&specialist&&!fallbackUsed){target=target===specialist?'V':specialist;fallbackUsed=true;trace.push('fallback:'+target);continue;}
  break;
 }
 if(success&&active!=='V'&&!bench.includes('V')&&has('V')&&room())put('V');
 const ready=success&&inplay('V')&&has('MAX');
 const nextE=success&&has('E');
 // Conditional next-turn resource snapshot: no opponent hand/board disruption,
 // attacker survives, and normal draw occurs. No speculative draw beyond one.
 const nextDrawE=success&&(nextE||d[0]==='E');
 const nextFogE=success&&(nextDrawE||(!flags.item&&(has('FOG')||d[0]==='FOG')&&d.slice(1).includes('E')));
 const afterDraw=success&&d.length?[...h,d[0]]:h;
 const nextCleDirect=success&&!flags.box&&(inplay('CLE')||(room()&&afterDraw.includes('CLE')));
 const missingE=afterDraw.includes('E')?0:1;
 const missingCle=inplay('CLE')||afterDraw.includes('CLE')?0:1;
 // Both needs share the one next draw and the actual number of Fogs; do not
 // multiply marginal access. Clefairy must have a bench slot if not in play.
 const nextDragonDirect=success&&target==='G'&&nextDrawE&&nextCleDirect;
 const nextDragonFog=success&&target==='G'&&!flags.box&&(inplay('CLE')||room())&&(!flags.item||missingE+missingCle===0)&&afterDraw.filter(c=>c==='FOG').length>=missingE+missingCle&&(!missingE||d.slice(1).includes('E'))&&(!missingCle||d.slice(1).includes('CLE'));
 const readyDraw=success&&inplay('V')&&afterDraw.includes('MAX');
 const total=h.length+p.length+d.length+discard.length+bench.length+1+tools.size+Number(energy);
 if(total!==60)throw Error('conservation '+total+' '+JSON.stringify(trace));
 if(success&&(active!==target||!energy))throw Error('attack certificate');
 return {success,ready,active,switched,star,support,initialTarget:init.includes(target),setupBodies,attack:success?target:null,fallbackUsed,nextE,nextDrawE,nextFogE,nextDragonDirect,nextDragonFog,readyDraw,runErrand:trace.includes('RunErrand'),trace};
}
function run({start=1000000,trials=10000,locks=Object.keys(LOCKS),strategy='target',draw=true,oppBench=true,backup=true,policy='direct-first',pairs=[['base','V'],['W','W'],['G','G'],['W','auto'],['G','auto'],['W_TD','auto'],['G_TD','auto'],['K','V'],['K_TD','V'],['K','V','k-priority']]}={}){
 const rows=[];
 for(const lock of locks){
  const vals={};for(const [v,t,k] of pairs){
   const key=v+'_'+t+(k?'_'+k:'');let n=0,ready=0,star=0,support=0,initial=0,switched=0,two=0,attackCounts={},fallbacks=0,runErrand=0,byAttack={};
   for(let i=0;i<trials;i++){const s=solve(v,t,start+i,lock,{strategy,draw,oppBench,backup,policy,kPriority:k==='k-priority'?true:k==='k-safe'?'safe':false});runErrand+=Number(s.runErrand);two+=Number(s.setupBodies>=2);fallbacks+=Number(s.fallbackUsed);if(s.success){attackCounts[s.attack]=(attackCounts[s.attack]||0)+1;const q=byAttack[s.attack]||(byAttack[s.attack]={n:0,ready:0,nextE:0,nextDrawE:0,nextFogE:0,readyAndNextE:0,readyAndNextDrawE:0,nextDragonDirect:0,nextDragonFog:0,readyDraw:0,dragonAndReadyDraw:0});q.n++;q.ready+=Number(s.ready);q.nextE+=Number(s.nextE);q.nextDrawE+=Number(s.nextDrawE);q.nextFogE+=Number(s.nextFogE);q.readyAndNextE+=Number(s.ready&&s.nextE);q.readyAndNextDrawE+=Number(s.ready&&s.nextDrawE);q.nextDragonDirect+=Number(s.nextDragonDirect);q.nextDragonFog+=Number(s.nextDragonFog);q.readyDraw+=Number(s.readyDraw);q.dragonAndReadyDraw+=Number(s.nextDragonDirect&&s.readyDraw);n++;ready+=Number(s.ready);star+=Number(s.star);support+=Number(s.support);initial+=Number(s.initialTarget);switched+=Number(s.switched);}}
   vals[key]={n,ready,star,support,initial,switched,two,attackCounts,fallbacks,runErrand,byAttack};
  }rows.push({lock,vals});
 }return {start,trials,strategy,draw,oppBench,backup,policy,rows};
}
function selfTest(){
 for(const v of ['base','G','W','G_TD','W_TD','K','K_TD','K_TEAM','G_TD+K_TEAM'])if(makeDeck(v).filter(c=>BASIC.has(c)).length!==(v==='base'||v==='G_TD'||v==='W_TD'||v==='K_TD'?14:15))throw Error('basic count');
 for(const v of ['G','W'])for(let i=1;i<=500;i++){
  const a=solve(v,v,i,'clear'),b=solve(v,v,i,'garb_item',{draw:false,oppBench:false});
  if(b.success&&b.trace.some(t=>['FOG','MT','QB','BC','NS','FSS','WonderTag'].includes(t)||t.startsWith('HB:')))throw Error('disabled path');
  if(a.success&&!a.trace.includes('attach:E'))throw Error('attack');
  const c=solve(v,'auto',i,'clear',{backup:true,policy:'specialist-first'});
  if(c.success&&(c.attack!==c.active||!['V',v].includes(c.attack)))throw Error('adaptive attack');
  const k=solve('K_TD','V',i,'clear',{backup:true,kPriority:true});if(k.success&&k.attack!=='V')throw Error('K mist');
  const j=solve('G_TD+K_TEAM','auto',i,'clear',{backup:true,policy:'specialist-first',kPriority:'safe'});if(j.nextDragonDirect&&!j.nextDragonFog)throw Error('direct subset');
 }
 return true;
}
module.exports={BASE,LOCKS,makeDeck,solve,run,selfTest};
if(require.main===module){selfTest();const x=JSON.parse(process.argv[2]||'{}');console.log(JSON.stringify(run(x),null,2));}
