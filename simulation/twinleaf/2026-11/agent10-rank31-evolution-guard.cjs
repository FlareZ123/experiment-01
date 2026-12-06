'use strict';
// A damaged two-prize V should not become an exposed three-prize VMAX
// when a healthy, legally evolvable host can establish the same engine.
const path=require('node:path');
const V='Shadow Rider Calyrex V CRE',MAX='Shadow Rider Calyrex VMAX CRE';
const cards=x=>x?.cards??[],pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName;
const rows=p=>[p.active,...p.bench].filter(pk);
function redirectHost({source,target,alternatives,threat,ownPrizes,oppPrizes}){
 if(source!==MAX||!threat||target.protected||target.damage<190||320-target.damage>130||ownPrizes<=1||oppPrizes<=1)return null;
 return alternatives.filter(x=>x.damage<=60&&x.legal&&x.name===V).sort((a,b)=>Number(b.protected)-Number(a.protected)||b.energy-a.energy||a.damage-b.damage)[0]??null;
}
function installEvolutionGuard(ai,seat,audit=[]){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {GamePhase}=native('game/store/state/state');
 const {toolCards}=require('./agent48-control-mobility.cjs');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai);
 const loc=(p,x)=>x===p.active?{player:PlayerType.BOTTOM_PLAYER,slot:SlotType.ACTIVE,index:0}:{player:PlayerType.BOTTOM_PLAYER,slot:SlotType.BENCH,index:p.bench.indexOf(x)};
 const valid=(s,a)=>{try{return ai.isValidAction(s,a)===true}catch{return false}};
 const hood=x=>toolCards(x).some(c=>c.name==='Stealthy Hood');
 const energy=x=>cards(x.energies).filter(c=>c.name==='Psychic Energy').length;
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);
  if(!p||!o||s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  const a=old(s);
  if(!(a instanceof PlayCardAction)||cards(p.hand)[a.handIndex]?.fullName!==MAX)return a;
  const target=a.target?.slot===SlotType.ACTIVE?p.active:a.target?.slot===SlotType.BENCH?p.bench[a.target.index]:null;
  if(!target||full(target)!==V)return a;
  const threat=rows(o).some(x=>['Duskull PRE','Dusclops PRE','Dusknoir PRE'].includes(full(x)))&&rows(o).some(x=>full(x)==='Gengar & Mimikyu-GX TEU');
  const alternatives=rows(p).filter(x=>x!==target&&full(x)===V).map(x=>({x,name:full(x),damage:x.damage??0,protected:hood(x),energy:energy(x),legal:valid(s,new PlayCardAction(id,a.handIndex,loc(p,x)))}));
  const g=redirectHost({source:MAX,target:{damage:target.damage??0,protected:hood(target)},alternatives,threat,ownPrizes:p.getPrizeLeft(),oppPrizes:o.getPrizeLeft()});
  if(g){audit.push({turn:s.turn,why:'avoid-blast-vmax-liability',originalDamage:target.damage,newDamage:g.damage,newEnergy:g.energy,protected:g.protected});return new PlayCardAction(id,a.handIndex,loc(p,g.x));}
  return a;
 };
 return audit;
}
module.exports={redirectHost,installEvolutionGuard};
