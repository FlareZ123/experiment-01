'use strict';
// Preserve an entry ability or deliberately prefetch draw on turn one.
// Only the acting hand and public board inform the decision.
const path=require('node:path');
const {chooseDrawCard}=require('./agent31-draw-access.cjs');
const LELE='Tapu Lele-GX GRI',V='Shadow Rider Calyrex V CRE';
function openingWonderPlan({turn,heldLele,engines,freeSlots,heldDraw,heldArven,energyCount,entryLive}){
  return turn===1&&heldLele&&engines>=2&&freeSlots>=1&&!heldDraw&&!heldArven&&energyCount===0&&entryLive;
}
function installFirstTurnWonder(ai,seat,audit,{mode}){
  if(!['reserve','prefetch'].includes(mode))throw Error('unknown first Wonder mode');
  const engine=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
  const {PlayCardAction,PlayerType,SlotType}=engine('game/store/actions/play-card-action');
  const {ResolvePromptAction}=engine('game/store/actions/resolve-prompt-action');
  const {ChooseCardsPrompt}=engine('game/store/prompts/choose-cards-prompt');
  const {ConfirmPrompt}=engine('game/store/prompts/confirm-prompt');
  const {GamePhase}=engine('game/store/state/state');
  const {GameMessage}=engine('game/game-message');
  const {StateUtils}=engine('game/store/state-utils');
  const {toolCards}=require('./agent48-control-mobility.cjs');
  const cards=x=>x?.cards??[],pokemon=x=>x?.getPokemonCard?.(),rows=p=>[p.active,...p.bench].filter(x=>pokemon(x));
  const id=seat===0?101:202,original=ai.decodeNextAction.bind(ai);
  const free=p=>p.bench.findIndex(x=>!pokemon(x)&&cards(x).length===0);
  const plan=(s,p,o)=>openingWonderPlan({turn:s.turn,heldLele:cards(p.hand).some(c=>c.fullName===LELE),
    engines:rows(p).filter(x=>pokemon(x)?.fullName===V).length,freeSlots:p.bench.filter(x=>!pokemon(x)&&cards(x).length===0).length,
    heldDraw:cards(p.hand).some(c=>["Lillie's Determination",'Iono'].includes(c.name)),
    heldArven:cards(p.hand).some(c=>c.name==='Arven'),energyCount:cards(p.hand).filter(c=>c.name==='Psychic Energy').length,
    entryLive:!['Path to the Peak','Silent Lab'].includes(StateUtils.getStadiumCard(s)?.name??'')&&
      !['Iron Thorns ex','Galarian Weezing','Klefki'].includes(pokemon(o.active)?.name)&&pokemon(p.active)?.name!=='Klefki'&&
      ![...rows(p),...rows(o)].some(x=>pokemon(x)?.powers?.some(q=>q.name==='Power of Alchemy'||q.name==='Garbotoxin'&&toolCards(x).length>0))});
  let pending=false,attempted=false;
  if(mode==='reserve')for(const tactic of ai.tactics??[]){
    if(tactic.constructor.name!=='PlayBasicTactic'||!tactic.useTactic)continue;
    const old=tactic.useTactic.bind(tactic);
    tactic.useTactic=function(s,p){const a=old(s,p),o=s.players.find(x=>x.id!==id);
      if(a&&p.id===id&&o&&cards(p.hand)[a.handIndex]?.fullName===LELE&&plan(s,p,o)){
        audit.push({turn:s.turn,why:'first-wonder-reserve'});return undefined;
      }
      return a;
    };
  }
  ai.decodeNextAction=function(s){
    const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return original(s);
    const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
    if(q){
      if(pending&&q instanceof ConfirmPrompt&&q.message===GameMessage.WANT_TO_USE_ABILITY&&q.validate(true,s)){
        audit.push({turn:s.turn,why:'first-wonder-confirm'});return new ResolvePromptAction(q.id,true);
      }
      if(pending&&q instanceof ChooseCardsPrompt&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
        pending=false;const chosen=chooseDrawCard(cards(q.cards),x=>q.validate(x,s));
        if(chosen){audit.push({turn:s.turn,why:'first-wonder-prefetch-result',selected:chosen.map(c=>c.fullName)});return new ResolvePromptAction(q.id,chosen);}
      }
      return original(s);
    }
    if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return original(s);
    pending=false;
    if(mode==='prefetch'&&!attempted&&plan(s,p,o)){
      attempted=true;
      const i=cards(p.hand).findIndex(c=>c.fullName===LELE);
      const a=new PlayCardAction(id,i,{player:PlayerType.BOTTOM_PLAYER,slot:SlotType.BENCH,index:free(p)});
      try{if(ai.isValidAction(s,a)){pending=true;audit.push({turn:s.turn,why:'first-wonder-prefetch'});return a;}}catch{}
    }
    return original(s);
  };
  return audit;
}
module.exports={openingWonderPlan,installFirstTurnWonder};
