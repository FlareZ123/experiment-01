'use strict';
// Preserve an unused Star Alchemy and convert Arven's two categories into
// a specific paid line. Root sees only owner hand, public zones/counts.
const path=require('node:path');
const {arvenPair}=require('./agent48-connector-conversion-v16.cjs');
const {toolCards}=require('./agent48-control-mobility.cjs');
const {apexMissing}=require('./agent48-regidrago-tempo-v17.cjs');
const V='Shadow Rider Calyrex V CRE',MAX='Shadow Rider Calyrex VMAX CRE',
 CLEF="Lillie's Clefairy ex JTG",LELE='Tapu Lele-GX GRI',WALL='Mimikyu PAL',
 LATIAS='Latias ex SSP',FSS='Forest Seal Stone';
const cards=x=>x?.cards??[],pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName;
const rows=p=>[p.active,...p.bench].filter(pk);
const nP=x=>cards(x?.energies).filter(c=>c.name==='Psychic Energy').length;
const hasTool=(x,n)=>toolCards(x).some(c=>c.name===n);
const liveDragon=x=>/^Regidrago V(?:STAR)?$/.test(pk(x)?.name??'');
const toolSafe=['Muscle Band','Choice Band','Choice Belt','Bravery Charm','Float Stone','Forest Seal Stone','Stealthy Hood','Air Balloon'];
// Bravery Charm increases Basic HP; exclude it from the nominal-HP
// arithmetic even though other listed tools do not reduce attack damage.
function rondoBenchPlan({benchCount,clefEnergy,stadium,abilityLive,targets,activeReady}){
 if(activeReady||!abilityLive||clefEnergy<Math.max(1,2-(stadium==='Dimension Valley'?1:0)+(stadium.startsWith('Wondrous Labyrinth')?1:0)))return null;
 const damage=(20+20*benchCount)*2;
 return targets.filter(t=>t.drago&&t.hp>t.damage&&t.tools.every(n=>toolSafe.includes(n)&&n!=='Bravery Charm')&&damage>=t.hp-t.damage)
  .sort((a,b)=>b.units-a.units||b.damage-a.damage||a.index-b.index)[0]??null;
}
function arvenGoal({turn,engineCount,hasV,hasMax,heldV,heldMax,heldFog,freeSlots,sealAvailable,primePlan,heldPrime,itemsLive,handDiscard,toolAvailable}){
 if(!itemsLive)return null;
 if(primePlan&&!heldPrime)return 'prime';
 if(turn>6)return null;
 if(!engineCount&&!heldV&&freeSlots>=1&&!heldFog)return 'host';
 if(hasV&&!hasMax&&!heldMax){
  if(sealAvailable)return heldFog?'seal-only':'seal-energy';
  if(handDiscard||toolAvailable)return 'evolve';
 }
 return null;
}
// A paid engine search beats speculative gust on a stranded opening.
// Require the actor to hold the evolution payoff and have neither a host,
// direct Fog access, a ready attack, nor a competing draw line.
function earlyEngineFirstGoal({turn,engineCount,heldV,heldMax,heldFog,heldArven,heldDraw,itemsLive,supporterLive,freeSlots,activeAttackLegal,paidGustPlan,activeWall}){
 return turn>=2&&turn<=4&&engineCount===0&&!heldV&&heldMax&&!heldFog&&heldArven&&!heldDraw&&itemsLive&&supporterLive&&freeSlots>0&&!activeAttackLegal&&!paidGustPlan&&!activeWall;
}
function safeSealDiscard(hand,{turn,usedVstar,opponentStadium,ownDraw,ownV}){
 if(turn>6||usedVstar)return [];
 const names=hand.map(c=>c.name);
 // Only replace an actual FSS proposal with a bounded lower-cost card.
 // Preserve scarce draw, Energy, host/evolution and gust.
 const order=[...(turn>2?['Battle VIP Pass']:[]),...(!opponentStadium?['Marshadow']:[]),...['Stealthy Hood','Float Stone','Fog Crystal','Mysterious Treasure'].filter(n=>names.filter(x=>x===n).length>=2),...(ownDraw&&ownV?['Arven']:[])];
 return order;
}
function vetoPaidRetreat({active,activeEnergy,activeDamage,retreatFree,target,targetEnergy,stadium,dragonSeen,dragonReady}){
 if(!dragonSeen||dragonReady||retreatFree||active!==CLEF||activeEnergy<1||activeDamage>60)return false;
 const need=stadium==='Dimension Valley'?1:2;
 if(target===LELE)return targetEnergy<need;
 if(target===LATIAS)return targetEnergy<(stadium==='Dimension Valley'?2:3);
 if(target===MAX)return targetEnergy<(stadium==='Dimension Valley'?2:3);
 return false;
}
function installGoalArven(ai,seat,{retreatGuard=false,prioritizeHost=false}={}){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {AttackAction,PassTurnAction,UseAbilityAction}=native('game/store/actions/game-actions');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {ChoosePokemonPrompt}=native('game/store/prompts/choose-pokemon-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {GameMessage}=native('game/game-message');
 const {TrainerType,CardType,Stage}=native('game/store/card/card-types');
 const {StateUtils}=native('game/store/state-utils');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const target=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const hand=(p,n)=>cards(p.hand).find(c=>c.name===n||c.fullName===n);
 const free=(s,p)=>p.bench.findIndex((x,i)=>i<(st(s)==='Sky Field'?8:5)&&!pk(x)&&cards(x).length===0);
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)}catch{return false}};
 const emit=(s,a,why,extra={})=>{if(valid(s,a)){audit.push({turn:s.turn,why,...extra});return a;}};
 const play=(s,p,n,why,t=board)=>{const c=hand(p,n);return c&&emit(s,new PlayCardAction(id,cards(p.hand).indexOf(c),t),why,{card:c.fullName});};
 const locations=p=>[{x:p.active,t:target(SlotType.ACTIVE)},...p.bench.map((x,i)=>({x,t:target(SlotType.BENCH,i)}))].filter(r=>pk(r.x));
 const usableSeal=p=>!p.usedVSTAR&&locations(p).some(r=>[V,MAX].includes(full(r.x))&&(!toolCards(r.x).length||hasTool(r.x,FSS)));
 const hasSeal=p=>!!hand(p,FSS)||rows(p).some(x=>hasTool(x,FSS));
 const visibleLock=(s,p,o)=>['Path to the Peak','Silent Lab'].includes(st(s))||['Iron Thorns ex','Galarian Weezing','Klefki'].includes(pk(o.active)?.name)||[...rows(p),...rows(o)].some(y=>pk(y)?.powers?.some(q=>q.name==='Power of Alchemy'||q.name==='Garbotoxin'&&toolCards(y).length>0));
 const readyAttack=(s,p)=>['Max Geist','Full Moon Rondo','Night Watch','Energy Drive','Shadow Mist','Ghost Eye'].some(n=>valid(s,new AttackAction(id,n)));
 function primePlan(s,p,o){
  if(p.cannotPlayItemCards||p.bench.every(x=>!pk(x))||o.bench.every(x=>!pk(x)))return null;
  const clef=p.bench.map((x,i)=>({x,i})).filter(r=>full(r.x)===CLEF).sort((a,b)=>nP(b.x)-nP(a.x))[0];
  if(!clef||visibleLock(s,p,o))return null;
  const targets=o.bench.map((x,index)=>({index,drago:liveDragon(x),hp:pk(x)?.hp??0,damage:x.damage??0,tools:toolCards(x).map(c=>c.name),units:cards(x.energies).reduce((a,c)=>a+(c.name==='Double Dragon Energy'?2:1),0)}));
  const result=rondoBenchPlan({benchCount:p.bench.filter(pk).length+o.bench.filter(pk).length,clefEnergy:nP(clef.x),stadium:st(s),abilityLive:true,targets,activeReady:readyAttack(s,p)});
  return result?{oppIndex:result.index,ownIndex:clef.i}:null;
 }
 let turn=-1,source=null,route=null,pending=null,failed=false;
 function select(s,q,wanted){
  const c=cards(q.cards).find(c=>(c.fullName===wanted||c.name===wanted)&&q.validate([c],s));
  return c?[c]:q.validate([],s)?[]:null;
 }
 function choose(s,p,o,q){
  if(source==='Mysterious Treasure'&&q instanceof ChooseCardsPrompt&&q.cards===p.hand&&q.message===GameMessage.CHOOSE_CARD_TO_DISCARD){
   const a=old(s);
   if(a?.constructor.name==='ResolvePromptAction'&&a.result?.some(c=>c.name===FSS)&&!p.usedVSTAR){
    for(const n of safeSealDiscard(cards(p.hand),{turn:s.turn,usedVstar:p.usedVSTAR,opponentStadium:cards(o.stadium).length>0,ownDraw:!!(hand(p,'Iono')||hand(p,"Lillie's Determination")),ownV:rows(p).some(x=>full(x)===V)||!!hand(p,V)})){
     const c=cards(q.cards).find(c=>c.name===n&&q.validate([c],s));if(c){audit.push({turn:s.turn,why:'goal-seal-preserve',instead:c.fullName});return new ResolvePromptAction(q.id,[c]);}
    }
   }
   return a;
  }
  if(source==='Arven'&&q instanceof ChooseCardsPrompt&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_ONE_ITEM_AND_ONE_TOOL_TO_HAND){
   const xs=cards(q.cards),items=xs.filter(c=>c.trainerType===TrainerType.ITEM),tools=xs.filter(c=>c.trainerType===TrainerType.TOOL);
   const own=rows(p),hasV=own.some(x=>full(x)===V),hasMax=own.some(x=>full(x)===MAX);
   const prime=primePlan(s,p,o);
   const hasFss=tools.some(c=>c.name===FSS)||hasSeal(p);
   const goal=arvenGoal({turn:s.turn,engineCount:own.filter(x=>[V,MAX].includes(full(x))).length,hasV,hasMax,heldV:!!hand(p,V),heldMax:!!hand(p,MAX),heldFog:!!hand(p,'Fog Crystal'),freeSlots:free(s,p)>=0?1:0,sealAvailable:usableSeal(p)&&hasFss,primePlan:prime,heldPrime:!!hand(p,'Prime Catcher'),itemsLive:!p.cannotPlayItemCards,handDiscard:cards(p.hand).length>0,toolAvailable:tools.length>0});
   if(goal){
    const wants=goal==='prime'?['Prime Catcher']:goal==='host'?['Nest Ball','Fog Crystal']:goal==='evolve'?['Mysterious Treasure']:goal==='seal-only'?['Night Stretcher','Mysterious Treasure','Fog Crystal']:['Fog Crystal'];
    const toolOrder=!p.usedVSTAR&&!hasSeal(p)&&(['host','seal-energy','seal-only'].includes(goal))?[FSS,'Float Stone','Stealthy Hood']:['Float Stone','Stealthy Hood',FSS];
    const pair=arvenPair({items,tools,validate:a=>q.validate(a,s),itemNames:wants,toolNames:toolOrder});
    if(pair){
     route={goal,item:pair[0].name,phase:'item',prime};
     audit.push({turn:s.turn,why:'goal-arven-select',goal,selected:pair.map(c=>c.fullName)});
     return new ResolvePromptAction(q.id,pair);
    }
   }
  }
  if(pending?.kind==='prime'&&q instanceof ChoosePokemonPrompt&&q.slots.includes(SlotType.BENCH)){
   if(q.playerType===PlayerType.TOP_PLAYER){const x=o.bench[pending.oppIndex];if(liveDragon(x)&&q.validate([x],s)){audit.push({turn:s.turn,why:'goal-prime-drago',index:pending.oppIndex});return new ResolvePromptAction(q.id,[x]);}}
   if(q.playerType===PlayerType.BOTTOM_PLAYER){const x=p.bench[pending.ownIndex];if(full(x)===CLEF&&q.validate([x],s)){pending=null;route=null;audit.push({turn:s.turn,why:'goal-prime-clef',index:p.bench.indexOf(x)});return new ResolvePromptAction(q.id,[x]);}}
  }
  if(pending?.kind==='treasure'&&q instanceof ChooseCardsPrompt&&q.cards===p.hand&&q.message===GameMessage.CHOOSE_CARD_TO_DISCARD){
   const cost=cards(q.cards).find(c=>c===pending.cost&&q.validate([c],s));if(cost)return new ResolvePromptAction(q.id,[cost]);
  }
  if(pending&&['fog','treasure','seal'].includes(pending.kind)&&q instanceof ChooseCardsPrompt&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
   const k=pending;pending=null;const a=select(s,q,k.wanted);
   if(a){
    audit.push({turn:s.turn,why:'goal-'+k.kind+'-result',selected:a.map(c=>c.fullName)});
    if(route)route.phase=a.length?(k.wanted===V?'bench':k.wanted===MAX?'evolve':'done'):'done';
    return new ResolvePromptAction(q.id,a);
   }
  }
 }
 function root(s,p,o){
  if(!route||failed)return;
  const goal=route.goal;
  if(route.phase==='done'){route=null;return;}
  if(goal==='prime'){
   const plan=primePlan(s,p,o);if(!plan){route=null;return;}
   const a=play(s,p,'Prime Catcher','goal-prime-play');if(a){pending={kind:'prime',...plan};return a;}
   route=null;return;
  }
  if(goal==='host'){
   if(route.phase==='item'){
    if(hand(p,V)){route.phase='bench';return root(s,p,o);}
    if(route.item==='Fog Crystal'){
     const a=play(s,p,'Fog Crystal','goal-fog-host');if(a){pending={kind:'fog',wanted:V};return a;}
    }
    // Nest is handled by the existing costless opening policy when
    // present; this LabLean experiment uses Fog only.
    route=null;return;
   }
   if(route.phase==='bench'){
    const i=free(s,p);if(i>=0){const a=play(s,p,V,'goal-bench-host',target(SlotType.BENCH,i));if(a){route=null;return a;}}
    route=null;return;
   }
  }
  if(goal==='evolve'&&route.phase==='item'){
   const xs=cards(p.hand),protectedNames=[FSS,'Psychic Energy','Lillie\'s Determination','Iono','Raihan','Boss\'s Orders','Guzma','Prime Catcher'];
   const safe=xs.find(c=>c.name!=='Mysterious Treasure'&&(
    ['Stealthy Hood','Float Stone'].includes(c.name)&&xs.filter(x=>x.name===c.name).length>=2||
    c.name==='Marshadow'&&!cards(o.stadium).length||
    ['Stealthy Hood','Float Stone'].includes(c.name)&&route.item==='Mysterious Treasure'&&xs.length<=2||
    !protectedNames.includes(c.name)&&xs.filter(x=>x.name===c.name).length>=2));
   if(safe){const a=play(s,p,'Mysterious Treasure','goal-treasure-evolution');if(a){pending={kind:'treasure',wanted:MAX,cost:safe};return a;}}
   route=null;return;
  }
  if(['seal-energy','seal-only'].includes(goal)&&route.phase==='item'){
   if(!hand(p,MAX)){
    for(const r of locations(p).filter(r=>[V,MAX].includes(full(r.x))&&hasTool(r.x,FSS))){
     if(!p.usedVSTAR){const a=emit(s,new UseAbilityAction(id,'Star Alchemy',r.t),'goal-seal-evolution');if(a){pending={kind:'seal',wanted:MAX};return a;}}
    }
    for(const r of locations(p).filter(r=>[V,MAX].includes(full(r.x))&&!toolCards(r.x).length).sort((a,b)=>Number(a.x===p.active)-Number(b.x===p.active))){
     const a=play(s,p,FSS,'goal-seal-host',r.t);if(a)return a;
    }
   }
   route.phase='evolve';
  }
  if(route.phase==='evolve'){
   for(const r of locations(p).filter(r=>full(r.x)===V)){
    const a=play(s,p,MAX,'goal-evolve',r.t);if(a){route.phase='done';return a;}
   }
   // First-turn evolution is not legal, but having the VMAX in hand is
   // already the next-turn setup. Leave Energy in hand for Underworld Door.
   if(!hand(p,'Psychic Energy')&&hand(p,'Fog Crystal')){
    const a=play(s,p,'Fog Crystal','goal-fog-door-energy');if(a){pending={kind:'fog',wanted:'Psychic Energy'};return a;}
   }
   route=null;return;
  }
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  if(turn!==s.turn){turn=s.turn;source=null;route=null;pending=null;failed=false;}
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
  if(q){
   // Own explicitly routed Treasure must settle its own planned discard
   // before the generic FSS veto branch.
   if(pending?.kind==='treasure'&&q instanceof ChooseCardsPrompt&&q.cards===p.hand&&q.message===GameMessage.CHOOSE_CARD_TO_DISCARD){
    const c=pending.cost;if(cards(q.cards).includes(c)&&q.validate([c],s))return new ResolvePromptAction(q.id,[c]);
   }
   return choose(s,p,o,q)||old(s);
  }
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  source=null;
  if(pending){pending=null;route=null;failed=true;}
  let a=root(s,p,o);
  if(!a&&prioritizeHost&&earlyEngineFirstGoal({
   turn:s.turn,engineCount:rows(p).filter(x=>[V,MAX].includes(full(x))).length,
   heldV:!!hand(p,V),heldMax:!!hand(p,MAX),heldFog:!!hand(p,'Fog Crystal'),heldArven:!!hand(p,'Arven'),
   heldDraw:!!(hand(p,"Lillie's Determination")||hand(p,'Iono')||hand(p,"Professor's Research")||hand(p,'N')||hand(p,'Marnie')),
   itemsLive:!p.cannotPlayItemCards,supporterLive:p.supporterTurn<s.turn&&!p.cannotPlaySupporterCards,
   freeSlots:free(s,p)>=0?1:0,activeAttackLegal:(pk(p.active)?.attacks??[]).some(x=>valid(s,new AttackAction(id,x.name))),
   paidGustPlan:!!primePlan(s,p,o),activeWall:full(p.active)===WALL
  }))a=play(s,p,'Arven','engine-first-arven');
  if(!a)a=old(s);
  if(retreatGuard&&a?.constructor.name==='RetreatAction'){
   const x=p.bench[a.benchIndex],stadium=st(s),r=pk(p.active)?.retreat?.length??99;
   const freeRetreat=r===0||hasTool(p.active,'Float Stone')&&stadium!=='Jamming Tower'||pk(p.active)?.stage===Stage.BASIC&&rows(p).some(y=>full(y)===LATIAS)&&!visibleLock(s,p,o);
   const dragonSeen=rows(o).some(liveDragon),dragonReady=rows(o).filter(liveDragon).some(y=>apexMissing(cards(y.energies).map(c=>c.name),stadium==='Temple of Sinnoh')===0);
   if(x&&vetoPaidRetreat({active:full(p.active),activeEnergy:nP(p.active),activeDamage:p.active.damage??0,retreatFree:freeRetreat,target:full(x),targetEnergy:nP(x),stadium,dragonSeen,dragonReady})){
    for(const n of ['Full Moon Rondo']){const hit=emit(s,new AttackAction(id,n),'goal-retreat-veto-attack');if(hit)return hit;}
    audit.push({turn:s.turn,why:'goal-retreat-veto-pass',target:full(x)});return new PassTurnAction(id);
   }
  }
  if(a?.constructor.name==='PlayCardAction')source=cards(p.hand)[a.handIndex]?.name??null;
  return a;
 };
 return audit;
}
module.exports={rondoBenchPlan,arvenGoal,earlyEngineFirstGoal,safeSealDiscard,vetoPaidRetreat,installGoalArven};
