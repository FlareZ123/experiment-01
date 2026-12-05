'use strict';
// A direct alternative to Special-Energy-only denial. Early Horror House
// removes hand plays, not established board effects. Native validation gates
// every root; no opponent hand/deck identity, no pre-search deck identity.
const path=require('node:path');
const G='Gengar & Mimikyu-GX TEU',V='Shadow Rider Calyrex V CRE',MAX='Shadow Rider Calyrex VMAX CRE',CLEF="Lillie's Clefairy ex JTG";
const pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName,cards=x=>x?.cards??[],rows=p=>[p.active,...p.bench].filter(pk),nP=x=>cards(x?.energies).filter(c=>c.name==='Psychic Energy').length;
function lockWindow({turn,opponentHandCount,opponentEnergy,boardAccel,alreadyEvolved,stall,thorns,core,activeGengar,alternateKO,usedGX,blocked}){
 return turn>=2&&turn<=3&&opponentHandCount>=3&&opponentEnergy===0&&!boardAccel&&!alreadyEvolved&&!stall&&!thorns&&!alternateKO&&!usedGX&&!blocked&&(core>=1||activeGengar);
}
function chooseSearch(xs,name,validate){const c=xs.find(x=>(x.name===name||x.fullName===name)&&validate([x]));if(c)return [c];return validate([])?[]:undefined;}
function installHorrorTempo(ai,seat){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {AttackAction,RetreatAction}=native('game/store/actions/game-actions');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {CardType,Stage}=native('game/store/card/card-types');
 const {StateUtils}=native('game/store/state-utils');
 const {toolCards}=require('./agent48-control-mobility.cjs');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const tgt=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index}),board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)}catch{return false}};
 const emit=(s,a,why,extra={})=>{if(valid(s,a)){audit.push({turn:s.turn,why,...extra});return a;}};
 const hand=(p,n)=>cards(p.hand).find(c=>c.name===n||c.fullName===n);
 const manual=(s,p)=>p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards;
 const play=(s,p,n,why,t=board)=>{const c=hand(p,n);return c&&emit(s,new PlayCardAction(id,cards(p.hand).indexOf(c),t),why,{card:c.fullName});};
 const hasLock=(s,p,o)=>['Silent Lab','Path to the Peak'].includes(st(s))||['Iron Thorns ex','Galarian Weezing','Klefki','Wobbuffet'].includes(pk(o.active)?.name)||rows(o).some(x=>pk(x)?.powers?.some(q=>q.name==='Power of Alchemy'||q.name==='Garbotoxin'&&toolCards(x).length>0));
 function freePivot(s,p,o){
  return p.retreatedTurn!==s.turn&&((pk(p.active)?.retreat?.length??99)===0||(!['Jamming Tower'].includes(st(s))&&!p.stadiumAndToolHaveNoEffectTurnsRemaining&&toolCards(p.active).some(c=>c.name==='Float Stone'))||(!hasLock(s,p,o)&&pk(p.active)?.stage===Stage.BASIC&&rows(p).some(x=>full(x)==='Latias ex SSP')));
 }
 function visibleKO(s,p,o){ // conservative veto on established prize-taking attack
  const remain=(pk(o.active)?.hp??Infinity)+(o.active?.hpBonus??0)-(o.active?.damage??0),discount=st(s)==='Dimension Valley'?1:0;
  if(o.active?.preventDamageNextTurn||o.active?.damageReductionNextTurn||pk(o.active)?.powers?.length||toolCards(o.active).length)return false;
  const active=full(p.active),fuel=nP(p.active)+Number(manual(s,p)&&!!hand(p,'Psychic Energy'));
  if(active===V&&fuel>=1&&remain<=10)return true;
  if(active===CLEF&&fuel>=2-discount){
   const mult=!hasLock(s,p,o)&&pk(o.active)?.cardType?.includes(CardType.DRAGON)?2:1;
   return (20+20*(p.bench.filter(pk).length+o.bench.filter(pk).length))*mult>=remain;
  }
  if(active===MAX&&fuel>=3-discount)return 10+30*rows(p).reduce((a,x)=>a+nP(x),0)>=remain;
  return false;
 }
 let turn=-1,pending=null,failed=false,spent=false;
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  if(turn!==s.turn){turn=s.turn;pending=null;failed=false;}
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);
  if(q){
   if(pending&&q instanceof ChooseCardsPrompt&&q.cards===p.deck){
    const name=pending;pending=null;const sel=chooseSearch(cards(q.cards),name,x=>{try{return q.validate(x,s)}catch{return false}});
    if(sel!==undefined){if(!sel.length)failed=true;audit.push({turn:s.turn,why:'horror-fog-result',wanted:name,selected:sel.map(x=>x.fullName)});return new ResolvePromptAction(q.id,sel);}
   }
   return old(s);
  }
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  const a=old(s);if(s.turn<2||s.turn>3||spent||failed||st(s).startsWith('Wondrous Labyrinth'))return a;
  const enemy=rows(o),own=rows(p),activeGengar=full(p.active)===G;
  const opportunity={turn:s.turn,opponentHandCount:cards(o.hand).length,opponentEnergy:enemy.reduce((n,x)=>n+cards(x.energies).length,0),
   boardAccel:enemy.some(x=>pk(x)?.powers?.some(q=>/Infernal Reign|Underworld Door|Dynamotor|Psychic Recharge|Voltage Beat|Roaring Resolve|Concealed Cards|Energy Generator|Excitable Heart|Voltage Rush|Electric Generator|Dark Patch|Magnetic Circuit|Energy Switch|Roaring Thunder/i.test(q.name))),
   alreadyEvolved:enemy.some(x=>pk(x)?.stage!==Stage.BASIC),stall:enemy.some(x=>pk(x)?.name==='Snorlax'&&pk(x)?.powers?.some(q=>q.name==='Block')),thorns:enemy.some(x=>pk(x)?.name==='Iron Thorns ex'),core:own.filter(x=>[V,MAX].includes(full(x))).length,activeGengar,alternateKO:visibleKO(s,p,o),usedGX:spent||p.gxUsed===true||p.gxAttackUsed===true,blocked:p.cannotUseGXAttacks===true};
  if(!lockWindow(opportunity))return a;
  const kind=a?.constructor.name,proposed=kind==='PlayCardAction'?cards(p.hand)[a.handIndex]:null;
  // Defer all ordinary setup roots; intercept only the contested manual fuel
  // or terminal attack/pass. Never spend the opening attack instead of a KO.
  if(!['PassTurnAction','AttackAction'].includes(kind)&&proposed?.name!=='Psychic Energy')return a;
  let i=p.bench.findIndex(x=>full(x)===G),r=activeGengar?{x:p.active,t:tgt(SlotType.ACTIVE)}:i>=0?{x:p.bench[i],t:tgt(SlotType.BENCH,i)}:null;
  const fuel=!!hand(p,'Psychic Energy')||!!hand(p,'Fog Crystal')&&!p.cannotPlayItemCards;
  if(!activeGengar&&!freePivot(s,p,o))return a;
  if(!r){
   if(!manual(s,p)||!fuel)return a;
   i=p.bench.findIndex((x,j)=>j<(st(s)==='Sky Field'?8:5)&&!pk(x)&&!cards(x).length);
   if(i<0||own.length>=5)return a;
   const b=play(s,p,G,'horror-deploy',tgt(SlotType.BENCH,i));if(b)return b;
   // Search only if another actual fuel is already held, so the single Fog
   // cannot be counted twice. Respect known own discard and lost zone.
   if(hand(p,'Psychic Energy')&&!p.cannotPlayItemCards&&!cards(p.discard).some(x=>x.fullName===G)&&!cards(p.lostzone).some(x=>x.fullName===G)){
    const b=play(s,p,'Fog Crystal','horror-fog-gengar');if(b){pending=G;return b;}
   }
   return a;
  }
  if(nP(r.x)<1){
   if(!manual(s,p))return a;
   const b=play(s,p,'Psychic Energy','horror-fund',r.t);if(b)return b;
   if(!p.cannotPlayItemCards){const b=play(s,p,'Fog Crystal','horror-fog-energy');if(b){pending='Psychic Energy';return b;}}
   return a;
  }
  if(!activeGengar){const b=emit(s,new RetreatAction(id,i),'horror-pivot',opportunity);if(b)return b;return a;}
  // Once funded, let remaining ordinary actions finish before lock.
  if(!['PassTurnAction','AttackAction'].includes(kind))return a;
  const b=emit(s,new AttackAction(id,'Horror House-GX'),'horror-lock',opportunity);
  if(b){spent=true;return b;}
  return a;
 };
 return audit;
}
module.exports={lockWindow,chooseSearch,installHorrorTempo};
