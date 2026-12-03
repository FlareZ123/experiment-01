'use strict';
// Preserve an entry-trigger Basic in the opening hand when at least two
// bodies will still be in play. This is a conservative setup-only overlay;
// do not change starter priority, reserve other cards, or inspect opponent.
const path=require('node:path');
const TRIGGERS=new Set(['Tapu Lele-GX GRI','Radiant Eternatus CRZ']);
function reserveFromSetup(selected,existingCount,activeAlreadyPlaced){
 if(!Array.isArray(selected)||!Number.isSafeInteger(existingCount)||existingCount<0)return selected;
 const next=selected.slice();
 for(let i=next.length-1;i>=0;i--){
  // When the Active has not been chosen yet, index 0 is the starter.
  if(!activeAlreadyPlaced&&i===0)continue;
  if(TRIGGERS.has(next[i]?.fullName)&&existingCount+next.length>2)next.splice(i,1);
 }
 return next;
}
function installSetupEntryReserve(ai,seat){
 const engine=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {ResolvePromptAction}=engine('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=engine('game/store/prompts/choose-cards-prompt');
 const {GameMessage}=engine('game/game-message');
 const {GamePhase}=engine('game/store/state/state');
 const original=ai.decodeNextAction.bind(ai),id=seat===0?101:202,audit=[];
 ai.decodeNextAction=function(state){
  const p=state.players.find(x=>x.id===id);
  const q=state.prompts.find(x=>x.result===undefined);
  if(!p||state.phase!==GamePhase.SETUP||!q||q.playerId!==id||
    !(q instanceof ChooseCardsPrompt)||q.message!==GameMessage.CHOOSE_STARTING_POKEMONS||q.cards!==p.hand)return original(state);
  const a=original(state);
  if(!(a instanceof ResolvePromptAction)||a.id!==q.id||!Array.isArray(a.result)||
    !a.result.every(c=>p.hand.cards.includes(c)))return a;
  const activeAlreadyPlaced=Boolean(p.active.getPokemonCard());
  const existingCount=Number(activeAlreadyPlaced)+p.bench.filter(x=>x.getPokemonCard()).length;
  const next=reserveFromSetup(a.result,existingCount,activeAlreadyPlaced);
  if(next.length===a.result.length||!q.validate(next,state))return a;
  const reserved=a.result.filter(c=>!next.includes(c)).map(c=>c.fullName);
  audit.push({turn:state.turn,reason:'reserve-entry-trigger-at-setup',existingCount,activeAlreadyPlaced,
    baseline:a.result.map(c=>c.fullName),selected:next.map(c=>c.fullName),reserved});
  return new ResolvePromptAction(q.id,next);
 };
 return audit;
}
module.exports={reserveFromSetup,installSetupEntryReserve};
