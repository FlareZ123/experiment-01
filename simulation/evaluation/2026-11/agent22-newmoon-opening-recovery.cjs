'use strict';
// A22 developmental opening recovery. All choices use owner-visible cards
// and actual offered tokens, never a hidden future draw or a guessed action.
const has=(x,n)=>typeof x==='string'&&x.includes(n);
const basicEnergy=x=>has(x,'Basic Psychic Energy')||x==='Psychic Energy SVE';
const tele=x=>has(x,'Telepathic Psychic Energy')||x==='Telepath [P] Energy M3';
const energy=x=>basicEnergy(x)||tele(x);
const slots=o=>[o?.active,...(Array.isArray(o?.bench)?o.bench:[])].filter(Boolean);
const attacker=p=>has(p,'Gengar & Mimikyu-GX')||has(p,'Mewtwo & Mew-GX')||has(p,'Trevenant & Dusknoir-GX');
const gengar=p=>has(p,'Gengar & Mimikyu-GX');
const mewtwo=p=>has(p,'Mewtwo & Mew-GX');
const basicNames=['Gengar & Mimikyu-GX','Mewtwo & Mew-GX','Trevenant & Dusknoir-GX','Tapu Lele-GX','Galarian Articuno V','Latias ex',"Lillie's Clefairy ex",'Squawkabilly ex','Unown','Duskull','Solrock','Lunatone','Klefki'];
const basic=p=>basicNames.some(n=>has(p,n));
const action=(x,reason)=>x?{decision:{kind:'select-action',token:x.token},reason}:null;
const choices=(xs,reason)=>xs.length?{decision:{kind:'select-choices',tokens:xs.map(x=>x.token)},reason}:null;
const handHas=(v,n)=>v.ownHand.some(x=>has(x,n));
const boardHas=(v,n)=>slots(v.ownPublic).some(s=>has(s.printing,n));
const donor=(v,n)=>v.ownPublic.bench.some(x=>has(x?.printing,n))||(v.ownPublic.discard??[]).some(x=>has(x,n));
const item=(items,n)=>items.find(x=>x.kind==='play-card'&&has(x.actorPrinting,n));
const benchPlay=(items,n)=>items.find(x=>x.kind==='play-card'&&x.publicMetadata?.cardType==='pokemon'&&x.publicMetadata.targetZone==='bench'&&has(x.actorPrinting,n));
const openBench=o=>o.bench.filter(x=>!x).length;
const pEnergy=(v,s)=>Array.isArray(s?.energies)?s.energies.filter(x=>basicEnergy(x)||tele(x)&&![...(v.ownPublic.stadium??[]),...(v.opponentPublic?.stadium??[])].some(n=>has(n,'Temple of Sinnoh'))).length:0;
function native(v){return v?.phase===2&&Number.isSafeInteger(v.globalTurn)&&v.globalTurn>=1&&v.turnSeat===v.actorSeat&&Array.isArray(v.ownHand)&&Array.isArray(v.ownPublic?.bench)&&v.ownPublic.active&&v.ownTurnResources;}
function deckCards(p){const m=p?.publicMetadata;return p?.promptType==='ChooseCardsPrompt'&&p.source?.classification==='actor-choice'&&p.source?.sourceKind==='card-effect'&&m?.selectionType==='card-combination'&&m.sourceZone==='deck'&&m.ownerSeat==='actor'&&m.isOwnerVisible===true&&Array.isArray(p.choices)?p.choices.filter(x=>x.kind==='card'&&x.publicMetadata?.sourceZone==='deck'&&x.publicMetadata.ownerSeat==='actor'&&x.publicMetadata.isOwnerVisible===true):null;}
function findBenchSearch(v,p){
 const cards=deckCards(p),source=p?.source?.sourcePrinting,m=p?.publicMetadata;
 if(!cards||!(has(source,'Battle VIP Pass')||tele(source))||m.maximumCount>2)return null;
 const n=Math.min(openBench(v.ownPublic),m.maximumCount);
 if(n<1||n<m.minimumCount)return null;
 const existing=slots(v.ownPublic).map(x=>x.printing);
 const picked=[],known=(name)=>[...existing,...picked.map(x=>x.printing)].some(x=>has(x,name));
 const active=v.ownPublic.active.printing;
 const score=c=>{
  const x=c.printing;if(!basic(x)||tele(source)&&has(x,'Squawkabilly ex'))return -1000;
  if(known(x))return -40;
  const anyAtk=[...existing,...picked.map(x=>x.printing)].some(attacker);
  if(!attacker(active)&&!known('Latias ex')&&!handHas(v,'Latias ex')&&has(x,'Latias ex'))return 240;
  if(!anyAtk&&gengar(x))return 230;
  if(!anyAtk&&mewtwo(x))return 195;
  if(mewtwo(active)&&!donor(v,'Gengar & Mimikyu-GX')&&gengar(x))return 220;
  if(gengar(x)&&!known('Gengar & Mimikyu-GX'))return 150;
  if(mewtwo(x))return 145;
  if(has(x,'Duskull'))return known('Duskull')?45:130;
  if(has(x,'Lunatone'))return known('Solrock')?155:75;
  if(has(x,'Solrock'))return known('Lunatone')?155:75;
  if(has(x,'Galarian Articuno V'))return handHas(v,'Forest Seal Stone')?140:65;
  if(has(x,'Unown'))return 90;
  if(has(x,"Lillie's Clefairy ex"))return 85;
  if(has(x,'Latias ex'))return 60;
  if(has(x,'Trevenant & Dusknoir-GX'))return mewtwo(active)?140:50;
  if(has(x,'Tapu Lele-GX')||has(x,'Squawkabilly ex'))return 5;
  return has(x,'Klefki')?40:0;
 };
 for(let i=0;i<n;i++){
  const ranked=cards.filter(x=>!picked.some(y=>y.token===x.token)).map(x=>({x,s:score(x)})).filter(y=>y.s>0).sort((a,b)=>b.s-a.s);
  if(!ranked.length)break;picked.push(ranked[0].x);
 }
 if(picked.length>=m.minimumCount&&picked.length>0)return choices(picked,'A22_DIVERSE_BENCH_SEARCH_PIVOT_AND_ATTACKER');
 const empty=p.choices.find(x=>x.kind==='empty-selection');
 return m.minimumCount===0&&empty?{decision:{kind:'select-choice',token:empty.token},reason:'A22_DECLINE_REDUNDANT_BENCH_FILL'}:null;
}
function findFog(v,p){
 const cards=deckCards(p),m=p?.publicMetadata;
 if(!cards||!has(p.source.sourcePrinting,'Fog Crystal')||m.maximumCount!==1)return null;
 const own=v.ownPublic,active=own.active,benchAtk=own.bench.some(x=>attacker(x?.printing));
 const choose=n=>cards.find(x=>n(x.printing));let c=null;
 if(!attacker(active.printing)&&benchAtk&&!boardHas(v,'Latias ex')&&!handHas(v,'Latias ex'))c=choose(x=>has(x,'Latias ex'));
 if(!c&&!attacker(active.printing)&&!benchAtk&&!v.ownHand.some(attacker))c=choose(gengar)??choose(mewtwo);
 if(!c&&v.ownTurnResources.energyPlayedTurn!==v.globalTurn&&!v.ownHand.some(energy))c=choose(basicEnergy);
 if(!c&&mewtwo(active.printing)&&!donor(v,'Gengar & Mimikyu-GX')&&!handHas(v,'Gengar & Mimikyu-GX'))c=choose(gengar);
 if(!c&&openBench(own)>0&&!boardHas(v,'Duskull')&&!handHas(v,'Duskull'))c=choose(x=>has(x,'Duskull'));
 if(!c&&openBench(own)>0)c=choose(x=>has(x,'Unown'));
 if(!c)c=choose(basicEnergy);
 return c?choices([c],'A22_FOG_CRYSTAL_VISIBLE_MISSING_RESOURCE'):null;
}
function preRoot(v,items){
 const own=v.ownPublic,active=own.active;
 
 if(v.globalTurn<=2&&openBench(own)>0&&item(items,'Battle VIP Pass'))return null;
 const benchAtk=own.bench.some(x=>attacker(x?.printing));
 if(!attacker(active.printing)&&benchAtk){
  const retreat=items.filter(x=>x.kind==='retreat'&&attacker(x.targetPrinting)&&(boardHas(v,'Latias ex')||pEnergy(v,active)>0)).sort((a,b)=>Number(gengar(b.targetPrinting))-Number(gengar(a.targetPrinting)));
  if(retreat.length)return action(retreat[0],'A22_PIVOT_STRANDED_STARTER_TO_ATTACKER');
  const latias=benchPlay(items,'Latias ex');
  if(latias&&!boardHas(v,'Latias ex'))return action(latias,'A22_BENCH_FREE_RETREAT_PIVOT');
 }
 const draw=items.find(x=>x.kind==='use-ability'&&x.publicMetadata?.abilityName==='Farewell Letter'&&x.publicMetadata.sourceZone==='bench'&&x.publicMetadata.sourceSeat==='actor');
 if(draw&&own.deckCount>1&&(v.ownHand.length<=5||openBench(own)<2))return action(draw,'A22_FAREWELL_LETTER_DRAW_AND_FREE_BENCH');
 return null;
}
function fallbackRoot(v,items){
 const own=v.ownPublic,active=own.active,early=v.globalTurn<=4;
 const benchAtk=own.bench.some(x=>attacker(x?.printing));
 const activeEnergy=pEnergy(v,active);
 const goal=gengar(active.printing)?2:3;
 const hasEnergy=v.ownHand.some(energy);
 const missingFuel=activeEnergy<goal;
 const attach=items.filter(x=>x.kind==='play-card'&&x.publicMetadata?.cardType==='energy'&&x.publicMetadata.targetSeat==='actor'&&x.publicMetadata.targetZone==='active'&&energy(x.actorPrinting));
 if(attacker(active.printing)&&v.ownTurnResources.energyPlayedTurn!==v.globalTurn&&missingFuel&&attach.length){
  const pick=attach.find(x=>tele(x.actorPrinting)&&openBench(own)>0)??attach.find(x=>basicEnergy(x.actorPrinting))??attach[0];
  return action(pick,'A22_FUND_ACTIVE_ATTACKER_WITH_NATIVE_ENERGY_ALIAS');
 }
 if(openBench(own)>0){
  if(!attacker(active.printing)&&!benchAtk){
   const atk=benchPlay(items,'Gengar & Mimikyu-GX')??benchPlay(items,'Mewtwo & Mew-GX');
   if(atk)return action(atk,'A22_ESTABLISH_ATTACKER_FROM_HAND');
  }
  if(!boardHas(v,'Duskull')){const b=benchPlay(items,'Duskull');if(b)return action(b,'A22_ESTABLISH_DUSKULL_EVOLUTION_BASE');}
  const letter=benchPlay(items,'Unown');
  if(letter&&own.deckCount>1&&v.ownHand.length<=5)return action(letter,'A22_BENCH_UNOWN_FOR_DRAW');
  if(mewtwo(active.printing)&&!donor(v,'Gengar & Mimikyu-GX')){
   const b=benchPlay(items,'Gengar & Mimikyu-GX');if(b)return action(b,'A22_BENCH_GENGAR_COPY_DONOR');
  }
 }
 const glass=items.find(x=>x.kind==='play-card'&&has(x.actorPrinting,'Powerglass')&&x.publicMetadata?.targetZone==='active'&&x.targetPrinting===active.printing);
 if(attacker(active.printing)&&missingFuel&&glass&&own.discard.some(basicEnergy))return action(glass,'A22_POWERGLASS_WITH_DISCARD_FUEL');
 const fog=item(items,'Fog Crystal');
 if(fog&&(!attacker(active.printing)||v.ownTurnResources.energyPlayedTurn!==v.globalTurn&&!v.ownHand.some(energy)||mewtwo(active.printing)&&!donor(v,'Gengar & Mimikyu-GX')))return action(fog,'A22_SEARCH_MISSING_ATTACKER_PIVOT_OR_ENERGY');
 if(v.ownTurnResources.supporterPlayedTurn!==v.globalTurn&&own.deckCount>0&&(v.ownHand.length<=4||missingFuel&&!hasEnergy)){
  const lillie=item(items,"Lillie's Determination");
  if(lillie)return action(lillie,'A22_REFILL_AFTER_AVAILABLE_SETUP');
 }
 const perfection=items.find(x=>x.kind==='use-ability'&&x.publicMetadata?.abilityName==='Perfection'&&x.publicMetadata.sourceZone==='active'&&x.actorPrinting===active.printing);
 if(perfection&&mewtwo(active.printing)&&active.abilitySuppressions?.find(x=>x.abilityName==='Perfection')?.suppressed!==true){
  const n=pEnergy(v,active);
  if((n>=3&&donor(v,'Trevenant & Dusknoir-GX'))||(n>=2&&donor(v,'Gengar & Mimikyu-GX')&&v.opponentPublic.handCount>0)||(early&&n>=1&&own.publicTurnRestrictions?.gxUsed===false&&donor(v,'Gengar & Mimikyu-GX')))return action(perfection,'A22_OFFERED_FUNDED_PERFECTION');
 }
 const direct=items.find(x=>x.kind==='attack'&&x.attackName==='Horror House-GX'&&gengar(active.printing)&&own.publicTurnRestrictions?.gxUsed===false&&early);
 if(direct&&pEnergy(v,active)>=1)return action(direct,'A22_EARLY_DIRECT_HORROR_HOUSE');
 const paid=items.filter(x=>x.kind==='attack'&&x.publicMetadata?.attackCostPayable!==false&&x.publicMetadata?.damagePrevented!==true&&['Night Watch','Poltergeist','Full Moon Rondo','Shadow Bind','Will-O-Wisp','Joust','Hidden Power','Psyray','Scorching Light'].includes(x.attackName));
 if(paid.length)return action(paid.sort((a,b)=>(b.publicMetadata.damageAfterResistance??0)-(a.publicMetadata.damageAfterResistance??0))[0],'A22_NATIVE_PAID_PRESSURE_FALLBACK');
 return action(items.find(x=>x.kind==='pass'),'A22_DEV_PASS_NO_SUPPORTED_PRODUCTIVE_ACTION');
}
function openingDecision(request,stage){
 const v=request?.observation;if(!native(v))return null;
 if(v.decisionKind==='owner-prompt')return stage==='before'?(findBenchSearch(v,request.prompt)??findFog(v,request.prompt)):null;
 if(v.decisionKind!=='owner-root'||request.prompt!==null||!Array.isArray(request.actionFrontier?.items))return null;
 return stage==='before'?preRoot(v,request.actionFrontier.items):fallbackRoot(v,request.actionFrontier.items);
}
module.exports={openingDecision,findBenchSearch,findFog};
