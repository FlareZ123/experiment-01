'use strict';
/* V8 Fang native development pilot. Actor hand, public board and only
 * legitimately opened own search/discard prompts. Not a qualification bot. */
const path=require('node:path');
const {wallOpeningOrder,earlyMachPriority,shieldAxes,adaptiveBallThreshold}=require('./agent13-fang-tempo-repair.cjs');
const {drawLinePriority,gearPriority}=require('./agent13-fang-draw.cjs');
const {DENIAL_STADIUM,DCE,threatFromPublic,disruptHand,completionEnergy,preloadScore}=require('./agent13-fang-pressure.cjs');
const {claydolTradeAllowed,psychicReady,claydolTool}=require('./agent47-claydol-policy.cjs');
const {actorHandPool,piersBeforeRefill,tempoOpeningOrder,safeDiscardPayment}=require('./agent47-fang-opening-tempo.cjs');
const {chooseFangDenial,rangerReason}=require('./agent47-fang-denial.cjs');
const {observePublicBudewItemLock,playerWouldLoseOtherAttackEffects}=require('../agent6-budew-ranger-itemlock.cjs');
const engine=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
const pokemon=s=>s?.getPokemonCard?.();
const name=s=>pokemon(s)?.name??'';
const has=(xs,n)=>xs.some(x=>x?.name===n);
const BASIC='Alolan Rattata', RAT='Alolan Raticate', TRUB='Trubbish', GARB='Garbodor', BON='Brute Bonnet';
const GH='Guzma & Hala', TM='Technical Machine: Evolution', CAP='Ancient Booster Energy Capsule', FLOAT='Float Stone';
const IGN='Ignition Energy', TAE='Triple Acceleration Energy', CAPE='Capture Energy', JET='Jet Energy';
const TREE='Grand Tree', ART='Artazon', VALLEY='Dimension Valley';
const BAL='Baltoy',CLAY='Claydol',CHARM='Big Charm',DEW='Life Dew';
const EVO=new Map([['Bidoof','Bibarel'],[BAL,CLAY],[BASIC,RAT],[TRUB,GARB],['Machop','Machoke'],['Poochyena','Mightyena'],['Zorua','Zoroark'],['Nincada','Shedinja']]);
const REV='Reversal Energy',ZOR='Zorua',ZO='Zoroark',SHED='Shedinja',SLOW='Slowbro',MIGHT='Mightyena',MACH='Machoke',DITTO='Ditto Prism Star',LASER='Hypnotoxic Laser',KOGA="Koga's Trap",RANGER='Pokémon Ranger';
const payloads=[RAT,GARB,MACH,MIGHT,SHED,SLOW];
const lockStadium=n=>['Temple of Sinnoh','Silent Lab','Power Plant','Jamming Tower','Path to the Peak'].includes(n);
const garbotoxin=x=>name(x)==='Garbodor'&&pokemon(x)?.powers?.some(a=>a.name==='Garbotoxin')&&tools(x).length>0;
const isFuel=c=>[IGN,TAE].includes(c?.name);
// Opt-in Arven architecture priorities. No ranks, seeds, or hidden zones enter this scorer.
function arvenBundlePriorities({missingCapsule=false,tmTargets=0,needsFloat=false,missingBasic=false,needsBall=false,needsLaser=false,needsGust=false,immediateFang=false}={}){
  const out={};
  if(missingCapsule)out[CAP]=immediateFang?300:195;
  if(tmTargets>0)out[TM]=tmTargets>=2?245:160;
  if(needsFloat)out[FLOAT]=immediateFang?290:180;
  if(missingBasic)out['Buddy-Buddy Poffin']=210;
  if(needsBall)out['Ultra Ball']=190;
  if(needsLaser)out[LASER]=immediateFang?280:165;
  if(needsGust)out['Counter Catcher']=230;
  return out;
}
function shouldSpendExpiringFuel({targetIsActive=false,turn=0,activeName='',poisonReady=false,splitFangReady=false,attackPaid=false,opponentDeckSize=Infinity,highValueDiscard=false}={}){
  if(!targetIsActive||!Number.isInteger(turn)||turn<2)return false;
  if(activeName===RAT)return (poisonReady||splitFangReady)&&!attackPaid;
  if(activeName==='Bunnelby')return opponentDeckSize<=2;
  if(activeName==='Girafarig')return !!highValueDiscard;
  return false;
}
const tools=s=>Array.isArray(s.tools)?s.tools:(s.tools?.cards??[]);
const energies=s=>s.energies?.cards??[];
const occupied=s=>!!pokemon(s);
const ownBoard=p=>[p.active,...p.bench].filter(occupied);
const count=(p,n)=>ownBoard(p).filter(s=>name(s)===n).length;
const hand=(p,n)=>p.hand.cards.find(c=>c.name===n);
const held=(p,n)=>!!hand(p,n);
const free=p=>p.bench.findIndex(x=>!occupied(x)&&x.cards.length===0);
const stageCount=(p,b,e)=>count(p,b)+count(p,e);
const hasCapsule=s=>has(tools(s),CAP);
const poisonEngine=(p,stadium)=>ownBoard(p).some(s=>
  !s.noAbilities&&((name(s)===GARB&&!!stadium)||(name(s)===BON&&hasCapsule(s))));
function basicPriority(p,n,selected=[],phantom=false){
  if(phantom){
    const z=stageCount(p,ZOR,ZO)+selected.filter(c=>c.name===ZOR).length;
    const rat=stageCount(p,BASIC,RAT)+selected.filter(c=>c.name===BASIC).length;
    const garb=stageCount(p,TRUB,GARB)+selected.filter(c=>c.name===TRUB).length;
    if(n===ZOR)return z===0?145:z===1?125:z===2?85:z===3?45:-30;
    if(n===BASIC)return rat===0?115:-20;
    if(n===TRUB)return garb===0?118:-20;
    if(n===DITTO)return !count(p,n)&&!selected.some(c=>c.name===n)?105:-30;
    if(n==='Mimikyu')return !count(p,n)&&!selected.some(c=>c.name===n)?30:-30;
    return -40;
  }
  const rs=stageCount(p,BASIC,RAT)+selected.filter(c=>c.name===BASIC).length;
  const gs=stageCount(p,TRUB,GARB)+selected.filter(c=>c.name===TRUB).length;
  if(n===BASIC)return rs===0?100:rs===1?72:rs===2&&gs>0?18:-20;
  if(n===TRUB)return gs===0?90:gs===1?12:-20;
  if(n==='Machop')return stageCount(p,'Machop','Machoke')+selected.filter(c=>c.name===n).length===0?50:-20;
  if(n===BON)return !count(p,BON)&&!selected.some(c=>c.name===n)&&(held(p,CAP)||!gs)?58:-20;
  if(n==='Mimikyu')return !count(p,n)&&!selected.some(c=>c.name===n)?20:-20;
  if(n==='Poochyena')return !stageCount(p,'Poochyena','Mightyena')?8:-20;
  if(n==='Bunnelby'||n==='Girafarig')return 1;
  return -50;
}
// Reward distinct necessary resource axes only once; two copies can still be
// optimal when no complementary axis is available.
function axisBonus(selected,axes,getName=x=>x.name){
  const names=new Set(selected.map(getName));
  return axes.reduce((v,a)=>v+(a.names.some(n=>names.has(n))?a.weight:0),0);
}
// Count a missing functional axis once, not once per redundant search result.
function conversionCardScore(c,axes,fallback){return axes.some(a=>a.names.includes(c.name))?10:fallback(c);}
function wrongFangTool(card,target,active,turn){
  return card===CAP&&target!==BON||card===TM&&(turn===1||!active);
}
function bestSet(pool,min,max,score,valid,bundleScore=()=>0){
  let best=null,high=-Infinity;
  // Search prompts here require at most three cards. Keep physical copies.
  const sorted=pool.slice().sort((a,b)=>score(b)+bundleScore([b])-score(a)-bundleScore([a])).slice(0,30);
  function visit(i,sel,total){
    if(sel.length>=min&&valid(sel)){const combined=total+bundleScore(sel);if(combined>high){best=sel.slice();high=combined;}}
    if(sel.length===max)return;
    for(let j=i;j<sorted.length;j++){const v=score(sorted[j]);visit(j+1,[...sel,sorted[j]],total+v);}
  }
  visit(0,[],0);return best;
}
// The following helpers intentionally distinguish an attack-effect shield from
// an opponent-Ability shield. Damage prevention (e.g. Safeguard) alone does
// not stop Super Fang or Ghost Eye. Unknown modifiers are not a guaranteed KO.
const toolLive=(x,n,st)=>st!=='Jamming Tower'&&has(tools(x),n);
const hooded=(x,st)=>toolLive(x,'Stealthy Hood',st);
function counterEffectBlocked(x,st){
  return st!=='Temple of Sinnoh'&&has(energies(x),'Mist Energy')||
    (!x?.noAbilities&&pokemon(x)?.powers?.some(a=>a.name==='Unaware'));
}
const HP_TOOLS=['Bravery Charm',"Hero's Cape",'Big Charm','Fighting Fury Belt','Ancient Booster Energy Capsule','Luxurious Cape','Buff Padding',"Cynthia's Power Weight"];
function printedRemainingHp(x,st){
  const card=pokemon(x),hp=card?.hp,damage=x?.damage;
  if(!Number.isFinite(hp)||!Number.isFinite(damage)||hp<=damage||HP_TOOLS.some(n=>toolLive(x,n,st)))return null;
  return hp-damage;
}
function ghostEyeWindow(x,st,poisonTick=false){
  const hp=printedRemainingHp(x,st);
  return hp!==null&&hp<=(poisonTick?80:70)&&!counterEffectBlocked(x,st);
}
const darkWeakVmax=x=>['Shadow Rider Calyrex VMAX','Mew VMAX'].includes(name(x));
// Opening Active is not a permanent archetype preference. Bunnelby's
// two-Evolution line is excellent only when it can actually be funded.
function openingOrder(handNames,goingSecond){
  const has=n=>handNames.includes(n);
  const energy=handNames.some(n=>[CAPE,JET,'Psychic Energy','Blend Energy GRPD'].includes(n));
  const twoLine=handNames.filter(n=>[BASIC,TRUB,'Machop','Poochyena','Nincada'].includes(n)).length>=2||has('Buddy-Buddy Poffin');
  const realBarrage=goingSecond&&twoLine&&((has(TM)&&energy)||((has(GH)||has('Tag Call'))&&handNames.length>=6));
  return realBarrage?['Bunnelby','Mimikyu',BASIC,'Girafarig',TRUB,'Poochyena','Machop',BON]:
    [BASIC,'Mimikyu','Girafarig','Poochyena',TRUB,'Bunnelby','Machop',BON];
}
function mimikyuCanPayNext(x,handCards,st,canAttach=true){
  if(name(x)!=='Mimikyu')return false;
  const psychic=c=>c?.name==='Psychic Energy'||st!=='Temple of Sinnoh'&&c?.name==='Blend Energy GRPD';
  const attached=energies(x),haveP=attached.some(psychic);
  const needed=st===VALLEY?1:2;
  const persistent=new Set(['Psychic Energy','Blend Energy GRPD',CAPE,JET,'Double Colorless Energy',REV]);
  const units=c=>st!=='Temple of Sinnoh'&&c.name==='Double Colorless Energy'?2:1;
  const n=attached.reduce((a,c)=>a+units(c),0);
  if(haveP&&n>=needed)return true;
  return canAttach&&handCards.some(c=>persistent.has(c.name)&&(haveP||psychic(c))&&n+units(c)>=needed);
}
function ghAcceptablePayment(scores,threshold=0){
  return scores.length>=2&&scores.slice().sort((a,b)=>b-a).slice(0,2).every(v=>v>=threshold);
}
// Endurance helpers operate only on counts or already public discard identities.
function visibleControl(o){
  return !!o&&(ownBoard(o).some(x=>name(x)==='Snorlax'&&pokemon(x)?.powers?.some(a=>a.name==='Block'))||
    o.discard.cards.some(c=>['Lusamine','Bellelba & Brycen-Man',"Team Rocket's Handiwork"].includes(c.name)));
}
function refillRemainder(deck,hand,prizes){return deck+Math.max(0,hand-1)-(prizes===6?8:6);}
function donorLossValue(c,drago,control){
  if(drago){if(c.name==='Dialga-GX')return 200;if(c.name==='Dragapult ex')return 180;
    if(c.name==='Kyurem'||c.name==='Noivern ex')return 145;if(c.name==='Giratina VSTAR')return 130;
    if(c.name==='Duraludon VMAX'||c.name==='Goodra VSTAR')return 115;}
  if(control){if(c.name==='Lusamine')return 210;if(c.name==='Bellelba & Brycen-Man'||c.name==="Team Rocket's Handiwork")return 175;
    if(['Guzma','Faba','Team Flare Grunt','Plumeria','VS Seeker','Counter Catcher'].includes(c.name))return 105;}
  return 0;
}
// Conservative visible Prize estimates for the ordinary V/ex field. Unknown
// prize modifiers are vetoed rather than assumed away; no hidden-zone access.
function fangPrizeYield(n,toolNames=[],energyNames=[]){
  if(toolNames.some(x=>['Life Dew','Luxurious Cape'].includes(x))||energyNames.includes('Legacy Energy'))return null;
  if(/ VMAX$| V-UNION$|Mega .* ex$/i.test(n)||n.includes(' & ')&&n.endsWith('-GX'))return 3;
  if(/ VSTAR$| V$|-GX$| ex$/i.test(n))return 2;
  if(/-EX$/.test(n))return 2;
  return 1;
}
function choosePrizeUpgrade({ownPrizes,oppPrizes,activeYield,ready,currentFinishes,targets}){
  if(!ready||ownPrizes<=oppPrizes||activeYield==null||currentFinishes&&activeYield>=ownPrizes)return null;
  const eligible=targets.filter(t=>t.canFinish&&t.yield!=null&&t.yield>activeYield);
  eligible.sort((a,b)=>Math.min(b.yield,ownPrizes)-Math.min(a.yield,ownPrizes)||b.yield-a.yield||a.index-b.index);
  return eligible[0]??null;
}

function installFangPilot(ai,seat,{phantom=false,tempo=false,bonnetOnly=false,directAware=false,directTempo=false,directVessel=false,directUtility=false,directPiers=false,directAttack=false,directOpening=false,directHybrid=false,directEconomy=false,directArven=false,directResilient=false,directConversion=false,directClaydol=false,directOpeningTempo=false,directDenial=false,directSetupBoost=false,directSetupShield=false,directFastFang=false,directDisrupt=false,directPersistent=false,directDrawEngine=false,directDrawGear=false,directShieldTempo=false,directAdaptiveSearch=false,directPrizeGust=false}={}){
  const {PlayCardAction,PlayerType,SlotType}=engine('game/store/actions/play-card-action');
  const {AttackAction,RetreatAction,UseAbilityAction,UseStadiumAction,PassTurnAction}=engine('game/store/actions/game-actions');
  const {ResolvePromptAction}=engine('game/store/actions/resolve-prompt-action');
  const {ChooseCardsPrompt}=engine('game/store/prompts/choose-cards-prompt');
  const {ChoosePokemonPrompt}=engine('game/store/prompts/choose-pokemon-prompt');
  const {SelectOptionPrompt}=engine('game/store/prompts/select-option-prompt');
  const {SelectPrompt}=engine('game/store/prompts/select-prompt');
  const {Stage,SuperType,SpecialCondition}=engine('game/store/card/card-types');
  const {GamePhase}=engine('game/store/state/state');
  const {GameMessage}=engine('game/game-message');
  const {StateUtils}=engine('game/store/state-utils');
  const original=ai.decodeNextAction.bind(ai),id=seat===0?101:202,audit=[];
  const prio=(p,n,selected=[])=>{
    if(directShieldTempo&&n==='Machop'&&stateRef?.turn>=1){
      const q=earlyMachPriority({turn:stateRef.turn,spreadThreat:wantsMach(other(stateRef,p)),hasMachoke:count(p,MACH)>0,hasMachop:count(p,'Machop')>0||selected.some(c=>c.name==='Machop'),ratPresent:stageCount(p,BASIC,RAT)>0||selected.some(c=>c.name===BASIC),freeBench:p.bench.filter(x=>!occupied(x)).length-selected.length});if(q!==null)return q;
    }
    if(directDrawEngine&&n==='Bidoof')return drawLinePriority({
      hasBasic:count(p,'Bidoof')>0||selected.some(c=>c.name==='Bidoof'),hasEvolution:count(p,'Bibarel')>0,
      handSize:p.hand.cards.length,hasRefill:held(p,"Lillie's Determination"),
      mainLine:stageCount(p,BASIC,RAT)>0||selected.some(c=>c.name===BASIC),
      poisonLine:stageCount(p,TRUB,GARB)>0||count(p,BON)>0||selected.some(c=>c.name===TRUB),
      benchFree:p.bench.filter(x=>!occupied(x)).length-selected.length,spreadThreat:wantsMach(other(stateRef,p)),protectedBench:count(p,MACH)>0
    });
    if(directOpeningTempo&&['Budew','Cleffa'].includes(n)){
      if(count(p,n)||selected.some(c=>c.name===n))return -30;
      if(stateRef?.turn<=2)return n==='Budew'?65:p.hand.cards.length<=5?60:25;
      return n==='Cleffa'&&p.hand.cards.length<=3&&!count(p,RAT)?50:-20;
    }
    if(directClaydol&&n===BAL){const k=stageCount(p,BAL,CLAY)+selected.filter(c=>c.name===BAL).length;return k===0?86:k===1&&stageCount(p,BASIC,RAT)<2?42:-25;}
    if(directFastFang&&n===BON&&!count(p,BON)&&!selected.some(c=>c.name===BON)&&held(p,CAP))return 130;
    if(directHybrid&&n===BON&&!count(p,BON)&&!selected.some(c=>c.name===BON)&&(held(p,CAP)||held(p,GH)&&ghPayable(stateRef,p,hand(p,GH))))return 145;
    if(directAttack&&n==='Poochyena'&&wantsVmax(other(stateRef,p)))return !stageCount(p,'Poochyena',MIGHT)&&!selected.some(c=>c.name===n)?(anyVMAX(other(stateRef,p))?110:74):-30;
    if(directUtility&&n==='Girafarig'&&!count(p,n)&&!selected.some(c=>c.name===n)&&free(p)>=0&&stageCount(p,BASIC,RAT)>=1&&stageCount(p,TRUB,GARB)>=1&&other(stateRef,p)?.discard.cards.some(c=>donorLossValue(c,wantsMach(other(stateRef,p)),visibleControl(other(stateRef,p)))>=145))return 45;
    if(directUtility&&n==='Bunnelby'&&!count(p,n)&&!selected.some(c=>c.name===n)&&stageCount(p,BASIC,RAT)>=1&&stageCount(p,TRUB,GARB)>=1&&visibleControl(other(stateRef,p)))return 45;
    if(directVessel&&n==='Nincada')return !stageCount(p,'Nincada',SHED)&&!selected.some(c=>c.name===n)&&stageCount(p,BASIC,RAT)>=1&&stageCount(p,TRUB,GARB)>=1?60:-40;
    if(directAware){
      if(n===BON&&primaryMissing(p))return !count(p,BON)&&!selected.some(c=>c.name===BON)?170:-40;
      if(n==='Poochyena'&&!wantsVmax(other(stateRef,p)))return -40;
      // Do not fill a spare slot with a non-engine mill Pokémon while the
      // poison route is missing. Benching is optional.
      if((n==='Bunnelby'||n==='Girafarig')&&!count(p,GARB)&&!count(p,TRUB)&&!count(p,BON))return -40;
    }
    return bonnetOnly&&n===BON?(!count(p,BON)&&!selected.some(c=>c.name===BON)?145:(!count(p,BON)&&selected.length===0?90:5)):tempo&&n==='Mew'?(!count(p,n)&&!selected.some(c=>c.name===n)?35:-50):basicPriority(p,n,selected,phantom);
  };
  const chassis=p=>stageCount(p,ZOR,ZO);
  const setupCount=p=>stageCount(p,BASIC,RAT)+stageCount(p,TRUB,GARB)+(directClaydol?stageCount(p,BAL,CLAY):0)+(bonnetOnly?count(p,BON):0)+(phantom?chassis(p)+count(p,DITTO):0);
  const discarded=(p,n)=>p.discard.cards.some(c=>c.name===n);
  const fuelInHand=(p,o)=>p.hand.cards.some(c=>isFuel(c)||c.name===REV&&p.getPrizeLeft()>o.getPrizeLeft());
  const availableFuel=(p,o)=>p.getPrizeLeft()>o.getPrizeLeft()?[REV,TAE,IGN]:[TAE,IGN];
  const anyVMAX=o=>ownBoard(o).some(x=>name(x).endsWith(' VMAX'));
  const wantsVmax=o=>!!o&&(ownBoard(o).some(x=>/Shadow Rider Calyrex V|Mew V| VMAX$/.test(name(x)))||o.discard.cards.some(c=>/Shadow Rider Calyrex V|Mew V| VMAX$/.test(c.name)));
  const wantsSlow=(p,o)=>o.getPrizeLeft()===1&&p.getPrizeLeft()<=2;
  const wantsMach=o=>ownBoard(o).some(x=>/Regidrago|Dragapult|Kyurem|Terapagos|Dusknoir/.test(name(x)))||tempo&&o.discard.cards.some(c=>/Regidrago|Dragapult|Kyurem|Terapagos|Dusknoir/.test(c.name));
  const trainerPoison=p=>held(p,LASER)&&(!directAware||!p.cannotPlayItemCards)||
    (held(p,KOGA)||discarded(p,KOGA)&&held(p,'VS Seeker')&&(!directResilient||!p.cannotPlayItemCards))&&(!directAware||stateRef.turn>1&&p.supporterTurn<stateRef.turn&&!p.cannotPlaySupporterCards);
  const poisonable=(p,target,st)=>!counterEffectBlocked(target,st)&&
    (poisoned(target)||((!directResilient||st==='Jamming Tower'||!hasCapsule(target))&&(poisonEngine(p,st)&&!hooded(target,st)||trainerPoison(p))));
  const poisonRoute=(p,o,st)=>directTempo?poisonable(p,o.active,st):
    poisoned(o.active)||poisonEngine(p,st)||trainerPoison(p);
  const cleanupReady=(p,o,st,canAttach=true)=>ghostEyeWindow(o.active,st)&&ownBoard(p).some(x=>mimikyuCanPayNext(x,p.hand.cards,st,canAttach));
  const splitFang=(p,o,st)=>directTempo&&hooded(o.active,st)&&!counterEffectBlocked(o.active,st)&&!ghostEyeWindow(o.active,st)&&
    ownBoard(p).some(x=>mimikyuCanPayNext(x,p.hand.cards,st,true));
  const shredThreat=o=>name(o.active)==='Dialga-GX'||name(o.active)==='Regidrago VSTAR'&&discarded(o,'Dialga-GX');
  const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
  const tgt=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
  const rows=p=>[{s:p.active,t:tgt(SlotType.ACTIVE)},...p.bench.map((s,i)=>({s,t:tgt(SlotType.BENCH,i)}))].filter(x=>occupied(x.s));
  const other=(s,p)=>s.players.find(x=>x.id!==p.id);
  const stadium=s=>StateUtils.getStadiumCard(s)?.name??'';
  const poisoned=s=>s.specialConditions?.includes(SpecialCondition.POISONED);
  const action=(p,c,t=board)=>new PlayCardAction(p.id,p.hand.cards.indexOf(c),t);
  const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)}catch{return false;}};
  let stateRef=null;let turn=-1,pending=null,failed=new Set(),searched=new Set(),poisonAttempts=new Set(),stadiumTried=false,mewTried=false;let incisorsAttempted=new Set();
  // K1 evidence: only a legitimate owner deck-search prompt can establish
  // absence. We never inspect p.prizes or p.deck outside that prompt.
  let seenDeckNames=null,missingReported=false;
  const knownAbsent=(p,n)=>seenDeckNames!==null&&!seenDeckNames.has(n)&&!held(p,n)&&!count(p,n)&&!discarded(p,n);
  const primaryMissing=p=>!directFastFang&&!count(p,GARB)&&knownAbsent(p,TRUB);
  function rememberVisible(p){
    if(!seenDeckNames)return;
    for(const c of [...p.hand.cards,...p.discard.cards,...ownBoard(p).map(pokemon)])if(c?.name)seenDeckNames.add(c.name);
  }
  const emit=(s,a,why,extra={})=>{if(!valid(s,a))return; audit.push({turn:s.turn,why,...extra});return a;};
  function play(s,p,n,why,t=board,ctx=null){
    const c=hand(p,n),key=n+':'+t.slot+':'+t.index;
    if(!c||failed.has(key))return;
    const a=emit(s,action(p,c,t),why,{card:n});
    if(a){pending=ctx;return a;}failed.add(key);
  }
  const ordinary=c=>c.superType===SuperType.ENERGY&&!isFuel(c);
  const fuel=s=>energies(s).reduce((sum,c)=>sum+(isFuel(c)&&name(s)===RAT?3:1),0);
  // Conservative colorless attack payment estimate only for benched Rat.
  // Native validation remains authoritative once it is Active.
  const ratUnits=(x,p,o,st)=>energies(x).reduce((v,c)=>v+(st==='Temple of Sinnoh'?1:
    isFuel(c)||c.name===REV&&p.getPrizeLeft()>o.getPrizeLeft()?3:c.name==='Double Colorless Energy'?2:1),0);
  const disruptionThreat=o=>threatFromPublic(ownBoard(o).map(x=>({name:name(x),ruleBox:!!pokemon(x)?.hasRuleBox?.(),hasAbility:!!pokemon(x)?.powers?.length})));
  const persistentCompletion=(x,p,o,st)=>directPersistent?completionEnergy(ratUnits(x,p,o,st),p.hand.cards.map(c=>c.name),st==='Temple of Sinnoh'):[];
  const attackPaid=(s,p)=>valid(s,new AttackAction(p.id,'Super Fang'));
  const clayPsychic=(x,p,o,st,canAttach=false)=>psychicReady(energies(x).map(c=>c.name),canAttach?p.hand.cards.map(c=>c.name):[],st,p.getPrizeLeft()>o.getPrizeLeft());
  const clayProtection=(x,p,o,st,prospective=false)=>claydolTool({attached:tools(x).map(c=>c.name),held:prospective?p.hand.cards.map(c=>c.name):[],damage:x.damage,poisoned:poisoned(x),burned:x.specialConditions?.includes(SpecialCondition.BURNED),suppressed:st==='Jamming Tower'||has(tools(o.active),'Tool Jammer')});
  const clayTrade=(x,p,o,st,prospective=false)=>claydolTradeAllowed({protection:clayProtection(x,p,o,st,prospective),ownBench:p.bench.filter(y=>occupied(y)&&y!==x).length+(x!==p.active&&occupied(p.active)?1:0),ownPrizes:p.getPrizeLeft(),oppPrizes:o.getPrizeLeft(),targetName:name(o.active)});
  const readyRatIndex=(s,p,o,st)=>p.bench.findIndex(x=>name(x)===RAT&&st!=='Temple of Sinnoh'&&(ratUnits(x,p,o,st)>=3||p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards&&fuelInHand(p,o)));
  const canRetreatTo=(s,p,i)=>i>=0&&p.retreatedTurn!==s.turn&&valid(s,new RetreatAction(p.id,i));
  const evolutionScore=(p,x)=>{
    const n=name(x);
    if(directDrawEngine&&n==='Bidoof')return count(p,'Bibarel')?15:p.hand.cards.length<=3&&!held(p,"Lillie's Determination")?135:88;
    if(directClaydol&&n===BAL)return count(p,CLAY)?50:count(p,RAT)?132:105;
    if(n===ZOR)return count(p,ZO)===0?160:145;
    if(n===BASIC)return count(p,RAT)===0?120:75;
    if(directShieldTempo&&n==='Machop'&&stateRef?.turn<=5&&wantsMach(other(stateRef,p))&&!count(p,MACH))return 155;
    if(n===TRUB)return count(p,GARB)===0?(directAware?145:115):25;
    if(n==='Machop')return count(p,'Machoke')===0?80:15;
    if(n==='Poochyena')return directAttack&&wantsVmax(other(stateRef,p))?160:20;
    if(directVessel&&n==='Nincada')return count(p,RAT)&&count(p,GARB)?105:35;
    return -100;
  };
  function discardValue(p,c){
    const n=c.name,k=p.hand.cards.filter(x=>x.name===n).length;
    if(directDrawEngine&&['Bidoof','Bibarel'].includes(n))return count(p,'Bibarel')||k>1?45:-100;
    if(directDrawGear&&n==='Pokégear 3.0')return p.hand.cards.length<=5&&!held(p,"Lillie's Determination")?(k>1?10:-65):35;
    if(directDisrupt&&n===DENIAL_STADIUM)return disruptionThreat(other(stateRef,p))&&stadium(stateRef)!==DENIAL_STADIUM?(k>1?25:-80):55;
    if(directDisrupt&&n==='Marnie')return k>1?35:p.hand.cards.length<=5?-50:15;
    if(directPersistent&&(n===DCE||n==='Special Charge'))return k>1?20:-85;
    if(directFastFang){
      if(n==='Salvatore')return turn<=2&&count(p,BASIC)&&!count(p,RAT)&&!held(p,RAT)?(k>1?20:-95):k>1?55:15;
      if(n==='Secret Box')return turn<=6?(k>1?20:-80):20;
      if(n===LASER&&!poisonEngine(p,stadium(stateRef)))return k>2?25:-90;
      if(['Tapu Lele-GX','Dedenne-GX','Squawkabilly ex'].includes(n))return turn<=2?15:65;
    }
    if(directSetupBoost&&n==='Boost Shake')return turn<=2&&ownBoard(p).some(x=>EVO.has(name(x)))?(k>1?25:-90):65;
    if(directSetupShield&&n==='Big Parasol')return turn<=6&&/Regidrago|Dragapult/.test(ownBoard(other(stateRef,p)).map(name).join(' '))&&!count(p,MACH)?(k>1?25:-75):45;
    if(phantom){
      if(n===ZO||n===ZOR)return k>2?30:-110;
      if(payloads.includes(n)&&!discarded(p,n)&&!(n===RAT&&count(p,BASIC)&&!count(p,RAT))&&!(n===GARB&&count(p,TRUB)&&!count(p,GARB)))return 110;
      if(n===REV)return k>1?10:-100;
      if(n==='Battle Compressor')return k>1?60:5;
      if(n==='VS Seeker')return k>1?45:-65;
      if(n===RANGER||n===KOGA)return k>1?45:discarded(p,n)?40:held(p,'VS Seeker')?45:-30;
    }
    if(directOpeningTempo){
      if(n==='Guzma'&&k===1&&!held(p,FLOAT)&&!held(p,JET)&&!held(p,'Switch'))return -85;
      if(n===LASER&&k===1&&!poisonEngine(p,stadium(stateRef))&&!held(p,KOGA))return -100;
      if(n==='Budew'||n==='Cleffa')return count(p,n)||turn>4?65:10;
    }
    if(directDenial&&(n==='Faba'||n===RANGER)){
      const o=other(stateRef,p);
      const relevant=n==='Faba'?ownBoard(o).some(x=>energies(x).some(c=>!(/^(?:Basic )?(?:Grass|Fire|Water|Lightning|Psychic|Fighting|Darkness|Metal|Fairy) Energy$/.test(c.name)))||garbotoxin(x)||hooded(x,stadium(stateRef))):
        ownBoard(o).some(x=>/Regidrago|Noivern|Budew/.test(name(x)))||o.discard.cards.some(c=>['Noivern ex','Budew'].includes(c.name));
      return relevant&&!held(p,'VS Seeker')?-75:relevant?15:65;
    }
    if(directClaydol&&[BAL,CLAY,CHARM,DEW].includes(n))return k>1?20:-110;
    if(isFuel(c))return k>1?12:-120;
    if(directResilient&&[KOGA,'VS Seeker','Field Blower'].includes(n))return k>1?20:-100;
    if(directUtility&&['Guzma','Jet Energy','Switch','VS Seeker','Special Charge'].includes(n))return k>1?20:-90;
    if(directPiers&&n==='Piers')return k>1?45:-100;
    if(n===GH||n==='Tag Call')return k>1?100:10;
    if(n==='Mimikyu'&&count(p,n)>0)return 65;
    if(n===JET&&turn===2&&pending?.kind==='gh')return 22;
    if(n===BASIC||n===RAT)return k>2?30:-110;
    if(n===TRUB||n===GARB)return k>1||count(p,GARB)>0?65:-100;
    if(directVessel&&(n==='Nincada'||n===SHED)&&!discarded(p,n)&&!ownBoard(p).some(x=>has(tools(x),SHED)))return -85;
    if(directTempo&&(n==='Machop'||n===MACH)&&wantsMach(other(stateRef,p))&&!count(p,MACH)&&k===1)return -100;
    if(directTempo&&n==='Mimikyu'&&!count(p,n)&&hooded(other(stateRef,p).active,stadium(stateRef)))return -100;
    if(n===BON||n===CAP)return count(p,GARB)>0?35:-80;
    if(n===TM)return turn>2?70:k>1?20:-90;
    if(n==='Lillie'+String.fromCharCode(39)+'s Determination')return k>1?20:-70;
    if(n===TREE||n===ART||n===VALLEY)return k>1?70:-50;
    if(directUtility&&n==='Girafarig'&&!discarded(p,n)&&other(stateRef,p)?.discard.cards.some(c=>donorLossValue(c,wantsMach(other(stateRef,p)),visibleControl(other(stateRef,p)))>=145))return -75;
    if(directAttack&&(n==='Mightyena'||n==='Poochyena')&&wantsVmax(other(stateRef,p))&&!count(p,MIGHT))return -100;
    if(n==='Mightyena'||n==='Poochyena'||n==='Girafarig')return 80;
    if(n==='Gladion'||n==='Counter Catcher'||n==='Guzma')return 50;
    if(n==='Cynthia & Caitlin')return 60;
    if(c.superType===SuperType.ENERGY)return k>1?45:-50;
    if(c.superType===SuperType.POKEMON)return k>1?30:-35;
    return k>1?50:5;
  }
  const ballThreshold=(s,p,wanted)=>{
    if(!directAdaptiveSearch)return 0;
    const o=other(s,p),st=stadium(s);
    return adaptiveBallThreshold({turn:s.turn,missingRat:wanted===RAT,eligibleRatHost:ownBoard(p).some(x=>name(x)===BASIC&&x.pokemonPlayedTurn<s.turn),fuelReady:fuelInHand(p,o)||ownBoard(p).some(x=>name(x)===BASIC&&ratUnits(x,p,o,st)>=3),poisonReady:poisonRoute(p,o,st),missingMachoke:wanted===MACH,eligibleMachHost:ownBoard(p).some(x=>name(x)==='Machop'&&x.pokemonPlayedTurn<s.turn),spreadThreat:wantsMach(o),benchCount:p.bench.filter(occupied).length,oppPowered:energies(o.active).length>0,missingBasic:wanted===BASIC,ownBoardCount:ownBoard(p).length});
  };
  const discardable=(p,exclude)=>p.hand.cards.filter(c=>c!==exclude).sort((a,b)=>discardValue(p,b)-discardValue(p,a));
  function ghThreshold(s,p){
    if(s.turn===2&&p.bench.some(x=>EVO.has(name(x)))&&!has(tools(p.active),TM)&&!held(p,TM))return -75;
    // Do not turn a low-hand refill or a unique protected evolution into a
    // speculative payment. A reliable immediate Fang may justify a modest
    // resource sacrifice if a refill is unavailable.
    const o=other(s,p),st=stadium(s);
    return directTempo&&!held(p,"Lillie's Determination")&&count(p,RAT)&&!fuelInHand(p,o)&&poisonRoute(p,o,st)?-40:0;
  }
  const ghPayable=(s,p,exclude)=>ghAcceptablePayment(discardable(p,exclude).map(c=>discardValue(p,c)),ghThreshold(s,p));
  function needPokemon(p){
    if(phantom){
      if(chassis(p)===0&&!held(p,ZOR))return ZOR;
      if(count(p,ZOR)&&!held(p,ZO))return ZO;
      if(count(p,TRUB)&&!count(p,GARB)&&!held(p,GARB))return GARB;
      if(count(p,BASIC)&&!count(p,RAT)&&!held(p,RAT))return RAT;
      if(chassis(p)<2&&!held(p,ZOR)&&free(p)>=0)return ZOR;
      if(!count(p,GARB)&&!count(p,TRUB)&&!count(p,ZO)&&!held(p,TRUB)&&free(p)>=0)return TRUB;
      if(!count(p,RAT)&&!count(p,BASIC)&&!count(p,ZO)&&!held(p,BASIC)&&free(p)>=0)return BASIC;
      return;
    }
    if(bonnetOnly){if(!count(p,BON)&&!held(p,BON))return BON;if(!stageCount(p,BASIC,RAT)&&!held(p,BASIC))return BASIC;if(count(p,BASIC)&&!count(p,RAT)&&!held(p,RAT))return RAT;if(count(p,BASIC)&&count(p,RAT)<2&&!held(p,RAT))return RAT;if(stageCount(p,BASIC,RAT)<2&&!held(p,BASIC)&&free(p)>=0)return BASIC;if(wantsMach(other(stateRef,p))&&!count(p,'Machoke')&&count(p,'Machop')&&!held(p,'Machoke'))return 'Machoke';return;}
    if(directAttack&&!directClaydol&&wantsVmax(other(stateRef,p))){
      if(count(p,'Poochyena')&&!held(p,MIGHT)&&!count(p,MIGHT)&&!knownAbsent(p,MIGHT))return MIGHT;
      if(anyVMAX(other(stateRef,p))&&!stageCount(p,'Poochyena',MIGHT)&&!held(p,'Poochyena')&&!knownAbsent(p,'Poochyena')&&free(p)>=0)return 'Poochyena';
    }
    if(directClaydol&&count(p,BAL)&&!count(p,CLAY)&&!held(p,CLAY)&&!knownAbsent(p,CLAY)&&(name(p.active)===BAL||!count(p,RAT)))return CLAY;
    if(stageCount(p,BASIC,RAT)===0&&!held(p,BASIC))return BASIC;
    if(directHybrid&&held(p,CAP)&&!count(p,BON)&&!held(p,BON)&&!knownAbsent(p,BON)&&free(p)>=0&&!poisonEngine(p,stadium(stateRef)))return BON;
    if(directAware&&primaryMissing(p)&&!count(p,BON)&&!held(p,BON)&&!knownAbsent(p,BON)&&free(p)>=0)return BON;
    if(!directFastFang&&!count(p,GARB)&&!count(p,BON)&&!count(p,TRUB)&&!held(p,TRUB)&&(!directAware||!knownAbsent(p,TRUB)))return TRUB;
    if(count(p,BASIC)&&!count(p,RAT)&&!held(p,RAT))return RAT;
    if(directShieldTempo&&stateRef?.turn<=5&&wantsMach(other(stateRef,p))&&count(p,'Machop')&&!count(p,MACH)&&!held(p,MACH)&&!knownAbsent(p,MACH))return MACH;
    if(count(p,TRUB)&&!count(p,GARB)&&!held(p,GARB))return GARB;
    if(directDrawEngine&&!count(p,'Bibarel')&&p.hand.cards.length<=5){
      if(count(p,'Bidoof')&&!held(p,'Bibarel')&&!knownAbsent(p,'Bibarel'))return 'Bibarel';
      if(!count(p,'Bidoof')&&!held(p,'Bidoof')&&!knownAbsent(p,'Bidoof')&&prio(p,'Bidoof')>=40)return 'Bidoof';
    }
    if(!poisonEngine(p,true)&&held(p,CAP)&&!count(p,BON)&&!held(p,BON))return BON;
    if(directClaydol&&count(p,BAL)&&!count(p,CLAY)&&!held(p,CLAY)&&!knownAbsent(p,CLAY))return CLAY;
    if(directClaydol&&!stageCount(p,BAL,CLAY)&&!held(p,BAL)&&!knownAbsent(p,BAL)&&free(p)>=0)return BAL;
    if(stageCount(p,BASIC,RAT)<2&&!held(p,BASIC))return BASIC;
    if(stageCount(p,'Machop','Machoke')===0&&!held(p,'Machop'))return 'Machop';
    if(count(p,'Machop')&&!count(p,'Machoke')&&!held(p,'Machoke'))return 'Machoke';
    if(count(p,BASIC)&&count(p,RAT)<2&&!held(p,RAT))return RAT;
    if(directVessel&&count(p,RAT)&&count(p,GARB)){
      if(count(p,'Nincada')&&!held(p,SHED)&&!knownAbsent(p,SHED))return SHED;
      if(!stageCount(p,'Nincada',SHED)&&!discarded(p,SHED)&&!held(p,'Nincada')&&!knownAbsent(p,'Nincada')&&free(p)>=0&&!ownBoard(p).some(x=>has(tools(x),SHED)))return 'Nincada';
    }
  }
  function darkNeed(p){
    if(directAttack&&!directClaydol&&wantsVmax(other(stateRef,p))){
      if(count(p,'Poochyena')&&!count(p,MIGHT)&&!held(p,MIGHT)&&!knownAbsent(p,MIGHT))return MIGHT;
      if(anyVMAX(other(stateRef,p))&&!stageCount(p,'Poochyena',MIGHT)&&!held(p,'Poochyena')&&!knownAbsent(p,'Poochyena')&&free(p)>=0)return 'Poochyena';
    }
    if(!stageCount(p,BASIC,RAT)&&!held(p,BASIC)&&!knownAbsent(p,BASIC))return BASIC;
    if(directHybrid&&held(p,CAP)&&!count(p,BON)&&!held(p,BON)&&!knownAbsent(p,BON)&&free(p)>=0&&!poisonEngine(p,stadium(stateRef)))return BON;
    if(directHybrid&&!count(p,GARB)&&!count(p,TRUB)&&!count(p,BON)&&!held(p,BON)&&!knownAbsent(p,BON)&&free(p)>=0)return BON;
    if(count(p,BASIC)&&!count(p,RAT)&&!held(p,RAT)&&!knownAbsent(p,RAT))return RAT;
    if(!count(p,GARB)&&count(p,TRUB)&&!held(p,GARB)&&!knownAbsent(p,GARB))return GARB;
    if(primaryMissing(p)&&!count(p,BON)&&!held(p,BON)&&!knownAbsent(p,BON)&&free(p)>=0)return BON;
    if(!count(p,GARB)&&!count(p,TRUB)&&!count(p,BON)&&!held(p,TRUB)&&!knownAbsent(p,TRUB)&&free(p)>=0)return TRUB;
    if(count(p,BASIC)&&count(p,RAT)<2&&!held(p,RAT)&&!knownAbsent(p,RAT))return RAT;
    if(stageCount(p,BASIC,RAT)<2&&!held(p,BASIC)&&!knownAbsent(p,BASIC)&&free(p)>=0)return BASIC;
    if(!directClaydol&&wantsVmax(other(stateRef,p))&&count(p,'Poochyena')&&!held(p,MIGHT)&&!knownAbsent(p,MIGHT))return MIGHT;
  }
  function openingPiersUseful(s,p){
    if(!directOpeningTempo)return true;
    const o=other(s,p),st=stadium(s),wanted=darkNeed(p),canAttach=p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards;
    const readyRat=name(p.active)===RAT||count(p,RAT)>0;
    return piersBeforeRefill({
      hasRefill:held(p,"Lillie's Determination"),
      wanted,ratCanEvolve:ownBoard(p).some(x=>name(x)===BASIC&&x.pokemonPlayedTurn<s.turn),
      garbCanEvolve:ownBoard(p).some(x=>name(x)===TRUB&&x.pokemonPlayedTurn<s.turn),
      hasStadium:!!st||[ART,TREE,VALLEY].some(n=>held(p,n)),
      hasCapsule:held(p,CAP),readyRat,poisonReady:poisonRoute(p,o,st),missingFuel:!fuelInHand(p,o),
      openingCapture:s.turn<=2&&canAttach&&!held(p,CAPE)&&free(p)>=0&&setupCount(p)<3,
      evolutionTM:held(p,TM)&&canAttach&&[CAPE,'Psychic Energy','Blend Energy GRPD',JET,IGN].some(n=>held(p,n))&&p.bench.some(x=>EVO.has(name(x)))
    });
  }
  function arvenPriorities(s,p){
    const o=other(s,p),st=stadium(s),active=name(p.active);
    const canAttach=p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards;
    const canFund=st!=='Temple of Sinnoh'&&canAttach&&fuelInHand(p,o);
    const readyRat=active===RAT&&(attackPaid(s,p)||canFund);
    const readyBench=p.bench.some(x=>name(x)===RAT&&(ratUnits(x,p,o,st)>=3||canFund));
    const effectOpen=!counterEffectBlocked(o.active,st);
    const poisonMissing=effectOpen&&!poisonRoute(p,o,st);
    const immediateFang=effectOpen&&(readyRat||readyBench);
    const missingCapsule=!poisonEngine(p,st)&&!hooded(o.active,st)&&ownBoard(p).some(x=>name(x)===BON&&!x.noAbilities&&!hasCapsule(x)&&!tools(x).length)&&!held(p,CAP);
    const canTM=energies(p.active).length>0||canAttach&&[CAPE,'Psychic Energy','Blend Energy GRPD',JET,IGN].some(n=>held(p,n));
    const tmTargets=s.turn===2&&!tools(p.active).length&&!held(p,TM)&&canTM?p.bench.filter(x=>EVO.has(name(x))&&!held(p,EVO.get(name(x)))).length:0;
    const needsFloat=active!==RAT&&readyBench&&!tools(p.active).length&&!held(p,FLOAT)&&p.retreatedTurn!==s.turn&&effectOpen&&(poisonRoute(p,o,st)||missingCapsule||!p.cannotPlayItemCards);
    const missingBasic=free(p)>=0&&!p.cannotPlayItemCards&&!held(p,'Buddy-Buddy Poffin')&&(!stageCount(p,BASIC,RAT)&&!held(p,BASIC)||!count(p,TRUB)&&!count(p,GARB)&&!count(p,BON)&&!held(p,TRUB));
    const wanted=needPokemon(p),needsBall=!!wanted&&!p.cannotPlayItemCards&&!held(p,'Ultra Ball')&&discardable(p,hand(p,'Arven')).filter(c=>discardValue(p,c)>=ballThreshold(s,p,wanted)).length>=2;
    const needsLaser=poisonMissing&&!held(p,LASER)&&!p.cannotPlayItemCards&&(readyRat||readyBench);
    const needsGust=active===RAT&&(attackPaid(s,p)||canFund)&&p.getPrizeLeft()>o.getPrizeLeft()&&!p.cannotPlayItemCards&&!held(p,'Counter Catcher')&&!poisonable(p,o.active,st)&&o.bench.some(x=>occupied(x)&&poisonable(p,x,st));
    const scores=arvenBundlePriorities({missingCapsule,tmTargets,needsFloat,missingBasic,needsBall,needsLaser,needsGust,immediateFang});
    if(directSetupShield&&s.turn<=6&&ownBoard(o).some(x=>/Regidrago|Dragapult/.test(name(x)))&&!count(p,MACH)&&p.bench.some(occupied)&&active!==BON&&!tools(p.active).length&&!held(p,'Big Parasol')&&st!=='Jamming Tower'&&!tools(o.active).some(c=>c.name==='Tool Jammer'))scores['Big Parasol']=155;
    if(directSetupBoost&&s.turn===2&&!held(p,'Boost Shake')&&ownBoard(p).some(x=>EVO.has(name(x)))&&!tmTargets&&!readyRat&&!readyBench)scores['Boost Shake']=125;
    if(directConversion&&active!==RAT&&readyBench){
      const idx=readyRatIndex(s,p,o,st);
      if(canRetreatTo(s,p,idx))delete scores[FLOAT];
      else if(!p.cannotPlayItemCards&&!held(p,'Switch')&&!held(p,'Guzma')&&(!held(p,FLOAT)||tools(p.active).length))scores.Switch=immediateFang?320:220;
    }
    if(directClaydol){
      const x=ownBoard(p).find(x=>name(x)===CLAY&&clayPsychic(x,p,o,st,canAttach)&&effectOpen);
      if(x){
        if(!tools(x).length&&st!=='Jamming Tower'&&!has(tools(o.active),'Tool Jammer')){
          if(!held(p,CHARM)&&x.damage+(poisoned(x)?10:0)<20)scores[CHARM]=235;
          if(!held(p,DEW))scores[DEW]=230;
        }
        if(poisonMissing&&!held(p,LASER)&&!p.cannotPlayItemCards)scores[LASER]=280;
      }
    }
    if(directResilient&&!p.cannotPlayItemCards&&!held(p,'Field Blower')&&(st==='Temple of Sinnoh'||st==='Jamming Tower'||st==='Silent Lab'||ownBoard(o).some(garbotoxin)||hooded(o.active,st)))scores['Field Blower']=immediateFang?310:175;
    for(const n of Object.keys(scores))if(knownAbsent(p,n))delete scores[n];
    return scores;
  }
  function searchScore(s,p,c){
    const n=c.name;
    if(pending?.kind==='piers'){
      const o=other(s,p),st=stadium(s),wanted=darkNeed(p);
      if(c.superType===SuperType.ENERGY){
        if(s.turn===2&&!held(p,CAPE)&&free(p)>=0&&setupCount(p)<3&&n===CAPE)return 250;
        if(n===REV&&p.getPrizeLeft()>o.getPrizeLeft())return 220;
        if(isFuel(c))return !fuelInHand(p,o)?200:115;
        if(directPersistent&&n===DCE&&!held(p,n)&&ownBoard(p).some(x=>[BASIC,RAT].includes(name(x))&&ratUnits(x,p,o,st)===1))return 210;
        if(n===JET&&count(p,RAT)&&name(p.active)!==RAT)return 180;
        if(n==='Psychic Energy'||n==='Blend Energy GRPD')return held(p,n)?60:100;
        return held(p,n)?20:70;
      }
      if(n===wanted)return 230;
      if(n===RAT&&count(p,BASIC)&&!held(p,RAT))return 190;
      if(n===GARB&&count(p,TRUB)&&!held(p,GARB))return 185;
      if(n===BON&&held(p,CAP)&&!count(p,BON))return 170;
      if(n===BASIC&&stageCount(p,BASIC,RAT)<3)return 145;
      if(n===MIGHT&&wantsVmax(o)&&count(p,'Poochyena'))return 140;
      return held(p,n)?10:45;
    }
    if(directArven&&pending?.kind==='arven')return pending.scores?.[n]??-20;
    if(pending?.kind==='vs')return n===pending.wanted?200:-50;
    if(directClaydol&&n==='Psychic Energy'&&ownBoard(p).some(x=>name(x)===CLAY)&&!ownBoard(p).some(x=>name(x)===CLAY&&clayPsychic(x,p,other(s,p),stadium(s),true)))return 220;
    if(directUtility&&pending?.kind==='chase'&&n==='Special Charge'&&p.discard.cards.filter(isFuel).length>=2&&!fuelInHand(p,other(s,p)))return 195;
    if(pending?.kind==='phantom')return n===pending.wanted?200:-100;
    if(bonnetOnly&&pending?.kind==='arven'){if(n===CAP&&!ownBoard(p).some(hasCapsule)&&!held(p,CAP))return 180;if(n==='Nest Ball'&&!count(p,BON)&&!held(p,BON))return 170;if(n==='Buddy-Buddy Poffin'&&setupCount(p)<3)return 145;if(n==='Ultra Ball'&&needPokemon(p))return 140;if(n==='Special Charge'&&p.discard.cards.filter(isFuel).length>=2)return 130;if(n===TM&&turn<=2)return 120;}
    if(pending?.kind==='tag')return n===GH?(held(p,GH)?65:100):n==='Cynthia & Caitlin'?55:-100;
    if(pending?.kind==='gh'){
      if(directDisrupt&&n===DENIAL_STADIUM)return stadium(s)!==DENIAL_STADIUM&&!held(p,n)&&disruptionThreat(other(s,p))?250:10;
      if(directPersistent&&n===DCE&&ownBoard(p).some(x=>[BASIC,RAT].includes(name(x))&&ratUnits(x,p,other(s,p),stadium(s))===1)&&!held(p,n))return 190;
      if(n===ART&&tempo&&lockStadium(stadium(s)))return 220;
      if(n===ART)return s.turn<=2&&!held(p,ART)&&(!stageCount(p,TRUB,GARB)||stageCount(p,BASIC,RAT)+stageCount(p,TRUB,GARB)<3)?125:25;
      if(n===TREE)return !held(p,TREE)&&stadium(s)!==TREE?90:10;
      if(n===VALLEY)return !held(p,VALLEY)&&stadium(s)!==VALLEY?35:5;
      if(n===TM)return s.turn===2&&!held(p,TM)&&!has(tools(p.active),TM)?120:10;
      if(n===CAP&&directAware&&(primaryMissing(p)||directHybrid&&count(p,BON)&&!ownBoard(p).some(hasCapsule))&&!held(p,CAP)&&!ownBoard(p).some(hasCapsule)&&!knownAbsent(p,BON)&&!held(p,LASER))return 190;
      if(n===CAP)return !held(p,CAP)&&!ownBoard(p).some(hasCapsule)&&!count(p,GARB)?(count(p,BON)?112:70):5;
      if(n===FLOAT)return !held(p,FLOAT)&&!has(tools(p.active),FLOAT)&&name(p.active)!==RAT?95:30;
      if(n===CAPE)return s.turn===2&&!held(p,CAPE)&&(!energies(p.active).length||!stageCount(p,TRUB,GARB))?160:30;
      if(n===REV&&p.getPrizeLeft()>other(s,p).getPrizeLeft())return fuelInHand(p,other(s,p))?55:150;
      if(isFuel(c))return p.hand.cards.some(isFuel)?65:110;
      if(n===JET)return name(p.active)!==RAT?45:10;
      return 5;
    }
    const wanted=pending?.wanted??needPokemon(p);
    if(directAware&&n==='Hisuian Heavy Ball'&&primaryMissing(p)&&!poisonEngine(p,stadium(s)))return 190;
    if(directResilient&&n===KOGA&&!held(p,KOGA)&&!poisonEngine(p,stadium(s)))return 165;
    if(directAware&&n===LASER&&!poisonRoute(p,other(s,p),stadium(s)))return 165;
    if(n===wanted)return 150;
    if(directDrawEngine&&n==='Bibarel'&&count(p,'Bidoof')&&!count(p,'Bibarel')&&!held(p,n)&&p.hand.cards.length<=4)return 145;
    if(directDisrupt&&n===DENIAL_STADIUM&&!held(p,n)&&stadium(s)!==DENIAL_STADIUM&&disruptionThreat(other(s,p)))return 145;
    if(directPersistent&&n===DCE&&!held(p,n)&&ownBoard(p).some(x=>[BASIC,RAT].includes(name(x))&&ratUnits(x,p,other(s,p),stadium(s))===1))return 155;
    if(directPersistent&&n==='Special Charge'&&!held(p,n)&&p.discard.cards.filter(isFuel).length>=2&&!fuelInHand(p,other(s,p)))return 160;
    if(n===REV&&p.getPrizeLeft()>other(s,p).getPrizeLeft()&&!fuelInHand(p,other(s,p)))return 150;
    if(isFuel(c)&&!fuelInHand(p,other(s,p)))return 130;
    if(phantom&&n===ZO&&count(p,ZOR))return 135;
    if(phantom&&n===ZOR&&chassis(p)<2)return 110;
    if(directHybrid&&n===CAP&&count(p,BON)&&!ownBoard(p).some(hasCapsule)&&!held(p,CAP))return 210;
    if(n===CAP&&count(p,BON)&&!ownBoard(p).some(hasCapsule)&&!held(p,CAP))return 120;
    if(n===TREE&&!stadium(s)&&!held(p,TREE))return 100;
    if(n===RAT||n===BASIC)return 75;
    if(n===TRUB||n===GARB)return 70;
    if(isFuel(c))return 65;
    if(n===GH&&!held(p,GH))return 60;
    if(n==='Lillie'+String.fromCharCode(39)+'s Determination')return 55;
    if(n===FLOAT&&name(p.active)!==RAT)return 50;
    return 8;
  }
  function resourceAxes(s,p){
    const o=other(s,p),st=stadium(s),axes=[],want=needPokemon(p);
    if(want&&(!directConversion||!knownAbsent(p,want)))axes.push({names:[want],weight:110});
    if(directClaydol&&name(p.active)===CLAY&&!clayPsychic(p.active,p,o,st,true))axes.push({names:st==='Temple of Sinnoh'?['Psychic Energy']:['Psychic Energy','Blend Energy GRPD',...(p.getPrizeLeft()>o.getPrizeLeft()?[REV]:[])],weight:170});
    else if(!fuelInHand(p,o))axes.push({names:availableFuel(p,o),weight:140});
    if(!poisonRoute(p,o,st)){
      const ns=directResilient?[LASER,KOGA]:[LASER];
      if(primaryMissing(p))ns.push('Hisuian Heavy Ball');
      if(count(p,BON)&&!ownBoard(p).some(hasCapsule))ns.push(CAP);
      if(count(p,GARB)&&!st)ns.push(ART,TREE,VALLEY);
      axes.push({names:ns,weight:170});
    }
    if(directConversion&&name(p.active)!==RAT&&count(p,RAT)){
      const i=p.bench.findIndex(x=>name(x)===RAT);
      if(!canRetreatTo(s,p,i)&&!held(p,'Switch')&&!p.cannotPlayItemCards&&(!held(p,FLOAT)||tools(p.active).length||st==='Jamming Tower')){
        const ns=['Switch'];if(!tools(p.active).length&&st!=='Jamming Tower')ns.push(FLOAT);
        axes.push({names:ns,weight:190});
      }
    }else if(!directConversion&&name(p.active)!==RAT&&count(p,RAT)&&!held(p,FLOAT)&&!has(tools(p.active),FLOAT))
      axes.push({names:[FLOAT,'Switch'],weight:95});
    return axes;
  }
  function choose(s,p,q){
    if(q.playerId!==p.id)return;
    if(directDenial&&pending?.kind==='faba'){
      const d=pending.plan,o=other(s,p),zone=[o.active,...o.bench][d.index];
      if(q instanceof SelectPrompt&&q.message===GameMessage.DISCARD_STADIUM_OR_TOOL_OR_SPECIAL_ENERGY){
        const m=d.kind==='energy'?GameMessage.CHOICE_SPECIAL_ENERGY:d.kind==='tool'?GameMessage.CHOICE_TOOL:GameMessage.CHOICE_STADIUM;
        const i=q.values.indexOf(m);if(i>=0&&q.validate(i,s))return new ResolvePromptAction(q.id,i);
      }
      if(q instanceof ChoosePokemonPrompt&&q.message===GameMessage.CHOOSE_POKEMON_TO_DISCARD_CARDS&&zone&&q.validate([zone],s))return new ResolvePromptAction(q.id,[zone]);
      if(q instanceof ChooseCardsPrompt&&q.message===GameMessage.CHOOSE_CARD_TO_DISCARD&&q.cards===zone){
        const c=(d.kind==='energy'?energies(zone):tools(zone)).find(c=>c.name===d.card&&q.validate([c],s));
        if(c)return new ResolvePromptAction(q.id,[c]);
      }
    }
    // These two named effects explicitly reveal the owner's face-down prizes.
    // Only the native owner prompt, never p.prizes, is consulted.
    if(directAware&&q instanceof ChooseCardsPrompt&&['heavyball','gladion'].includes(pending?.kind)&&q.cards!==p.deck&&q.cards!==p.hand&&q.cards!==p.discard&&Array.isArray(q.cards?.cards)){
      const pool=q.cards.cards;
      const score=x=>x.name===TRUB&&primaryMissing(p)?250:x.name===BON&&!count(p,BON)?220:x.name===CAP&&count(p,BON)&&!ownBoard(p).some(hasCapsule)?200:x.name===needPokemon(p)?180:isFuel(x)?120:10;
      const a=bestSet(pool,q.options.min,q.options.max,score,x=>q.validate(x,s));
      if(a){audit.push({turn:s.turn,why:'fang-own-prize-recovery',source:pending.kind,selected:a.map(c=>c.name)});return new ResolvePromptAction(q.id,a);}
    }
    if((tempo||directResilient)&&q instanceof SelectOptionPrompt&&pending?.kind==='blower'){const choice=lockStadium(stadium(s))?0:1;if(q.validate(choice,s))return new ResolvePromptAction(q.id,choice);}
    if(q instanceof SelectOptionPrompt&&pending?.kind==='gh'){
      const pay=discardable(p,null).slice(0,2);
      const opening=turn===2&&p.bench.some(x=>EVO.has(name(x)))&&!has(tools(p.active),TM)&&!held(p,TM);
      // A real first-turn evolution attack may justify sacrificing a spare
      // energy or draw Supporter, but never both unique core evolution pieces.
      const threshold=opening?-75:0;
      const option=directTempo?(ghPayable(s,p,null)?1:0):pay.length===2&&pay.every(c=>discardValue(p,c)>=threshold)?1:0;
      if(q.validate(option,s))return new ResolvePromptAction(q.id,option);
    }
    if(q instanceof ChooseCardsPrompt&&!q.options.isSecret){
      const pool=q.cards.cards;
      if(directDrawGear&&pending?.kind==='gear'&&q.message===GameMessage.CHOOSE_CARD_TO_HAND&&q.cards!==p.deck&&q.cards!==p.hand&&q.cards!==p.discard){
        const o=other(s,p),st=stadium(s),canAttach=p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards;
        const cfg={handSize:p.hand.cards.length,held:p.hand.cards.map(c=>c.name),needsPokemon:!!needPokemon(p),needsFuel:!fuelInHand(p,o),poisonMissing:!poisoned(o.active)&&!poisonEngine(p,st)&&!held(p,LASER),readyRat:count(p,RAT)>0,canKO:attackPaid(s,p)||canAttach&&fuelInHand(p,o),koLastTurn:p.pokemonKnockedOutDuringOpponentsLastTurn,tmTargets:p.bench.filter(x=>EVO.has(name(x))).length,hasEnergy:energies(p.active).length>0||p.hand.cards.some(ordinary),hasStadium:!!st,canPayGH:ghPayable(s,p,null),needsPivot:name(p.active)!==RAT};
        const a=bestSet(pool,q.options.min,q.options.max,c=>gearPriority(c.name,cfg),x=>q.validate(x,s));
        if(a){audit.push({turn:s.turn,why:'fang-gear-selection',count:a.length});return new ResolvePromptAction(q.id,a);}
      }
      if(directAware&&q.cards===p.deck){
        seenDeckNames=new Set(pool.map(c=>c.name));
        if(primaryMissing(p)&&!missingReported){missingReported=true;audit.push({turn:s.turn,why:'fang-k1-primary-unavailable'});}
      }
      if(q.cards===p.hand&&q.message===GameMessage.CHOOSE_STARTING_POKEMONS){
        const basics=pool.filter(c=>c.superType===SuperType.POKEMON&&c.stage===Stage.BASIC);
        if(directOpeningTempo&&occupied(p.active)&&q.options.min===0){
          const a=[];for(const c of basics.sort((a,b)=>prio(p,b.name)-prio(p,a.name))){if(a.length>=q.options.max)break;if(prio(p,c.name,a)>=40&&q.validate([...a,c],s))a.push(c);}if(q.validate(a,s))return new ResolvePromptAction(q.id,a);
        }
        const start=(directOpeningTempo?(directShieldTempo?wallOpeningOrder(pool.map(c=>c.name),Number.isInteger(s.activePlayer)&&s.activePlayer!==seat,tempoOpeningOrder(pool.map(c=>c.name),Number.isInteger(s.activePlayer)&&s.activePlayer!==seat)):tempoOpeningOrder(pool.map(c=>c.name),Number.isInteger(s.activePlayer)&&s.activePlayer!==seat)):directClaydol?[...openingOrder(pool.map(c=>c.name),Number.isInteger(s.activePlayer)&&s.activePlayer!==seat).filter(n=>n!==BON),BAL,BON]:phantom?[...(tempo?['Mew']:[]),'Mimikyu',BASIC,ZOR,DITTO,TRUB]:directOpening?openingOrder(pool.map(c=>c.name),Number.isInteger(s.activePlayer)&&s.activePlayer!==seat):[...(bonnetOnly?['Mew']:[]),'Bunnelby','Mimikyu','Girafarig','Poochyena',BASIC,TRUB,'Machop',BON]).map(n=>basics.find(c=>c.name===n)).find(Boolean);
        if(start){if(directShieldTempo&&start.name==='Mimikyu'&&!occupied(p.active))audit.push({turn:s.turn,why:'fang-shield-wall-opening'});let chosen=[start];for(const c of basics.filter(c=>c!==start).sort((a,b)=>prio(p,b.name)-prio(p,a.name))){
          if(chosen.length>=Math.min(5,q.options.max))break;
          if(prio(p,c.name,chosen)>=40)chosen.push(c);
        }if(q.validate(chosen,s))return new ResolvePromptAction(q.id,chosen);}
      }
      if((q.cards===p.hand||pending?.kind==='computer'&&pool.every(c=>p.hand.cards.includes(c))||directOpeningTempo&&actorHandPool(pool,p.hand.cards))&&q.message===GameMessage.CHOOSE_CARD_TO_DISCARD&&q.options.max<=3){
        const a=bestSet(pool,q.options.min,q.options.max,c=>discardValue(p,c),x=>q.validate(x,s));
        if(a){if(directOpeningTempo)audit.push({turn:s.turn,why:'fang-tempo-cost-selection',selected:a.map(c=>c.name),scores:a.map(c=>discardValue(p,c)),copied:q.cards!==p.hand});return new ResolvePromptAction(q.id,a);}
      }
      if(q.cards===p.deck&&q.message===GameMessage.CHOOSE_CARD_TO_PUT_ONTO_BENCH){
        let a=[];
        for(let i=0;i<Math.min(q.options.max,Math.max(0,p.bench.filter(x=>!occupied(x)&&!x.cards.length).length));i++){
          const c=pool.filter(c=>!a.includes(c)&&c.stage===Stage.BASIC&&prio(p,c.name,a)>0&&q.validate([...a,c],s)).sort((x,y)=>prio(p,y.name,a)-prio(p,x.name,a))[0];
          if(!c)break;a.push(c);
        }
        if(q.validate(a,s)){audit.push({turn:s.turn,why:'fang-bench-search',selected:a.map(c=>c.name)});return new ResolvePromptAction(q.id,a);}
      }
      if(phantom&&q.cards===p.deck&&q.message===GameMessage.CHOOSE_CARD_TO_DISCARD&&pending?.kind==='compressor'){
        const o=other(s,p);
        const score=c=>{
          const n=c.name;if(discarded(p,n))return -100;
          if(n===RAT)return count(p,RAT)?80:150;
          if(n===GARB)return count(p,GARB)?-30:145;
          if(n===MACH)return wantsMach(o)&&!count(p,MACH)?(tempo?180:125):tempo?100:20;
          if(n===MIGHT)return anyVMAX(o)?155:-20;
          if(n===SHED)return 75;
          if(n===SLOW)return wantsSlow(p,o)?190:25;
          if(n===KOGA)return 55;
          if(n===RANGER)return ownBoard(o).some(x=>/Regidrago|Noivern/.test(name(x)))?65:10;
          if(n==='Teammates')return 40;
          if(n===GH&&!held(p,GH))return 35;
          return -100;
        };
        const a=bestSet(pool,q.options.min,q.options.max,score,x=>new Set(x.map(c=>c.name)).size===x.length&&q.validate(x,s));
        if(a){audit.push({turn:s.turn,why:'phantom-load-payloads',selected:a.map(c=>c.name)});return new ResolvePromptAction(q.id,a);}
      }
      if(directUtility&&pending?.kind==='getlost'&&q.cards===other(s,p).discard){
        const o=other(s,p),a=bestSet(pool,q.options.min,q.options.max,c=>donorLossValue(c,wantsMach(o),visibleControl(o)),x=>q.validate(x,s));
        if(a){audit.push({turn:s.turn,why:'fang-remove-public-donors',selected:a.map(c=>c.name)});return new ResolvePromptAction(q.id,a);}
      }
      if(directUtility&&pending?.kind==='rototiller'&&q.cards===p.discard){
        const score=c=>isFuel(c)?150:c.name==='Guzma'||c.name==='VS Seeker'?140:c.name===RAT||c.name===BASIC?115:c.name==='Special Charge'?100:c.name===GH?75:5;
        const a=bestSet(pool,q.options.min,q.options.max,score,x=>q.validate(x,s));
        if(a){audit.push({turn:s.turn,why:'fang-recycle-rototiller',selected:a.map(c=>c.name)});return new ResolvePromptAction(q.id,a);}
      }
      if((phantom||directUtility)&&q.cards===p.discard&&['phantom','vs'].includes(pending?.kind)){
        const a=pool.find(c=>c.name===pending.wanted&&q.validate([c],s));
        if(a){audit.push({turn:s.turn,why:'phantom-select-'+pending.kind,selected:[a.name]});return new ResolvePromptAction(q.id,[a]);}
      }
      if(q.cards===p.deck&&q.message===GameMessage.CHOOSE_CARD_TO_EVOLVE){
        const a=pool.filter(c=>[...EVO.values()].includes(c.name)&&q.validate([c],s)).sort((a,b)=>searchScore(s,p,b)-searchScore(s,p,a))[0];
        if(a)return new ResolvePromptAction(q.id,[a]);
        if(q.validate([],s))return new ResolvePromptAction(q.id,[]);
        if(q.options.allowCancel&&q.validate(null,s))return new ResolvePromptAction(q.id,null);
      }
      if(tempo&&pending?.kind==='mew'&&q.message===GameMessage.CHOOSE_CARD_TO_HAND&&q.options.max===1){
        const scores=c=>c.name==='Buddy-Buddy Poffin'&&setupCount(p)<3?200:c.name==='Battle Compressor'&&!discarded(p,RAT)?190:c.name==='Boost Shake'&&turn<=2&&count(p,ZOR)?180:c.name==='Evosoda'&&turn>=3&&count(p,ZOR)?175:c.name==='Ultra Ball'&&needPokemon(p)?160:c.name==='Computer Search'?150:c.name==='VS Seeker'?90:10;
        const a=bestSet(pool,0,1,scores,x=>q.validate(x,s));if(a){audit.push({turn:s.turn,why:'tempo-mew-item',selected:a.map(c=>c.name)});return new ResolvePromptAction(q.id,a);}
      }
      if(q.cards===p.deck&&(q.message===GameMessage.CHOOSE_CARD_TO_HAND||directPiers&&pending?.kind==='piers'||(bonnetOnly||directArven)&&pending?.kind==='arven'&&q.message===GameMessage.CHOOSE_ONE_ITEM_AND_ONE_TOOL_TO_HAND)&&q.options.max<=3){
        // Native validator knows exact card filters and mutually exclusive search classes.
        const eligible=pool.filter(c=>!q.options.blocked.includes(pool.indexOf(c)));
        const axes=directPiers&&pending?.kind==='piers'?[{names:[...new Set(eligible.filter(c=>c.superType===SuperType.ENERGY).map(c=>c.name))],weight:250},{names:[...new Set(eligible.filter(c=>c.superType===SuperType.POKEMON).map(c=>c.name))],weight:250}]:directAware&&pending?.kind==='teammates'?resourceAxes(s,p):[];
        const a=bestSet(eligible,q.options.min,q.options.max,c=>directConversion&&pending?.kind==='teammates'?conversionCardScore(c,axes,x=>searchScore(s,p,x)):searchScore(s,p,c),x=>q.validate(x,s)&&(!bonnetOnly||pending?.kind!=='teammates'||new Set(x.map(c=>c.name)).size===x.length),x=>axisBonus(x,axes));
        if(a){audit.push({turn:s.turn,why:'fang-hand-search',source:pending?.kind??'generic',selected:a.map(c=>c.name)});return new ResolvePromptAction(q.id,a);}
      }
      if((bonnetOnly||directUtility||directPersistent)&&q.cards===p.discard&&pending?.kind==='charge'){const a=bestSet(pool,q.options.min,q.options.max,c=>isFuel(c)?150:c.name==='Double Colorless Energy'?100:10,x=>q.validate(x,s));if(a)return new ResolvePromptAction(q.id,a);}
      if(directResilient&&q.cards===p.discard&&pending?.kind==='vs'){
        const a=bestSet(pool,q.options.min,q.options.max,c=>c.name===pending.wanted?200:-100,x=>q.validate(x,s));
        if(a&&a.some(c=>c.name===pending.wanted))return new ResolvePromptAction(q.id,a);
      }
      if(q.cards===p.discard&&q.options.max<=3&&pending?.kind==='lana'){
        const a=bestSet(pool,q.options.min,q.options.max,c=>searchScore(s,p,c),x=>q.validate(x,s));
        if(a)return new ResolvePromptAction(q.id,a);
      }
    }
    if(q instanceof ChoosePokemonPrompt){
      if((tempo||directResilient)&&pending?.kind==='blower'&&q.message===GameMessage.CHOOSE_POKEMON_TO_DISCARD_CARDS){const o=other(s,p);const score=x=>garbotoxin(x)?200:directResilient&&hooded(x,stadium(s))?180:tools(x).some(c=>['Float Stone','Forest Seal Stone','Fighting Fury Belt','Bravery Charm','Tool Jammer'].includes(c.name))?50:5;const a=bestSet(ownBoard(o).filter(x=>tools(x).length),q.options.min,q.options.max,score,x=>q.validate(x,s));if(a)return new ResolvePromptAction(q.id,a);}
      if((phantom||directVessel)&&pending?.kind==='vessel'&&q.playerType===PlayerType.BOTTOM_PLAYER&&q.message===GameMessage.CHOOSE_POKEMON_TO_ATTACH_CARDS){
        const eligible=ownBoard(p).filter(x=>name(x)===RAT&&q.validate([x],s));
        const target=pending.target===undefined?p.active:eligible.find(x=>x===pending.target)||eligible[0];
        if(target&&q.validate([target],s))return new ResolvePromptAction(q.id,[target]);
      }
      if(q.playerType===PlayerType.BOTTOM_PLAYER&&q.message===GameMessage.CHOOSE_POKEMON_TO_EVOLVE){
        const pool=(q.slots.includes(SlotType.ACTIVE)?[p.active,...p.bench]:p.bench).filter(x=>occupied(x)&&EVO.has(name(x)));
        const axes=directShieldTempo?[
          ...shieldAxes({urgentSpread:s.turn<=5&&wantsMach(other(s,p)),poisonReady:poisonRoute(p,other(s,p),stadium(s)),ratMissing:!count(p,RAT),garbMissing:!count(p,GARB)&&!poisonEngine(p,stadium(s)),machokeMissing:wantsMach(other(s,p))&&!count(p,MACH)})
        ]:directAware?[
          ...(!count(p,RAT)?[{names:[BASIC],weight:150}]:[]),
          ...(!count(p,GARB)&&!poisonEngine(p,stadium(s))?[{names:[TRUB],weight:150}]:[]),
          ...(wantsMach(other(s,p))&&!count(p,MACH)?[{names:['Machop'],weight:100}]:[]),
          ...(directClaydol&&!count(p,CLAY)?[{names:[BAL],weight:95}]:[])
        ]:[];
        const a=bestSet(pool,q.options.min,q.options.max,x=>evolutionScore(p,x),x=>q.validate(x,s),x=>axisBonus(x,axes,name));
        if(a){audit.push({turn:s.turn,why:'fang-evolution-targets',selected:a.map(name)});return new ResolvePromptAction(q.id,a);}
      }
      if(q.playerType===PlayerType.BOTTOM_PLAYER&&q.slots.includes(SlotType.BENCH)&&[GameMessage.CHOOSE_NEW_ACTIVE_POKEMON,GameMessage.CHOOSE_POKEMON_TO_SWITCH].includes(q.message)){
        const o=other(s,p),st=stadium(s);
        const rank=x=>{
          if(directClaydol&&name(x)===CLAY&&poisonRoute(p,o,st)&&clayPsychic(x,p,o,st,true)&&clayTrade(x,p,o,st,true))return 280;
          if(directAttack&&pending?.kind==='mightyena'&&name(x)===MIGHT)return 500;
          if(directAttack&&name(x)===MIGHT&&darkWeakVmax(o.active)&&!x.noAbilities)return 400;
          if(directTempo&&name(x)==='Mimikyu'){
            if(ghostEyeWindow(o.active,st)&&mimikyuCanPayNext(x,p.hand.cards,st))return 350;
            // A public Shred donor makes Safeguard an unreliable sacrificial
            // pivot. Preserve this independent counter-placement finisher.
            if(shredThreat(o)&&hooded(o.active,st))return 45;
          }
          return name(x)===SLOW&&wantsSlow(p,o)?300:name(x)===RAT?(directAware&&pending?.kind!=='guzma'&&!fuelInHand(p,o)&&ratUnits(x,p,o,st)<3?105:200+fuel(x)):name(x)===MIGHT&&anyVMAX(o)?220:phantom&&name(x)===ZO&&discarded(p,RAT)?185:name(x)==='Mimikyu'?120:name(x)==='Mightyena'?100:name(x)===BASIC?70:10;
        };
        const a=p.bench.filter(x=>occupied(x)&&q.validate([x],s)).sort((a,b)=>rank(b)-rank(a))[0];
        if((directConversion&&pending?.kind==='fang-convert-pivot'||directClaydol&&pending?.kind==='claydol-pivot')&&p.bench[pending.index]&&q.validate([p.bench[pending.index]],s))return new ResolvePromptAction(q.id,[p.bench[pending.index]]);
        if(a)return new ResolvePromptAction(q.id,[a]);
      }
      if(q.playerType===PlayerType.TOP_PLAYER&&q.slots.includes(SlotType.BENCH)&&q.message===GameMessage.CHOOSE_POKEMON_TO_SWITCH){
        const o=other(s,p),st=stadium(s),rank=x=>(pokemon(x)?.hasRuleBox?.()?100:0)+((pokemon(x)?.name??'').includes('VMAX')?50:0)-(has(energies(x),'Mist Energy')?300:0);
        const pool=o.bench.filter(x=>occupied(x)&&q.validate([x],s));
        if(directPrizeGust&&pending?.kind==='fang-prize-upgrade'){
          const intended=o.bench[pending.index];if(pool.includes(intended))return new ResolvePromptAction(q.id,[intended]);
        }
        const preferred=directTempo&&['fang-open-target','fang-convert-pivot'].includes(pending?.kind)?pool.filter(x=>poisonable(p,x,st)):pool;
        const a=preferred.sort((a,b)=>rank(b)-rank(a))[0];if(a)return new ResolvePromptAction(q.id,[a]);
      }
    }
  }
  function plan(s,p){
    const o=other(s,p),st=stadium(s),active=name(p.active),rs=rows(p);
    const canSupport=s.turn>1&&p.supporterTurn<s.turn&&!p.cannotPlaySupporterCards;
    const canAttach=p.energyPlayedTurn<s.turn&&!p.cannotPlayEnergyCards;
    if(directAware)rememberVisible(p);
    if(directDisrupt&&st!==DENIAL_STADIUM&&disruptionThreat(o)&&!p.cannotPlayStadiumCards&&
       !(st===TREE&&rs.some(x=>EVO.has(name(x.s))&&x.s.pokemonPlayedTurn<s.turn))&&
       !(st===ART&&free(p)>=0&&setupCount(p)<2)){
      const a=play(s,p,DENIAL_STADIUM,'fang-pressure-path');if(a)return a;
    }
    const liveRat=active===RAT&&s.turn>=2,control=directUtility&&visibleControl(o);
    const enemyHp=printedRemainingHp(o.active,st),ownHp=printedRemainingHp(p.active,st);
    const freePoisonKO=directAttack&&enemyHp!==null&&enemyHp<=10&&poisoned(o.active);
    const safeChip=directAttack&&enemyHp!==null&&(enemyHp<=30&&active===BASIC||enemyHp<=80&&active==='Mimikyu'||enemyHp<=10);
    if(directPrizeGust&&liveRat&&held(p,'Counter Catcher')&&!p.cannotPlayItemCards&&ownHp!==null&&ownHp>10){
      const ready=attackPaid(s,p)||canAttach&&!['Temple of Sinnoh','Wondrous Labyrinth Prism Star','Wondrous Labyrinth'].includes(st)&&availableFuel(p,o).some(n=>held(p,n)&&valid(s,action(p,hand(p,n),tgt(SlotType.ACTIVE))));
      // A fresh target must have its own available poison route. Previously
      // spent Abilities are not counted; do not rely on VS Seeker or draws.
      const laser=held(p,LASER)&&valid(s,action(p,hand(p,LASER)));
      const koga=canSupport&&held(p,KOGA)&&valid(s,action(p,hand(p,KOGA)));
      const activeYield=fangPrizeYield(name(o.active),tools(o.active).map(x=>x.name),energies(o.active).map(x=>x.name));
      const targets=o.bench.map((x,index)=>{
        const ability=rs.some(y=>!y.s.noAbilities&&!poisonAttempts.has(y.s)&&
          (name(y.s)===GARB&&!!st||name(y.s)===BON&&st!=='Jamming Tower'&&hasCapsule(y.s))&&
          valid(s,new UseAbilityAction(id,name(y.s)===GARB?'Poisonous Puddle':'Toxic Powder',y.t)))&&!hooded(x,st)&&!['Wobbuffet','Galarian Weezing','Iron Thorns ex','Flutter Mane','Klefki'].includes(name(x));
        return {index,yield:occupied(x)?fangPrizeYield(name(x),tools(x).map(c=>c.name),energies(x).map(c=>c.name)):null,
          canFinish:occupied(x)&&!counterEffectBlocked(x,st)&&(st==='Jamming Tower'||!hasCapsule(x))&&(laser||koga||ability)};
      });
      const pick=choosePrizeUpgrade({ownPrizes:p.getPrizeLeft(),oppPrizes:o.getPrizeLeft(),activeYield,ready,currentFinishes:freePoisonKO||poisonRoute(p,o,st),targets});
      if(pick&&(!freePoisonKO||pick.yield>=p.getPrizeLeft())){const a=play(s,p,'Counter Catcher','fang-prize-upgrade',board,{kind:'fang-prize-upgrade',index:pick.index});if(a){audit.push({turn:s.turn,why:'fang-prize-upgrade-target',yield:pick.yield,activeYield});return a;}}
    }
    if(directAttack&&!poisoned(o.active)&&!hooded(o.active,st)&&(safeChip||s.turn<=6)){
      for(const x of rs.filter(x=>name(x.s)===GARB&&st||name(x.s)===BON&&hasCapsule(x.s)&&safeChip&&ownHp!==null&&ownHp>10)){
        if(poisonAttempts.has(x.s))continue;poisonAttempts.add(x.s);
        const a=emit(s,new UseAbilityAction(id,name(x.s)===GARB?'Poisonous Puddle':'Toxic Powder',x.t),'fang-chip-poison');if(a)return a;
      }
    }
    if(directAttack&&s.turn>=2&&active===BASIC&&enemyHp!==null&&enemyHp<=(poisoned(o.active)?30:20)){
      const a=emit(s,new AttackAction(id,'Gnaw'),'fang-small-active-gnaw-ko');if(a)return a;
    }
    if(directAttack&&s.turn>=2&&active==='Mimikyu'&&ghostEyeWindow(o.active,st,poisoned(o.active))){
      const a=emit(s,new AttackAction(id,'Ghost Eye'),'fang-chip-ghost-eye-ko');if(a)return a;
    }
    if(directAttack&&s.turn>=2&&anyVMAX(o)&&darkWeakVmax(o.active)){
      if(active===MIGHT){
        const a=emit(s,new AttackAction(id,'Wild Tackle'),'fang-free-vmax-ko');if(a)return a;
      }else if(!attackPaid(s,p)){
        const mi=p.bench.findIndex(x=>name(x)===MIGHT&&!x.noAbilities);
        if(mi>=0){
          if(!tools(p.active).length){const a=play(s,p,FLOAT,'fang-free-vmax-pivot-tool',tgt(SlotType.ACTIVE));if(a)return a;}
          if(p.retreatedTurn!==s.turn){const a=emit(s,new RetreatAction(id,mi),'fang-pivot-to-mightyena');if(a)return a;}
          const a=play(s,p,'Switch','fang-switch-to-mightyena',board,{kind:'mightyena'});if(a)return a;
        }
      }
    }
    const lowDeck=control&&p.deck.cards.length<=6;
    if(directUtility&&s.turn>=2&&active==='Bunnelby'&&o.deck.cards.length<=2){
      const a=emit(s,new AttackAction(id,'Burrow'),'fang-terminal-double-mill');if(a){pending={kind:'burrow'};return a;}
    }
    // A hand reset is safe only with an already payable attack and poison
    // or a genuinely empty setup hand; no opponent-hand contents inspected.
    if(directDisrupt&&canSupport&&st===DENIAL_STADIUM&&disruptionThreat(o)){
      const ready=liveRat&&attackPaid(s,p)&&!counterEffectBlocked(o.active,st);
      const prize=/(VMAX|V-UNION|TAG TEAM)/.test(name(o.active))?3:pokemon(o.active)?.hasRuleBox?.()?2:1;
      const protectedPieces=p.hand.cards.filter(c=>c.name!=='Marnie'&&[BASIC,RAT,TRUB,GARB,MACH,TM,CAP,IGN,TAE,REV,LASER,KOGA,"Lana's Aid"].includes(c.name)&&discardValue(p,c)<0).length;
      if(disruptHand({turn:s.turn,opponentHand:o.hand.cards.length,ownHand:p.hand.cards.length-1,readyAttack:ready,poisonReady:poisoned(o.active),winningAttack:ready&&poisoned(o.active)&&p.getPrizeLeft()<=prize,setupDebt:resourceAxes(s,p).length,protectedPieces,hasBetterRefill:held(p,"Lillie's Determination"),pathLive:true,threat:true})){
        const a=play(s,p,'Marnie','fang-pressure-marnie');if(a)return a;
      }
    }
    if(directDrawEngine&&p.hand.cards.length<=2&&p.deck.cards.length>5){
      for(const x of rs.filter(x=>name(x.s)==='Bibarel'&&!x.s.noAbilities)){
        const key=x.t.slot+':'+x.t.index,card=pokemon(x.s),marker=card?.INDUSTRIOUS_INCISORS_MARKER;
        if(incisorsAttempted.has(key)||marker&&p.marker?.hasMarker(marker,card))continue;
        incisorsAttempted.add(key);
        const a=emit(s,new UseAbilityAction(id,'Industrious Incisors',x.t),'fang-incisors');if(a)return a;
      }
    }
    // Finish now when the legal attack and poison state already exist.
    if(liveRat&&!freePoisonKO&&poisoned(o.active)&&attackPaid(s,p)&&(!phantom||p.getPrizeLeft()<=2)&&(!directTempo||!counterEffectBlocked(o.active,st))&&(!directVessel||p.getPrizeLeft()<=2||!count(p,SHED)||tools(p.active).length||st==='Jamming Tower'))return emit(s,new AttackAction(id,'Super Fang'),'fang-poisoned-finisher');
    // Independent one-P attack route. Do not trade a Claydol for a single
    // Prize unless protected or closing the game; never lose to the self-KO
    // before Checkup can take the target. Re-evaluate after every action.
    if(directClaydol&&s.turn>=2&&enemyHp!==10&&!freePoisonKO&&!counterEffectBlocked(o.active,st)){
      const paid=valid(s,new AttackAction(id,'Kaboom Doll'));
      if(active===CLAY&&(paid||clayPsychic(p.active,p,o,st,canAttach))&&poisonRoute(p,o,st)&&clayTrade(p.active,p,o,st,true)){
        const protection=clayProtection(p.active,p,o,st,true);
        if(!tools(p.active).length&&protection.tool){
          const a=play(s,p,protection.tool,'claydol-protect-trade',tgt(SlotType.ACTIVE));if(a)return a;
        }
        if(!poisoned(o.active)){
          if(!hooded(o.active,st))for(const x of rs.filter(x=>!x.s.noAbilities&&(name(x.s)===GARB&&st||name(x.s)===BON&&st!=='Jamming Tower'&&hasCapsule(x.s)))){
            if(poisonAttempts.has(x.s))continue;poisonAttempts.add(x.s);
            const a=emit(s,new UseAbilityAction(id,name(x.s)===GARB?'Poisonous Puddle':'Toxic Powder',x.t),'claydol-poison-first');if(a)return a;
          }
          if(!p.cannotPlayItemCards){const a=play(s,p,LASER,'claydol-laser-first');if(a)return a;}
          if(canSupport){const a=play(s,p,KOGA,'claydol-koga-first');if(a)return a;
            if(!p.cannotPlayItemCards&&discarded(p,KOGA)){const b=play(s,p,'VS Seeker','claydol-recover-koga',board,{kind:'vs',wanted:KOGA});if(b)return b;}}
        }
        if(poisoned(o.active)&&clayTrade(p.active,p,o,st,false)){
          if(paid){const a=emit(s,new AttackAction(id,'Kaboom Doll'),'claydol-poisoned-finisher',{protection:clayProtection(p.active,p,o,st,false).mode});if(a)return a;}
          if(canAttach)for(const n of ['Psychic Energy',...(st==='Temple of Sinnoh'?[]:['Blend Energy GRPD',...(p.getPrizeLeft()>o.getPrizeLeft()?[REV]:[])])]){
            const a=play(s,p,n,'claydol-persistent-energy',tgt(SlotType.ACTIVE));if(a)return a;
          }
        }
      }else if(active!==CLAY&&!(active===RAT&&poisonRoute(p,o,st)&&(attackPaid(s,p)||canAttach&&fuelInHand(p,o)))){
        const i=p.bench.findIndex(x=>name(x)===CLAY&&clayPsychic(x,p,o,st,canAttach)&&clayTrade(x,p,o,st,true));
        if(i>=0&&poisonRoute(p,o,st)){
          if(canRetreatTo(s,p,i)){const a=emit(s,new RetreatAction(id,i),'claydol-pivot-retreat');if(a)return a;}
          if(!p.cannotPlayItemCards){const a=play(s,p,'Switch','claydol-pivot-switch',board,{kind:'claydol-pivot',index:i});if(a)return a;}
          if(!tools(p.active).length&&st!=='Jamming Tower'&&p.retreatedTurn!==s.turn){const a=play(s,p,FLOAT,'claydol-pivot-float',tgt(SlotType.ACTIVE));if(a)return a;}
          if(canAttach&&clayPsychic(p.bench[i],p,o,st,false)){const a=play(s,p,JET,'claydol-pivot-jet',tgt(SlotType.BENCH,i));if(a)return a;}
        }
      }
    }
    // Convert an already funded bench line before consuming the Supporter on setup.
    if(directConversion&&active!==RAT&&s.turn>=2){
      const i=readyRatIndex(s,p,o,st);
      if(i>=0&&(poisonRoute(p,o,st)||splitFang(p,o,st))){
        if(canRetreatTo(s,p,i)){const a=emit(s,new RetreatAction(id,i),'fang-convert-retreat');if(a)return a;}
        if(!p.cannotPlayItemCards){const a=play(s,p,'Switch','fang-convert-switch',board,{kind:'fang-convert-pivot',index:i});if(a)return a;}
        if(!tools(p.active).length&&st!=='Jamming Tower'&&p.retreatedTurn!==s.turn){const a=play(s,p,FLOAT,'fang-convert-float',tgt(SlotType.ACTIVE));if(a)return a;}
        if(canAttach&&ratUnits(p.bench[i],p,o,st)>=2){const a=play(s,p,JET,'fang-convert-jet',tgt(SlotType.BENCH,i));if(a)return a;}
        // Guzma consumes the Supporter. Never plan it together with Koga.
        if(canSupport&&o.bench.some(x=>occupied(x)&&!counterEffectBlocked(x,st)&&!hasCapsule(x)&&((poisonEngine(p,st)&&!hooded(x,st))||held(p,LASER)&&!p.cannotPlayItemCards))){
          const a=play(s,p,'Guzma','fang-convert-guzma',board,{kind:'fang-convert-pivot',index:i});if(a)return a;
        }
      }
    }
    if(directTempo&&s.turn>=2&&ghostEyeWindow(o.active,st)){
      if(active==='Mimikyu'){
        const finish=emit(s,new AttackAction(id,'Ghost Eye'),'fang-ghost-eye-cleanup');if(finish)return finish;
        if(canAttach&&mimikyuCanPayNext(p.active,p.hand.cards,st)){
          const psychic=energies(p.active).some(c=>c.name==='Psychic Energy'||c.name==='Blend Energy GRPD'&&st!=='Temple of Sinnoh');
          for(const n of psychic?['Psychic Energy','Blend Energy GRPD',CAPE,JET]:['Psychic Energy',...(st==='Temple of Sinnoh'?[]:['Blend Energy GRPD'])]){
            const a=play(s,p,n,'fang-ghost-eye-cleanup-energy',tgt(SlotType.ACTIVE));if(a)return a;
          }
        }
      }else if(!liveRat||!poisonRoute(p,o,st)){
        const mi=p.bench.findIndex(x=>mimikyuCanPayNext(x,p.hand.cards,st,canAttach));
        if(mi>=0){
          if(!tools(p.active).length){const a=play(s,p,FLOAT,'fang-cleanup-pivot-tool',tgt(SlotType.ACTIVE));if(a)return a;}
          if(p.retreatedTurn!==s.turn){const a=emit(s,new RetreatAction(id,mi),'fang-pivot-to-cleanup');if(a)return a;}
          const sw=play(s,p,'Switch','fang-switch-to-cleanup',board,{kind:'cleanup'});if(sw)return sw;
        }
      }
    }
    if(directTempo&&liveRat&&!poisonRoute(p,o,st)&&!cleanupReady(p,o,st,canAttach)&&
       (attackPaid(s,p)||canAttach&&fuelInHand(p,o))&&p.getPrizeLeft()>o.getPrizeLeft()&&!p.cannotPlayItemCards&&
       o.bench.some(x=>occupied(x)&&pokemon(x)?.hasRuleBox?.()&&poisonable(p,x,st))){
      const a=play(s,p,'Counter Catcher','fang-gust-open-poison-target',board,{kind:'fang-open-target'});if(a)return a;
    }
    if(control&&active!==RAT&&!poisoned(o.active)&&!hooded(o.active,st)&&st){
      for(const x of rs.filter(x=>name(x.s)===GARB)){
        if(poisonAttempts.has(x.s))continue;poisonAttempts.add(x.s);
        const a=emit(s,new UseAbilityAction(id,'Poisonous Puddle',x.t),'fang-free-poison-clock');if(a)return a;
      }
    }
    // A real funded escape route is more valuable than another speculative
    // evolution when Block is visible.
    if(control&&name(o.active)==='Snorlax'&&active!==RAT&&count(p,RAT)&&poisonRoute(p,o,st)&&(fuelInHand(p,o)||p.bench.some(x=>name(x)===RAT&&ratUnits(x,p,o,st)>=3))){
      const i=p.bench.findIndex(x=>name(x)===RAT&&ratUnits(x,p,o,st)>=3);
      if(canAttach&&i>=0){const a=play(s,p,JET,'fang-break-block-jet',tgt(SlotType.BENCH,i));if(a)return a;}
      if(canSupport&&o.bench.some(occupied)){const a=play(s,p,'Guzma','fang-break-block-guzma',board,{kind:'guzma'});if(a)return a;}
      if(canSupport&&!held(p,'Guzma')&&discarded(p,'Guzma')){const a=play(s,p,'VS Seeker','fang-recover-mobility',board,{kind:'vs',wanted:'Guzma'});if(a)return a;}
    }
    if(tempo&&active==='Mew'&&!mewTried){mewTried=true;const a=emit(s,new UseAbilityAction(id,'Mysterious Tail',tgt(SlotType.ACTIVE)),'tempo-mew-tail');if(a){pending={kind:'mew'};return a;}}
    // Build the primary and reserve evolution lines before exposing optional tech.
    if(free(p)>=0){
      const c=p.hand.cards.filter(c=>c.stage===Stage.BASIC&&prio(p,c.name)>=40).sort((a,b)=>prio(p,b.name)-prio(p,a.name))[0];
      if(c){const a=play(s,p,c.name,'fang-bench-core',tgt(SlotType.BENCH,free(p)));if(a)return a;}
      if(!p.cannotPlayItemCards&&setupCount(p)<4&&(!lowDeck||!count(p,RAT)&&!count(p,BASIC))){
        const a=play(s,p,'Buddy-Buddy Poffin','fang-poffin',board,{kind:'bench'});if(a)return a;
      }
    }
    if(directAware&&primaryMissing(p)&&!poisonEngine(p,st)&&!p.cannotPlayItemCards){
      const a=play(s,p,'Hisuian Heavy Ball','fang-recover-prized-basic',board,{kind:'heavyball'});if(a)return a;
    }
    if(directAware&&primaryMissing(p)&&!poisonEngine(p,st)&&!held(p,LASER)&&canSupport&&(!count(p,BON)||!held(p,CAP))){
      const a=play(s,p,'Gladion','fang-recover-prized-engine',board,{kind:'gladion'});if(a)return a;
    }
    if(directAware&&st==='Temple of Sinnoh')for(const n of [...(directDisrupt?[DENIAL_STADIUM]:[]),ART,TREE,VALLEY]){const a=play(s,p,n,'fang-remove-energy-lock');if(a)return a;}
    if(tempo&&lockStadium(st)&&st!==ART){const a=play(s,p,ART,'tempo-replace-lock-stadium');if(a)return a;}
    if(directResilient&&!p.cannotPlayItemCards&&(st==='Temple of Sinnoh'||st==='Jamming Tower'||st==='Silent Lab'||ownBoard(o).some(garbotoxin)||hooded(o.active,st))){const a=play(s,p,'Field Blower','fang-resilient-remove-lock',board,{kind:'blower'});if(a)return a;}
    if(tempo&&(lockStadium(st)||ownBoard(o).some(garbotoxin))){const a=play(s,p,'Field Blower','tempo-remove-lock',board,{kind:'blower'});if(a)return a;}
    if(phantom&&canSupport&&p.cannotPlaySpecialEnergyCards){
      const a=play(s,p,RANGER,'phantom-unlock-special-energy');if(a)return a;
      if(discarded(p,RANGER)){const a=play(s,p,'VS Seeker','phantom-recover-ranger',board,{kind:'vs',wanted:RANGER});if(a)return a;}
    }
    if(phantom&&!p.cannotPlayItemCards&&(!discarded(p,RAT)&&!count(p,RAT)||!discarded(p,GARB)&&!count(p,GARB)||wantsMach(o)&&!discarded(p,MACH)&&!count(p,MACH))){
      const a=play(s,p,'Battle Compressor','phantom-compressor',board,{kind:'compressor'});if(a)return a;
    }
    if(s.turn>=3){
      const options=rs.filter(x=>EVO.has(name(x.s))&&held(p,EVO.get(name(x.s)))).sort((a,b)=>evolutionScore(p,b.s)-evolutionScore(p,a.s));
      for(const x of options){const a=play(s,p,EVO.get(name(x.s)),'fang-evolve',x.t);if(a)return a;}
    }
    if(tempo&&s.turn>=3&&rs.some(x=>EVO.has(name(x.s))&&x.s.pokemonPlayedTurn<s.turn&&!held(p,EVO.get(name(x.s))))){const a=play(s,p,'Evosoda','tempo-evolve-item',board,{kind:'evosoda'});if(a)return a;}
    if(phantom){
      // Any attack payoff is selected on public prizes and the current board.
      // The discarded payload is consumed; a transformed Stage 1 is not Zoroark.
      const zs=rs.filter(x=>name(x.s)===ZO);
      for(const x of zs){
        let want;
        const isActive=x.s===p.active;
        if(wantsSlow(p,o)&&discarded(p,SLOW)&&(isActive||!count(p,SLOW)))want=SLOW;
        else if(anyVMAX(o)&&discarded(p,MIGHT)&&!count(p,MIGHT)&&(isActive||!count(p,RAT)))want=MIGHT;
        else if(!count(p,GARB)&&discarded(p,GARB)&&(!isActive||zs.length===1&&!count(p,TRUB))&&!held(p,GARB))want=GARB;
        else if(tempo&&wantsMach(o)&&!count(p,MACH)&&discarded(p,MACH)&&!isActive&&count(p,RAT))want=MACH;
        else if(discarded(p,RAT)&&(!count(p,RAT)||isActive||count(p,RAT)<2&&count(p,GARB)))want=RAT;
        else if(!count(p,GARB)&&discarded(p,GARB)&&!isActive)want=GARB;
        else if(wantsMach(o)&&!count(p,MACH)&&discarded(p,MACH)&&!isActive&&count(p,RAT))want=MACH;
        else if(discarded(p,SHED)&&name(p.active)===RAT&&!tools(p.active).length&&!isActive&&count(p,RAT)&&count(p,GARB))want=SHED;
        if(want){
          const a=emit(s,new UseAbilityAction(id,'Phantom Transformation',x.t),'phantom-transform',{payload:want});
          if(a){pending={kind:'phantom',wanted:want};return a;}
          if(!tools(x.s).length){const hood=play(s,p,'Stealthy Hood','phantom-protect-transformation',x.t);if(hood)return hood;}
        }
      }
      if(name(p.active)===RAT&&!tools(p.active).length){
        for(const x of rs.filter(x=>x.s!==p.active&&name(x.s)===SHED)){
          const a=emit(s,new UseAbilityAction(id,'Vessel of Life',x.t),'phantom-zero-prize-tool');if(a){pending={kind:'vessel'};return a;}
        }
      }
      if(active===MIGHT&&valid(s,new AttackAction(id,'Wild Tackle')))return emit(s,new AttackAction(id,'Wild Tackle'),'phantom-mightyena');
      if(active===SLOW&&wantsSlow(p,o)){
        if(canAttach&&!valid(s,new AttackAction(id,'Twilight Inspiration')))for(const n of availableFuel(p,o)){const a=play(s,p,n,'phantom-slowbro-fuel',tgt(SlotType.ACTIVE));if(a)return a;}
        const a=emit(s,new AttackAction(id,'Twilight Inspiration'),'phantom-twilight-finisher');if(a)return a;
      }
    }
    if(directVessel){
      // A protected Rat turns a trade into a one-sided prize gain. Prefer the
      // Active attacker; if none is Active, shield the next funded Rat only.
      const target=active===RAT&&!tools(p.active).length?p.active:p.bench.find(x=>name(x)===RAT&&!tools(x).length&&ratUnits(x,p,o,st)>=3);
      if(target&&st!=='Jamming Tower'&&(poisonRoute(p,o,st)||splitFang(p,o,st))){
        for(const x of rs.filter(x=>name(x.s)===SHED&&x.s!==p.active)){
          const a=emit(s,new UseAbilityAction(id,'Vessel of Life',x.t),'direct-zero-prize-rat',{recipient:target===p.active?'active':'bench'});
          if(a){pending={kind:'vessel',target};return a;}
        }
      }
    }
    // Stadium selection is conditional on the board, not the unseen deck.
    if(st!==ART&&s.turn<=2&&free(p)>=0&&(!stageCount(p,TRUB,GARB)||stageCount(p,BASIC,RAT)+stageCount(p,TRUB,GARB)<3)){const a=play(s,p,ART,'fang-artazon');if(a)return a;}
    if(s.turn>=3&&st!==TREE&&rs.some(x=>EVO.has(name(x.s))&&x.s.pokemonPlayedTurn<s.turn&&!held(p,EVO.get(name(x.s))))){const a=play(s,p,TREE,'fang-grand-tree');if(a)return a;}
    if(!st&&!(canSupport&&held(p,GH)&&s.turn===2))for(const n of [ART,TREE,VALLEY,...(directDisrupt?[DENIAL_STADIUM]:[])]){const a=play(s,p,n,'fang-stadium');if(a)return a;}
    if(!stadiumTried&&((st===ART&&free(p)>=0&&setupCount(p)<4)||(st===TREE&&s.turn>=3&&rs.some(x=>EVO.has(name(x.s))&&x.s.pokemonPlayedTurn<s.turn)))){
      stadiumTried=true;const a=emit(s,new UseStadiumAction(id),'fang-stadium-ability',{stadium:st});if(a){pending={kind:'stadium'};return a;}
    }
    // Resolve the independent poison channel before competing Supporters or expiring fuel.
    if(directResilient&&liveRat&&!freePoisonKO&&!poisoned(o.active)&&!counterEffectBlocked(o.active,st)&&(st==='Jamming Tower'||!hasCapsule(o.active))&&
       (attackPaid(s,p)||canAttach&&!['Temple of Sinnoh','Wondrous Labyrinth Prism Star','Wondrous Labyrinth'].includes(st)&&availableFuel(p,o).some(n=>held(p,n)&&valid(s,action(p,hand(p,n),tgt(SlotType.ACTIVE)))))){
      if(!hooded(o.active,st))for(const x of rs.filter(x=>!x.s.noAbilities&&(name(x.s)===GARB&&st||name(x.s)===BON&&st!=='Jamming Tower'&&hasCapsule(x.s)))){
        if(poisonAttempts.has(x.s))continue;poisonAttempts.add(x.s);
        const a=emit(s,new UseAbilityAction(id,name(x.s)===GARB?'Poisonous Puddle':'Toxic Powder',x.t),'fang-resilient-poison-first');if(a)return a;
      }
      if(!p.cannotPlayItemCards){const a=play(s,p,LASER,'fang-resilient-laser-first');if(a)return a;}
      if(canSupport){const a=play(s,p,KOGA,'fang-resilient-koga-first');if(a)return a;
        if(!p.cannotPlayItemCards&&discarded(p,KOGA)){const b=play(s,p,'VS Seeker','fang-resilient-recover-koga',board,{kind:'vs',wanted:KOGA});if(b)return b;}}
    }
    if(directDenial&&canSupport&&!freePoisonKO){
      const activeRat=liveRat,abilityPoisonPotential=ownBoard(p).some(x=>name(x)===GARB&&!!st||name(x)===BON&&(hasCapsule(x)||held(p,CAP)&&!tools(x).length));
      const otherAbilityLock=['Iron Thorns ex','Galarian Weezing','Wobbuffet','Klefki','Flutter Mane'].includes(name(o.active))||ownBoard(o).some(x=>pokemon(x)?.powers?.some(a=>a.name==='Power of Alchemy'));
      const laserLive=held(p,LASER)&&!p.cannotPlayItemCards,nonSupporterPoison=poisoned(o.active)||!counterEffectBlocked(o.active,st)&&!hasCapsule(o.active)&&(laserLive||poisonEngine(p,st)&&!hooded(o.active,st)&&!otherAbilityLock&&!ownBoard(o).some(garbotoxin));
      const stadiumReplacement=[ART,TREE,VALLEY].some(n=>held(p,n)&&n!==st);
      const ready=attackPaid(s,p)||canAttach&&fuelInHand(p,o);
      const immediateKO=activeRat&&ready&&st!=='Temple of Sinnoh'&&poisonRoute(p,o,st)&&!p.cannotPlaySpecialEnergyCards;
      const itemLine=(free(p)>=0&&setupCount(p)<3&&held(p,'Buddy-Buddy Poffin'))||(held(p,'Ultra Ball')&&!!needPokemon(p)&&discardable(p,hand(p,'Ultra Ball')).filter(c=>discardValue(p,c)>=0).length>=2)||(activeRat&&ready&&held(p,LASER)&&!hasCapsule(o.active)&&!counterEffectBlocked(o.active,st))||(held(p,'Field Blower')&&(ownBoard(o).some(garbotoxin)||lockStadium(st)||hooded(o.active,st)));
      const budew=observePublicBudewItemLock(s,seat,{actorSeat:seat}).budewRangerOpportunity;
      const liveAbilityLock=ownBoard(o).some(x=>!x.noAbilities&&pokemon(x)?.powers?.some(a=>a.name==='Irritating Pollen'||a.name==='Sentinel'));
      const rr=rangerReason({itemLock:p.cannotPlayItemCards,specialLock:p.cannotPlaySpecialEnergyCards,stadiumLock:p.cannotPlayStadiumCards,
        attackLockProven:Number(p.playLocksTurnsRemaining)>0,budewSafe:budew?.safeToClear,opponentSafe:!playerWouldLoseOtherAttackEffects(o),
        liveAbilityLock,heldUsefulItem:itemLine,activeRat,canAttach,fuelInHand:fuelInHand(p,o),nonSupporterPoison,stadiumReplacement,garbReady:count(p,GARB)>0&&!otherAbilityLock&&!ownBoard(o).some(garbotoxin)&&!hooded(o.active,st)&&!hasCapsule(o.active)&&!counterEffectBlocked(o.active,st),alreadyKO:immediateKO});
      if(rr){
        const a=play(s,p,RANGER,'fang-denial-ranger-'+rr);if(a)return a;
        if(!p.cannotPlayItemCards&&discarded(p,RANGER)){const a=play(s,p,'VS Seeker','fang-denial-recover-ranger',board,{kind:'vs',wanted:RANGER});if(a)return a;}
      }
      const d=chooseFangDenial({stadium:st,targets:[o.active,...o.bench].map((x,index)=>({x,index})).filter(({x})=>occupied(x)).map(({x,index})=>({index,active:index===0,name:name(x),energies:energies(x).map(c=>c.name),tools:tools(x).map(c=>c.name),garbotoxin:garbotoxin(x),ancient:pokemon(x)?.tags?.some(t=>String(t).toLowerCase()==='ancient')||/^(Brute Bonnet|Roaring Moon|Raging Bolt|Sandy Shocks|Great Tusk|Flutter Mane|Scream Tail|Slither Wing|Walking Wake|Koraidon)/.test(name(x))})),own:{
        activeRat,payableAfterUnlock:ready&&!p.cannotPlaySpecialEnergyCards,immediateKO,urgentSetup:!count(p,RAT)&&!count(p,CLAY)&&p.hand.cards.length<=5||held(p,"Lillie's Determination")&&p.hand.cards.length<=3,
        targetPoisoned:poisoned(o.active),targetAlreadyPoisonable:poisonRoute(p,o,st),abilityPoisonPotential,otherAbilityLock,laserLive,nonSupporterPoison,otherEffectShield:!o.active.noAbilities&&pokemon(o.active)?.powers?.some(a=>a.name==='Unaware'),effectShield:counterEffectBlocked(o.active,st),
        stadiumReplacement,nonStadiumPoison:poisoned(o.active)||laserLive||ownBoard(p).some(x=>name(x)===BON&&hasCapsule(x)&&!x.noAbilities)&&!otherAbilityLock&&!ownBoard(o).some(garbotoxin)&&!hooded(o.active,st)&&!hasCapsule(o.active),bonnetCapsuleReady:ownBoard(p).some(x=>name(x)===BON&&(hasCapsule(x)||held(p,CAP)&&!tools(x).length))
      }});
      if(d){
        const a=play(s,p,'Faba','fang-denial-'+d.reason,board,{kind:'faba',plan:d});if(a){audit.push({turn:s.turn,why:'fang-denial-plan',plan:d});return a;}
        if(!p.cannotPlayItemCards&&discarded(p,'Faba')){const a=play(s,p,'VS Seeker','fang-denial-recover-faba',board,{kind:'vs',wanted:'Faba'});if(a)return a;}
      }
    }
    if(directDrawEngine&&p.hand.cards.length<=4&&p.deck.cards.length>5){
      for(const x of rs.filter(x=>name(x.s)==='Bibarel'&&!x.s.noAbilities)){
        const key=x.t.slot+':'+x.t.index,card=pokemon(x.s),marker=card?.INDUSTRIOUS_INCISORS_MARKER;
        if(incisorsAttempted.has(key)||marker&&p.marker?.hasMarker(marker,card))continue;
        incisorsAttempted.add(key);
        const a=emit(s,new UseAbilityAction(id,'Industrious Incisors',x.t),'fang-incisors');if(a)return a;
      }
    }
    if(directDrawGear&&(s.turn===1||canSupport)&&!p.cannotPlayItemCards&&p.deck.cards.length>7&&!held(p,"Lillie's Determination")&&!(held(p,'Piers')&&darkNeed(p)&&!fuelInHand(p,o))){
      const a=play(s,p,'Pokégear 3.0','fang-gear',board,{kind:'gear'});if(a)return a;
    }
    if(bonnetOnly&&!count(p,BON)&&!held(p,BON)&&free(p)>=0){const a=play(s,p,'Nest Ball','bonnet-basic-engine',board,{kind:'bench'});if(a)return a;}
    if((bonnetOnly||directUtility||directPersistent)&&p.discard.cards.filter(isFuel).length>=2&&!fuelInHand(p,o)){const a=play(s,p,'Special Charge','bonnet-recycle-fuel',board,{kind:'charge'});if(a)return a;}
    if(bonnetOnly&&canSupport&&(!count(p,BON)||!ownBoard(p).some(hasCapsule)&&!held(p,CAP)||needPokemon(p))){const a=play(s,p,'Arven','bonnet-item-tool-bundle',board,{kind:'arven'});if(a)return a;}
    if(!p.cannotPlayItemCards&&!held(p,GH)&&!searched.has('tag')&&(!lowDeck||!count(p,RAT))){
      searched.add('tag');const a=play(s,p,'Tag Call','fang-tag-call',board,{kind:'tag'});if(a)return a;
    }
    if(phantom&&canSupport&&p.hand.cards.length<=5&&!held(p,"Lillie's Determination")&&discarded(p,"Lillie's Determination")){
      const a=play(s,p,'VS Seeker','phantom-recover-draw',board,{kind:'vs',wanted:"Lillie's Determination"});if(a)return a;
    }
    if(directAware&&canSupport&&p.pokemonKnockedOutDuringOpponentsLastTurn&&resourceAxes(s,p).length>=2){
      const a=play(s,p,'Teammates','fang-complementary-ko-recovery',board,{kind:'teammates',wanted:needPokemon(p)});if(a)return a;
    }
    const needGH=s.turn===2&&!has(tools(p.active),TM)&&!held(p,TM)||
      (!st||tempo&&lockStadium(st)||directAware&&st==='Temple of Sinnoh')||(!fuelInHand(p,o)&&!attackPaid(s,p))||
      (count(p,BON)&&!ownBoard(p).some(hasCapsule)&&!held(p,CAP)&&!count(p,GARB));
    const usefulStadiumOnly=(!st&&count(p,GARB)>0||st==='Temple of Sinnoh'||s.turn===2&&free(p)>=0&&setupCount(p)<3)&&
      ![ART,TREE,VALLEY].some(n=>held(p,n)&&n!==st);
    const usefulPaidGH=ghPayable(s,p,hand(p,GH))&&(!cleanupReady(p,o,st,canAttach))&&
      (!directTempo||!liveRat||poisonRoute(p,o,st)||splitFang(p,o,st)||!st||count(p,BON)&&!ownBoard(p).some(hasCapsule));
    if(directUtility&&canSupport&&p.pokemonKnockedOutDuringOpponentsLastTurn&&resourceAxes(s,p).length>=2&&!held(p,'Teammates')&&discarded(p,'Teammates')){
      const a=play(s,p,'VS Seeker','fang-recover-two-axis-supporter',board,{kind:'vs',wanted:'Teammates'});if(a)return a;
    }
    if(directUtility&&canSupport&&needGH&&!held(p,GH)&&discarded(p,GH)&&(usefulPaidGH||usefulStadiumOnly)&&(!lowDeck||!count(p,RAT))){
      const a=play(s,p,'VS Seeker','fang-recover-paid-bundle',board,{kind:'vs',wanted:GH});if(a)return a;
    }
    if(directHybrid&&canSupport&&count(p,BON)&&!ownBoard(p).some(hasCapsule)&&!held(p,CAP)&&held(p,GH)&&ghPayable(s,p,hand(p,GH))){
      const a=play(s,p,GH,'fang-hybrid-find-capsule',board,{kind:'gh'});if(a)return a;
    }
    if(directArven&&canSupport&&held(p,'Arven')){
      const scores=arvenPriorities(s,p);
      if(Object.keys(scores).length){const a=play(s,p,'Arven','fang-arven-item-tool-bundle',board,{kind:'arven',scores});if(a)return a;}
    }
        // A Piers bundle which cannot unlock poison, evolution or energy now
    // must not consume the Supporter ahead of an eight-card opening refill.
    if(directOpeningTempo&&canSupport&&held(p,'Piers')&&!openingPiersUseful(s,p)&&(!lowDeck||refillRemainder(p.deck.cards.length,p.hand.cards.length,p.getPrizeLeft())>p.deck.cards.length)){
      const a=play(s,p,"Lillie's Determination",'fang-tempo-refill-over-piers');if(a)return a;
    }
    if(directPiers&&canSupport&&openingPiersUseful(s,p)&&(!lowDeck||!count(p,RAT)||!fuelInHand(p,o))&&
      (darkNeed(p)||!fuelInHand(p,o)&&!attackPaid(s,p))&&
      (!held(p,GH)||!usefulStadiumOnly||!ghPayable(s,p,hand(p,GH))&&st!=='')){
      const a=play(s,p,'Piers','fang-piers-dark-energy-bundle',board,{kind:'piers',wanted:darkNeed(p)});if(a)return a;
    }
    if(canSupport&&needGH&&(!directTempo||usefulStadiumOnly||usefulPaidGH)&&(!lowDeck||!fuelInHand(p,o)||usefulStadiumOnly)){
      const a=play(s,p,GH,'fang-guzma-hala',board,{kind:'gh'});if(a)return a;
    }
    if(phantom&&canSupport&&needGH&&!held(p,GH)&&discarded(p,GH)&&!held(p,"Lillie's Determination")){
      const a=play(s,p,'VS Seeker','phantom-recover-gh',board,{kind:'vs',wanted:GH});if(a)return a;
    }
    if(!p.cannotPlayItemCards){
      const wanted=needPokemon(p),ub=hand(p,'Ultra Ball');
      if(tempo){const cs=hand(p,'Computer Search');let need=wanted;if(liveRat&&!attackPaid(s,p)&&!fuelInHand(p,o))need=p.getPrizeLeft()>o.getPrizeLeft()?REV:TAE;else if((!st||lockStadium(st))&&count(p,GARB))need=ART;else if(ownBoard(o).some(garbotoxin))need='Field Blower';else if(!poisonRoute(p,o,st)&&liveRat)need=LASER;else if(chassis(p)>0&&!discarded(p,RAT)&&!count(p,RAT)&&!held(p,'Battle Compressor'))need='Battle Compressor';
        if(cs&&need&&!searched.has('cs-'+need)&&discardable(p,cs).slice(0,2).filter(c=>discardValue(p,c)>=0).length===2){searched.add('cs-'+need);const a=play(s,p,'Computer Search','tempo-any-missing-piece',board,{kind:'computer',wanted:need});if(a)return a;}
      }
      if(wanted&&ub&&!searched.has(wanted)&&discardable(p,ub).slice(0,2).filter(c=>discardValue(p,c)>=ballThreshold(s,p,wanted)).length>=2){
        searched.add(wanted);const paid=ballThreshold(s,p,wanted)<0&&discardable(p,ub).slice(0,2).some(c=>discardValue(p,c)<0);
        const a=play(s,p,'Ultra Ball',paid?'fang-adaptive-ultra-ball':'fang-targeted-ultra-ball',board,{kind:'ultra',wanted});if(a)return a;
      }
    }
    for(const x of rs.filter(x=>name(x.s)===BON&&!tools(x.s).length)){const a=play(s,p,CAP,'fang-capsule',x.t);if(a)return a;}
    // First attacking turn: get the entire evolution package if TM can act.
    const lateTM=directTempo&&s.turn>=3&&!count(p,RAT)&&p.bench.filter(x=>EVO.has(name(x))&&!held(p,EVO.get(name(x)))).length>=2;
    if((s.turn===2||lateTM)&&p.bench.some(x=>EVO.has(name(x)))){
      if(!tools(p.active).length){const a=play(s,p,TM,'fang-first-turn-tm',tgt(SlotType.ACTIVE));if(a)return a;}
      if(has(tools(p.active),TM)){
        if(canAttach&&!energies(p.active).length){
          for(const n of [CAPE,'Psychic Energy','Blend Energy GRPD',JET,...(directTempo&&lateTM?[]:[IGN])]){
            const a=play(s,p,n,'fang-tm-attachment',tgt(SlotType.ACTIVE));if(a)return a;
          }
        }
        const a=emit(s,new AttackAction(id,'Evolution'),'fang-first-turn-evolution');if(a)return a;
      }
    }
    // If Rat is not active, spend a real retreat route only with a ready
    // attacker or held one-attachment fuel and a prospective poison source.
    const ratBench=p.bench.findIndex(x=>name(x)===RAT&&((directAware?ratUnits(x,p,o,st):fuel(x))>=3||canAttach&&persistentCompletion(x,p,o,st).length>0||fuelInHand(p,o)&&canAttach||directAware&&canAttach&&held(p,JET)&&st!=='Temple of Sinnoh'&&ratUnits(x,p,o,st)>=2)||phantom&&name(x)===SLOW&&wantsSlow(p,o)&&(fuel(x)>=2||fuelInHand(p,o)&&canAttach)||phantom&&name(x)===MIGHT&&anyVMAX(o));
    if(active!==RAT&&ratBench>=0&&s.turn>=2&&(poisonRoute(p,o,st)||splitFang(p,o,st)||phantom&&[SLOW,MIGHT].includes(name(p.bench[ratBench])))){
      if(!tools(p.active).length){const a=play(s,p,FLOAT,'fang-float-to-attacker',tgt(SlotType.ACTIVE));if(a)return a;}
      if(p.retreatedTurn!==s.turn){const a=emit(s,new RetreatAction(id,ratBench),'fang-pivot-to-rat');if(a)return a;}
      if(directAware){
        const sw=play(s,p,'Switch','fang-switch-to-ready-rat',board,{kind:'guzma'});if(sw)return sw;
        if(canAttach&&st!=='Temple of Sinnoh'&&ratUnits(p.bench[ratBench],p,o,st)>=2){
          const jet=play(s,p,JET,'fang-jet-to-ready-rat',tgt(SlotType.BENCH,ratBench));if(jet)return jet;
        }
      }
      if(canSupport&&o.bench.some(occupied)){const a=play(s,p,'Guzma','fang-gust-and-pivot',board,{kind:'guzma'});if(a)return a;}
    }
    if(liveRat&&!freePoisonKO&&(poisonRoute(p,o,st)||splitFang(p,o,st))){
      if(canAttach&&!attackPaid(s,p)&&(!directResilient||poisoned(o.active)||splitFang(p,o,st))){
        if(directPersistent)for(const n of persistentCompletion(p.active,p,o,st)){const a=play(s,p,n,'fang-persistent-complete',tgt(SlotType.ACTIVE));if(a)return a;}
        if(bonnetOnly&&energies(p.active).length&&held(p,'Double Colorless Energy')){const a=play(s,p,'Double Colorless Energy','bonnet-persistent-double',tgt(SlotType.ACTIVE));if(a)return a;}
        for(const n of availableFuel(p,o)){const a=play(s,p,n,'fang-one-attachment-fuel',tgt(SlotType.ACTIVE));if(a)return a;}
      }
      if(attackPaid(s,p)){
        if(!poisoned(o.active)&&(!directTempo||!hooded(o.active,st)))for(const x of rs.filter(x=>name(x.s)===GARB&&st||name(x.s)===BON&&hasCapsule(x.s))){
          if(poisonAttempts.has(x.s))continue;poisonAttempts.add(x.s);
          const power=name(x.s)===GARB?'Poisonous Puddle':'Toxic Powder';
          const a=emit(s,new UseAbilityAction(id,power,x.t),'fang-poison-target',{power});if(a)return a;
          if(tempo&&!tools(x.s).length){const hood=play(s,p,'Stealthy Hood','tempo-protect-poison-engine',x.t);if(hood){poisonAttempts.delete(x.s);return hood;}}
        }
        if((phantom||directAware)&&!poisoned(o.active)){
          const laser=play(s,p,LASER,'phantom-laser-poison');if(laser)return laser;
          if(canSupport){
            const koga=play(s,p,KOGA,'phantom-koga-poison');if(koga)return koga;
            if(discarded(p,KOGA)){const vs=play(s,p,'VS Seeker','phantom-recover-koga',board,{kind:'vs',wanted:KOGA});if(vs)return vs;}
          }
        }
        if(poisoned(o.active)&&(!directTempo||!counterEffectBlocked(o.active,st)))return emit(s,new AttackAction(id,'Super Fang'),'fang-poisoned-finisher');
        if(splitFang(p,o,st)){const a=emit(s,new AttackAction(id,'Super Fang'),'fang-deliberate-ghost-eye-setup');if(a)return a;}
      }
    }
    if(directUtility&&s.turn>=2&&active==='Girafarig'){
      const d=o.discard.cards.map(c=>donorLossValue(c,wantsMach(o),visibleControl(o))).sort((a,b)=>b-a);
      if((d[0]??0)>=145||(d[0]??0)+(d[1]??0)>=200){
        const a=emit(s,new AttackAction(id,'Get Lost'),'fang-deny-discard-engine');if(a){pending={kind:'getlost'};return a;}
        if(canAttach&&!energies(p.active).length)for(const n of [CAPE,'Psychic Energy','Blend Energy GRPD',JET]){const b=play(s,p,n,'fang-fund-discard-denial',tgt(SlotType.ACTIVE));if(b)return b;}
      }
    }
    if(directUtility&&s.turn>=2&&active==='Bunnelby'&&p.discard.cards.length&&(lowDeck||p.discard.cards.filter(isFuel).length>=2&&!fuelInHand(p,o))){
      const a=emit(s,new AttackAction(id,'Rototiller'),'fang-recycle-deck-and-fuel');if(a){pending={kind:'rototiller'};return a;}
      if(canAttach&&!energies(p.active).length)for(const n of [CAPE,'Psychic Energy','Blend Energy GRPD',JET]){const b=play(s,p,n,'fang-fund-recycler',tgt(SlotType.ACTIVE));if(b)return b;}
    }
    if(canSupport){
      if(p.discard.cards.some(c=>[BASIC,RAT,TRUB,GARB,...(directClaydol?[BAL,CLAY]:[]),...(phantom?[ZOR,ZO]:[])].includes(c.name))&&(phantom?chassis(p)<2:stageCount(p,BASIC,RAT)<2||directClaydol&&!stageCount(p,BAL,CLAY))){
        const a=play(s,p,"Lana's Aid",'fang-recover-lines',board,{kind:'lana'});if(a)return a;
      }
      if(needPokemon(p)||!fuelInHand(p,o)){
        if(phantom&&p.pokemonKnockedOutDuringOpponentsLastTurn&&!held(p,'Teammates')&&discarded(p,'Teammates')){
          const a=play(s,p,'VS Seeker','phantom-recover-teammates',board,{kind:'vs',wanted:'Teammates'});if(a)return a;
        }
        const a=play(s,p,'Teammates','fang-teammates',board,{kind:'teammates',wanted:needPokemon(p)});if(a)return a;
      }
      if(tempo&&held(p,"Professor's Research")&&p.hand.cards.filter(c=>c.name!=="Professor's Research").every(c=>discardValue(p,c)>=-70)&&(p.hand.cards.length<=5||p.hand.cards.some(c=>payloads.includes(c.name)&&!discarded(p,c.name)))){const a=play(s,p,"Professor's Research",'tempo-research-payloads');if(a)return a;}
      if((p.hand.cards.length<=5||!count(p,RAT)||!poisonEngine(p,st))&&(!lowDeck||refillRemainder(p.deck.cards.length,p.hand.cards.length,p.getPrizeLeft())>p.deck.cards.length)){
        const a=play(s,p,"Lillie's Determination",'fang-refill');if(a)return a;
      }
    }
    if(freePoisonKO){
      const a=emit(s,new AttackAction(id,'Chase Up'),'fang-free-poison-ko-search');if(a){pending={kind:'chase',wanted:needPokemon(p)};return a;}
      const {PassTurnAction}=engine('game/store/actions/game-actions');
      const b=emit(s,new PassTurnAction(id),'fang-free-poison-ko-pass');if(b)return b;
    }
    if((directUtility||directConversion)&&liveRat&&!attackPaid(s,p)&&(!fuelInHand(p,o)||!poisonRoute(p,o,st))&&(!lowDeck||p.deck.cards.length>2)){
      const a=emit(s,new AttackAction(id,'Chase Up'),'fang-chase-missing-axis');if(a){pending={kind:'chase',wanted:needPokemon(p)};return a;}
    }
    if(tempo&&s.turn<=2&&count(p,ZOR)&&!count(p,ZO)){const a=play(s,p,'Boost Shake','tempo-first-turn-evolve',board,{kind:'boost'});if(a)return a;}
    if(bonnetOnly&&canAttach&&s.turn<=2){const target=rs.find(x=>name(x.s)===BASIC&&!energies(x.s).length);if(target)for(const n of [CAPE,'Psychic Energy']){const a=play(s,p,n,'bonnet-preload-rattata',target.t);if(a)return a;}}
    if(directClaydol&&active===BAL&&s.turn>=2&&needPokemon(p)){
      const a=emit(s,new AttackAction(id,'Find a Friend'),'claydol-baltoy-search');if(a){pending={kind:'chase',wanted:needPokemon(p)};return a;}
      if(canAttach&&!energies(p.active).length&&pokemon(p.active)?.attacks?.some(a=>a.name==='Find a Friend'))for(const n of [CAPE,'Psychic Energy','Blend Energy GRPD',JET]){const a=play(s,p,n,'claydol-baltoy-search-energy',tgt(SlotType.ACTIVE));if(a)return a;}
    }
    // Early disposable attackers convert otherwise empty turns to either
    // an item lock or a refill. The real KO and two-evolution lines above
    // have precedence. Never expose a draw pivot solely on a full hand.
    if(directOpeningTempo&&s.turn>=2&&s.turn<=6){
      if(active==='Budew'){const a=emit(s,new AttackAction(id,'Itchy Pollen'),'fang-tempo-item-lock');if(a)return a;}
      if(active==='Cleffa'&&p.hand.cards.length<=5){const a=emit(s,new AttackAction(id,'Grasping Draw'),'fang-tempo-refill-attack');if(a)return a;}
      if(active!=='Budew'&&active!=='Cleffa'&&!(liveRat&&poisonRoute(p,o,st))&&p.retreatedTurn!==s.turn&&!(held(p,TM)&&p.bench.some(x=>EVO.has(name(x))))){
        const i=p.bench.findIndex(x=>name(x)==='Budew'&&s.turn<=4||name(x)==='Cleffa'&&p.hand.cards.length<=4);
        if(i>=0&&(pokemon(p.active)?.retreat?.length===0||has(tools(p.active),FLOAT))){const a=emit(s,new RetreatAction(id,i),'fang-tempo-free-pivot');if(a)return a;}
      }
    }
    if(directPersistent&&canAttach&&st!=='Temple of Sinnoh'&&!p.cannotPlaySpecialEnergyCards){
      const candidates=rs.filter(x=>[BASIC,RAT].includes(name(x.s))).map(x=>({x,units:ratUnits(x.s,p,o,st),score:preloadScore({active:x.s===p.active,units:ratUnits(x.s,p,o,st),evolved:name(x.s)===RAT,spreadThreat:wantsMach(o),protectedBench:count(p,MACH)>0,opponentPowered:energies(o.active).length>0,poisonReady:poisonRoute(p,o,st),oneShotHeld:fuelInHand(p,o)})})).filter(x=>x.score>=0).sort((a,b)=>b.score-a.score);
      for(const {x,units} of candidates){
        const choices=units===1?[DCE,CAPE,'Psychic Energy','Blend Energy GRPD']:units===2?[CAPE,'Psychic Energy','Blend Energy GRPD']:[CAPE,'Blend Energy GRPD','Psychic Energy',DCE];
        for(const n of choices){const a=play(s,p,n,'fang-persistent-preload',x.t);if(a)return a;}
      }
    }
    // Prepare persistent retreat/fallback energy without burning a one-shot
    // fuel when poison is unavailable. Prefer Capture on the opening Basic.
    if(canAttach&&s.turn<=4&&!energies(p.active).length&&active!==RAT){
      for(const n of [CAPE,'Psychic Energy','Blend Energy GRPD',JET]){
        const a=play(s,p,n,'fang-persistent-pivot-energy',tgt(SlotType.ACTIVE));if(a)return a;
      }
    }
  }
  ai.decodeNextAction=function(state){
    stateRef=state;const p=state.players.find(x=>x.id===id);if(!p)return original(state);
    const q=state.prompts.find(x=>x.playerId===id&&x.result===undefined);
    if(q)return choose(state,p,q)||original(state);
    if(state.prompts.some(x=>x.result===undefined)||state.phase!==GamePhase.PLAYER_TURN||state.players[state.activePlayer]?.id!==id)return original(state);
    if(turn!==state.turn){turn=state.turn;pending=null;failed=new Set();searched=new Set();poisonAttempts=new Set();incisorsAttempted=new Set();stadiumTried=false;mewTried=false;}
    const planned=plan(state,p);if(planned)return planned;
    const a=original(state);
    if(directDrawEngine&&a instanceof UseAbilityAction&&(a.name==='Industrious Incisors'||a.powerName==='Industrious Incisors')){
      const x=a.target?.slot===SlotType.ACTIVE?p.active:p.bench[a.target?.index],card=pokemon(x),marker=card?.INDUSTRIOUS_INCISORS_MARKER;
      if(marker&&p.marker?.hasMarker(marker,card)){
        for(const attack of ['Super Fang','Ghost Eye','Gnaw','Chase Up','Wild Tackle']){
          if(attack==='Super Fang'&&!poisoned(other(state,p).active))continue;
          const act=emit(state,new AttackAction(id,attack),'fang-incisors-fallback');if(act){if(attack==='Chase Up')pending={kind:'chase',wanted:needPokemon(p)};return act;}
        }
        return new PassTurnAction(id);
      }
    }
    if(directDisrupt&&a instanceof PlayCardAction&&stadium(state)===DENIAL_STADIUM&&disruptionThreat(other(state,p))){
      const n=p.hand.cards[a.handIndex]?.name;
      if([TREE,ART,VALLEY].includes(n)&&!(n===ART&&setupCount(p)<2&&free(p)>=0)&&!(n===TREE&&rows(p).some(x=>EVO.has(name(x.s))&&x.s.pokemonPlayedTurn<state.turn))){
        audit.push({turn:state.turn,why:'fang-pressure-preserve-path'});
        for(const atk of ['Super Fang','Ghost Eye','Gnaw','Chase Up','Wild Tackle']){
          if(atk==='Super Fang'&&!poisoned(other(state,p).active))continue;
          const act=emit(state,new AttackAction(id,atk),'fang-pressure-path-fallback');if(act){if(atk==='Chase Up')pending={kind:'chase',wanted:needPokemon(p)};return act;}
        }
        return new PassTurnAction(id);
      }
    }
    if(directOpeningTempo&&a instanceof PlayCardAction){
      const c=p.hand.cards[a.handIndex],o=other(state,p),st=stadium(state),active=name(p.active);
      const n=c?.name,emergency=ownBoard(p).length<2&&free(p)>=0&&!p.hand.cards.some(x=>x!==c&&x.stage===Stage.BASIC);
      const badCost=n==='Ultra Ball'&&!safeDiscardPayment(discardable(p,c).map(x=>discardValue(p,x)-ballThreshold(state,p,needPokemon(p))),2,emergency);
      const badPiers=n==='Piers'&&!openingPiersUseful(state,p);
      const badBench=c?.superType===SuperType.POKEMON&&c.stage===Stage.BASIC&&a.target?.slot===SlotType.BENCH&&prio(p,n)<40&&ownBoard(p).length>=2;
      const enemyHp=printedRemainingHp(o.active,st);
      const poisonAttack=active===RAT&&state.turn>=2&&(attackPaid(state,p)||p.energyPlayedTurn<state.turn&&!p.cannotPlayEnergyCards&&fuelInHand(p,o));
      const chipAttack=state.turn>=2&&active===BASIC&&enemyHp!==null&&enemyHp<=30&&valid(state,new AttackAction(id,'Gnaw'));
      const wasteLaser=n===LASER&&!poisonAttack&&!chipAttack&&!(enemyHp!==null&&enemyHp<=10);
      if(badCost||badPiers||badBench||wasteLaser){
        audit.push({turn:state.turn,why:'fang-tempo-veto',card:n,reason:badCost?'discard-cost':badPiers?'supporter-domination':badBench?'bench-capacity':'save-poison'});
        if(badPiers||badCost){const r=play(state,p,"Lillie's Determination",'fang-tempo-veto-refill');if(r)return r;}
        for(const attack of ['Itchy Pollen','Grasping Draw','Ghost Eye','Gnaw','Chase Up','Find a Friend']){if(attack==='Grasping Draw'&&p.hand.cards.length>=7)continue;const r=emit(state,new AttackAction(id,attack),'fang-tempo-veto-attack');if(r){pending={kind:'chase',wanted:needPokemon(p)};return r;}}
        return new PassTurnAction(id);
      }
      if(n==='Ultra Ball')pending={kind:'ultra',wanted:needPokemon(p)};
    }
    if(directClaydol&&a instanceof AttackAction&&a.name==='Kaboom Doll'){
      const o=other(state,p),st=stadium(state);
      if(!poisoned(o.active)||counterEffectBlocked(o.active,st)||!clayTrade(p.active,p,o,st,false)){
        audit.push({turn:state.turn,why:'claydol-veto-unprofitable-kaboom'});
        return emit(state,new AttackAction(id,'Mind Bend'),'claydol-safe-chip')||new PassTurnAction(id);
      }
    }
    if(directClaydol&&a instanceof PlayCardAction&&[CHARM,DEW].includes(p.hand.cards[a.handIndex]?.name)){
      const x=a.target?.slot===SlotType.ACTIVE?p.active:a.target?.slot===SlotType.BENCH?p.bench[a.target.index]:null;
      if(name(x)!==CLAY){audit.push({turn:state.turn,why:'claydol-reserve-protection',card:p.hand.cards[a.handIndex]?.name});return emit(state,new AttackAction(id,'Mind Bend'),'claydol-safe-chip')||emit(state,new AttackAction(id,'Find a Friend'),'claydol-baltoy-search')||new PassTurnAction(id);}
    }
    if(directConversion&&a instanceof PlayCardAction){
      const c=p.hand.cards[a.handIndex],target=a.target?.slot===SlotType.ACTIVE?p.active:a.target?.slot===SlotType.BENCH?p.bench[a.target.index]:null;
      if(c&&wrongFangTool(c.name,name(target),target===p.active,state.turn)){
        audit.push({turn:state.turn,why:'fang-convert-reserve-tool',card:c.name,target:name(target)});
        for(const attack of ['Ghost Eye','Gnaw','Chase Up','Get Lost','Wild Tackle']){const next=emit(state,new AttackAction(id,attack),'fang-convert-reserve-tool-attack');if(next)return next;}
        return new PassTurnAction(id);
      }
    }
    if(directEconomy&&a instanceof PlayCardAction&&isFuel(p.hand.cards[a.handIndex])){
      const c=p.hand.cards[a.handIndex],o=other(state,p),st=stadium(state);
      const target=a.target?.slot===SlotType.ACTIVE?p.active:a.target?.slot===SlotType.BENCH?p.bench[a.target.index]:null;
      // These resources expire at end of turn. Never preload a bench or
      // attach on turn one, and do not fund incidental attacks at the cost
      // of the deck's main KO engine. Explicit plan still handles a live TM.
      const good=shouldSpendExpiringFuel({
        targetIsActive:target===p.active,
        turn:state.turn,
        activeName:name(target),
        poisonReady:target===p.active&&state.turn>=2&&name(target)===RAT&&(directResilient?poisoned(o.active)&&!counterEffectBlocked(o.active,st):poisonRoute(p,o,st)),
        splitFangReady:target===p.active&&state.turn>=2&&name(target)===RAT&&splitFang(p,o,st),
        attackPaid:attackPaid(state,p),
        opponentDeckSize:o.deck.cards.length,
        highValueDiscard:name(target)==='Girafarig'&&o.discard.cards.some(c=>donorLossValue(c,wantsMach(o),visibleControl(o))>=180)
      });
      if(!good){
        audit.push({turn:state.turn,why:'fang-preserve-expiring-fuel',card:c.name,target:name(target),active:name(p.active)});
        for(const attack of ['Ghost Eye','Gnaw','Chase Up','Get Lost','Rototiller','Wild Tackle']){
          const act=emit(state,new AttackAction(id,attack),'fang-economy-attack');if(act){pending={kind:attack==='Get Lost'?'getlost':attack==='Rototiller'?'rototiller':attack==='Chase Up'?'chase':'attack'};return act;}
        }
        // Try a persistent attachment before passing. Target the active
        // pivot or an unfunded Rat, never an unavailable hidden resource.
        if(p.energyPlayedTurn<state.turn&&!p.cannotPlayEnergyCards){
          const t=name(p.active)===RAT||!energies(p.active).length?tgt(SlotType.ACTIVE):
            p.bench.findIndex(x=>name(x)===RAT&&ratUnits(x,p,o,st)<3)>=0?tgt(SlotType.BENCH,p.bench.findIndex(x=>name(x)===RAT&&ratUnits(x,p,o,st)<3)):null;
          if(t)for(const n of [CAPE,'Psychic Energy','Blend Energy GRPD',JET]){const next=play(state,p,n,'fang-economy-persistent',t);if(next)return next;}
        }
        audit.push({turn:state.turn,why:'fang-economy-pass',card:c.name,target:name(target),active:name(p.active)});
        return new PassTurnAction(id);
      }
    }
    if(directUtility&&visibleControl(other(state,p))&&p.deck.cards.length<=6&&a instanceof PlayCardAction){
      const c=p.hand.cards[a.handIndex],n=c?.name;
      if(n==="Lillie's Determination"&&refillRemainder(p.deck.cards.length,p.hand.cards.length,p.getPrizeLeft())<=p.deck.cards.length||
        ['Tag Call','Buddy-Buddy Poffin','Ultra Ball'].includes(n)&&count(p,RAT)&&poisonEngine(p,stadium(state))){
        const {PassTurnAction}=engine('game/store/actions/game-actions');
        audit.push({turn:state.turn,why:'fang-preserve-draw-clock',card:n});
        for(const attack of ['Ghost Eye','Gnaw','Rototiller','Get Lost','Sludge Bomb']){const act=emit(state,new AttackAction(id,attack),'fang-clock-preserving-attack');if(act){pending={kind:attack==='Rototiller'?'rototiller':attack==='Get Lost'?'getlost':'attack'};return act;}}
        return new PassTurnAction(id);
      }
    }
    if(directTempo&&state.turn===1&&a instanceof PlayCardAction&&p.hand.cards[a.handIndex]?.name===TM){
      // A first-player TM cannot attack and expires at end of turn.
      const {PassTurnAction}=engine('game/store/actions/game-actions');
      audit.push({turn:state.turn,why:'fang-avoid-first-player-expiring-tm'});
      return new PassTurnAction(id);
    }
    // A one-turn triple Energy is precious. Do not spend one on an
    // unpoisoned active Rat when no usable poison route exists.
    if(directAware&&name(p.active)===RAT&&a instanceof PlayCardAction&&isFuel(p.hand.cards[a.handIndex])&&!poisonRoute(p,other(state,p),stadium(state))&&!splitFang(p,other(state,p),stadium(state))){
      const {PassTurnAction}=engine('game/store/actions/game-actions');
      audit.push({turn:state.turn,why:'fang-preserve-fuel-no-poison'});
      return valid(state,new AttackAction(id,'Chase Up'))?new AttackAction(id,'Chase Up'):new PassTurnAction(id);
    }
    // Do not fill the last setup slot with an unrelated Basic merely because
    // generic tactics can play it. Reserve that slot for a missing engine.
    if(a instanceof PlayCardAction&&free(p)>=0&&p.bench.filter(x=>!occupied(x)).length===1){
      const c=p.hand.cards[a.handIndex];
      if(c?.superType===SuperType.POKEMON&&c.stage===Stage.BASIC&&prio(p,c.name)<40&&(!count(p,GARB)&&!count(p,TRUB)||(phantom?chassis(p)<2:stageCount(p,BASIC,RAT)<2))){
        const {PassTurnAction}=engine('game/store/actions/game-actions');
        const atk=valid(state,new AttackAction(id,'Ghost Eye'))?new AttackAction(id,'Ghost Eye'):null;
        return atk||new PassTurnAction(id);
      }
    }
    return a;
  };
  return audit;
}
module.exports={fangPrizeYield,choosePrizeUpgrade,installFangPilot,bestSet,basicPriority,poisonEngine,axisBonus,hooded,counterEffectBlocked,ghostEyeWindow,mimikyuCanPayNext,ghAcceptablePayment,visibleControl,refillRemainder,donorLossValue,printedRemainingHp,darkWeakVmax,openingOrder,shouldSpendExpiringFuel,arvenBundlePriorities,conversionCardScore,wrongFangTool};
