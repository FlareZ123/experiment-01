'use strict';
// A single T2 manual-attachment redirect, not v22's blanket denial/evolution
// veto. No future-deck information; native validator gates root actions.
const path=require('node:path');
const V='Shadow Rider Calyrex V CRE',MAX='Shadow Rider Calyrex VMAX CRE',CLEF="Lillie's Clefairy ex JTG";
const pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName,cards=x=>x?.cards??[];
const rows=p=>[p.active,...p.bench].filter(pk),nP=x=>cards(x?.energies).filter(c=>c.name==='Psychic Energy').length;
function firstAttackRedirect({turn,action,card,active,target,activeP,targetP,backupV,manual,stadium,valleyAccessible,extraAttachment,dragonMissing,otherReady},minMissing=1){
 return turn===2&&action==='PlayCardAction'&&card==='Psychic Energy'&&active===V&&target===CLEF&&activeP===0&&targetP===0&&backupV&&manual&&stadium!=='Dimension Valley'&&!stadium.startsWith('Wondrous Labyrinth')&&!valleyAccessible&&!extraAttachment&&dragonMissing.length>0&&dragonMissing.every(n=>n>=minMissing)&&!otherReady;
}
function installFirstAttackDenial(ai,seat,{minMissing=1}={}){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {AttackAction}=native('game/store/actions/game-actions');
 const {GamePhase}=native('game/store/state/state');
 const {StateUtils}=native('game/store/state-utils');
 const {apexMissing}=require('./agent48-regidrago-tempo-v17.cjs');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const valid=(s,a)=>{try{return ai.isValidAction(s,a)===true;}catch{return false;}};
 let redirected=false;
 ai.decodeNextAction=function(s){
  const a=old(s);
  if(s.turn!==2||s.phase!==GamePhase.PLAYER_TURN||s.prompts.some(q=>q.result===undefined)||s.players[s.activePlayer]?.id!==id)return a;
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);
  if(!p||!o)return a;
  if(redirected&&a?.constructor.name==='PassTurnAction'&&full(p.active)===V){
   const b=new AttackAction(id,'Shadow Mist');
   if(valid(s,b)){audit.push({turn:s.turn,why:'first-attack-denial-pass',active:full(p.active)});return b;}
  }
  if(a?.constructor.name!=='PlayCardAction'||a.target?.slot!==SlotType.BENCH)return a;
  const h=cards(p.hand),target=p.bench[a.target.index],stadium=st(s),canStadium=p.stadiumPlayedTurn<s.turn&&!p.cannotPlayStadiumCards;
  const input={turn:s.turn,action:a.constructor.name,card:h[a.handIndex]?.name,active:full(p.active),target:full(target),activeP:nP(p.active),targetP:nP(target),backupV:p.bench.some(x=>full(x)===V),manual:p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards,stadium,
   valleyAccessible:canStadium&&h.some(c=>c.name==='Dimension Valley'),
   extraAttachment:rows(p).some(x=>full(x)===MAX)||!p.cannotPlayItemCards&&h.some(c=>c.name==='Max Elixir')||p.pokemonKnockedOutDuringOpponentsLastTurn===true&&h.some(c=>c.name==='Raihan'),
   dragonMissing:rows(o).filter(x=>/^Regidrago V(?:STAR)?$/.test(pk(x)?.name??'')).map(x=>apexMissing(cards(x.energies).map(c=>c.name),stadium==='Temple of Sinnoh')),
   otherReady:p.bench.some(x=>full(x)===CLEF&&nP(x)>=2)};
  if(!firstAttackRedirect(input,minMissing))return a;
  const b=new PlayCardAction(id,a.handIndex,{player:PlayerType.BOTTOM_PLAYER,slot:SlotType.ACTIVE,index:0});
  if(!valid(s,b))return a;
  redirected=true;audit.push({turn:s.turn,why:minMissing>=2?'first-attack-denial-fund-active-v2':'first-attack-denial-fund-active',minMissing,...input});
  return b;
 };
 return audit;
}
module.exports={firstAttackRedirect,installFirstAttackDenial};
