'use strict';
// A pass-boundary intervention, not an unconditional Stadium preference.
// Uses own hand + both public boards; never inspects enemy hand/deck/prizes.
const path=require('node:path');
const VMAX='Shadow Rider Calyrex VMAX CRE',DDE='Double Dragon Energy';
const DRAGO=new Set(['Regidrago V SIT','Regidrago VSTAR SIT']);
const BASIC=/^(?:Basic )?(?:Grass|Fire|Water|Lightning|Psychic|Fighting|Darkness|Metal|Fairy) Energy$/;
const normal=n=>n.replace(/^Basic /,'');
function missing(es,temple){
 const ns=es.map(normal);
 return Math.max(0,Math.max(0,2-ns.filter(n=>n==='Grass Energy').length)+Math.max(0,1-ns.filter(n=>n==='Fire Energy').length)-(temple?0:2*ns.filter(n=>n===DDE).length));
}
function choosePassTemple(x){
 if(x.action!=='PassTurnAction'||!x.heldTemple||!x.stadiumUnused||!['','Dimension Valley'].includes(x.stadium)||x.ownActive!==VMAX||x.ownSpecial||!Number.isInteger(x.ownPsychic)||x.ownPsychic<0||x.ownPsychic>=(x.stadium==='Dimension Valley'?2:3))return null;
 const dragons=x.dragons;
 if(!Array.isArray(dragons)||!dragons.length||dragons.some(d=>!DRAGO.has(d.printing)||!Array.isArray(d.energies)||d.energies.some(e=>typeof e!=='string'||e!==DDE&&!BASIC.test(e))))return null;
 const active=dragons.find(d=>d.active);
 if(!active||active.printing!=='Regidrago VSTAR SIT'||!active.energies.includes(DDE)||missing(active.energies,false)!==0||dragons.some(d=>missing(d.energies,true)<2))return null;
 return {reason:'pass-ready-apex-dde-denial',before:missing(active.energies,false),after:missing(active.energies,true),otherDragonDeficits:dragons.filter(d=>!d.active).map(d=>missing(d.energies,true))};
}
function installPassTemple(ai,seat){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {GamePhase}=native('game/store/state/state');
 const {StateUtils}=native('game/store/state-utils');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const cards=x=>x?.cards??[],pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName;
 const rows=p=>[p.active,...p.bench].filter(pk);
 let triedTurn=-1;
 ai.decodeNextAction=function(s){
  const a=old(s);
  if(a?.constructor.name!=='PassTurnAction'||s.phase!==GamePhase.PLAYER_TURN||s.prompts.some(q=>q.result===undefined)||s.players[s.activePlayer]?.id!==id||triedTurn===s.turn)return a;
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);
  if(!p||!o)return a;
  const h=cards(p.hand),i=h.findIndex(c=>c.name==='Temple of Sinnoh');
  const energies=x=>cards(x.energies).map(c=>c.name);
  const x={action:a.constructor.name,heldTemple:i>=0,stadiumUnused:p.stadiumPlayedTurn<s.turn&&!p.cannotPlayStadiumCards,
   stadium:StateUtils.getStadiumCard(s)?.name??'',ownActive:full(p.active),ownPsychic:energies(p.active).filter(n=>normal(n)==='Psychic Energy').length,
   ownSpecial:rows(p).some(x=>energies(x).some(n=>!BASIC.test(n))),
   dragons:rows(o).filter(x=>DRAGO.has(full(x))).map(x=>({active:x===o.active,printing:full(x),energies:energies(x)}))};
  const plan=choosePassTemple(x);if(!plan)return a;
  triedTurn=s.turn;
  const b=new PlayCardAction(id,i,{player:PlayerType.ANY,slot:SlotType.BOARD,index:0});
  try{if(ai.isValidAction(s,b)===true){audit.push({turn:s.turn,why:'pass-temple',plan,...x});return b;}}catch{}
  return a;
 };
 return audit;
}
module.exports={missing,choosePassTemple,installPassTemple};
