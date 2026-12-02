'use strict';
// Candidate-only v16 overlay. Public board, own hand/discard and an
// authorized Arven/Fog Crystal prompt; never pre-search deck identities.
const path=require('node:path');
const {controlSeen}=require('./agent48-stall-resilience.cjs');
const {toolCards}=require('./agent48-control-mobility.cjs');
const engine=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
const pokemon=x=>x?.getPokemonCard?.();
const full=x=>pokemon(x)?.fullName;
const WALL='Mimikyu PAL',V='Shadow Rider Calyrex V CRE',MAX='Shadow Rider Calyrex VMAX CRE',CLEF="Lillie's Clefairy ex JTG";
const countP=x=>(x?.energies?.cards??[]).filter(c=>c.name==='Psychic Energy').length;
const occupied=x=>!!pokemon(x);
const allThorns=o=>full(o?.active)==='Iron Thorns ex TWM'&&o.bench.filter(occupied).every(x=>full(x)==='Iron Thorns ex TWM');
// Ordered choices, with no arbitrary hand-size or deck-identity lookahead.
// This intervention only applies if there is an actionable energy drought.
function energyDrought({handEnergy,manualAvailable,ownDeck,turn,control,hasAttacker}){
 return handEnergy===0&&manualAvailable&&ownDeck>4&&turn<=12&&!control&&hasAttacker;
}
function arvenPair({items,tools,validate,itemNames,toolNames}){
 // Validate the final combination, not a single category in isolation:
 // an actual Arven prompt can impose combined selection constraints.
 for(const n of itemNames)for(const item of items.filter(x=>x.name===n)){
  for(const t of toolNames)for(const tool of tools.filter(x=>x.name===t))
   if(validate([item,tool]))return [item,tool];
  for(const tool of tools)if(validate([item,tool]))return [item,tool];
  if(validate([item]))return [item];
 }
 return null;
}
function wallPivotPlan({activeWall,ownBench,opponentBench,itemAvailable,retreatLegal,allThorns:thorns}){
 if(activeWall||!thorns||!itemAvailable||retreatLegal)return null;
 const own=ownBench.filter(x=>x.wall).sort((a,b)=>b.energy-a.energy||Number(b.hood)-Number(a.hood)||a.damage-b.damage||a.index-b.index)[0];
 const opp=opponentBench.filter(x=>x.thorns).sort((a,b)=>a.energy-b.energy||Number(a.jammer)-Number(b.jammer)||b.damage-a.damage||a.index-b.index)[0];
 return own&&opp?{ownIndex:own.index,oppIndex:opp.index}:null;
}
function installConnectorConversionV16(ai,seat){
 const {PlayCardAction,PlayerType,SlotType}=engine('game/store/actions/play-card-action');
 const {RetreatAction}=engine('game/store/actions/game-actions');
 const {ResolvePromptAction}=engine('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=engine('game/store/prompts/choose-cards-prompt');
 const {ChoosePokemonPrompt}=engine('game/store/prompts/choose-pokemon-prompt');
 const {GamePhase}=engine('game/store/state/state');
 const {GameMessage}=engine('game/game-message');
 const {TrainerType,CardTag}=engine('game/store/card/card-types');
 const original=ai.decodeNextAction.bind(ai),id=seat===0?101:202,audit=[];
 const get=(p,n)=>p.hand.cards.find(c=>c.name===n);
 const other=(s,p)=>s.players.find(x=>x.id!==p.id);
 const own=p=>[p.active,...p.bench].filter(occupied);
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)}catch{return false}};
 const drought=(s,p)=>energyDrought({handEnergy:p.hand.cards.filter(c=>c.name==='Psychic Energy').length,manualAvailable:p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards,ownDeck:p.deck.cards.length,turn:s.turn,control:controlSeen(s,p)||allThorns(other(s,p)),hasAttacker:own(p).some(x=>[V,MAX,CLEF,WALL].includes(full(x)))});
 const hasTool=(x,n)=>toolCards(x).some(c=>c.name===n);
 const host=x=>[CardTag.POKEMON_V,CardTag.POKEMON_VMAX,CardTag.POKEMON_VSTAR,CardTag.POKEMON_VUNION].filter(x=>x!==undefined).some(t=>pokemon(x)?.tags?.includes(t));
 const toolOrder=(p)=>{
  const held=n=>!!get(p,n);
  const fss=!p.usedVSTAR&&own(p).some(x=>host(x)&&!toolCards(x).length)&&!own(p).some(x=>host(x)&&hasTool(x,'Forest Seal Stone'));
  const mobility=(pokemon(p.active)?.retreat?.length??0)>0&&!toolCards(p.active).length;
  return [...(mobility&&!held('Float Stone')?['Float Stone']:[]),...(fss&&!held('Forest Seal Stone')?['Forest Seal Stone']:[]),'Stealthy Hood','Float Stone','Forest Seal Stone'];
 };
 let pending=null,turn=-1,failed=false,energySearchPending=false;
 function play(s,p,n,why,extra={}){
  const c=get(p,n);if(!c)return;
  const a=new PlayCardAction(id,p.hand.cards.indexOf(c),board);
  if(valid(s,a)){audit.push({turn:s.turn,why,card:n,...extra});return a;}
 }
 function resolve(s,p,q){
  const o=other(s,p);
  if(pending&&q instanceof ChoosePokemonPrompt&&q.slots.includes(SlotType.BENCH)){
   if(q.playerType===PlayerType.TOP_PLAYER){const x=o.bench[pending.oppIndex];if(x&&full(x)==='Iron Thorns ex TWM'&&q.validate([x],s)){audit.push({turn:s.turn,why:'v16-wall-prime-opponent',index:pending.oppIndex});return new ResolvePromptAction(q.id,[x]);}}
   if(q.playerType===PlayerType.BOTTOM_PLAYER){const x=p.bench[pending.ownIndex];if(x&&full(x)===WALL&&q.validate([x],s)){audit.push({turn:s.turn,why:'v16-wall-prime-self',index:pending.ownIndex});pending=null;return new ResolvePromptAction(q.id,[x]);}}
  }
  if(energySearchPending&&q instanceof ChooseCardsPrompt&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
   energySearchPending=false;
   const c=q.cards.cards.find(c=>c.name==='Psychic Energy'&&q.validate([c],s));
   if(c){audit.push({turn:s.turn,why:'v16-arven-energy-conversion',selected:c.fullName});return new ResolvePromptAction(q.id,[c]);}
   // A restricted search can legally fail to find. Do not retry blindly.
   if(q.validate([],s))return new ResolvePromptAction(q.id,[]);
  }
  if(q instanceof ChooseCardsPrompt&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_ONE_ITEM_AND_ONE_TOOL_TO_HAND&&drought(s,p)){
   const xs=q.cards.cards;
   // Fog Crystal is preferred to an inert Battle Compressor in an
   // immediate Energy drought. Night Stretcher is a fallback only if
   // an actual Psychic Energy is already public in our discard.
   const names=get(p,'Fog Crystal')?[]:['Fog Crystal'];
   if(!get(p,'Night Stretcher')&&p.discard.cards.some(c=>c.name==='Psychic Energy'))names.push('Night Stretcher');
   const pair=arvenPair({items:xs.filter(c=>c.trainerType===TrainerType.ITEM),tools:xs.filter(c=>c.trainerType===TrainerType.TOOL),validate:a=>q.validate(a,s),itemNames:names,toolNames:toolOrder(p)});
   if(pair){audit.push({turn:s.turn,why:'v16-arven-actionable-energy',selected:pair.map(c=>c.fullName)});return new ResolvePromptAction(q.id,pair);}
  }
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id);if(!p)return original(s);
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);if(q)return resolve(s,p,q)||original(s);
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return original(s);
  if(turn!==s.turn){turn=s.turn;failed=false;}
  pending=null;energySearchPending=false;
  const o=other(s,p),wallIndex=p.bench.findIndex(x=>full(x)===WALL);
  if(!failed&&allThorns(o)&&full(p.active)!==WALL&&wallIndex>=0&&get(p,'Prime Catcher')&&!p.cannotPlayItemCards&&o.bench.some(occupied)){
   const ownBench=p.bench.map((x,index)=>({index,wall:full(x)===WALL,energy:countP(x),hood:hasTool(x,'Stealthy Hood'),damage:x.damage??0}));
   const opponentBench=o.bench.map((x,index)=>({index,thorns:full(x)==='Iron Thorns ex TWM',energy:x.energies?.cards?.length??0,jammer:hasTool(x,'Tool Jammer'),damage:x.damage??0}));
   const retreatLegal=p.retreatedTurn!==s.turn&&valid(s,new RetreatAction(id,wallIndex));
   const plan=wallPivotPlan({activeWall:false,ownBench,opponentBench,itemAvailable:true,retreatLegal,allThorns:true});
   if(plan){const a=play(s,p,'Prime Catcher','v16-wall-prime-rescue',plan);if(a){pending=plan;return a;}failed=true;}
  }
  // Existing lower layers already search for energy during ordinary
  // engine play. Intervene only when Arven actually selected a live Fog
  // Crystal this turn and its use would convert the missing attachment.
  const justSelected=audit.some(x=>x.turn===s.turn&&x.why==='v16-arven-actionable-energy'&&x.selected.some(n=>n.startsWith('Fog Crystal')));
  const converted=audit.some(x=>x.turn===s.turn&&x.why==='v16-arven-fog-crystal');
  if(justSelected&&!converted&&drought(s,p)&&!p.cannotPlayItemCards){
   const a=play(s,p,'Fog Crystal','v16-arven-fog-crystal');if(a){energySearchPending=true;return a;}
  }
  return original(s);
 };
 return audit;
}
module.exports={installConnectorConversionV16,energyDrought,arvenPair,wallPivotPlan};
