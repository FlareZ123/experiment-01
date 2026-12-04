'use strict';
// A first-turn engine route, independent of rank/seed, acting-hand/public-board
// only except for native authorized search prompts.
const path=require('node:path');
const V='Shadow Rider Calyrex V CRE',MAX='Shadow Rider Calyrex VMAX CRE',
 RAD='Radiant Eternatus CRZ',LELE='Tapu Lele-GX GRI',FSS='Forest Seal Stone';
const protectedNames=new Set(['Prime Catcher','Forest Seal Stone','Silent Lab','Temple of Sinnoh']);
function carminePlan({turn,hand,hasEngine,hasMax,gateHeld,entryLive,freeSlots,gate}){
 if(turn!==1||hasMax||gateHeld||hand.includes('Shadow Rider Calyrex VMAX')||hand.includes('Shadow Rider Calyrex V')||hand.some(n=>protectedNames.has(n)))return null;
 const n=hand.filter(x=>!['Carmine','Tapu Lele-GX'].includes(x)).length;
 if(n>3||hasEngine&&hand.some(x=>["Lillie's Determination",'Iono'].includes(x)))return null;
 if(hand.includes('Carmine'))return 'draw';
 if(hand.includes('Tapu Lele-GX')&&entryLive&&freeSlots>=(gate?4:1))return 'wonder';
 return null;
}
function gateSealPlan({turn,hasMax,hasGate,gateVisibleUnavailable,entryLive,freeSlots,cheapTreasure,usedVstar,deckCount}){
 return turn===1&&!hasMax&&!hasGate&&!gateVisibleUnavailable&&entryLive&&freeSlots>=3&&!cheapTreasure&&!usedVstar&&deckCount>=3;
}
function installGateOpening(ai,seat,{gate=false,carmine=false}={}){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {UseAbilityAction}=native('game/store/actions/game-actions');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {ConfirmPrompt}=native('game/store/prompts/confirm-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {GameMessage}=native('game/game-message');
 const {StateUtils}=native('game/store/state-utils');
 const {toolCards}=require('./agent48-control-mobility.cjs');
 const {chooseDrawCard}=require('./agent31-draw-access.cjs');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const cards=x=>x?.cards??[],pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName;
 const rows=p=>[p.active,...p.bench].filter(pk);
 const tgt=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const loc=p=>[{x:p.active,t:tgt(SlotType.ACTIVE)},...p.bench.map((x,i)=>({x,t:tgt(SlotType.BENCH,i)}))].filter(r=>pk(r.x));
 const live=(s,p,o)=>!['Path to the Peak','Silent Lab'].includes(StateUtils.getStadiumCard(s)?.name??'')&&
 !['Iron Thorns ex','Galarian Weezing','Klefki'].includes(pk(o.active)?.name)&&pk(p.active)?.name!=='Klefki'&&
 ![...rows(p),...rows(o)].some(x=>pk(x)?.powers?.some(q=>q.name==='Power of Alchemy'||q.name==='Garbotoxin'&&toolCards(x).length>0));
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)}catch{return false}};
 const emit=(s,a,why,extra={})=>{if(valid(s,a)){audit.push({turn:s.turn,why,...extra});return a;}};
 const play=(s,p,n,why,t=board)=>{const i=cards(p.hand).findIndex(c=>c.name===n||c.fullName===n);return i>=0&&emit(s,new PlayCardAction(id,i,t),why,{card:cards(p.hand)[i].fullName});};
 let pending=null,attemptedWonder=false,failedSeal=false;
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
  if(q){
   if(pending==='wonder'&&q instanceof ConfirmPrompt&&q.message===GameMessage.WANT_TO_USE_ABILITY&&q.validate(true,s)){
    audit.push({turn:s.turn,why:'carmine-wonder-confirm'});return new ResolvePromptAction(q.id,true);
   }
   if(pending&&q instanceof ChooseCardsPrompt&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
    const was=pending;pending=null;
    const c=cards(q.cards).find(x=>(was==='seal'?x.fullName===RAD:x.name==='Carmine')&&q.validate([x],s));
    if(c){audit.push({turn:s.turn,why:was+'-search-result',card:c.fullName});return new ResolvePromptAction(q.id,[c]);}
    if(was==='seal')failedSeal=true;
    const fallback=chooseDrawCard(cards(q.cards),x=>q.validate(x,s));
    if(fallback){audit.push({turn:s.turn,why:was+'-draw-fallback',selected:fallback.map(x=>x.fullName)});return new ResolvePromptAction(q.id,fallback);}
    if(was==='wonder'&&q.validate([],s))return new ResolvePromptAction(q.id,[]);
    return old(s);
   }
   return old(s);
  }
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id||s.turn!==1)return old(s);
  if(pending){if(pending==='seal')failedSeal=true;pending=null;}
  const rs=rows(p),hh=cards(p.hand),names=hh.map(x=>x.name),free=p.bench.filter(x=>!pk(x)&&cards(x).length===0).length;
  const hasMax=rs.some(x=>full(x)===MAX),hasEngine=rs.some(x=>full(x)===V),entryLive=live(s,p,o);
  const plan=carmine&&p.supporterTurn<s.turn&&!p.cannotPlaySupporterCards&&cards(p.deck).length>=5&&carminePlan({turn:s.turn,hand:names,hasEngine,hasMax,gateHeld:hh.some(x=>x.fullName===RAD),entryLive,freeSlots:free,gate});
  if(plan==='draw'||plan==='wonder'){
   // Preserve the turn's manual energy rather than discard it to Carmine.
   if(p.energyPlayedTurn<s.turn&&names.includes('Psychic Energy')){
    for(const r of loc(p).filter(r=>full(r.x)===V)){
     const a=play(s,p,'Psychic Energy','carmine-attach-first',r.t);if(a)return a;
    }
   }
   if(plan==='draw'){
    const a=play(s,p,'Carmine','carmine-first-turn');if(a)return a;
   }else if(!attemptedWonder){
    const i=p.bench.findIndex(x=>!pk(x)&&cards(x).length===0);
    const a=play(s,p,LELE,'carmine-wonder',tgt(SlotType.BENCH,i));if(a){pending='wonder';attemptedWonder=true;return a;}
   }
  }
  const cheapTreasure=!p.cannotPlayItemCards&&names.includes('Mysterious Treasure')&&names.some((n,i)=>n!=='Mysterious Treasure'&&!protectedNames.has(n)&&!['Carmine','Psychic Energy','Shadow Rider Calyrex V','Shadow Rider Calyrex VMAX',"Lillie's Determination",'Iono','Tapu Lele-GX','Radiant Eternatus'].includes(n)&&(!['Fog Crystal','Float Stone','Stealthy Hood','Dimension Valley'].includes(n)||names.lastIndexOf(n)!==names.indexOf(n)));
  if(gate&&!failedSeal&&gateSealPlan({turn:s.turn,hasMax,hasGate:hh.some(x=>x.fullName===RAD),gateVisibleUnavailable:rs.some(x=>full(x)===RAD)||[...cards(p.discard),...cards(p.lostzone)].some(x=>x.fullName===RAD),entryLive,freeSlots:free,cheapTreasure,usedVstar:p.usedVSTAR,deckCount:cards(p.deck).length})){
   const hosts=loc(p).filter(r=>full(r.x)===V);
   for(const r of hosts.filter(r=>toolCards(r.x).some(x=>x.name===FSS))){
    const a=emit(s,new UseAbilityAction(id,'Star Alchemy',r.t),'gate-seal-search');if(a){pending='seal';return a;}
   }
   for(const r of hosts.filter(r=>!toolCards(r.x).length).sort((a,b)=>Number(a.x===p.active)-Number(b.x===p.active))){
    const a=play(s,p,FSS,'gate-seal-host',r.t);if(a)return a;
   }
  }
  return old(s);
 };
 return audit;
}
module.exports={carminePlan,gateSealPlan,installGateOpening};
