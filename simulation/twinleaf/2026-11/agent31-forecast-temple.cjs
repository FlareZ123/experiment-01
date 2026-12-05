'use strict';
// Prospective denial at the attack-commit boundary. No opponent hidden
// cards, no prediction of draw/acceleration, no guaranteed attack lock.
const path=require('node:path');
function coloredMissing(energies){
 const names=energies.map(n=>n.replace(/^Basic /,""));
 return Math.max(0,2-names.filter(n=>n==="Grass Energy").length)+Math.max(0,1-names.filter(n=>n==="Fire Energy").length);
}
function chooseForecastTemple(x){
 if(x.turn<2||x.turn>6||!x.heldTemple||!x.stadiumUnused||!["","Dimension Valley"].includes(x.stadium)||x.action!=="AttackAction"||x.attack==="Shadow Mist"||!Number.isInteger(x.printedCost)||x.printedCost<=0||x.psychic<x.printedCost)return null;
 // Avoid changing a terminal conversion or spending a stadium to deny a
 // dragon that this attack might already remove. The qualifying threat is
 // a surviving, benched Dragon, not the current defender.
 if(x.opponentActiveDragon||!x.dragons.length||x.dragons.some(r=>r.energies.some(n=>n==="Double Dragon Energy")))return null;
 const rows=x.dragons.map(r=>({...r,missing:coloredMissing(r.energies)}));
 if(rows.some(r=>r.missing<2))return null;
 const threats=rows.filter(r=>!r.active&&r.missing===2);
 if(!threats.length)return null;
 return {reason:"next-manual-dde-denial",indices:threats.map(r=>r.index),missingWithoutDde:2,missingAfterDde:0};
}
function installForecastTemple(ai,seat){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {GamePhase}=native('game/store/state/state');
 const {StateUtils}=native('game/store/state-utils');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const cards=x=>x?.cards??[],pk=x=>x?.getPokemonCard?.();
 const isDrago=x=>/^Regidrago V(?:STAR)?$/.test(pk(x)?.name??'');
 let triedTurn=-1;
 ai.decodeNextAction=function(s){
  const a=old(s);
  if(a?.constructor.name!=='AttackAction'||s.phase!==GamePhase.PLAYER_TURN||s.prompts.some(q=>q.result===undefined)||s.players[s.activePlayer]?.id!==id||triedTurn===s.turn)return a;
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);
  if(!p||!o)return a;
  const hand=cards(p.hand),i=hand.findIndex(c=>c.name==='Temple of Sinnoh');
  if(i<0)return a;
  const printed=pk(p.active)?.attacks?.find(x=>x.name===a.name);
  const x={turn:s.turn,heldTemple:true,stadiumUnused:p.stadiumPlayedTurn<s.turn&&!p.cannotPlayStadiumCards,
   stadium:StateUtils.getStadiumCard(s)?.name??'',action:a.constructor.name,attack:a.name,printedCost:printed?.cost?.length,
   psychic:cards(p.active.energies).filter(c=>/^(?:Basic )?Psychic Energy$/.test(c.name)).length,
   opponentActiveDragon:isDrago(o.active),
   dragons:[{x:o.active,index:-1,active:true},...o.bench.map((x,index)=>({x,index,active:false}))].filter(r=>isDrago(r.x)).map(r=>({index:r.index,active:r.active,energies:cards(r.x.energies).map(c=>c.name)}))};
  const plan=chooseForecastTemple(x);if(!plan)return a;
  triedTurn=s.turn;
  const t=new PlayCardAction(id,i,{player:PlayerType.ANY,slot:SlotType.BOARD,index:0});
  try{if(ai.isValidAction(s,t)){audit.push({turn:s.turn,why:'forecast-temple',plan,attack:a.name,stadium:x.stadium,psychic:x.psychic,dragons:x.dragons});return t;}}catch{}
  return a;
 };
 return audit;
}
module.exports={coloredMissing,chooseForecastTemple,installForecastTemple};
