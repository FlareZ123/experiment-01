'use strict';
// A deterministic actor-visible connector planner. Deck availability is only
// an optimistic count of unlocated registered cards (never actual deck/prizes).
// Replan after every legal public action or authorized search result.
const KEYS=['M','V','C','L','T','F','Q','E','X','S','A','Z','J'];
const NAMES={M:'Lunala Prism Star',V:'Shadow Rider Calyrex V',C:"Lillie's Clefairy ex",L:'Latias ex',T:'Tapu Lele-GX',F:'Fog Crystal',Q:'Mysterious Treasure',E:'Psychic Energy',X:'Battle Compressor',S:'Float Stone',A:'Arven',Z:'Forest Seal Stone'};
const keyOf=c=>Object.keys(NAMES).find(k=>c?.name===NAMES[k]||k==='E'&&c?.name==='Basic Psychic Energy');
const get=(h,k)=>h[k]||0;
function solve(ctx,maxDepth=5){
 if(!ctx.manual&&!ctx.moonEnergy||ctx.opponentCount<2||ctx.ready||ctx.turn<2||ctx.turn>4)return null;
 const h0={...ctx.hand},d0={...ctx.unlocated},memo=new Map();
 function info(s){
  const h=s.h,moon=ctx.moonInPlay||get(h,'M')>0,core=ctx.coreInPlay||get(h,'V')+get(h,'C')>0;
  const latias=ctx.canLatiasPivot&&(ctx.latiasInPlay||get(h,'L')>0),stone=ctx.canStonePivot&&get(h,'S')>0;
  const pivot=ctx.activeMoon||ctx.freePivot||ctx.retreatUnused&&(latias||stone);
  const energy=ctx.moonEnergy>0||ctx.manual&&get(h,'E')>0;
  const fuel=s.fuel>=2||ctx.items&&get(h,'X')>0&&get(s.d,'E')>=2-s.fuel;
  const slots=s.slots+Number(!ctx.moonInPlay&&moon)+Number(!ctx.coreInPlay&&core)+Number(!ctx.activeMoon&&!ctx.freePivot&&latias&&!ctx.latiasInPlay&&!stone)+Number(s.sealHostAdded&&ctx.coreInPlay);
  return {moon,core,pivot,energy,fuel,slots,ok:moon&&core&&pivot&&energy&&fuel&&slots<=ctx.freeSlots};
 }
 function rec(s,depth){
  const v=info(s);
  if(v.ok)return {cost:0,steps:[]};
  if(depth===0||s.slots>ctx.freeSlots||!ctx.moonInPlay&&ctx.freeSlots<1)return null;
  const sig=JSON.stringify([KEYS.map(k=>get(s.h,k)),KEYS.map(k=>get(s.d,k)),s.fuel,s.support,s.seal,s.slots,s.sealHostAdded,depth]);
  if(memo.has(sig))return memo.get(sig);
  const h=s.h,d=s.d,w=new Set();
  if(!v.moon)w.add('M');
  if(!v.core){w.add('V');w.add('C');}
  if(!v.energy)w.add('E');
  if(!v.pivot&&ctx.retreatUnused){if(ctx.canLatiasPivot)w.add('L');if(ctx.canStonePivot)w.add('S');}
  if(!v.fuel&&ctx.items)w.add('X');
  if(ctx.items){w.add('F');w.add('Q');}
  if(s.support&&ctx.items){if(!get(h,'A'))w.add('A');if(ctx.entryLive&&!get(h,'T'))w.add('T');}
  if(s.seal&&ctx.toolLive){if(!ctx.sealReady&&!get(h,'Z'))w.add('Z');if(!ctx.sealReady&&!ctx.sealHost&&!get(h,'V'))w.add('V');}
  let best=null;
  function branch(step,spend,acquire,cost,delta={}){
   const hh={...h},dd={...d};
   for(const k of spend){if(!get(hh,k))return;hh[k]--;}
   for(const k of acquire){if(!get(dd,k))return;dd[k]--;hh[k]=(hh[k]||0)+1;}
   const next={...s,...delta,h:hh,d:dd};
   const r=rec(next,depth-1);
   if(r){const value={cost:cost+r.cost,steps:[step,...r.steps]};if(!best||value.cost<best.cost)best=value;}
  }
  if(ctx.items&&get(h,'F'))for(const k of ['M','V','C','E','L','T'])if(w.has(k)&&get(d,k))branch({kind:'fog',want:[k]},['F'],[k],1);
  if(ctx.items&&get(h,'Q')){
   const pitch=['E','J','F','Q','S'].filter(k=>k==='E'?get(h,k)>(ctx.moonEnergy?0:1):k==='J'?get(h,k)>0:get(h,k)>1);
   for(const k of ['M','V','C','L','T'])if((w.has(k)||!v.fuel)&&get(d,k))for(const pay of pitch)branch({kind:'treasure',want:[k],pay},['Q',pay],[k],pay==='E'?1.1:1.6,{fuel:Math.min(3,s.fuel+Number(pay==='E'))});
  }
  if(s.support&&ctx.entryLive&&get(h,'T')&&!get(h,'A')&&get(d,'A')&&s.slots<ctx.freeSlots)branch({kind:'lele',want:['A']},['T'],['A'],2.3,{slots:s.slots+1});
  if(s.support&&get(h,'A')&&ctx.items){
   const items=['',...['X','F','Q'].filter(k=>w.has(k)&&get(d,k))],tools=['',...['S','Z'].filter(k=>w.has(k)&&get(d,k))];
   for(const item of items)for(const tool of tools)if(item||tool){const wanted=[item,tool].filter(Boolean);branch({kind:'arven',want:wanted},['A'],wanted,2.4,{support:false});}
  }
  const host=ctx.sealReady||ctx.sealHost||get(h,'V')>0&&ctx.freeSlots>s.slots;
  if(s.seal&&ctx.toolLive&&host&&(ctx.sealReady||get(h,'Z')))for(const k of KEYS)if(w.has(k)&&k!=='J'&&get(d,k))branch({kind:'seal',want:[k]},ctx.sealReady?[]:['Z'],[k],4,{seal:false,sealHostAdded:!ctx.sealReady&&!ctx.sealHost&&get(h,'V')>0});
  memo.set(sig,best);return best;
 }
 return rec({h:h0,d:d0,fuel:Math.min(3,ctx.fuel),support:ctx.support,seal:ctx.seal,slots:0,sealHostAdded:false},maxDepth);
}
module.exports={KEYS,NAMES,keyOf,solve};
