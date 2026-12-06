'use strict';
// A genuine Heavy Ball owner prompt is visible; no prize inspection elsewhere.
const path=require('node:path');
const name=c=>c?.fullName||'';
const cards=z=>z?.cards||[];
const pk=x=>x?.getPokemonCard?.();
const rows=p=>[p.active,...p.bench].filter(pk);
const hp=x=>Math.max(0,Number(pk(x)?.hp||0)+Number(x?.hpBonus||0)-Number(x?.damage||0));
function reserveRisk({ownBoard,activeHp,opponentNames,opponentGengarFunded}){
 const gengar=opponentNames.includes('Gengar & Mimikyu-GX TEU');
 const blast=opponentNames.some(n=>n==='Dusclops PRE'||n==='Dusknoir PRE');
 return ownBoard===1&&(gengar&&(activeHp<=150||opponentGengarFunded)||blast&&activeHp<=130);
}
function reserveScore(c){
 const n=name(c);
 // Prefer a healthy engine host at equal HP; Latias is a legal durable
 // Basic pivot, while Mimikyu PAL has no protection from Pokemon-GX.
 return Number(c?.hp||0)+(n==='Shadow Rider Calyrex V CRE'?5:n==='Latias ex SSP'?2:0);
}
function chooseReserve(legal){
 return legal.slice().sort((a,b)=>reserveScore(b)-reserveScore(a))[0]||null;
}
function installRank31Defense(ai,seat,mode='reserve'){
 if(mode==='bell')return require('./agent10-bell-break.cjs').installBellBreak(ai,seat);
 if(!['reserve','reserve-bell','reserve-engine'].includes(mode))throw Error('unknown rank31Defense '+mode);
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {PokemonCard}=native('game/store/card/pokemon-card');
 const {Stage}=native('game/store/card/card-types');
 const {GameMessage}=native('game/game-message');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 let selected=null,heavyPending=false;
 function risk(p,o){
  return reserveRisk({ownBoard:rows(p).length,activeHp:hp(p.active),opponentNames:rows(o).map(x=>name(pk(x))),opponentGengarFunded:rows(o).some(x=>name(pk(x))==='Gengar & Mimikyu-GX TEU'&&cards(x.energies).length>=1)});
 }
 function emit(s,a,why,extra={}){
  try{if(ai.isValidAction(s,a)===true){audit.push({turn:s.turn,why,...extra});return a;}}catch{}
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);
  if(!p||!o)return old(s);
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
  if(q){
   if(q instanceof ChooseCardsPrompt&&q.message===GameMessage.CHOOSE_CARD_TO_HAND&&(name(q.sourceCard)==='Hisuian Heavy Ball ASR'||heavyPending)&&risk(p,o)){
    // Only the real owner-side search prompt provides these physical cards.
    const legal=cards(q.cards).filter(c=>c instanceof PokemonCard&&c.stage===Stage.BASIC).filter(c=>{try{return q.validate([c],s)===true;}catch{return false;}});
    const c=chooseReserve(legal);
    if(c){
     selected=name(c);heavyPending=false;
     audit.push({turn:s.turn,why:'durable-prize-reserve',selected,selectedHP:c.hp,eligible:legal.map(c=>({name:name(c),hp:c.hp}))});
     return new ResolvePromptAction(q.id,[c]);
    }
   }
   return old(s);
  }
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  heavyPending=false;
  if(selected&&risk(p,o)){
   const index=p.bench.findIndex(x=>!pk(x)),c=cards(p.hand).find(c=>name(c)===selected);
   if(index>=0&&c){
    const a=emit(s,new PlayCardAction(id,p.hand.cards.indexOf(c),{player:PlayerType.BOTTOM_PLAYER,slot:SlotType.BENCH,index}),'bench-durable-reserve',{card:selected,hp:c.hp});
    if(a){selected=null;return a;}
   }
  }
  if(risk(p,o)){
   const ball=cards(p.hand).find(c=>name(c)==='Hisuian Heavy Ball ASR');
   if(ball){
    const a=emit(s,new PlayCardAction(id,p.hand.cards.indexOf(ball),board),'recover-reserve',{activeHP:hp(p.active)});
    if(a){heavyPending=true;return a;}
   }
  }
  return old(s);
 };
 if(mode==='reserve-engine')return require('./agent10-rank31-evolution-guard.cjs').installEvolutionGuard(ai,seat,audit);
 return mode==='reserve-bell'?require('./agent10-bell-break.cjs').installBellBreak(ai,seat,audit):audit;
}
module.exports={reserveRisk,reserveScore,chooseReserve,installRank31Defense};
