'use strict';
// A low-slot first-attack Item lock, with native legality and owner-visible state.
// Keep ordinary Shadow Rider policy outside a narrow opening window.
const path=require('node:path');
const B='Budew ASC',V='Shadow Rider Calyrex V CRE',MAX='Shadow Rider Calyrex VMAX CRE',CLEF="Lillie's Clefairy ex JTG";
const cards=x=>Array.isArray(x)?x:x?.cards??[],pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName;
const rows=p=>[p.active,...p.bench].filter(pk),same=(c,n)=>c?.fullName===n||c?.name===n;
function selectStart(hand,validate){
 const a=hand.find(c=>same(c,B));if(!a)return null;
 const core=hand.filter(c=>same(c,V)).slice(0,2);
 // A lock with no path to a real engine is an attractive but fragile trap.
 if(!core.length&&!hand.some(c=>['Fog Crystal','Mysterious Treasure','Nest Ball'].includes(c.name)))return null;
 const choices=[a,...core,...hand.filter(c=>same(c,CLEF)).slice(0,1)];
 for(let n=choices.length;n>=1;n--)if(validate(choices.slice(0,n)))return choices.slice(0,n);
 return null;
}
function chooseSearch(xs,target,validate){
 const c=xs.find(c=>same(c,target)&&validate([c]));return c?[c]:validate([])?[]:null;
}
function lockGoal({turn,core,active,enemy,enemyReady,ownReady}){
 if(turn<2||turn>3||!core||enemyReady||ownReady)return false;
 if(enemy.some(n=>/Iron Thorns|Snorlax|Mimikyu|Noivern/.test(n)))return false;
 // Unknown support-only boards remain valid opening targets. No source-rank oracle.
 return active===B||turn===2;
}
function installBudewBridge(ai,seat,{copies=1}={}){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {AttackAction,RetreatAction}=native('game/store/actions/game-actions');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {GameMessage}=native('game/game-message');
 const {StateUtils}=native('game/store/state-utils');
 const {toolCards}=require('../2026-11/agent48-control-mobility.cjs');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const loc=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index}),board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const hand=(p,n)=>cards(p.hand).find(c=>same(c,n));
 const known=(p,n)=>[...rows(p).flatMap(cards),...cards(p.hand),...cards(p.discard),...cards(p.lostzone??p.lostZone)].filter(c=>same(c,n)).length;
 const open=(s,p)=>p.bench.map((x,i)=>({x,i})).filter(({x,i})=>i<(st(s)==='Sky Field'?8:5)&&!pk(x)&&!cards(x).length);
 const valid=(s,a)=>{try{return !!ai.isValidAction(s,a)}catch{return false}};
 let turn=-1,tried=new Set(),pending=null;
 function emit(s,a,key,why,next=null){
  if(tried.has(key))return null;tried.add(key);
  if(!valid(s,a))return null;pending=next;audit.push({turn:s.turn,why});return a;
 }
 function play(s,p,n,t,why,next=null){const c=hand(p,n);return c?emit(s,new PlayCardAction(id,cards(p.hand).indexOf(c),t),n+':'+JSON.stringify(t),why,next):null;}
 function resolve(s,p,q){
  if(!(q instanceof ChooseCardsPrompt))return null;
  const validate=x=>{try{return !!q.validate(x,s)}catch{return false}};
  let chosen=null,why=null;
  if(q.cards===p.hand&&q.message===GameMessage.CHOOSE_STARTING_POKEMONS){
   chosen=selectStart(cards(q.cards),validate);why='budew-start';
  }else if(q.cards===p.deck&&pending){
   chosen=chooseSearch(cards(q.cards),pending,validate);why=pending===B?'budew-search-selected':'budew-core-selected';
  }
  if(chosen===null)return null;
  pending=null;audit.push({turn:s.turn,why,selected:chosen.length>0});return new ResolvePromptAction(q.id,chosen);
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);if(q)return resolve(s,p,q)||old(s);
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  if(turn!==s.turn){turn=s.turn;tried=new Set();}pending=null;
  if(s.turn>3)return old(s);
  const stadium=st(s),coreRows=rows(p).filter(x=>[V,MAX].includes(full(x))),core=coreRows.length>0,enemy=rows(o).map(x=>pk(x)?.name??'');
  const units=x=>cards(x.energies).reduce((n,c)=>n+(c.name==='Double Dragon Energy'&&stadium!=='Temple of Sinnoh'?2:1),0);
  const enemyReady=rows(o).some(x=>(/Regidrago VSTAR/.test(pk(x)?.name??'')&&units(x)>=3)||(/Clefairy ex/.test(pk(x)?.name??'')&&units(x)>=(stadium==='Dimension Valley'?1:2)));
  const ownReady=rows(p).some(x=>full(x)===MAX&&units(x)>=(stadium==='Dimension Valley'?2:3)||full(x)===CLEF&&units(x)>=(stadium==='Dimension Valley'?1:2));
  if(full(p.active)===B&&!core&&open(s,p).length){
   const a=hand(p,V)?play(s,p,V,loc(SlotType.BENCH,open(s,p)[0].i),'budew-bench-core'):
    !p.cannotPlayItemCards?play(s,p,'Nest Ball',board,'budew-core-nest',V)||play(s,p,'Fog Crystal',board,'budew-core-fog',V):null;
   if(a)return a;
  }
  const want=lockGoal({turn:s.turn,core,active:full(p.active),enemy,enemyReady,ownReady});
  if(!want)return old(s);
  if(full(p.active)!==B){
   // No manual energy expenditure to retreat into a 30-HP bridge.
   const freePivot=p.retreatedTurn!==s.turn&&!p.active?.cannotRetreatNextTurn&&!p.active?.specialConditions?.length&&((pk(p.active)?.retreat?.length??99)===0||(stadium!=='Jamming Tower'&&!toolCards(o.active).some(c=>c.name==='Tool Jammer')&&toolCards(p.active).some(c=>c.name==='Float Stone')));
   if(!freePivot)return old(s);
   const i=p.bench.findIndex(x=>full(x)===B);
   if(i>=0){const a=emit(s,new RetreatAction(id,i),'pivot','budew-pivot');if(a)return a;}
   else if(open(s,p).length){
    const a=hand(p,B)?play(s,p,B,loc(SlotType.BENCH,open(s,p)[0].i),'budew-deploy'):
     !p.cannotPlayItemCards&&known(p,B)<copies?play(s,p,'Nest Ball',board,'budew-nest',B):null;
    if(a)return a;
   }
   return old(s);
  }
  if(p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards&&hand(p,'Psychic Energy')){
   const i=p.bench.findIndex(x=>full(x)===V&&cards(x.energies).length===0);
   if(i>=0){const a=play(s,p,'Psychic Energy',loc(SlotType.BENCH,i),'budew-fund-core');if(a)return a;}
  }
  const a=old(s);
  if(['PassTurnAction','AttackAction','RetreatAction'].includes(a?.constructor.name)){
   const next=emit(s,new AttackAction(id,'Itchy Pollen'),'pollen','budew-item-lock');if(next)return next;
  }
  return a;
 };
 return audit;
}
module.exports={selectStart,chooseSearch,lockGoal,installBudewBridge};
