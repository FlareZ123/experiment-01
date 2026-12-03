'use strict';
// A 300HP starter/draw bridge, not a Psychic acceleration target.
// Retain one per-turn use, use only actor own hand/public board.
const path=require('node:path');
function chooseStarting(cards,existingCount,activeAlreadyPlaced){
 if(activeAlreadyPlaced||existingCount>0||cards.length<2)return cards;
 // If the default selector would strand a lone Lele in front, prefer
 // the available draw tank while preserving the original other choices.
 const i=cards.findIndex(c=>c?.name==='Mega Kangaskhan ex');
 if(i<=0||cards[0]?.name==='Shadow Rider Calyrex V'||cards[0]?.name==='Wobbuffet'||cards[0]?.fullName==='Mimikyu PAL')return cards;
 return [cards[i],...cards.slice(0,i),...cards.slice(i+1)];
}
function installKangaskhanPilot(ai,seat){
 const engine=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {UseAbilityAction}=engine('game/store/actions/game-actions');
 const {PlayerType,SlotType}=engine('game/store/actions/play-card-action');
 const {ResolvePromptAction}=engine('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=engine('game/store/prompts/choose-cards-prompt');
 const {GameMessage}=engine('game/game-message');
 const {GamePhase}=engine('game/store/state/state');
 const original=ai.decodeNextAction.bind(ai),id=seat===0?101:202,audit=[];
 let turn=null,attempted=false;
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id);
  if(!p)return original(s);
  if(turn!==s.turn){turn=s.turn;attempted=false;}
  const q=s.prompts.find(x=>x.result===undefined);
  if(q){
   const a=original(s);
   if(s.phase===GamePhase.SETUP&&q.playerId===id&&q instanceof ChooseCardsPrompt&&q.message===GameMessage.CHOOSE_STARTING_POKEMONS&&q.cards===p.hand&&a instanceof ResolvePromptAction&&a.id===q.id&&Array.isArray(a.result)&&a.result.every(c=>p.hand.cards.includes(c))){
    const active=!!p.active.getPokemonCard();
    const next=chooseStarting(a.result,Number(active)+p.bench.filter(x=>x.getPokemonCard()).length,active);
    if(next!==a.result&&q.validate(next,s)){audit.push({turn:s.turn,reason:'kangaskhan-start',selected:next.map(c=>c.fullName)});return new ResolvePromptAction(q.id,next);}
   }
   return a;
  }
  if(s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return original(s);
  if(!attempted&&p.active.getPokemonCard()?.name==='Mega Kangaskhan ex'&&p.deck.cards.length>=3&&!p.usedRunErrand&&p.hand.cards.length<=8){
   attempted=true;
   const a=new UseAbilityAction(id,'Run Errand',{player:PlayerType.BOTTOM_PLAYER,slot:SlotType.ACTIVE,index:0});
   try{if(ai.isValidAction(s,a)){audit.push({turn:s.turn,reason:'run-errand',handBefore:p.hand.cards.length,deckBefore:p.deck.cards.length});return a;}}catch{}
  }
  return original(s);
 };
 return audit;
}
module.exports={chooseStarting,installKangaskhanPilot};
