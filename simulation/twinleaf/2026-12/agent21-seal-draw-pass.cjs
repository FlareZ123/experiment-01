'use strict';
// Consume an otherwise stranded, already-attached Forest Seal Stone only at
// a verified idle pass when the actor has essentially run out of resources.
// No private-zone lookups outside the owner's authorized native search.
const path=require('node:path');
const LILLIE="Lillie's Determination",IONO='Iono',FSS='Forest Seal Stone';
const cards=x=>x?.cards??[],pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName;
const rows=p=>[p.active,...p.bench].filter(pk);
function eligibleDrawNames({copies,publicNames,ownPrizes}){
 const names=[LILLIE,...(ownPrizes>=3?[IONO]:[])];
 return names.filter(n=>(copies[n]??0)>publicNames.filter(x=>x===n).length);
}
function sealDrawGoal({action,turn,handCount,deckCount,canSupport,heldDraw,hasSeal,usedVstar,toolSuppressed,activeAttackLegal,visibleDrago,ownPrizes,oppPrizes,names}){
 return action==='PassTurnAction'&&turn>=2&&handCount<=2&&deckCount>=12&&canSupport&&!heldDraw&&hasSeal&&!usedVstar&&!toolSuppressed&&!activeAttackLegal&&visibleDrago&&ownPrizes>=1&&oppPrizes>=1&&names.length>0;
}
function canSpendSupporter(s,p){return s.turn>1&&p.supporterTurn===0&&!p.cannotPlaySupporterCards;}
function installSealDrawPass(ai,seat,manifestCards){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {AttackAction,UseAbilityAction}=native('game/store/actions/game-actions');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {GameMessage}=native('game/game-message');
 const {StateUtils}=native('game/store/state-utils');
 const {toolCards}=require('../2026-11/agent48-control-mobility.cjs');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const copies=Object.fromEntries([LILLIE,IONO].map(n=>[n,manifestCards.filter(c=>c.name===n).reduce((a,c)=>a+c.count,0)]));
 const valid=(s,a)=>{try{return ai.isValidAction(s,a)===true;}catch{return false;}};
 const support=canSpendSupporter;
 const target=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
 const loc=p=>[{x:p.active,t:target(SlotType.ACTIVE)},...p.bench.map((x,i)=>({x,t:target(SlotType.BENCH,i)}))].filter(r=>pk(r.x));
 const hosts=p=>loc(p).filter(r=>/ V(?:MAX|STAR)?$/.test(pk(r.x)?.name??'')&&toolCards(r.x).some(c=>c.name===FSS));
 let triedTurn=-1,pending=null,pendingPlay=null;
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
  if(q){
   if(pending&&q instanceof ChooseCardsPrompt&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
    const wanted=pending;pending=null;
    for(const n of wanted){
     const c=cards(q.cards).find(c=>c.name===n&&q.validate([c],s));
     if(c){pendingPlay={turn:s.turn,name:n};audit.push({turn:s.turn,why:'seal-draw-search-result',selected:c.fullName});return new ResolvePromptAction(q.id,[c]);}
    }
    audit.push({turn:s.turn,why:'seal-draw-no-eligible-supporter'});
    // Unrestricted Star Alchemy search is mandatory; delegate normal legal fallback.
   }
   return old(s);
  }
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  if(pendingPlay){
   const next=pendingPlay;pendingPlay=null;
   if(next.turn===s.turn&&support(s,p)){
    const index=cards(p.hand).findIndex(c=>c.name===next.name);
    if(index>=0){
     const a=new PlayCardAction(id,index,{player:PlayerType.ANY,slot:SlotType.BOARD,index:0});
     if(valid(s,a)){audit.push({turn:s.turn,why:'seal-draw-play',card:cards(p.hand)[index].fullName});return a;}
    }
   }
  }
  if(pending)pending=null;
  const a=old(s);
  if(a?.constructor.name!=='PassTurnAction'||triedTurn===s.turn)return a;
  const h=cards(p.hand),ownPrizes=p.getPrizeLeft?.()??0;
  const names=eligibleDrawNames({copies,publicNames:[...h,...cards(p.discard),...cards(p.lostzone)].map(c=>c.name),ownPrizes});
  const hs=hosts(p);
  const input={action:a.constructor.name,turn:s.turn,handCount:h.length,deckCount:cards(p.deck).length,canSupport:support(s,p),heldDraw:h.some(c=>[LILLIE,IONO].includes(c.name)),hasSeal:hs.length>0,usedVstar:p.usedVSTAR===true,toolSuppressed:p.stadiumAndToolHaveNoEffectTurnsRemaining>0||StateUtils.getStadiumCard(s)?.name==='Jamming Tower',
   activeAttackLegal:(pk(p.active)?.attacks??[]).some(x=>valid(s,new AttackAction(id,x.name))),visibleDrago:rows(o).some(x=>/^Regidrago V(?:STAR)?$/.test(pk(x)?.name??'')),ownPrizes,oppPrizes:o.getPrizeLeft?.()??0,names};
  if(!sealDrawGoal(input))return a;
  triedTurn=s.turn;
  for(const r of hs){
   const b=new UseAbilityAction(id,'Star Alchemy',r.t);
   if(valid(s,b)){pending=names;audit.push({turn:s.turn,why:'seal-draw-idle-pass',host:full(r.x),...input});return b;}
  }
  return a;
 };
 return audit;
}
module.exports={eligibleDrawNames,sealDrawGoal,canSpendSupporter,installSealDrawPass};
