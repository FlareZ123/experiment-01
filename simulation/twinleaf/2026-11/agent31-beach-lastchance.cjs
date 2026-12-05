'use strict';
// Reuse Agent33's owner-visible last-chance policy. Native shared adapter
// invokes it on BOTH players in every arm, avoiding asymmetric Stadium value.
const path=require('node:path');
const {chooseTropicalBeachLastChance}=require('../agent33-tropical-beach-lastchance.cjs');
function decide(input){
 if(input.action!=='PassTurnAction'||input.legalAttack)return null;
 return chooseTropicalBeachLastChance(input.view);
}
function installBeachLastChance(ai,seat){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {AttackAction,UseStadiumAction}=native('game/store/actions/game-actions');
 const {GamePhase}=native('game/store/state/state');
 const {StateUtils}=native('game/store/state-utils');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const cards=z=>z?.cards??[],pk=x=>x?.getPokemonCard?.();
 const valid=(s,a)=>{try{return ai.isValidAction(s,a)===true}catch{return false}};
 let turn=-1,triedPlace=false,triedUse=false;
 ai.decodeNextAction=function(s){
  const a=old(s);
  if(s.turn!==turn){turn=s.turn;triedPlace=false;triedUse=false;}
  if(a?.constructor.name!=='PassTurnAction'||s.phase!==GamePhase.PLAYER_TURN||s.prompts.some(q=>q.result===undefined)||s.players[s.activePlayer]?.id!==id)return a;
  const p=s.players.find(x=>x.id===id);if(!p)return a;
  const st=StateUtils.getStadiumCard(s),active=pk(p.active),hand=cards(p.hand);
  const x=decide({action:'PassTurnAction',legalAttack:(active?.attacks??[]).some(at=>valid(s,new AttackAction(id,at.name))),view:{globalTurn:s.turn,decisionKind:'owner-root',ownPublic:{active:active?.fullName??null,stadium:st?[st.fullName]:[],deckCount:cards(p.deck).length},opponentPublic:{stadium:[]},ownTurnResources:{stadiumUsedTurn:p.stadiumUsedTurn,stadiumPlayedTurn:p.stadiumPlayedTurn,stadiumPlayLocked:!!p.cannotPlayStadiumCards},ownHand:hand.map(c=>c.fullName)}});
  if(!x)return a;
  let b;
  if(x.kind==='play-tropical-beach'&&!triedPlace){triedPlace=true;b=new PlayCardAction(id,x.handIndex,{player:PlayerType.ANY,slot:SlotType.BOARD,index:0});}
  if(x.kind==='use-tropical-beach'&&!triedUse){triedUse=true;b=new UseStadiumAction(id);}
  if(!b||!valid(s,b))return a;
  audit.push({turn:s.turn,seat,why:x.kind,hand:hand.length,deck:cards(p.deck).length,draw:x.cardsToDraw??null});
  return b;
 };
 return audit;
}
module.exports={decide,installBeachLastChance};
