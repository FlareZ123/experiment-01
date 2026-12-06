'use strict';
// Repair two concrete early opportunity costs, with unchanged fixed 60.
// Actor-visible only. No seed/rank or deck/prize content inspection.
const path=require('node:path');
const V='Shadow Rider Calyrex V',MAX='Shadow Rider Calyrex VMAX',WALL='Mimikyu',CLEF="Lillie's Clefairy ex";
const DRAGO=/^Regidrago V(?:STAR)?$/;
function ionoInstead({turn,hand,ownPrizes,oppPrizes,deckCount,canSupport,visibleDrago,rows,stadium}){
 if(turn<2||turn>5||!canSupport||!visibleDrago||ownPrizes<5||oppPrizes<5||deckCount<12||hand.length>4||!hand.includes('Iono')||!hand.includes('Penny'))return false;
 if(hand.some(n=>[MAX,V,'Psychic Energy','Fog Crystal','Mysterious Treasure','Forest Seal Stone',"Lillie's Determination",'Arven','Tapu Lele-GX'].includes(n)))return false;
 if(!rows.some(x=>x.name===V)||rows.some(x=>x.name===MAX||x.damage>0||(!x.active&&(x.energy>0||x.tools>0))||(!x.active&&['Tapu Lele-GX','Dedenne-GX','Crobat V','Squawkabilly ex'].includes(x.name))||(!x.active&&x.name==='Marshadow'&&stadium)))return false;
 return rows.some(x=>!x.active&&[WALL,'Marshadow','Girafarig'].includes(x.name)&&!x.energy&&!x.tools);
}
function wallInstead({turn,active,activeEnergy,otherAttackReady,heldEnergy,wallAvailable,oppActive,oppBench,stadium,ownPrizes,oppPrizes}){
 return turn>=2&&turn<=5&&active===MAX&&activeEnergy===1&&!otherAttackReady&&!heldEnergy&&wallAvailable&&ownPrizes>=5&&oppPrizes>=5&&oppActive==='Regidrago V'&&oppBench.includes('Regidrago V')&&
 ![oppActive,...oppBench].some(n=>['Budew','Wobbuffet','Galarian Weezing','Klefki','Alolan Muk','Mimikyu','Giratina','Kyurem'].includes(n))&&stadium!=='Silent Lab';
}
function installEarlyEconomy(ai,seat){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChoosePokemonPrompt}=native('game/store/prompts/choose-pokemon-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {StateUtils}=native('game/store/state-utils');
 const {toolCards}=require('./agent48-control-mobility.cjs');
 const id=seat===0?101:202,audit=[],cards=z=>z?.cards??[],pk=x=>x?.getPokemonCard?.(),name=x=>pk(x)?.name,rows=p=>[p.active,...p.bench].filter(pk),nP=x=>cards(x?.energies).filter(c=>c.name==='Psychic Energy').length;
 const stadium=s=>StateUtils.getStadiumCard(s)?.name??'';
 const valid=(s,a)=>{try{return ai.isValidAction(s,a)===true}catch{return false}};
 const old=ai.decodeNextAction.bind(ai);
 let pending=null;
 // Native generic Supporter scorer marks the turn before actual dispatch.
 for(const t of ai.tactics??[]){
  if(t.constructor.name!=='PlaySupporterTactic'||typeof t.useTactic!=='function')continue;
  const orig=t.useTactic.bind(t);
  t.useTactic=function(s,p,...args){
   const before=p.supporterTurn,a=orig(s,p,...args),after=p.supporterTurn;
   if(p.id!==id||a?.constructor.name!=='PlayCardAction'||cards(p.hand)[a.handIndex]?.name!=='Penny')return a;
   const o=s.players.find(x=>x.id!==id);if(!o||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id||s.prompts.some(q=>q.result===undefined))return a;
   p.supporterTurn=before;
   try{
    const hand=cards(p.hand).map(c=>c.name);
    const input={turn:s.turn,hand,ownPrizes:p.getPrizeLeft(),oppPrizes:o.getPrizeLeft(),deckCount:cards(p.deck).length,canSupport:before<s.turn&&!p.cannotPlaySupporterCards,visibleDrago:rows(o).some(x=>DRAGO.test(name(x)??'')),rows:rows(p).map(x=>({name:name(x),active:x===p.active,damage:x.damage??0,energy:cards(x.energies).length,tools:toolCards(x).length})),stadium:stadium(s)};
    if(!ionoInstead(input))return a;
    const b=new PlayCardAction(id,hand.indexOf('Iono'),{player:PlayerType.ANY,slot:SlotType.BOARD,index:0});
    if(valid(s,b)){audit.push({turn:s.turn,why:'early-iono-over-empty-penny',input});return b;}
    return a;
   }finally{p.supporterTurn=after;}
  };
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  if(pending&&pending.turn!==s.turn)pending=null;
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
  if(q){
   if(pending&&q instanceof ChoosePokemonPrompt&&q.playerType===PlayerType.BOTTOM_PLAYER&&q.slots.includes(SlotType.BENCH)){
    const x=p.bench.find(x=>name(x)===WALL&&q.validate([x],s));
    pending=null;
    if(x){audit.push({turn:s.turn,why:'defensive-prime-wall',target:pk(x).fullName});return new ResolvePromptAction(q.id,[x]);}
   }
   return old(s);
  }
  if(s.prompts.some(q=>q.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  pending=null;
  const a=old(s);
  if(a?.constructor.name==='PlayCardAction'&&cards(p.hand)[a.handIndex]?.name==='Prime Catcher'){
   const dv=stadium(s)==='Dimension Valley';
   const input={turn:s.turn,active:name(p.active),activeEnergy:nP(p.active),otherAttackReady:rows(p).some(x=>name(x)===MAX&&nP(x)>=(dv?2:3)||name(x)===CLEF&&nP(x)>=(dv?1:2)),heldEnergy:cards(p.hand).some(c=>c.name==='Psychic Energy'),wallAvailable:p.bench.some(x=>name(x)===WALL),oppActive:name(o.active),oppBench:o.bench.filter(pk).map(name),stadium:stadium(s),ownPrizes:p.getPrizeLeft(),oppPrizes:o.getPrizeLeft()};
   if(wallInstead(input)){pending={turn:s.turn};audit.push({turn:s.turn,why:'defensive-prime-plan',input});}
  }
  return a;
 };
 return audit;
}
module.exports={ionoInstead,wallInstead,installEarlyEconomy};
