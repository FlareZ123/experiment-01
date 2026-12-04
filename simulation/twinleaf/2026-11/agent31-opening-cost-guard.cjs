'use strict';
// Preserve a live denial Stadium before a one-card search payment;
// optional exact-payment and opening-engine selection repair.
const path=require('node:path');
const V='Shadow Rider Calyrex V CRE',MAX='Shadow Rider Calyrex VMAX CRE',CLEF="Lillie's Clefairy ex JTG",TEMPLE='Temple of Sinnoh',PRIME='Prime Catcher';
const cards=x=>x?.cards??[],pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName;
const rows=p=>[p.active,...p.bench].filter(pk),drago=x=>/^Regidrago V(?:STAR)?$/.test(pk(x)?.name??'');
function proactiveTemple({turn,dragon,templeHeld,stadium,stadiumPlayable,treasureHeld,fullApex}){
 return turn<=3&&dragon&&templeHeld&&stadium!==TEMPLE&&stadiumPlayable&&treasureHeld&&!fullApex;
}
function alternateCost(hand,selected,{dragon,mirror,lock,turn}={}){
 if(turn>4||!((dragon&&selected?.name===TEMPLE)||(dragon||mirror)&&selected?.name===PRIME))return null;
 const n={};for(const c of hand)n[c.name]=(n[c.name]??0)+1;
 const order=['Stealthy Hood','Float Stone','Mysterious Treasure','Fog Crystal',"Lillie's Determination",'Iono','Psychic Energy'];
 for(const name of order){
  const min=name==='Psychic Energy'?3:2;
  if((n[name]??0)>=min&&!(lock&&name==='Stealthy Hood'))return hand.find(c=>c.name===name);
 }
 if(!lock)return hand.find(c=>c.name==='Stealthy Hood')??null;
 return null;
}
function backupSearch({turn,dragon,mirror,active,engineCount,heldVmax,heldV,benchSlots,selected}){
 return turn<=2&&(dragon||mirror)&&active===V&&engineCount===1&&heldVmax&&!heldV&&benchSlots>=2&&selected===CLEF;
}
function installOpeningCostGuard(ai,seat,mode){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {GameMessage}=native('game/game-message');
 const {StateUtils}=native('game/store/state-utils');
 const {apexMissing}=require('./agent48-regidrago-tempo-v17.cjs');
 const {toolCards}=require('./agent48-control-mobility.cjs');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const hand=(p,n)=>cards(p.hand).find(c=>c.name===n||c.fullName===n);
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)}catch{return false}};
 let turn=-1,search=null;
 ai.decodeNextAction=function(s){
   const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
   if(turn!==s.turn){turn=s.turn;search=null;}
   const dragon=rows(o).some(drago),mirror=rows(o).some(x=>[V,MAX,CLEF].includes(full(x)));
   const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
   if(q){
    const a=old(s);
    if(mode!=='cost'||!search||!(q instanceof ChooseCardsPrompt)||a?.constructor.name!=='ResolvePromptAction'||!Array.isArray(a.result)||a.result.length!==1)return a;
    const c=a.result[0];
    if(search==='Mysterious Treasure'&&q.cards===p.hand&&q.message===GameMessage.CHOOSE_CARD_TO_DISCARD){
     const lock=['Iron Thorns ex','Galarian Weezing','Klefki','Wobbuffet'].includes(pk(o.active)?.name)||rows(o).some(x=>pk(x)?.powers?.some(q=>q.name==='Power of Alchemy'||q.name==='Garbotoxin'&&toolCards(x).length>0));
     const alt=alternateCost(cards(q.cards),c,{dragon,mirror,lock,turn:s.turn});
     if(alt&&q.validate([alt],s)){audit.push({turn:s.turn,why:'opening-cost-protected-discard',from:c.fullName,to:alt.fullName});return new ResolvePromptAction(q.id,[alt]);}
    }
    if(q.cards===p.deck&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
     const replace=backupSearch({turn:s.turn,dragon,mirror,active:full(p.active),engineCount:rows(p).filter(x=>[V,MAX].includes(full(x))).length,heldVmax:!!hand(p,MAX),heldV:!!hand(p,V),benchSlots:p.bench.filter(x=>!pk(x)&&!cards(x).length).length,selected:c.fullName});
     search=null;
     if(replace){const v=cards(q.cards).find(x=>x.fullName===V&&q.validate([x],s));if(v){audit.push({turn:s.turn,why:'opening-cost-backup-search',from:c.fullName,to:v.fullName});return new ResolvePromptAction(q.id,[v]);}}
    }
    return a;
   }
   if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
   search=null;
   const tc=hand(p,TEMPLE);
   if(proactiveTemple({turn:s.turn,dragon,templeHeld:!!tc,stadium:st(s),stadiumPlayable:p.stadiumPlayedTurn<s.turn&&!p.cannotPlayStadiumCards,treasureHeld:!!hand(p,'Mysterious Treasure'),fullApex:rows(o).some(x=>pk(x)?.name==='Regidrago VSTAR'&&apexMissing(cards(x.energies).map(c=>c.name),true)===0)})){
    const a=new PlayCardAction(id,cards(p.hand).indexOf(tc),{player:PlayerType.ANY,slot:SlotType.BOARD,index:0});
    if(valid(s,a)){audit.push({turn:s.turn,why:'opening-cost-play-temple-before-payment'});return a;}
   }
   const a=old(s);
   if(a?.constructor.name==='PlayCardAction'){
     const n=cards(p.hand)[a.handIndex]?.name;
     if(['Mysterious Treasure','Fog Crystal'].includes(n))search=n;
   }
   return a;
 };
 return audit;
}
module.exports={proactiveTemple,alternateCost,backupSearch,installOpeningCostGuard};
