'use strict';
const path=require('node:path');
const V='Shadow Rider Calyrex V CRE',MAX='Shadow Rider Calyrex VMAX CRE',G='Radiant Gardevoir LOR';
const pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName,cards=x=>x?.cards??[],rows=p=>[p.active,...p.bench].filter(pk),nP=x=>cards(x?.energies).filter(c=>c.name==='Psychic Energy').length;
function guardOpportunity({enemyV,locked,core,benchSpace,hasGuard,handFuel,turn}){return enemyV&&!locked&&core>=1&&benchSpace&&!hasGuard&&handFuel&&turn>=2&&turn<=10;}
function charmOpportunity({enemyV,enemyClef,host,toolEmpty,locked,core,energy,turn}){return (enemyV||enemyClef)&&[V,MAX].includes(host)&&toolEmpty&&!locked&&core>=1&&(host===MAX||energy>=1)&&turn>=2;}
function installAttackResilience(ai,seat,{gardevoir=false,charm=false}={}){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {GameMessage}=native('game/game-message');
 const {StateUtils}=native('game/store/state-utils');
 const {TrainerType,CardTag}=native('game/store/card/card-types');
 const {toolCards}=require('./agent48-control-mobility.cjs');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const tgt=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index}),board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const hand=(p,n)=>cards(p.hand).find(c=>c.fullName===n||c.name===n);
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)}catch{return false}};
 const emit=(s,a,why,extra={})=>{if(valid(s,a)){audit.push({turn:s.turn,why,...extra});return a;}};
 const play=(s,p,n,why,t=board)=>{const c=hand(p,n);return c&&emit(s,new PlayCardAction(id,cards(p.hand).indexOf(c),t),why,{card:c.fullName});};
 const hasV=x=>[CardTag.POKEMON_V,CardTag.POKEMON_VSTAR,CardTag.POKEMON_VMAX].some(t=>pk(x)?.hasTag(t));
 function context(s,p,o){
  const own=rows(p),enemy=rows(o),core=own.filter(x=>[V,MAX].includes(full(x))).length,free=p.bench.findIndex((x,i)=>i<(st(s)==='Sky Field'?8:5)&&!pk(x)&&!cards(x).length);
  const enemyV=enemy.some(hasV),enemyClef=enemy.some(x=>pk(x)?.name==="Lillie's Clefairy ex");
  const abilityLock=['Silent Lab','Path to the Peak'].includes(st(s))||['Iron Thorns ex','Galarian Weezing','Klefki'].includes(pk(o.active)?.name)||enemy.some(x=>pk(x)?.powers?.some(q=>q.name==='Power of Alchemy'||q.name==='Garbotoxin'&&toolCards(x).length));
  const toolLock=st(s)==='Jamming Tower'||!!p.stadiumAndToolHaveNoEffectTurnsRemaining||toolCards(o.active).some(c=>c.name==='Tool Jammer');
  return {own,core,free,enemyV,enemyClef,abilityLock,toolLock};
 }
 let turn=-1,pending=false,failed=false,source=null;
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  if(turn!==s.turn){turn=s.turn;pending=false;failed=false;source=null;}
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
  if(q){
   if(pending&&q instanceof ChooseCardsPrompt&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
    pending=false;const c=cards(q.cards).find(c=>c.fullName===G&&q.validate([c],s));
    if(c){audit.push({turn:s.turn,why:'veil-search-result',card:G});return new ResolvePromptAction(q.id,[c]);}
    failed=true;if(q.validate([],s))return new ResolvePromptAction(q.id,[]);
   }
   if(charm&&source==='Arven'&&q instanceof ChooseCardsPrompt&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_ONE_ITEM_AND_ONE_TOOL_TO_HAND){
    const x=context(s,p,o),host=full(p.active),ok=charmOpportunity({enemyV:x.enemyV,enemyClef:x.enemyClef,host,toolEmpty:!toolCards(p.active).length,locked:x.toolLock||x.abilityLock,core:x.core,energy:nP(p.active),turn:s.turn});
    if(ok&&host===MAX&&nP(p.active)>=3&&!hand(p,'Big Charm')){
     const t=cards(q.cards).find(c=>c.name==='Big Charm');
     if(t)for(const n of ['Night Stretcher','Fog Crystal','Prime Catcher','Mysterious Treasure','VS Seeker']){
      const i=cards(q.cards).find(c=>c.name===n&&c.trainerType===TrainerType.ITEM);
      if(i&&q.validate([i,t],s)){audit.push({turn:s.turn,why:'charm-arven',cards:[i.fullName,t.fullName]});return new ResolvePromptAction(q.id,[i,t]);}
     }
    }
   }
   return old(s);
  }
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  const x=context(s,p,o),a=old(s);source=a?.constructor.name==='PlayCardAction'?cards(p.hand)[a.handIndex]?.name:null;
  const guard=guardOpportunity({enemyV:x.enemyV,locked:x.abilityLock,core:x.core,benchSpace:x.free>=0&&x.own.length<5,hasGuard:x.own.some(y=>full(y)===G),handFuel:!!hand(p,'Psychic Energy')||x.own.some(y=>nP(y)>=1),turn:s.turn});
  if(gardevoir&&guard){
   const b=play(s,p,G,'veil-bench',tgt(SlotType.BENCH,x.free));if(b)return b;
   // No speculative deck identity; reserve Fog for this only when the core
   // is already mature/funded and another Psychic remains in hand.
   if(!failed&&!p.cannotPlayItemCards&&hand(p,'Psychic Energy')&&x.own.some(y=>full(y)===MAX&&nP(y)>=2)&&!cards(p.discard).some(c=>c.fullName===G)&&!cards(p.lostzone).some(c=>c.fullName===G)&&['AttackAction','PassTurnAction'].includes(a?.constructor.name)){
    const b=play(s,p,'Fog Crystal','veil-fog');if(b){pending=true;return b;}
   }
  }
  if(charm&&charmOpportunity({enemyV:x.enemyV,enemyClef:x.enemyClef,host:full(p.active),toolEmpty:!toolCards(p.active).length,locked:x.toolLock||x.abilityLock,core:x.core,energy:nP(p.active),turn:s.turn})){
   const b=play(s,p,'Big Charm','charm-active',tgt(SlotType.ACTIVE));if(b)return b;
  }
  return a;
 };
 return audit;
}
module.exports={guardOpportunity,charmOpportunity,installAttackResilience};
