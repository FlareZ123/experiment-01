'use strict';
// A held Supporter must not be stranded by lower policy scoring at an idle
// turn boundary. Restricted to early, engine-less Regidrago pressure.
const path=require('node:path');
const V='Shadow Rider Calyrex V CRE',MAX='Shadow Rider Calyrex VMAX CRE',WALL='Mimikyu PAL';
const DRAW="Lillie's Determination";
const pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName,cards=x=>x?.cards??[];
const rows=p=>[p.active,...p.bench].filter(pk);
function heldDrawPassGoal({action,turn,handCount,deckCount,ownPrizes,canSupport,heldDraw,engineCount,heldV,wallActive,activeAttackLegal,visibleDrago}){
 return action==='PassTurnAction'&&turn>=2&&turn<=6&&handCount>=1&&handCount<=5&&deckCount>=12&&ownPrizes>=4&&canSupport&&heldDraw&&engineCount===0&&!heldV&&!wallActive&&!activeAttackLegal&&visibleDrago;
}
function installHeldDrawPass(ai,seat){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {AttackAction}=native('game/store/actions/game-actions');
 const {GamePhase}=native('game/store/state/state');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const valid=(s,a)=>{try{return ai.isValidAction(s,a)===true;}catch{return false;}};
 let triedTurn=-1;
 ai.decodeNextAction=function(s){
  const a=old(s);
  if(a?.constructor.name!=='PassTurnAction'||s.phase!==GamePhase.PLAYER_TURN||s.prompts.some(q=>q.result===undefined)||s.players[s.activePlayer]?.id!==id||triedTurn===s.turn)return a;
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);
  if(!p||!o)return a;
  const h=cards(p.hand),i=h.findIndex(c=>c.name===DRAW);
  const input={action:a.constructor.name,turn:s.turn,handCount:h.length,deckCount:cards(p.deck).length,ownPrizes:p.getPrizeLeft?.()??0,
   canSupport:p.supporterTurn<s.turn&&!p.cannotPlaySupporterCards,heldDraw:i>=0,engineCount:rows(p).filter(x=>[V,MAX].includes(full(x))).length,heldV:h.some(c=>c.fullName===V),wallActive:full(p.active)===WALL,
   activeAttackLegal:(pk(p.active)?.attacks??[]).some(x=>valid(s,new AttackAction(id,x.name))),visibleDrago:rows(o).some(x=>/^Regidrago V(?:STAR)?$/.test(pk(x)?.name??''))};
  if(!heldDrawPassGoal(input))return a;
  triedTurn=s.turn;
  const b=new PlayCardAction(id,i,{player:PlayerType.ANY,slot:SlotType.BOARD,index:0});
  if(!valid(s,b))return a;
  audit.push({turn:s.turn,why:'held-draw-idle-pass-rescue',active:full(p.active),card:h[i].fullName,...input});
  return b;
 };
 return audit;
}
module.exports={heldDrawPassGoal,installHeldDrawPass};
