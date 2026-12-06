'use strict';
// A starting Lele has not furnished Wonder Tag. A legal Penny pickup can
// transform it into a draw connector and promote the already powered tax ex.
// Competing retreat-only policy preserves the Supporter for the next turn.
const path=require('node:path');
const LELE='Tapu Lele-GX GRI',ESP='Espathra ex PAF',V='Shadow Rider Calyrex V CRE',MAX='Shadow Rider Calyrex VMAX CRE';
const pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName,cards=x=>x?.cards??[];
const psychic=x=>cards(x?.energies).filter(c=>/^(Basic )?Psychic Energy$/.test(c.name)).length;
function eligible(x){
 return x.turn>=2&&x.turn<=4&&x.active===LELE&&x.activePsychic===1&&x.benchEsp===true&&!x.core&&x.ownPrizes===6&&
 x.enemyDrago&&x.enemyDde===1&&x.enemyEnergy<=2&&!x.abilityBlock&&x.hand.includes('Penny')&&
 !x.hand.some(n=>["Lillie's Determination","Iono","Professor's Research","N","Cynthia"].includes(n));
}
function installLeleTax(ai,seat,mode){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {AttackAction,RetreatAction}=native('game/store/actions/game-actions');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChoosePokemonPrompt}=native('game/store/prompts/choose-pokemon-prompt');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {ConfirmPrompt}=native('game/store/prompts/confirm-prompt');
 const {GameMessage}=native('game/game-message');
 const {GamePhase}=native('game/store/state/state');
 const {StateUtils}=native('game/store/state-utils');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0},tgt=i=>({player:PlayerType.BOTTOM_PLAYER,slot:SlotType.BENCH,index:i});
 const valid=(s,a)=>{try{return ai.isValidAction(s,a)===true}catch{return false}};
 let turn=-1,pending=null,attempted=false;
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  if(turn!==s.turn){turn=s.turn;pending=null;attempted=false;}
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
  if(q){
   if(pending==='pickup'&&q instanceof ChoosePokemonPrompt&&q.playerType===PlayerType.BOTTOM_PLAYER){
    if(q.message===GameMessage.CHOOSE_POKEMON_TO_PICK_UP&&q.slots.includes(SlotType.ACTIVE)&&full(p.active)===LELE&&q.validate([p.active],s))return new ResolvePromptAction(q.id,[p.active]);
    if(q.message===GameMessage.CHOOSE_NEW_ACTIVE_POKEMON&&q.slots.includes(SlotType.BENCH)){
     const x=p.bench.find(x=>full(x)===ESP&&psychic(x)>=1&&q.validate([x],s));if(x){pending='rebench';audit.push({turn:s.turn,why:'penny-promote-espathra'});return new ResolvePromptAction(q.id,[x]);}
    }
   }
   if(pending==='wonder'){
    if(q instanceof ConfirmPrompt&&q.message===GameMessage.WANT_TO_USE_ABILITY)return new ResolvePromptAction(q.id,true);
    if(q instanceof ChooseCardsPrompt&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
     const x=["Lillie's Determination",'Iono','Arven'].map(n=>cards(q.cards).find(c=>c.name===n&&q.validate([c],s))).find(Boolean);pending=null;
     const a=x?[x]:[];if(q.validate(a,s)){audit.push({turn:s.turn,why:'penny-wonder-tag',card:x?.name??null});return new ResolvePromptAction(q.id,a);}
    }
   }
   return old(s);
  }
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  const own=[p.active,...p.bench].filter(pk),enemy=[o.active,...o.bench].filter(pk),stadium=StateUtils.getStadiumCard(s)?.name??'',h=cards(p.hand);
  const abilityBlock=['Silent Lab','Path to the Peak'].includes(stadium)||['Iron Thorns ex','Galarian Weezing','Klefki','Wobbuffet'].includes(pk(o.active)?.name)||enemy.some(x=>pk(x)?.powers?.some(a=>['Power of Alchemy','Garbotoxin'].includes(a.name)));
  if(pending==='rebench'&&full(p.active)===ESP&&!abilityBlock){
   const i=h.findIndex(c=>c.fullName===LELE),j=p.bench.findIndex(x=>!pk(x)&&!cards(x).length);
   if(i>=0&&j>=0){const a=new PlayCardAction(id,i,tgt(j));if(valid(s,a)){pending='wonder';audit.push({turn:s.turn,why:'penny-rebench-lele'});return a;}}
   pending=null;
  }
  if(pending==='wonder')pending=null;
  const esp=p.bench.findIndex(x=>full(x)===ESP&&psychic(x)>=1);
  const enemyEnergy=cards(o.active?.energies),x={turn:s.turn,active:full(p.active),activePsychic:psychic(p.active),benchEsp:esp>=0,core:own.some(x=>[V,MAX].includes(full(x))),ownPrizes:p.getPrizeLeft?.(),enemyDrago:/^Regidrago V(?:STAR)?$/.test(pk(o.active)?.name??''),enemyDde:enemyEnergy.filter(c=>c.name==='Double Dragon Energy').length,enemyEnergy:enemyEnergy.length,abilityBlock,hand:h.map(c=>c.name)};
  if(!attempted&&eligible(x)&&p.supporterTurn<s.turn&&!p.cannotPlaySupporterCards&&!['Temple of Sinnoh','Wondrous Labyrinth Prism Star'].includes(stadium)){
   let a;
   if(mode==='penny')a=new PlayCardAction(id,h.findIndex(c=>c.name==='Penny'),board);
   else if(p.retreatedTurn!==s.turn)a=new RetreatAction(id,esp);
   if(a&&valid(s,a)){attempted=true;if(mode==='penny')pending='pickup';audit.push({turn:s.turn,why:'lele-tax-pivot',mode,...x});return a;}
  }
  return old(s);
 };
 return audit;
}
module.exports={eligible,installLeleTax};
