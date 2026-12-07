'use strict';
const path=require('node:path'),native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
const {toolCards}=require('../2026-11/agent48-control-mobility.cjs');
const cards=x=>x?.cards??[],pk=x=>x?.getPokemonCard?.(),name=x=>pk(x)?.name;
const C="Lillie's Clefairy ex",V='Shadow Rider Calyrex VMAX',M='Mimikyu',P='Psychic Energy',CE='Counter Energy',DV='Dimension Valley';
const rows=p=>[p.active,...p.bench].filter(pk);
function eligibleRoute({behind,turn,stadium,total,psychic,cost,requiresPsychic,damage,remaining,wall=false,blocked=false}){
 if(!behind||turn<=1||stadium==='Temple of Sinnoh'||blocked)return false;
 const ready=total>=cost&&(!requiresPsychic||psychic>=1);
 const withCounter=total+2>=cost&&(!requiresPsychic||psychic+2>=1);
 const withBasic=total+1>=cost&&(!requiresPsychic||psychic+1>=1);
 return !ready&&withCounter&&!withBasic&&(wall||damage>=remaining);
}
function installCounterPilot(ai,seat){
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {AttackAction,RetreatAction,PassTurnAction}=native('game/store/actions/game-actions');
 const {GamePhase}=native('game/store/state/state'),{StateUtils}=native('game/store/state-utils');
 const {CardType,Stage}=native('game/store/card/card-types');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)===true}catch{return false}};
 const target=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
 let turn=-1,pending=null,tried=false;
 const emit=(s,a,why,extra={})=>{if(valid(s,a)){audit.push({turn:s.turn,why,...extra});return a;}};
 function energy(x,s,behind){
  let total=0,psychic=0;
  for(const c of cards(x.energies)){
   if(c.name===P){total++;psychic++;}
   else if(c.name===CE){const n=behind&&st(s)!=='Temple of Sinnoh'?2:1;total+=n;if(n===2)psychic+=n;}
   else return null;
  }return {total,psychic};
 }
 function plan(s,p,o){
  const stadium=st(s),behind=p.getPrizeLeft()>o.getPrizeLeft();
  if(!behind||stadium==='Temple of Sinnoh'||p.energyPlayedTurn>=s.turn||p.cannotPlayEnergyCards)return null;
  const h=cards(p.hand).find(c=>c.name===CE);if(!h)return null;
  const opponentName=name(o.active),knownTools=toolCards(o.active).every(c=>['Float Stone','Forest Seal Stone','Air Balloon','Muscle Band','Choice Band','Choice Belt','Supereffective Glasses','Stealthy Hood'].includes(c.name));
  const lock=['Silent Lab','Path to the Peak'].includes(stadium)||['Iron Thorns ex','Galarian Weezing','Wobbuffet','Klefki'].includes(opponentName)||name(p.active)==='Klefki'||[...rows(p),...rows(o)].some(r=>pk(r)?.powers?.some(q=>q.name==='Power of Alchemy'||q.name==='Garbotoxin'&&toolCards(r).length>0));
  const fairy=!lock&&rows(p).some(x=>name(x)===C)&&!toolCards(o.active).some(c=>c.name==='Stealthy Hood');
  const dragon=pk(o.active)?.cardType?.includes(CardType.DRAGON);
  const wall=rows(o).every(x=>name(x)==='Iron Thorns ex');
  const freePivot=p.retreatedTurn!==s.turn&&!(p.active.specialConditions?.length)&&((pk(p.active)?.retreat?.length??99)===0||stadium!=='Jamming Tower'&&toolCards(p.active).some(c=>c.name==='Float Stone')||!lock&&pk(p.active)?.stage===Stage.BASIC&&rows(p).some(x=>name(x)==='Latias ex'));
  const all=rows(p).map(x=>energy(x,s,behind));if(all.some(x=>!x))return null;
  const boardP=all.reduce((a,x)=>a+x.psychic,0);
  const choices=[{x:p.active,i:-1},...p.bench.map((x,i)=>({x,i}))].filter(r=>pk(r.x));
  for(const r of choices){
   const n=name(r.x);if(![C,V,M].includes(n)||n===M&&!wall)continue;
   if(r.i>=0&&(!freePivot||!valid(s,new RetreatAction(id,r.i))))continue;
   const e=energy(r.x,s,behind);if(!e)continue;
   const cost=Math.max(1,(n===V?3:2)-(stadium===DV?1:0)+(stadium.startsWith('Wondrous Labyrinth')?1:0));
   let base=n===C?20+20*(p.bench.filter(pk).length+o.bench.filter(pk).length):n===V?10+30*(boardP+2):70;
   let mult=1;
   if(!o.active.noWeaknessNextTurn&&(fairy&&dragon||pk(o.active)?.weakness?.some(w=>w.type===CardType.PSYCHIC)))mult=stadium!=='Jamming Tower'&&toolCards(r.x).some(c=>c.name==='Supereffective Glasses')?3:2;
   let resist=pk(o.active)?.resistance?.find(x=>x.type===CardType.PSYCHIC)?.value??0;
   const dmg=Math.max(0,base*mult+resist-Math.max(0,Number(o.active.damageReductionNextTurn)||0));
   const remaining=(pk(o.active)?.hp??Infinity)+Math.max(0,o.active.hpBonus??0)-(o.active.damage??0);
   const blocked=!!o.active.preventDamageNextTurn||!knownTools||n!==M&&opponentName==='Mimikyu';
   if(!eligibleRoute({behind,turn:s.turn,stadium,...e,cost,requiresPsychic:n!==V,damage:dmg,remaining,wall:n===M&&wall,blocked}))continue;
   return {...r,card:h,attack:n===C?'Full Moon Rondo':n===V?'Max Geist':'Ghost Eye',damage:dmg,remaining};
  }
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  if(turn!==s.turn){turn=s.turn;pending=null;tried=false;}
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  if(pending){
   if(pending.i>=0&&p.active!==pending.x){const a=emit(s,new RetreatAction(id,pending.i),'counter-pivot');if(a)return a;}
   if(p.active===pending.x){const a=emit(s,new AttackAction(id,pending.attack),'counter-attack',{damage:pending.damage,remaining:pending.remaining});pending=null;if(a)return a;}
   pending=null;
  }
  const a=old(s);if(!a||tried)return a;
  const proposedManual=a instanceof PlayCardAction&&cards(p.hand)[a.handIndex]?.superType===native('game/store/card/card-types').SuperType.ENERGY;
  if(!(a instanceof PassTurnAction||a instanceof AttackAction||proposedManual))return a;
  const r=plan(s,p,o);if(!r)return a;
  const b=emit(s,new PlayCardAction(id,cards(p.hand).indexOf(r.card),target(r.i<0?SlotType.ACTIVE:SlotType.BENCH,Math.max(0,r.i))),'counter-fund',{host:name(r.x),behind:p.getPrizeLeft()-o.getPrizeLeft(),damage:r.damage,remaining:r.remaining});
  if(b){pending=r;tried=true;return b;}
  return a;
 };
 return audit;
}
module.exports={eligibleRoute,installCounterPilot};
