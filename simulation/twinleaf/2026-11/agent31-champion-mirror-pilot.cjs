'use strict';
// Exact original Aichi rank 1; owner hand and public board only.
// Reuse the native engine/tempo planners, then optionally supply a GX
// response at an otherwise nonproductive attack/pass boundary.
const path=require('node:path');
const V='Shadow Rider Calyrex V CRE',MAX='Shadow Rider Calyrex VMAX CRE',
 WALL='Mimikyu PAL',TD='Trevenant & Dusknoir-GX SMP',LELE='Tapu Lele-GX GRI';
const cards=x=>x?.cards??[],pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName;
const energy=x=>cards(x?.energies).length;
function gxWallEstimate({name,psychic,energy:units,wallEnergy,wallHP,stadium}){
 const delta=(stadium==='Dimension Valley'?-1:stadium.startsWith('Wondrous Labyrinth')?1:0);
 if(name===TD){const need=Math.max(2,3+delta);return {name,attack:'Night Watch',missing:Math.max(0,need-units,2-psychic),damage:150};}
 if(name===LELE){const need=Math.max(0,2+delta,Math.ceil(wallHP/20)-wallEnergy);return {name,attack:'Energy Drive',missing:Math.max(0,need-units),damage:20*(units+wallEnergy)};}
 return null;
}
function wallLive({opponentActive,stadium}){return opponentActive===WALL&&stadium!=='Silent Lab';}
function chooseGx(rows,context){
 return rows.map(r=>({...r,estimate:gxWallEstimate({...r,...context})})).filter(r=>r.estimate)
  .sort((a,b)=>a.estimate.missing-b.estimate.missing||Number(b.active)-Number(a.active)||Number(b.name===TD)-Number(a.name===TD))[0]??null;
}
function installChampionPilot(ai,seat,deckIds,mode){
 if(!['transfer','wall'].includes(mode))throw Error('Unknown champion pilot mode');
 const audit={
  pressure:require('./agent48-opening-pressure-v3.cjs').installOpeningPressurePolicy(ai,seat,deckIds,{protectControl:true}),
  engine:require('./agent48-shadow-rider-engine-pilot.cjs').installEnginePilot(ai,seat,deckIds,{tempo:true,stallResilience:true,protectControl:true,radiantGateSearch:true}),
  tempo:require('./agent48-prize-tempo-pilot.cjs').installPrizeTempoPilot(ai,seat,deckIds,{singleDoorPath:true,protectControl:true}),
  wall:[]
 };
 if(mode==='wall')installGxWall(ai,seat,audit.wall);
 return audit;
}
function installGxWall(ai,seat,audit){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {AttackAction,RetreatAction,UseAbilityAction}=native('game/store/actions/game-actions');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {AttachEnergyPrompt}=native('game/store/prompts/attach-energy-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {GameMessage}=native('game/game-message');
 const {StateUtils}=native('game/store/state-utils');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai);
 const tgt=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const get=(p,n)=>cards(p.hand).find(c=>c.fullName===n||c.name===n);
 const emit=(s,a,why,extra={})=>{try{if(a&&ai.isValidAction(s,a)){audit.push({turn:s.turn,why,...extra});return a;}}catch{}};
 const play=(s,p,n,why,t=board)=>{const c=get(p,n);return c&&emit(s,new PlayCardAction(id,cards(p.hand).indexOf(c),t),why,{card:c.fullName});};
 const psych=x=>cards(x?.energies).filter(c=>c.name==='Psychic Energy').length;
 const rows=p=>[{x:p.active,t:tgt(SlotType.ACTIVE),active:true},...p.bench.map((x,i)=>({x,t:tgt(SlotType.BENCH,i),active:false}))].filter(r=>pk(r.x));
 const stadium=s=>StateUtils.getStadiumCard(s)?.name??'';
 let turn=-1,pending=null,failed=new Set(),doors=new Set();
 function findFog(s,p,wanted){
  if(p.cannotPlayItemCards||failed.has(wanted)||!cards(p.deck).length)return;
  const a=play(s,p,'Fog Crystal','mirror-wall-search');if(a){pending={kind:'fog',wanted};return a;}
 }
 function resolve(s,p,q){
  if(pending?.kind==='fog'&&q instanceof ChooseCardsPrompt&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
   const wanted=pending.wanted;pending=null;
   const c=cards(q.cards).find(c=>(c.fullName===wanted||c.name===wanted)&&q.validate([c],s));
   if(c){audit.push({turn:s.turn,why:'mirror-wall-search-target',selected:c.fullName});return new ResolvePromptAction(q.id,[c]);}
   failed.add(wanted);if(q.validate([],s))return new ResolvePromptAction(q.id,[]);
  }
  if(pending?.kind==='door'&&q instanceof AttachEnergyPrompt&&q.cardList===p.hand&&q.message===GameMessage.ATTACH_ENERGY_TO_BENCH){
   const t=pending.target;pending=null;
   for(const c of cards(p.hand).filter(c=>c.name==='Psychic Energy')){
    const value=[{to:t,card:c}];if(q.validate(value,s)){audit.push({turn:s.turn,why:'mirror-wall-door-target',index:t.index});return new ResolvePromptAction(q.id,value);}
   }
  }
 }
 function root(s,p,o){
  const st=stadium(s),wallHP=Math.max(0,(pk(o.active)?.hp??70)-(o.active?.damage??0));
  const rs=rows(p);
  const ctx={wallHP,wallEnergy:energy(o.active),stadium:st};
  const best=chooseGx(rs.map(r=>({...r,name:full(r.x),psychic:psych(r.x),energy:energy(r.x)})),ctx);
  const cap=st==='Sky Field'?8:5;
  const free=p.bench.findIndex((x,i)=>i<cap&&!pk(x)&&cards(x).length===0);
  if(!best&&free>=0){
   // A GX is the legal damage answer. Do not fetch it if known lost;
   // no root reads of deck or prize identities.
   const knownGone=n=>cards(p.lostzone).some(c=>c.fullName===n);
   for(const n of [TD,LELE]){const a=play(s,p,n,'mirror-wall-deploy',tgt(SlotType.BENCH,free));if(a)return a;}
   for(const n of [TD,LELE])if(!knownGone(n)){
    const a=findFog(s,p,n);if(a)return a;
   }
   return;
  }
  if(!best)return;
  const {estimate:e,t,x,active}=best;
  if(!e.missing&&active&&e.damage>=wallHP&&s.turn>1)return emit(s,new AttackAction(id,e.attack),'mirror-wall-attack',{attacker:e.name,damage:e.damage});
  if(e.missing){
   if(!active&&get(p,'Psychic Energy')&&cards(p.deck).length>4){
    for(const r of rs.filter(r=>full(r.x)===MAX)){
     const c=pk(r.x);if(doors.has(c)||p.marker?.hasMarker?.('UNDERWORLD_DOOR_MARKER',c))continue;
     doors.add(c);const a=emit(s,new UseAbilityAction(id,'Underworld Door',r.t),'mirror-wall-door',{recipient:e.name});if(a){pending={kind:'door',target:t};return a;}
    }
   }
   if(p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards){
    const a=play(s,p,'Psychic Energy','mirror-wall-manual',t);if(a)return a;
    if(!get(p,'Psychic Energy')){const a=findFog(s,p,'Psychic Energy');if(a)return a;}
   }
   return;
  }
  if(!active&&s.turn>1&&p.retreatedTurn!==s.turn&&e.damage>=wallHP){
   const a=emit(s,new RetreatAction(id,t.index),'mirror-wall-pivot',{recipient:e.name});if(a)return a;
   if(!cards(p.active.tools).length){const a=play(s,p,'Float Stone','mirror-wall-exit',tgt(SlotType.ACTIVE));if(a)return a;}
  }
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);if(q)return resolve(s,p,q)||old(s);
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  if(turn!==s.turn){turn=s.turn;pending=null;failed=new Set();doors=new Set();}
  if(pending){if(pending.wanted)failed.add(pending.wanted);pending=null;}
  const a=old(s);
  if(!wallLive({opponentActive:full(o.active),stadium:stadium(s)}))return a;
  const blocked=[V,MAX,"Lillie's Clefairy ex JTG",'Latias ex SSP'].includes(full(p.active));
  // Existing productive search, draw, gust, copycat, GX attack and pivot
  // all take precedence. Only replace a pass or known blocked attack.
  if(a?.constructor.name==='PassTurnAction'||a?.constructor.name==='AttackAction'&&blocked)return root(s,p,o)||a;
  return a;
 };
}
module.exports={gxWallEstimate,wallLive,chooseGx,installChampionPilot};
