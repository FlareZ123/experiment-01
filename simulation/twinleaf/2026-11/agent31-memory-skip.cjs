'use strict';
// Restrict the opponent's *already funded* sole Apex Dragon. Do not spend
// the attack on a projected pre-funding lock; switching/evolution escapes it.
const path=require('node:path');
const UX='Uxie FLI',V='Shadow Rider Calyrex V',MAX='Shadow Rider Calyrex VMAX',CLEF="Lillie's Clefairy ex";
const {missing}=require('./agent31-dimension-breach.cjs');
function goal({turn,opponentActive,opponentEnergy,benchDragos,stadium,effectImmune,ownPrizes,oppPrizes,hasCore,mainAttackAvailable}){
 return turn>=3&&turn<=10&&opponentActive==='Regidrago VSTAR'&&missing(opponentEnergy,stadium==='Temple of Sinnoh')===0&&
  !benchDragos.some(x=>x.name==='Regidrago VSTAR'&&missing(x.energy,stadium==='Temple of Sinnoh')===0)&&
  !effectImmune&&ownPrizes>=2&&oppPrizes>=2&&hasCore&&!mainAttackAvailable;
}
function chooseRoute({active,uxieBench,uxieHeld,freeBench,freePivot,manual,energyHeld,fogHeld,itemAllowed,uxieEnergy,activeEnergy,stadium}){
 const need=stadium.startsWith('Wondrous Labyrinth')?2:1;
 if(active===UX){if(activeEnergy>=need)return 'attack';if(manual&&energyHeld&&activeEnergy+1>=need)return 'fund-active';return null;}
 if(!freePivot)return null;
 if(uxieBench>=0){
  if(uxieEnergy>=need)return 'pivot';
  if(manual&&energyHeld&&uxieEnergy+1>=need)return 'fund-bench';
  return null;
 }
 if(!freeBench||!manual||!energyHeld||need!==1)return null;
 if(uxieHeld)return 'deploy';
 if(fogHeld&&itemAllowed)return 'search';
 return null;
}
function installMemorySkip(ai,seat){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {AttackAction,RetreatAction}=native('game/store/actions/game-actions');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChooseAttackPrompt}=native('game/store/prompts/choose-attack-prompt');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {GameMessage}=native('game/game-message');
 const {StateUtils}=native('game/store/state-utils');
 const {Stage}=native('game/store/card/card-types');
 const {toolCards}=require('./agent48-control-mobility.cjs');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const cards=z=>z?.cards??[],pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName;
 const rows=p=>[p.active,...p.bench].filter(pk);
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const nP=x=>cards(x?.energies).filter(c=>c.name.replace(/^Basic /,'')==='Psychic Energy').length;
 const energies=x=>cards(x?.energies).map(c=>c.name.replace(/^Basic /,''));
 const hand=(p,n)=>cards(p.hand).find(c=>c.name===n||c.fullName===n);
 const valid=(s,a)=>{try{return ai.isValidAction(s,a)===true}catch{return false}};
 const tgt=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 let turn=-1,search=false,failed=false,selection=null,planned=false;
 const emit=(s,a,why,extra={})=>{if(valid(s,a)){audit.push({turn:s.turn,why,...extra});return a;}};
 const play=(s,p,n,why,t=board)=>{const c=hand(p,n);return c&&emit(s,new PlayCardAction(id,cards(p.hand).indexOf(c),t),why,{card:c.fullName});};
 function mainReady(s,p){
  const stadium=st(s),delta=stadium.startsWith('Wondrous Labyrinth')?1:stadium==='Dimension Valley'?-1:0;
  // Never redirect from an already funded primary attacker, even if a
  // temporary damage shield might make a switch attractive.
  return rows(p).some(x=>(pk(x).name===MAX&&nP(x)>=3+delta)||(pk(x).name===CLEF&&nP(x)>=Math.max(1,2+delta)));
 }
 function context(s,p,o){
  const stadium=st(s);
  return {turn:s.turn,opponentActive:pk(o.active)?.name,opponentEnergy:energies(o.active),benchDragos:o.bench.filter(pk).map(x=>({name:pk(x).name,energy:energies(x)})),stadium,
   effectImmune:(stadium!=='Temple of Sinnoh'&&energies(o.active).includes('Mist Energy'))||rows(o).some(x=>pk(x).name==='Espeon VMAX'||pk(x).name==='Rabsca'),
   ownPrizes:p.getPrizeLeft?.()??0,oppPrizes:o.getPrizeLeft?.()??0,hasCore:rows(p).some(x=>[V,MAX].includes(pk(x).name)),mainAttackAvailable:mainReady(s,p)};
 }
 function route(s,p,o){
  if(!goal(context(s,p,o)))return;
  const stadium=st(s),i=p.bench.findIndex(x=>full(x)===UX),j=p.bench.findIndex((x,k)=>k<(stadium==='Sky Field'?8:5)&&!pk(x)&&!cards(x).length);
  // Only free exits; don't burn existing engine funding to pivot.
  const printedFree=(pk(p.active)?.retreat?.length??99)===0;
  const float=toolCards(p.active).some(c=>c.name==='Float Stone')&&stadium!=='Jamming Tower';
  const latias=pk(p.active)?.stage===Stage.BASIC&&rows(p).some(x=>pk(x).name==='Latias ex')&&!['Path to the Peak','Silent Lab'].includes(stadium)&&!rows(o).some(x=>['Garbodor','Alolan Muk','Galarian Weezing','Iron Thorns ex','Klefki'].includes(pk(x).name));
  const freePivot=p.retreatedTurn!==s.turn&&(printedFree||float||latias)&&(i<0||valid(s,new RetreatAction(id,i)));
  const plan=chooseRoute({active:full(p.active),uxieBench:i,uxieHeld:!!hand(p,UX),freeBench:j>=0,freePivot,manual:p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards,energyHeld:!!hand(p,'Psychic Energy'),fogHeld:!!hand(p,'Fog Crystal')&&!failed,itemAllowed:!p.cannotPlayItemCards,uxieEnergy:i<0?0:nP(p.bench[i]),activeEnergy:nP(p.active),stadium});
  if(plan==='attack'){
   const a=emit(s,new AttackAction(id,'Memory Skip'),'memory-skip-attack');if(a){planned=true;return a;}
  }
  if(plan==='fund-active')return play(s,p,'Psychic Energy','memory-skip-fund-active',tgt(SlotType.ACTIVE));
  if(plan==='fund-bench')return play(s,p,'Psychic Energy','memory-skip-fund-bench',tgt(SlotType.BENCH,i));
  if(plan==='pivot')return emit(s,new RetreatAction(id,i),'memory-skip-pivot');
  if(plan==='deploy')return play(s,p,UX,'memory-skip-deploy',tgt(SlotType.BENCH,j));
  if(plan==='search'){const a=play(s,p,'Fog Crystal','memory-skip-search');if(a){search=true;return a;}}
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  // Observe the native restriction on the actual defending Pokémon, not
  // just our requested prompt. Absence of a callback is not success.
  if(selection&&((o.active.cannotUseAttacksNextTurnPending??[]).includes('Apex Dragon')||(o.active.cannotUseAttacksNextTurn??[]).includes('Apex Dragon'))){audit.push({turn:s.turn,why:'memory-skip-observed-native-restriction',declaredTurn:selection});selection=null;}
  if(turn!==s.turn){turn=s.turn;search=false;failed=false;planned=false;if(selection&&s.turn>selection+1)selection=null;}
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
  if(q){
   if(q instanceof ChooseAttackPrompt&&q.message===GameMessage.CHOOSE_ATTACK_TO_DISABLE&&full(p.active)===UX&&pk(o.active)?.name==='Regidrago VSTAR'){
    const a=q.cards.flatMap(c=>c.attacks??[]).find(a=>a.name==='Apex Dragon'&&q.validate(a));
    if(a){audit.push({turn:s.turn,why:'memory-skip-select-apex',planned});selection=s.turn;return new ResolvePromptAction(q.id,a);}
   }
   if(search&&q instanceof ChooseCardsPrompt&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
    search=false;failed=true;const c=cards(q.cards).find(x=>x.fullName===UX&&q.validate([x],s));
    if(c){audit.push({turn:s.turn,why:'memory-skip-search-found'});return new ResolvePromptAction(q.id,[c]);}
    if(q.validate([],s))return new ResolvePromptAction(q.id,[]);
   }
   return old(s);
  }
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  if(search){search=false;failed=true;}
  return route(s,p,o)||old(s);
 };
 return audit;
}
module.exports={goal,chooseRoute,installMemorySkip};
