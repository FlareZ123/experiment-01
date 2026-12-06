'use strict';
// A committed Star Alchemy search is not a blank check: preserve the first
// real attack-denial window when the Active core is stranded.
const path=require('node:path');
function denialWindow(x){return x.turn>=2&&x.turn<=4&&x.activeCore&&x.activeEnergy===0&&x.max===0&&x.cores<=1&&x.dde&&!x.temple&&!x.stadiumSpent&&!x.shadowMistReady;}
function installSealDenial({seat,deckIds}){
 const id=seat===0?101:202,audit=[];let store,bot,old,pending=null,last=null,denialTurn=-1;
 const cards=x=>x?.cards??[],pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName,owned=p=>[p.active,...p.bench].filter(pk),energy=x=>cards(x?.energies).length;
 function attachStore(s){store=s;}
 function onDispatched(s,a,ordinal,actor,turnBefore){if(last&&actor===seat){audit.push({...last.row,ordinal,dispatched:a===last.action});last=null;}}
 function attachAgent(ai){bot=ai;old=ai.decodeNextAction;
  const engine=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
  const {ChooseCardsPrompt}=engine('game/store/prompts/choose-cards-prompt'),{ResolvePromptAction}=engine('game/store/actions/resolve-prompt-action'),{PlayCardAction,PlayerType,SlotType}=engine('game/store/actions/play-card-action'),{GamePhase}=engine('game/store/state/state'),{StateUtils}=engine('game/store/state-utils');
  const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
  const valid=(s,a)=>{try{return ai.isValidAction(s,a)===true}catch{return false}};
  const proposal=(s,a,why,extra={})=>{last={action:a,row:{turn:s.turn,why,...extra}};return a;};
  const facts=(s,p,o)=>({turn:s.turn,activeCore:full(p.active)==='Shadow Rider Calyrex V CRE',activeEnergy:energy(p.active),max:owned(p).filter(x=>full(x)==='Shadow Rider Calyrex VMAX CRE').length,cores:owned(p).filter(x=>full(x)==='Shadow Rider Calyrex V CRE').length,dde:owned(o).some(x=>/^Regidrago V(?:STAR)?$/.test(pk(x)?.name??'')&&cards(x.energies).some(c=>c.name==='Double Dragon Energy')),temple:StateUtils.getStadiumCard(s)?.name==='Temple of Sinnoh',stadiumSpent:p.stadiumPlayedTurn>=s.turn||p.cannotPlayStadiumCards,shadowMistReady:energy(p.active)>=1});
  const resolve=(s,q,picks,why)=>{try{if(q.validate(picks,s))return proposal(s,new ResolvePromptAction(q.id,picks),why,{selected:picks.map(c=>c.fullName)});}catch{}return null;};
  ai.decodeNextAction=function(s){
   if(s!==store.state)return old.call(ai,s);
   if(last){audit.push({...last.row,dispatched:false,reason:'superseded'});last=null;}
   const p=s.players[seat],o=s.players[1-seat];if(!p||!o)return old.call(ai,s);
   const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
   if(q){
    if(q instanceof ChooseCardsPrompt&&q.cards===p.deck&&pending?.turn===s.turn){
     const pool=cards(q.cards);
     if(pending.kind==='stone'){pending=null;const temple=pool.find(c=>c.name==='Temple of Sinnoh');if(temple){const a=resolve(s,q,[temple],'star-alchemy-denial');if(a){denialTurn=s.turn;return a;}}}
     else if(pending.kind==='arven'){pending=null;const item=pool.find(c=>c.name==='Fog Crystal'),tool=pool.find(c=>c.name==='Float Stone');if(item){for(const v of [tool?[item,tool]:[item],[item]]){const a=resolve(s,q,v,'arven-board-survival');if(a)return a;}}}
    }
    return old.call(ai,s);
   }
   if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.activePlayer!==seat)return old.call(ai,s);
   pending=null;const x=facts(s,p,o),hand=cards(p.hand);
   if(denialWindow(x)){const i=hand.findIndex(c=>c.name==='Temple of Sinnoh');if(i>=0){const a=new PlayCardAction(id,i,board);if(valid(s,a)){denialTurn=s.turn;return proposal(s,a,'play-temple-before-pass');}}}
   const a=old.call(ai,s);
   if(denialWindow(x)&&a?.constructor?.name==='UseAbilityAction'&&a.name==='Star Alchemy'&&!hand.some(c=>c.name==='Temple of Sinnoh')&&deckIds.includes('Temple of Sinnoh ASR'))pending={kind:'stone',turn:s.turn};
   if(denialTurn===s.turn&&a?.constructor?.name==='PlayCardAction'&&hand[a.handIndex]?.name==='Arven'&&owned(p).length<=3&&!hand.some(c=>['Fog Crystal','Mysterious Treasure'].includes(c.name)))pending={kind:'arven',turn:s.turn};
   return a;
  };
 }
 function close(){if(bot)bot.decodeNextAction=old;}
 return {attachStore,attachAgent,onDispatched,close,audit,version:'agent31-seal-denial-v1'};
}
module.exports={denialWindow,installSealDenial};
