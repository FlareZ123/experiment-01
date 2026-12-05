'use strict';
// Preserve an early Supporter when the native generic scorer wants an
// unproductive Penny. Never intercept purpose-built wall/entry planners.
const path=require('node:path');
const DRAW="Lillie's Determination",V='Shadow Rider Calyrex V',MAX='Shadow Rider Calyrex VMAX';
const DRAGO=/^Regidrago V(?:STAR)?$/;
function decide({turn,hand,deck,ownPrizes,oppPrizes,visibleDrago,canSupport,selected,benchSlots,activeCanAttack,activeCanRetreat,benchReady,stadium,basics}){
 if(selected!=='Penny'||turn<2||turn>6||!visibleDrago||!canSupport||deck<12||ownPrizes<4||oppPrizes<4||!hand.includes(DRAW)||hand.length>5||benchSlots<1)return false;
 const draw=ownPrizes===6?8:6;
 if(draw-(hand.length-1)<3)return false;
 // Preserve genuine pickup opportunities: healing, attached resources,
 // repeatable entry, crowded Bench, or escape from a stranded Active.
 if(!activeCanAttack&&!activeCanRetreat&&benchReady)return false;
 if(basics.some(b=>b.damage>0||(!b.active&&(b.energy>0||b.tools>0))||
   (!b.active&&['Tapu Lele-GX','Dedenne-GX','Crobat V','Giratina','Squawkabilly ex'].includes(b.name))||
   (!b.active&&b.name==='Marshadow'&&stadium)))return false;
 // Do not redirect an unfamiliar Basic/pickup plan. Active core with
 // energy is not a disposable bench body; retain its development.
 return basics.some(b=>!b.active&&['Mimikyu','Marshadow','Girafarig'].includes(b.name)&&b.damage===0&&b.energy===0&&b.tools===0)&&
   basics.every(b=>b.active||[V,'Mimikyu','Marshadow','Girafarig',"Lillie's Clefairy ex",'Latias ex'].includes(b.name));
}
function installPennyOpportunity(ai,seat){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {AttackAction,RetreatAction}=native('game/store/actions/game-actions');
 const {GamePhase}=native('game/store/state/state');
 const {Stage}=native('game/store/card/card-types');
 const {StateUtils}=native('game/store/state-utils');
 const {toolCards}=require('./agent48-control-mobility.cjs');
 const id=seat===0?101:202,audit=[];
 const cards=z=>z?.cards??[],pk=x=>x?.getPokemonCard?.();
 const rows=p=>[p.active,...p.bench].filter(pk);
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const valid=(s,a)=>{try{return ai.isValidAction(s,a)===true}catch{return false}};
 const energy=x=>cards(x?.energies).length;
 for(const t of ai.tactics??[]){
  if(t.constructor.name!=='PlaySupporterTactic'||typeof t.useTactic!=='function')continue;
  const old=t.useTactic.bind(t);
  t.useTactic=function(s,p,...args){
   const before=p.supporterTurn,a=old(s,p,...args),after=p.supporterTurn;
   if(p.id!==id||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id||s.prompts.some(q=>q.result===undefined)||a?.constructor.name!=='PlayCardAction'||cards(p.hand)[a.handIndex]?.name!=='Penny')return a;
   const o=s.players.find(x=>x.id!==id);if(!o)return a;
   // Native generic scorer marks the Supporter before actual dispatch.
   // Restore it for legality probes and leave its original post-state
   // intact on fallback or replacement.
   p.supporterTurn=before;
   try{
    const hand=cards(p.hand).map(c=>c.name),i=hand.indexOf(DRAW),stadium=st(s);
    const input={turn:s.turn,hand,deck:cards(p.deck).length,ownPrizes:p.getPrizeLeft?.()??0,oppPrizes:o.getPrizeLeft?.()??0,
     visibleDrago:rows(o).some(x=>DRAGO.test(pk(x)?.name??'')),canSupport:before<s.turn&&!p.cannotPlaySupporterCards,selected:'Penny',
     benchSlots:(stadium==='Sky Field'?8:5)-p.bench.filter(pk).length,activeCanAttack:(pk(p.active)?.attacks??[]).some(x=>valid(s,new AttackAction(id,x.name))),
     activeCanRetreat:p.retreatedTurn!==s.turn&&p.bench.some((x,j)=>pk(x)&&valid(s,new RetreatAction(id,j))),
     benchReady:p.bench.some(x=>pk(x)&&energy(x)>0&&(pk(x).name===MAX?energy(x)>=2:pk(x).name==="Lillie's Clefairy ex"?energy(x)>=(stadium==='Dimension Valley'?1:2):true)),
     stadium,basics:rows(p).filter(x=>pk(x).stage===Stage.BASIC).map(x=>({name:pk(x).name,active:x===p.active,damage:Number(x.damage)||0,energy:energy(x),tools:toolCards(x).length}))};
    if(!decide(input))return a;
    const b=new PlayCardAction(id,i,{player:PlayerType.ANY,slot:SlotType.BOARD,index:0});
    if(!valid(s,b))return a;
    audit.push({turn:s.turn,why:'penny-draw-opportunity',from:'Penny',to:DRAW,handCount:hand.length,ownPrizes:input.ownPrizes,basics:input.basics});return b;
   }finally{p.supporterTurn=after;}
  };
 }
 return audit;
}
module.exports={decide,installPennyOpportunity};
