'use strict';
// Deliberately narrow same-turn conversion, not a proactive energy reserve.
// Public board and own hand only; native legality checks before each action.
const path=require('node:path');
const load=p=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',p));
const pk=x=>x?.getPokemonCard?.(),name=x=>pk(x)?.name,rows=p=>[p.active,...p.bench].filter(pk);
const isBarrier=x=>pk(x)?.fullName==='Mewtwo MEW 150';
const es=x=>x?.energies?.cards??[],nP=x=>es(x).filter(e=>['Psychic Energy','Basic Psychic Energy'].includes(e.name)).length;
const hp=x=>Math.max(0,(pk(x)?.hp??0)+(x?.hpBonus??0)-(x?.damage??0));
const prize=x=>/ VMAX$|^Mega .* ex$| & .*?-GX$/.test(name(x)??'')?3:/ ex$| V$| VSTAR$|-GX$|-EX$/.test(name(x)??'')?2:1;
const readyRondo=(x,stad)=>name(x)==="Lillie's Clefairy ex"&&nP(x)>=Math.max(1,2+(stad==='Dimension Valley'?-1:stad.startsWith('Wondrous Labyrinth')?1:0));
function barrierCost(stad){return Math.max(1,2+(stad==='Dimension Valley'?-1:stad.startsWith('Wondrous Labyrinth')?1:stad==='Pokémon League Headquarters'?1:0));}
function shouldBarrier({rondoDamage,enemyRemaining,ownRemaining,sourcePrizes,ownPrizes,opponentPrize,activePrize,baselineLethal,barrierReady}){
 if(!barrierReady||baselineLethal||opponentPrize<2||sourcePrizes<=1)return false;
 return rondoDamage>=ownRemaining&&rondoDamage+20>=enemyRemaining&&(activePrize>=2||activePrize===1);
}
function installBarrierPilot(ai,seat){
 const {PlayCardAction,PlayerType,SlotType}=load('game/store/actions/play-card-action');
 const {AttackAction,RetreatAction,PassTurnAction}=load('game/store/actions/game-actions');
 const {GamePhase}=load('game/store/state/state');
 const {StateUtils}=load('game/store/state-utils');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)===true}catch{return false}};
 const emit=(s,a,why,extra={})=>{if(valid(s,a)){audit.push({turn:s.turn,why,...extra});return a;}};
 const active={player:PlayerType.BOTTOM_PLAYER,slot:SlotType.ACTIVE,index:0};
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 let turn=-1,tried=new Set();
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  if(turn!==s.turn){turn=s.turn;tried=new Set();}
  const stadium=st(s),cost=barrierCost(stadium),own=p.active,opp=o.active,barrier=rows(p).find(isBarrier);
  const a=old(s);
  if(!barrier||!(a instanceof AttackAction||a instanceof PassTurnAction))return a;
  const attack=a.name??a.attack??a.attackName;
  // Do not replace immediate lethal Psyslash/Max Geist/Rondo. Exclude unknown
  // attack intents from bench conversion rather than model unsupported damage.
  const totalP=rows(p).reduce((n,x)=>n+nP(x),0),rondo=20*(rows(p).length+rows(o).length-1);
  const known=attack==='Max Geist'?10+30*totalP:attack==='Full Moon Rondo'?rondo:attack==='Psyslash'?130:attack==='Reflective Barrier'?20:0;
  if(a instanceof AttackAction&&attack!=='Reflective Barrier'&&(!known||known>=hp(opp)))return a;
  if(isBarrier(own)){
   // If the baseline would pass, use the actual attack even without Clefairy.
   if(a instanceof PassTurnAction){
    if(nP(own)>=cost){const b=emit(s,new AttackAction(id,'Reflective Barrier'),'barrier-pass-rescue');if(b)return b;}
    const valley=p.hand.cards.find(c=>c.name==='Dimension Valley');
    if(nP(own)===1&&cost>1&&valley&&!tried.has('valley')){tried.add('valley');const b=emit(s,new PlayCardAction(id,p.hand.cards.indexOf(valley),board),'barrier-valley');if(b)return b;}
    const e=p.hand.cards.find(c=>['Psychic Energy','Basic Psychic Energy'].includes(c.name));
    if(nP(own)+1>=cost&&e&&!tried.has('energy')){tried.add('energy');const b=emit(s,new PlayCardAction(id,p.hand.cards.indexOf(e),active),'barrier-active-funding');if(b)return b;}
   }
   if(readyRondo(opp,stadium)&&shouldBarrier({rondoDamage:rondo,enemyRemaining:hp(opp),ownRemaining:hp(own),sourcePrizes:o.getPrizeLeft(),ownPrizes:p.getPrizeLeft(),opponentPrize:prize(opp),activePrize:1,baselineLethal:false,barrierReady:nP(own)>=cost})){
    return emit(s,new AttackAction(id,'Reflective Barrier'),'barrier-arm-for-rondo',{rondo,enemy:hp(opp)})||a;
   }
   return a;
  }
  if(!readyRondo(opp,stadium)||prize(own)<2||!shouldBarrier({rondoDamage:rondo,enemyRemaining:hp(opp),ownRemaining:hp(own),sourcePrizes:o.getPrizeLeft(),ownPrizes:p.getPrizeLeft(),opponentPrize:prize(opp),activePrize:prize(own),baselineLethal:false,barrierReady:nP(barrier)>=cost}))return a;
  // Only free exits; no sacrificing engine energy to create a speculative trade.
  const tools=Array.isArray(own.tools)?own.tools:own.tools?.cards??[];
  const free=stadium!=='Jamming Tower'&&tools.some(c=>c.name==='Float Stone')||!pk(own)?.retreat?.length||pk(own)?.stage===0&&rows(p).some(x=>name(x)==='Latias ex')&&!['Silent Lab','Path to the Peak'].includes(stadium);
  if(free){const b=emit(s,new RetreatAction(id,p.bench.indexOf(barrier)),'barrier-free-pivot',{rondo,enemy:hp(opp),own:hp(own)});if(b)return b;}
  return a;
 };
 return audit;
}
module.exports={installBarrierPilot,barrierCost,shouldBarrier};
