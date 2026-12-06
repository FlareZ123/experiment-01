'use strict';
// A single vulnerable Pokémon is an immediate loss condition. Commit one
// suitable body before ending a turn against an already visible Drago threat.
// Do not force an unnecessary liability into a visible winning position.
const path=require('node:path');
const pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName,cards=x=>x?.cards??[];
const V='Shadow Rider Calyrex V CRE',MAX='Shadow Rider Calyrex VMAX CRE',CLEF="Lillie's Clefairy ex JTG";
function candidates({action,ownCount,enemyCount,prizes,active,remaining,dragoThreat,basics,heldMax}){
 if(!['AttackAction','PassTurnAction'].includes(action)||ownCount!==1||enemyCount<2||prizes<=2||!dragoThreat||remaining>220)return [];
 if(active==='Mimikyu PAL')return []; // Safeguard often wins by withholding targets.
 return basics.filter(c=>c.hp>110).map(c=>({...c,score:c.hp+(c.fullName===CLEF?80:0)+(c.fullName===V&&heldMax?100:0)-(c.fullName==='Tapu Lele-GX GRI'?60:0)})).sort((a,b)=>b.score-a.score||a.index-b.index);
}
function dragoThreat(rows,stadium){
 return rows.some(r=>/^Regidrago V(?:STAR)?$/.test(r.name)&&r.energy.reduce((n,c)=>n+(c==='Double Dragon Energy'&&stadium!=='Temple of Sinnoh'?2:1),0)>=2);
}
function installBoardInsurance(ai,seat){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {GamePhase}=native('game/store/state/state');
 const {Stage}=native('game/store/card/card-types');
 const {StateUtils}=native('game/store/state-utils');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 ai.decodeNextAction=function(s){
  const a=old(s),kind=a?.constructor.name;
  if(!['AttackAction','PassTurnAction'].includes(kind)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id||s.prompts.some(q=>q.result===undefined))return a;
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return a;
  const stadium=StateUtils.getStadiumCard(s)?.name??'',own=[p.active,...p.bench].filter(pk),enemy=[o.active,...o.bench].filter(pk);
  const slot=p.bench.findIndex(x=>!pk(x)&&cards(x).length===0);if(slot<0)return a;
  const h=cards(p.hand),remaining=(pk(p.active)?.hp??999)+(p.active.hpBonus??0)-(p.active.damage??0);
  const basics=h.map((c,index)=>({c,index})).filter(({c})=>c.stage===Stage.BASIC).map(({c,index})=>({index,fullName:c.fullName,hp:c.hp??0}));
  const choices=candidates({action:kind,ownCount:own.length,enemyCount:enemy.length,prizes:p.getPrizeLeft?.()??0,active:full(p.active),remaining,dragoThreat:dragoThreat(enemy.map(x=>({name:pk(x).name,energy:cards(x.energies).map(c=>c.name)})),stadium),basics,heldMax:h.some(c=>c.fullName===MAX)});
  for(const c of choices){
   const b=new PlayCardAction(id,c.index,{player:PlayerType.BOTTOM_PLAYER,slot:SlotType.BENCH,index:slot});
   try{if(ai.isValidAction(s,b)){audit.push({turn:s.turn,why:'board-insurance',card:c.fullName,active:full(p.active),remaining,replaced:kind});return b;}}catch{}
  }
  return a;
 };
 return audit;
}
module.exports={candidates,dragoThreat,installBoardInsurance};
