'use strict';
// A single-prize opening bridge, not an unconditional full-game lock pilot.
// Read only own visible state, public board and native search prompt contents.
const path=require('node:path');
const P='Phantump BKP',T='Trevenant XY',V='Shadow Rider Calyrex V CRE',MAX='Shadow Rider Calyrex VMAX CRE',CLEF="Lillie's Clefairy ex JTG";
const cards=x=>Array.isArray(x)?x:x?.cards??[],pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName;
const rows=p=>[p.active,...p.bench].filter(pk),same=(c,n)=>c?.fullName===n||c?.name===n;
function selectStart(hand,validate){
 const a=hand.find(c=>same(c,P));if(!a)return null;
 const choices=[a,...hand.filter(c=>same(c,V)).slice(0,2),...hand.filter(c=>same(c,CLEF)).slice(0,1)];
 // Preserve core bench room and do not burn Wonder Tag during setup.
 for(let n=choices.length;n>=1;n--)if(validate(choices.slice(0,n)))return choices.slice(0,n);
 return null;
}
function forestGoal({turn,active,core,blocked,remaining,enemyReady,freePivot}){
 if(turn>4||blocked||remaining<=0||enemyReady)return false;
 return active===P||(turn<=2&&core&&freePivot);
}
function chooseSearch(xs,target,validate){
 const c=xs.find(c=>same(c,target)&&validate([c]));return c?[c]:validate([])?[]:null;
}
function installForestBridge(ai,seat){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {AttackAction,RetreatAction}=native('game/store/actions/game-actions');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {GameMessage}=native('game/game-message');
 const {Stage}=native('game/store/card/card-types');
 const {StateUtils}=native('game/store/state-utils');
 const {toolCards}=require('../2026-11/agent48-control-mobility.cjs');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const loc=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index}),board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0},active=loc(SlotType.ACTIVE);
 const hand=(p,n)=>cards(p.hand).find(c=>same(c,n));
 const known=(p,n)=>[...rows(p).flatMap(cards),...cards(p.hand),...cards(p.discard),...cards(p.lostzone??p.lostZone)].filter(c=>same(c,n)).length;
 const open=(s,p)=>p.bench.map((x,i)=>({x,i})).filter(({x,i})=>i<(st(s)==='Sky Field'?8:5)&&!pk(x)&&!cards(x).length);
 const valid=(s,a)=>{try{return ai.isValidAction(s,a)===true}catch{return false}};
 let turn=-1,tried=new Set(),pending=null;
 function emit(s,a,key,why,next=null){
  if(tried.has(key))return null;tried.add(key);
  if(!valid(s,a))return null;pending=next;audit.push({turn:s.turn,why});return a;
 }
 function play(s,p,n,t,why,next=null){const c=hand(p,n);return c?emit(s,new PlayCardAction(id,cards(p.hand).indexOf(c),t),n+':'+JSON.stringify(t),why,next):null;}
 function resolve(s,p,q){
  if(!(q instanceof ChooseCardsPrompt))return null;
  const validate=x=>{try{return q.validate(x,s)===true}catch{return false}};
  let chosen=null,why=null;
  if(q.cards===p.hand&&q.message===GameMessage.CHOOSE_STARTING_POKEMONS){
   chosen=selectStart(cards(q.cards),validate);why='forest-start';
  }else if(q.cards===p.deck&&pending&&q.message===pending.message){
   chosen=chooseSearch(cards(q.cards),pending.target,validate);why=pending.target===T?'forest-evolution-selected':'forest-search-selected';
  }
  if(chosen===null)return null;
  audit.push({turn:s.turn,why,selected:chosen.length>0});return new ResolvePromptAction(q.id,chosen);
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);if(q)return resolve(s,p,q)||old(s);
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  if(turn!==s.turn){turn=s.turn;tried=new Set();}pending=null;
  if(s.turn>4)return old(s);
  const stadium=st(s),core=rows(p).some(x=>[V,MAX].includes(full(x)));
  const blocked=[...rows(p),...rows(o)].some(y=>pk(y)?.powers?.some(q=>q.name==='Garbotoxin')&&toolCards(y).length)||['Galarian Weezing','Wobbuffet'].includes(pk(o.active)?.name);
  // A fully powered evolved attacker is too late to make the opening gamble.
  const enemyReady=rows(o).some(x=>/^Regidrago VSTAR$/.test(pk(x)?.name??'')&&cards(x.energies).reduce((n,c)=>n+(c.name==='Double Dragon Energy'&&stadium!=='Temple of Sinnoh'?2:1),0)>=3);
  const freePivot=p.retreatedTurn!==s.turn&&!p.active?.cannotRetreatNextTurn&&!p.active?.specialConditions?.length&&!toolCards(o.active).some(c=>c.name==='Tool Jammer')&&((pk(p.active)?.retreat?.length??99)===0||(stadium!=='Jamming Tower'&&toolCards(p.active).some(c=>c.name==='Float Stone'))||(pk(p.active)?.stage===Stage.BASIC&&!['Silent Lab','Path to the Peak'].includes(stadium)&&rows(p).some(y=>full(y)==='Latias ex SSP')));
  const manual=p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards;
  const valley=stadium==='Dimension Valley'||p.stadiumPlayedTurn<s.turn&&!p.cannotPlayStadiumCards&&!!hand(p,'Dimension Valley');
  const remaining=2-known(p,T);
  const bench=p.bench.findIndex(x=>full(x)===P);
  if(full(p.active)===P&&s.turn>=3&&p.active.pokemonPlayedTurn<s.turn&&hand(p,T)){
   const a=play(s,p,T,active,'forest-natural-evolve');if(a)return a;
  }
  const want=forestGoal({turn:s.turn,active:full(p.active),core,blocked,remaining,enemyReady,freePivot});
  if(!want)return old(s);
  if(full(p.active)!==P&&s.turn===2&&(valley||manual&&hand(p,'Psychic Energy'))){
   if(bench>=0){const a=emit(s,new RetreatAction(id,bench),'pivot','forest-pivot');if(a)return a;}
   else if(open(s,p).length){
    const a=hand(p,P)?play(s,p,P,loc(SlotType.BENCH,open(s,p)[0].i),'forest-deploy'):!p.cannotPlayItemCards&&known(p,P)<3?play(s,p,'Fog Crystal',board,'forest-basic-search',{target:P,message:GameMessage.CHOOSE_CARD_TO_HAND}):null;
    if(a)return a;
   }
  }
  if(full(p.active)!==P)return old(s);
  if(!core&&open(s,p).length&&hand(p,V)){const a=play(s,p,V,loc(SlotType.BENCH,open(s,p)[0].i),'forest-bench-core');if(a)return a;}
  // Protect own development: if no engine basic in play, search it first.
  if(!core&&open(s,p).length&&!p.cannotPlayItemCards){const a=play(s,p,'Fog Crystal',board,'forest-core-search',{target:V,message:GameMessage.CHOOSE_CARD_TO_HAND});if(a)return a;}
  if(stadium!=='Dimension Valley'&&cards(p.active.energies).length===0){
   if(valley){const a=play(s,p,'Dimension Valley',board,'forest-valley');if(a)return a;}
   if(manual){
    const a=hand(p,'Psychic Energy')?play(s,p,'Psychic Energy',active,'forest-fund'):!p.cannotPlayItemCards?play(s,p,'Fog Crystal',board,'forest-fuel-search',{target:'Psychic Energy',message:GameMessage.CHOOSE_CARD_TO_HAND}):null;
    if(a)return a;
   }
  }
  const a=old(s);
  // Do not end the turn ahead of ordinary draw/bench/evolution plays.
  // Override an attack, pass, or retreat only when Ascension is native legal.
  if(core&&s.turn>=2&&['PassTurnAction','AttackAction','RetreatAction'].includes(a?.constructor.name)){
   const next=emit(s,new AttackAction(id,'Ascension'),'ascend','forest-ascension',{target:T,message:GameMessage.CHOOSE_CARD_TO_EVOLVE});if(next)return next;
  }
  return a;
 };
 return audit;
}
function observeForest(store,seat,ordinal,action,turnBefore,out){
 const s=store.state,p=s.players?.[seat];if(!p)return;
 const x={active:full(p.active)===T,activeSeat:s.activePlayer,turn:s.turn};
 if(JSON.stringify(out.at(-1)?.public)!==JSON.stringify(x))out.push({ordinal,turnBefore,action:action?.constructor.name,public:x});
}
module.exports={selectStart,forestGoal,chooseSearch,installForestBridge,observeForest};
