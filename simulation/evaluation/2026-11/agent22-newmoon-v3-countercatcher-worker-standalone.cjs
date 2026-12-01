'use strict';
const POLICY_VERSION='agent22-newmoon-v3-countercatcher-terminal-research-v3';
/**
 * Experimental candidate worker overlay: exact New Moon v3 fixed 60,
 * original Agent1 v3 policy plus (a) direct Item gust into final attack when
 * already behind, (b) Ability-only game-winning Cursed Blast, and (c)
 * selfKO-enabling or KO-setting-up Counter Catcher. No replay/game authorization.
 *
 * Policy input is limited to production actor-observation-v4 and native
 * action/prompt choices. Does not inspect any hidden zone.
 */
const parent=/* Static v3 parent module, private lexical scope. */
(()=>{const module={exports:{}};
'use strict';
const POLICY_VERSION='agent1-newmoon-dusknoir-v3-finisher-research-v1';
/*
 * New Moon Dusknoir v3 — exact actor-frontier finisher continuation.
 * Research-only. Not an admitted policy or full-game simulation.
 * Retains state ONLY within one candidate policy process; resets on changed
 * global turn, changed actor, invalid opponent board, or missing continuation.
 * No hidden cards / opponent-hand contents / native Store state.
 */
const oldSetup=/* Static v2 setup module, private lexical scope. */
(()=>{const module={exports:{}};
'use strict';
/* Research-only actor-visible decision slice; NOT a full candidate worker or game policy. */
const POLICY_VERSION = 'agent1-newmoon-tool-jammer-v2-slice-v7';
const DECK_SHA = 'aebe9a142e8492be929316bff4b871375e3e478945e01f8c5844037332634fe6';
const has=(x,s)=>typeof x==='string'&&(x.includes(s)||
 (x==='Psychic Energy SVE'&&['Basic Psychic Energy','Psychic Energy'].includes(s))||
 (x==='Telepath [P] Energy M3'&&['Telepathic Psychic Energy','Psychic Energy'].includes(s)));
const slots = p => [p?.active,...(Array.isArray(p?.bench)?p.bench:[])].filter(Boolean);
const abilityLive = (s,n) => {
  if (!Array.isArray(s?.abilities) || !s.abilities.includes(n)) return false;
  const r=s.abilitySuppressions?.find(x=>x.abilityName===n);
  return r?.suppressed === false;
};
const isDusclops=s=>has(s?.printing,'Dusclops') && !has(s?.printing,'Dusknoir');
const hasTool=(s,n)=>Array.isArray(s?.tools) && s.tools.some(x=>has(x,n));
const psychic=(s)=>Array.isArray(s?.energies) ? s.energies.filter(x=>has(x,'Psychic Energy')).length:0;
const attackRisk=slot=>!Array.isArray(slot?.specialConditions) ||
  slot.specialConditions.some(x=>Number.isSafeInteger(x) ||
    ['ASLEEP','PARALYZED','CONFUSED'].includes(String(x).toUpperCase()));
// When the Hooded BUS lock holder is no longer Active, do not hallucinate
// continued Tool-Jammer suppression of its Benched Hood. A paid Stage-1
// Dusclops may nevertheless take an actual available non-BUS Active KO.
function chooseEscapedBusResponse(view,items) {
  const own=view?.ownPublic,opp=view?.opponentPublic;
  if(!own || !opp || !Array.isArray(opp.bench) || !Array.isArray(items) ||
      !isDusclops(own.active) || !hasTool(own.active,'Tool Jammer') ||
      psychic(own.active)<2 || attackRisk(own.active)) return null;
  const liveAOR=slots(opp).some(x=>has(x.printing,'Vileplume AOR') &&
      abilityLive(x,'Irritating Pollen'));
  const hoodedBusBenched=opp.bench.some(x=>has(x?.printing,'Vileplume BUS') &&
      hasTool(x,'Stealthy Hood'));
  const target=opp.active;
  if(!liveAOR || !hoodedBusBenched || !target ||
      has(target.printing,'Vileplume BUS') ||
      !Number.isFinite(target.hp) || !Number.isFinite(target.damage) ||
      target.hp-target.damage<=0 || target.hp-target.damage>50) return null;
  const willow=items.find(x=>x.kind==='attack' && x.attackName==='Will-O-Wisp' &&
      (!x.actorPrinting || x.actorPrinting===own.active.printing));
  return willow ? {decision:{kind:'select-action',token:willow.token},
     reason:'BUS_BENCHED_TAKE_AVAILABLE_ONE_PRIZE_KO'}:null;
}

function position(view) {
  const own=view?.ownPublic, opp=view?.opponentPublic;
  if (!own || !opp || !Array.isArray(own.bench) || !Array.isArray(opp.bench)) return null;
  // Tool-locking Stadiums act directly and need not appear in the attack-created
  // turn-restriction field. Do not mistake an attached but blank Jammer for live.
  const stadium=[...(own.stadium??[]),...(opp.stadium??[])];
  if (stadium.some(x=>has(x,'Jamming Tower'))) return null;
  const bus=opp.active;
  const aor=slots(opp).some(x=>has(x.printing,'Vileplume AOR') && abilityLive(x,'Irritating Pollen'));
  const busLive=has(bus?.printing,'Vileplume BUS') && abilityLive(bus,'Disgusting Pollen');
  if (!aor || !busLive || !hasTool(bus,'Stealthy Hood')) return null;
  const restrictions=[own.publicTurnRestrictions?.stadiumAndToolHaveNoEffectTurnsRemaining,
    opp.publicTurnRestrictions?.stadiumAndToolHaveNoEffectTurnsRemaining];
  if (!restrictions.every(x=>x===0)) return null; // unknown Tool scope fails closed
  const active=own.active;
  const benchDus=own.bench.map((s,i)=>({s,i})).filter(x=>isDusclops(x.s));
  return {own,opp,bus,active,benchDus,activeDus:isDusclops(active),jammerActive:hasTool(active,'Tool Jammer')};
}

function psychicSupply(slot) {
  // Telepathic Psychic Energy also provides Psychic Energy. This check is
  // separate from the Basic-Energy-only requirement of Powerglass.
  return Array.isArray(slot?.energies) ? slot.energies.filter(x=>
    has(x,'Basic Psychic Energy') || has(x,'Telepathic Psychic Energy')).length : 0;
}
function earlyHorrorHouseWindow(view) {
  const own=view?.ownPublic,opp=view?.opponentPublic;
  if (!own || !opp || !Number.isSafeInteger(view.globalTurn) ||
      view.globalTurn<1 || view.globalTurn>4 ||
      !Number.isSafeInteger(own.prizeCount) || own.prizeCount<3 ||
      !Number.isSafeInteger(opp.handCount) || opp.handCount<3 ||
      own.publicTurnRestrictions?.gxUsed!==false) return false;
  // This deliberately narrow attack avoids the 2-Psychic bonus that would
  // refill both players to seven cards and potentially fuel the opponent.
  return psychicSupply(own.active)===1 && !attackRisk(own.active);
}
function chooseEarlyHorrorHouse(view,items) {
  if (!earlyHorrorHouseWindow(view)) return null;
  const own=view.ownPublic,active=own.active;
  if (has(active?.printing,'Gengar & Mimikyu-GX')) {
    const attack=items.find(x=>x.kind==='attack' &&
      x.attackName==='Horror House-GX' &&
      (!x.actorPrinting || x.actorPrinting===active.printing) &&
      (!x.publicMetadata?.attackSource ||
       (x.publicMetadata.attackSource.sourceKind==='active-pokemon' &&
        x.publicMetadata.attackSource.sourceSlot==='ACTIVE' &&
        x.publicMetadata.attackSource.sourceCardFullName===active.printing)));
    return attack ? {decision:{kind:'select-action',token:attack.token},
      reason:'EARLY_NATIVE_HORROR_HOUSE_HAND_LOCK'}:null;
  }
  // Perfection is a *continuous passive Ability* (read actual sm11-71 text):
  // it has no announceable USE_ABILITY_ACTION. The actual native attack
  // projection publishes a direct ATTACK_ACTION with the borrowed Bench
  // Pokémon as attackSource. Never fabricate an "activate Perfection" action.
  if (has(active?.printing,'Mewtwo & Mew-GX') &&
      abilityLive(active,'Perfection')) {
    const donors=own.bench.map((s,i)=>({s,i}))
       .filter(x=>has(x.s?.printing,'Gengar & Mimikyu-GX'));
    const attack=items.find(x=>x.kind==='attack' &&
      x.attackName==='Horror House-GX' &&
      donors.some(d=>x.actorPrinting===d.s.printing &&
        x.publicMetadata?.attackCostPayable===true &&
        x.publicMetadata?.attackSource?.sourceKind==='bench-pokemon' &&
        x.publicMetadata.attackSource.sourceSlot==='BENCH' &&
        x.publicMetadata.attackSource.sourceIndex===d.i &&
        x.publicMetadata.attackSource.sourceCardFullName===d.s.printing &&
        x.publicMetadata.attackSource.attackName==='Horror House-GX'));
    return attack?{decision:{kind:'select-action',token:attack.token},
      reason:'PERFECTION_DIRECT_COPIED_GENGAR_ATTACK'}:null;
  }
  // Discard-pile donors are valid in paper rules, but the current pinned
  // actor-frontier adapter does not project their attack source provenance.
  // Do not pretend an unavailable pathway is a legal native action.
  return null;
}

const cardAction=(x,n)=>x?.kind==='play-card' && has(x.actorPrinting,n);
const useAbility=(x,n)=>x?.kind==='use-ability' && x.publicMetadata?.abilityName===n;
function chooseRoot(view,frontier) {
  const items=frontier?.items;
  if (!Array.isArray(items)) return null;
  const p=position(view);
  if (!p) {
    const own=view?.ownPublic,active=own?.active;
    const needEnergy=active && psychicSupply(active)===0 &&
     (has(active.printing,'Gengar & Mimikyu-GX') ||
      has(active.printing,'Mewtwo & Mew-GX'));
    const needDonor=has(active?.printing,'Mewtwo & Mew-GX') &&
     !slots(own).some(s=>has(s.printing,'Gengar & Mimikyu-GX')) &&
     !(own.discard??[]).some(s=>has(s,'Gengar & Mimikyu-GX')) &&
     !(view.ownHand??[]).some(s=>has(s,'Gengar & Mimikyu-GX'));
    return chooseEscapedBusResponse(view,items) ??
     chooseActivePsychicAttachment(view,items) ??
     chooseGengarDonorBench(view,items) ??
     chooseEarlyResourceAction(view,items) ??
     chooseFssRoot(view,items,needEnergy||needDonor) ??
     chooseEarlyHorrorHouse(view,items);
  }
  const choose=(row,reason)=>row ? {decision:{kind:'select-action',token:row.token},reason}:null;
  const canSelfKO = Number.isSafeInteger(p.opp.prizeCount) &&
    p.opp.prizeCount > 1 && Number.isSafeInteger(p.own.prizeCount) &&
    p.own.prizeCount > 0; // Cursed Blast pays the opponent a Prize.
  // Under live BUS Basic-attack lock, never prioritize charging an Active
  // Basic for a GX attack it cannot declare. Fund a Benched evolution base.
  const attachment=p.activeDus?chooseActivePsychicAttachment(view,items,true):null;
  if(attachment)return attachment;
  const lockBoard=chooseLockedBoardSetup(view,items,p);
  if(lockBoard)return lockBoard;
  const isActiveSource=x=>x.publicMetadata?.sourceZone==='active';
  const isBenchSource=x=>x.publicMetadata?.sourceZone==='bench' &&
     Number.isSafeInteger(x.publicMetadata?.sourceIndex) &&
     p.benchDus.some(y=>y.i===x.publicMetadata.sourceIndex && abilityLive(y.s,'Cursed Blast'));
  if (p.activeDus && p.jammerActive) {
    // Immediate lock removal before the damage-building line; never sacrifice a non-lethal
    // active Dusclops when the second copy is not demonstrably available.
    const lethal=Number.isFinite(p.bus.hp) && Number.isFinite(p.bus.damage) &&
      p.bus.hp-p.bus.damage<=50;
    // A paid ordinary attack on a 50-HP-or-less BUS avoids the immediate
    // Cursed Blast self-KO and its gifted Prize. Do not assume that an attack
    // from an Asleep/Paralyzed/Confused Active is guaranteed to resolve.
    const payableWillow=items.find(x=>x.kind==='attack' && x.attackName==='Will-O-Wisp');
    if (lethal && psychic(p.active)>=2 && !attackRisk(p.active) && payableWillow)
      return choose(payableWillow,'SAFE_WILLOW_LETHAL_WITHOUT_SELF_KO');
    if (lethal && canSelfKO && p.own.bench.some(Boolean) &&
        abilityLive(p.active,'Cursed Blast')) {
      const blast=items.find(x=>useAbility(x,'Cursed Blast') && isActiveSource(x));
      if (blast) return choose(blast,'CURSED_BLAST_LETHAL_ACTIVE');
    }
    const benchBlast=items.find(x=>useAbility(x,'Cursed Blast') && isBenchSource(x));
    if (benchBlast && canSelfKO && psychic(p.active)>=2 && p.bus.hp-p.bus.damage>50)
      return choose(benchBlast,'CURSED_BLAST_BENCH_SETUP');
    // Once a Benched Dusclops self-KOs, Ace Trainer can be newly legal this turn.
    // It is only worth inserting before a payable attack if the opponent's
    // publicly known hand is actually compressed, and the Supporter is unused.
    if (p.bus.damage>=50 && p.bus.damage<100 && psychic(p.active)>=2 &&
        Number.isSafeInteger(p.opp.prizeCount) &&
        Number.isSafeInteger(p.own.prizeCount) &&
        p.opp.prizeCount < p.own.prizeCount &&
        Number.isSafeInteger(p.opp.handCount) && p.opp.handCount>3 &&
        view.ownTurnResources?.supporterPlayedTurn!==view.globalTurn) {
      const ace=items.find(x=>cardAction(x,'Ace Trainer'));
      if (ace) return choose(ace,'ACE_TRAINER_POST_CURSE_PRE_ATTACK');
    }
    const willow=items.find(x=>x.kind==='attack' && x.attackName==='Will-O-Wisp');
    if (willow && psychic(p.active)>=2 && p.bus.damage>=50)
      return choose(willow,'WILLOW_WISP_AFTER_BLAST_OR_NO_BENCH');
  }
  // Do not promise the combo if the host is already occupied by a different Tool.
  if (p.activeDus && !hasTool(p.active,'Tool Jammer') &&
      Array.isArray(p.active.tools) && p.active.tools.length===0 &&
      p.benchDus.length>0 && psychic(p.active)>=2) {
    const attach=items.find(x=>cardAction(x,'Tool Jammer') && (
       (x.publicMetadata?.targetZone==='active' &&
        x.publicMetadata?.targetSeat==='actor' &&
        (x.targetPrinting===undefined || x.targetPrinting===p.active.printing)) ||
       (x.publicMetadata?.targetZone===undefined &&
        x.publicMetadata?.targetSeat===undefined))); // unresolved Tool targeting must be mediated by a later prompt
    if (attach) return choose(attach,'ATTACH_JAMMER_THROUGH_ITEM_LOCK');
    // Forest Seal Stone is not proof the power is live. Only the native frontier is.
    const art=slots(p.own).some(x=>has(x.printing,'Galarian Articuno V') &&
      hasTool(x,'Forest Seal Stone'));
    const star=items.find(x=>useAbility(x,'Star Alchemy'));
    if (art && star && !view.ownHand?.some(x=>has(x,'Tool Jammer')))
      return choose(star,'STAR_ALCHEMY_TO_JAMMER');
  }
  if(p.activeDus && (p.jammerActive?
      psychicSupply(p.active)<2 :
      !hasTool(p.active,'Tool Jammer')&&p.benchDus.length>0 &&
      !(view.ownHand??[]).some(x=>has(x,'Tool Jammer')))){
    const fss=chooseFssRoot(view,items,true);
    if(fss)return fss;
  }
  return null;
}






function chooseLockedBoardSetup(view,items,p) {
  // Facing a live Hooded BUS Active + AOR Item lock, a Basic Active cannot
  // attack. Rather than treating the lock as a terminal dead end, construct
  // an actual Stage-1 escape board using still-legal Pokémon, Tools, Energy,
  // evolution and ordinary retreat actions from the native frontier.
  if(!p || p.activeDus || !Array.isArray(items) ||
     !p.active || !Array.isArray(p.own.bench))return null;
  const own=p.own,used=view.ownTurnResources?.energyPlayedTurn!==view.globalTurn;
  const bench=own.bench.map((s,i)=>({s,i})).filter(x=>!!x.s);
  const haveRoom=bench.length<5;
  const next=(x,reason)=>x?{decision:{kind:'select-action',token:x.token},reason}:null;
  const dus=bench.filter(x=>isDusclops(x.s));
  const dusk=bench.filter(x=>has(x.s.printing,'Duskull'));
  const vHost=bench.some(x=>has(x.s.printing,'Galarian Articuno V'));
  // Preserve the Duskull Energy and age through native evolution rather than
  // wrongly attempting to evolve a newly Benched Basic on the same turn.
  if(dusk.length && (view.ownHand??[]).some(x=>has(x,'Dusclops'))) {
    const evo=items.find(x=>x.kind==='play-card' &&
      x.publicMetadata?.cardType==='pokemon' &&
      has(x.actorPrinting,'Dusclops') &&
      x.publicMetadata.targetZone==='bench' &&
      x.publicMetadata.targetSeat==='actor' &&
      dusk.some(d=>d.i===x.publicMetadata.targetIndex));
    if(evo)return next(evo,'EVOLVE_ESTABLISHED_DUSKULL_UNDER_LOCK');
  }
  const activeReady=dus.find(x=>hasTool(x.s,'Tool Jammer') &&
       psychicSupply(x.s)>=2);
  if(activeReady) {
    const retreat=items.find(x=>x.kind==='retreat' &&
       x.publicMetadata?.targetSeat==='actor' &&
       x.publicMetadata.targetZone==='bench' &&
       x.publicMetadata.targetIndex===activeReady.i &&
       x.targetPrinting===activeReady.s.printing);
    if(retreat)return next(retreat,'RETREAT_INTO_READY_JAMMER_DUSCLOPS');
  }
  // Pokémon Tools remain playable under AOR's Item-only lock. Place Jammer
  // on the Bench Stage1 before promotion if a precise native action exists.
  const emptyTool=dus.filter(x=>Array.isArray(x.s.tools) && x.s.tools.length===0);
  if(emptyTool.length && (view.ownHand??[]).some(x=>has(x,'Tool Jammer'))) {
    const tool=items.find(x=>x.kind==='play-card' &&
      has(x.actorPrinting,'Tool Jammer') &&
      x.publicMetadata?.targetSeat==='actor' &&
      x.publicMetadata.targetZone==='bench' &&
      emptyTool.some(d=>d.i===x.publicMetadata.targetIndex &&
        (!x.targetPrinting || x.targetPrinting===d.s.printing)));
    if(tool)return next(tool,'ATTACH_JAMMER_BENCH_DUSCLOPS_UNDER_ITEM_LOCK');
  }
  // Attach hand Energy directly to the developing Duskull/Dusclops. Attached
  // Energy persists through the Stage1 evolution, and a TPE attachment to
  // this Psychic Pokémon can recruit other Basics without using Items.
  const energize=bench.filter(x=>isDusclops(x.s)||has(x.s.printing,'Duskull'))
     .filter(x=>psychicSupply(x.s)<2);
  if(used && energize.length) {
    const energyTargets=items.filter(x=>x.kind==='play-card' &&
      x.publicMetadata?.cardType==='energy' &&
      x.publicMetadata.targetSeat==='actor' &&
      x.publicMetadata.targetZone==='bench' &&
      energize.some(d=>d.i===x.publicMetadata.targetIndex &&
        (!x.targetPrinting || x.targetPrinting===d.s.printing)) &&
      (has(x.actorPrinting,'Telepathic Psychic Energy') ||
       has(x.actorPrinting,'Basic Psychic Energy')));
    const selected=energyTargets.find(x=>has(x.actorPrinting,'Telepathic Psychic Energy')) ??
      energyTargets[0];
    if(selected)return next(selected,'ENERGIZE_LOCK_BREAKER_BEFORE_PROMOTION');
  }
  const haveDusk=!!dus.length||!!dusk.length;
  if(haveRoom&&!haveDusk&&(view.ownHand??[]).some(x=>has(x,'Duskull'))) {
    const basic=items.find(x=>x.kind==='play-card' &&
       x.publicMetadata?.cardType==='pokemon' &&
       has(x.actorPrinting,'Duskull') &&
       (x.publicMetadata.targetZone===undefined ||
        (x.publicMetadata.targetSeat==='actor' &&
         x.publicMetadata.targetZone==='bench')));
    if(basic)return next(basic,'BENCH_HELD_DUSKULL_THROUGH_ITEM_LOCK');
  }
  if(haveRoom&&!vHost&&(view.ownHand??[]).some(x=>has(x,'Galarian Articuno V'))) {
    const basic=items.find(x=>x.kind==='play-card' &&
       x.publicMetadata?.cardType==='pokemon' &&
       has(x.actorPrinting,'Galarian Articuno V') &&
       (x.publicMetadata.targetZone===undefined ||
        (x.publicMetadata.targetSeat==='actor' &&
         x.publicMetadata.targetZone==='bench')));
    if(basic)return next(basic,'BENCH_FSS_V_HOST_THROUGH_ITEM_LOCK');
  }
  const needBench=haveRoom && (!haveDusk||!vHost);
  if(needBench && used && 
       p.active.printed?.types?.includes('Psychic')===true) {
    const tpe=items.find(x=>x.kind==='play-card' &&
       x.publicMetadata?.cardType==='energy' &&
       x.publicMetadata.targetSeat==='actor' &&
       x.publicMetadata.targetZone==='active' &&
       (!x.targetPrinting||x.targetPrinting===p.active.printing) &&
       has(x.actorPrinting,'Telepathic Psychic Energy'));
    if(tpe)return next(tpe,'TPE_RECRUIT_LOCK_BREAKERS_FROM_BASIC_ACTIVE');
  }
  return null;
}

function chooseGengarDonorBench(view,items){
 const own=view?.ownPublic;
 if(!own || !Array.isArray(own.bench) ||
  !has(own.active?.printing,'Mewtwo & Mew-GX') ||
  own.bench.filter(Boolean).length>=5 ||
  !Array.isArray(view.ownHand) ||
  !view.ownHand.some(x=>has(x,'Gengar & Mimikyu-GX')) ||
  slots(own).some(x=>has(x.printing,'Gengar & Mimikyu-GX')) ||
  (own.discard??[]).some(x=>has(x,'Gengar & Mimikyu-GX')))return null;
 const donor=items.find(x=>x.kind==='play-card' &&
   x.publicMetadata?.cardType==='pokemon' &&
   has(x.actorPrinting,'Gengar & Mimikyu-GX') &&
   (x.publicMetadata.targetZone===undefined ||
    (x.publicMetadata.targetZone==='bench'&&
     x.publicMetadata.targetSeat==='actor')));
 return donor?{decision:{kind:'select-action',token:donor.token},
   reason:'BENCH_HELD_GENGAR_DONOR_BEFORE_SEARCH'}:null;
}
function chooseFssRoot(view,items,need) {
 const own=view?.ownPublic;
 if(!need || !own || !Array.isArray(own.bench) || !Array.isArray(items))return null;
 const hosts=own.bench.map((s,i)=>({s,i})).filter(x=>has(x.s?.printing,'Galarian Articuno V'));
 const live=hosts.find(x=>hasTool(x.s,'Forest Seal Stone'));
 if(live){
  const star=items.find(x=>x.kind==='use-ability' &&
   x.publicMetadata?.abilityName==='Star Alchemy' &&
   x.publicMetadata.sourceZone==='bench' &&
   x.publicMetadata.sourceIndex===live.i);
  return star?{decision:{kind:'select-action',token:star.token},
   reason:'STAR_ALCHEMY_TO_UNBLOCK_CRITICAL_RESOURCE'}:null;
 }
 const free=hosts.find(x=>Array.isArray(x.s.tools)&&x.s.tools.length===0);
 if(!free)return null;
 const attach=items.find(x=>x.kind==='play-card' &&
   has(x.actorPrinting,'Forest Seal Stone') &&
   x.publicMetadata?.targetSeat==='actor' &&
   x.publicMetadata.targetZone==='bench' &&
   x.publicMetadata.targetIndex===free.i &&
   (!x.targetPrinting||x.targetPrinting===free.s.printing));
 return attach?{decision:{kind:'select-action',token:attach.token},
   reason:'ATTACH_FOREST_SEAL_STONE_TO_V_HOST'}:null;
}
function chooseStarAlchemyMissingResource(view,prompt) {
 const own=view?.ownPublic,m=prompt?.publicMetadata;
 if(!own || !prompt || prompt.promptType!=='ChooseCardsPrompt' ||
  prompt.source?.effectName!=='Star Alchemy' ||
  !has(prompt.source.sourcePrinting,'Forest Seal Stone') ||
  m?.selectionType!=='card-combination' || m.sourceZone!=='deck' ||
  m.ownerSeat!=='actor' || m.isOwnerVisible!==true ||
  m.minimumCount!==1 || m.maximumCount!==1)return null;
 const active=own.active;
 const locked=has(view.opponentPublic?.active?.printing,'Vileplume BUS') &&
   abilityLive(view.opponentPublic.active,'Disgusting Pollen');
 const needed=locked&&isDusclops(active)?2:1;
 const targets=[];
 if(psychicSupply(active)<needed && (isDusclops(active) ||
     has(active?.printing,'Gengar & Mimikyu-GX') ||
     has(active?.printing,'Mewtwo & Mew-GX')))
  targets.push('Telepathic Psychic Energy','Basic Psychic Energy');
 else if(has(active?.printing,'Mewtwo & Mew-GX') &&
   !slots(own).some(s=>has(s.printing,'Gengar & Mimikyu-GX')) &&
   !(own.discard??[]).some(s=>has(s,'Gengar & Mimikyu-GX')))
  targets.push('Gengar & Mimikyu-GX');
 if(targets.length===0)return null;
 const chosen=targets.map(n=>prompt.choices.find(x=>x.kind==='card' &&
   has(x.printing,n) && x.publicMetadata?.sourceZone==='deck' &&
   x.publicMetadata?.ownerSeat==='actor' &&
   x.publicMetadata?.isOwnerVisible===true)).find(Boolean);
 return chosen?{decision:{kind:'select-choices',tokens:[chosen.token]},
   reason:'STAR_ALCHEMY_SELECT_NEEDED_CARD'}:null;
}

function chooseEarlyResourceAction(view,items) {
  const own=view?.ownPublic;
  if(!own || !Array.isArray(own.bench) || !Array.isArray(items) ||
     !Number.isSafeInteger(view.globalTurn) || view.globalTurn>4)return null;
  const isFirstTurn=view.globalTurn<=2;
  if(isFirstTurn && own.bench.filter(Boolean).length<5) {
    const vip=items.find(x=>cardAction(x,'Battle VIP Pass'));
    if(vip)return {decision:{kind:'select-action',token:vip.token},
       reason:'FIRST_TURN_BATTLE_VIP_BEFORE_ATTACK'};
  }
  const active=own.active;
  const requiresPsychic=active &&
    (has(active.printing,'Mewtwo & Mew-GX') ||
     has(active.printing,'Gengar & Mimikyu-GX')) &&
     psychicSupply(active)===0;
  const lackingGengar=has(active?.printing,'Mewtwo & Mew-GX') &&
    !slots(own).some(x=>has(x.printing,'Gengar & Mimikyu-GX')) &&
    !(own.discard??[]).some(x=>has(x,'Gengar & Mimikyu-GX')) &&
    !(view.ownHand??[]).some(x=>has(x,'Gengar & Mimikyu-GX'));
  if(requiresPsychic || lackingGengar) {
    const hasTargetedEnergy=items.some(x=>x.kind==='play-card' &&
      x.publicMetadata?.cardType==='energy' &&
      x.publicMetadata?.targetSeat==='actor' &&
      x.publicMetadata?.targetZone==='active' &&
      (has(x.actorPrinting,'Telepathic Psychic Energy') ||
       has(x.actorPrinting,'Basic Psychic Energy')));
    if(!hasTargetedEnergy) {
      const fog=items.find(x=>cardAction(x,'Fog Crystal'));
      if(fog)return {decision:{kind:'select-action',token:fog.token},
        reason:'FOG_CRYSTAL_FIND_ENERGY_OR_GENGAR'};
      // Lillie is a fallback draw, not a substitute for an already-funded
      // attack. Retain critical one-of Tools/ACE SPEC in hand when possible.
      const protectedHand=(view.ownHand??[]).some(x=>
        has(x,'Tool Jammer') || has(x,'Forest Seal Stone') ||
        has(x,'Secret Box'));
      if(!protectedHand && requiresPsychic &&
         view.ownTurnResources?.supporterPlayedTurn!==view.globalTurn) {
        const lillie=items.find(x=>cardAction(x,"Lillie's Determination"));
        if(lillie)return {decision:{kind:'select-action',token:lillie.token},
          reason:'LILLIE_DRAW_TO_FIND_MISSING_PSYCHIC'};
      }
    }
  }
  return null;
}
function chooseFogCrystalSearch(view,prompt) {
  const own=view?.ownPublic,m=prompt?.publicMetadata;
  if (!own || prompt?.promptType!=='ChooseCardsPrompt' ||
      !has(prompt.source?.sourcePrinting,'Fog Crystal') ||
      m?.selectionType!=='card-combination' || m.sourceZone!=='deck' ||
      m.ownerSeat!=='actor' || m.isOwnerVisible!==true ||
      ![0,1].includes(m.minimumCount) || m.maximumCount!==1) return null;
  const cards=prompt.choices.filter(x=>x.kind==='card' &&
      x.publicMetadata?.sourceZone==='deck' &&
      x.publicMetadata?.ownerSeat==='actor' &&
      x.publicMetadata?.isOwnerVisible===true);
  const active=own.active;
  const needEnergy=psychicSupply(active)===0 &&
    (has(active?.printing,'Gengar & Mimikyu-GX') ||
     has(active?.printing,'Mewtwo & Mew-GX') ||
     isDusclops(active));
  const lackDonor=has(active?.printing,'Mewtwo & Mew-GX') &&
    !slots(own).some(x=>has(x.printing,'Gengar & Mimikyu-GX')) &&
    !(own.discard??[]).some(x=>has(x,'Gengar & Mimikyu-GX')) &&
    !(view.ownHand??[]).some(x=>has(x,'Gengar & Mimikyu-GX'));
  const score=x=>{
    const n=x.printing;
    if(has(n,'Basic Psychic Energy'))return needEnergy?140:32;
    if(has(n,'Gengar & Mimikyu-GX'))return lackDonor?130:50;
    if(has(n,'Duskull'))return 91;
    if(has(n,'Mewtwo & Mew-GX'))return 88;
    if(has(n,'Galarian Articuno V'))return 85;
    if(has(n,'Unown'))return 75;
    if(has(n,'Solrock'))return 70;
    if(has(n,'Lunatone'))return 69;
    return 40;
  };
  const chosen=cards.slice().sort((a,b)=>score(b)-score(a) ||
    (a.publicMetadata?.selectionIndex??0)-(b.publicMetadata?.selectionIndex??0))[0];
  if(!chosen){
    const empty=prompt.choices.find(x=>x.kind==='empty-selection');
    return m.minimumCount===0 && empty ?
      {decision:{kind:'select-choice',token:empty.token},
        reason:'FOG_CRYSTAL_NO_TARGET'}:null;
  }
  return {decision:{kind:'select-choices',tokens:[chosen.token]},
    reason:'FOG_CRYSTAL_CHOOSE_MISSING_PIECE'};
}

function chooseActivePsychicAttachment(view,items,lockedDusclops=false) {
  const own=view?.ownPublic,active=own?.active;
  if (!active || !Array.isArray(items) ||
      view.ownTurnResources?.energyPlayedTurn===view.globalTurn) return null;
  const opening=(has(active.printing,'Gengar & Mimikyu-GX') ||
     has(active.printing,'Mewtwo & Mew-GX')) &&
     Number.isSafeInteger(view.globalTurn) && view.globalTurn<=4 &&
     psychicSupply(active)===0;
  const rank15=lockedDusclops && isDusclops(active) &&
     psychicSupply(active)<2;
  if (!opening && !rank15) return null;
  const picks=items.filter(x=>x.kind==='play-card' &&
      x.publicMetadata?.cardType==='energy' &&
      x.publicMetadata.targetSeat==='actor' &&
      x.publicMetadata.targetZone==='active' &&
      (x.targetPrinting===undefined || x.targetPrinting===active.printing) &&
      (has(x.actorPrinting,'Telepathic Psychic Energy') ||
       has(x.actorPrinting,'Basic Psychic Energy')));
  if(!picks.length)return null;
  const tele=picks.find(x=>has(x.actorPrinting,'Telepathic Psychic Energy'));
  const select=tele??picks[0];
  return {decision:{kind:'select-action',token:select.token},
    reason:tele?'ATTACH_TPE_FOR_ATTACK_AND_SEARCH':'ATTACH_BASIC_PSYCHIC_TO_ATTACK'};
}
function chooseBasicBenchSearch(view,prompt) {
  const own=view?.ownPublic,m=prompt?.publicMetadata;
  if (!own || !Array.isArray(own.bench) ||
      prompt?.promptType!=='ChooseCardsPrompt' ||
      !(has(prompt.source?.sourcePrinting,'Telepathic Psychic Energy') ||
       has(prompt.source?.sourcePrinting,'Battle VIP Pass')) ||
      m?.selectionType!=='card-combination' ||
      m.sourceZone!=='deck' || m.ownerSeat!=='actor' ||
      m.isOwnerVisible!==true || ![0,1].includes(m.minimumCount) ||
      !Number.isSafeInteger(m.maximumCount) ||
      m.maximumCount< m.minimumCount || m.maximumCount>2) return null;
  const cards=prompt.choices.filter(x=>x.kind==='card' &&
      typeof x.printing==='string' &&
      x.publicMetadata?.sourceZone==='deck' &&
      x.publicMetadata?.ownerSeat==='actor' &&
      x.publicMetadata?.isOwnerVisible===true);
  const available=Math.min(5-own.bench.filter(Boolean).length,
      m.maximumCount,cards.length);
  if(available<m.minimumCount)return null;
  if(available===0){
    const empty=prompt.choices.find(x=>x.kind==='empty-selection');
    return empty && m.minimumCount===0 ?
      {decision:{kind:'select-choice',token:empty.token},
       reason:'TPE_NO_BENCH_CAPACITY'}:null;
  }
  const inPlay=n=>slots(own).some(s=>has(s.printing,n));
  const hasDonor=inPlay('Gengar & Mimikyu-GX') ||
    (own.discard??[]).some(x=>has(x,'Gengar & Mimikyu-GX'));
  const hasDusclops=inPlay('Dusclops')||inPlay('Duskull');
  const locked=position(view);
  const lockDevelop=locked && !locked.activeDus;
  const hasBasicBase=inPlay('Duskull')||inPlay('Dusclops');
  const hasVHost=inPlay('Galarian Articuno V');
  const score=x=>{
    const n=x.printing;
    if(lockDevelop){
      if(has(n,'Duskull'))return hasBasicBase?79:175;
      if(has(n,'Galarian Articuno V'))return hasVHost?60:164;
    }
    if(has(n,'Gengar & Mimikyu-GX'))
      return has(own.active?.printing,'Mewtwo & Mew-GX') && !hasDonor?140:80;
    if(has(n,'Duskull'))return hasDusclops?72:127;
    if(has(n,'Mewtwo & Mew-GX'))return inPlay('Mewtwo & Mew-GX')?60:115;
    if(has(n,'Galarian Articuno V'))return inPlay('Galarian Articuno V')?56:105;
    if(has(n,'Solrock'))return inPlay('Lunatone')?110:74;
    if(has(n,'Lunatone'))return inPlay('Solrock')?110:72;
    if(has(n,'Unown'))return 66;
    if(has(n,'Latias ex'))return 64;
    if(has(n,'Squawkabilly ex'))return 59;
    if(has(n,'Lillie'))return 58;
    if(has(n,'Klefki'))return 57;
    return 0;
  };
  const ordered=cards.slice().sort((a,b)=>score(b)-score(a) ||
    (a.publicMetadata?.selectionIndex??0)-(b.publicMetadata?.selectionIndex??0));
  const picked=[];
  const newlySelected=new Set();
  for(const choice of ordered){
    if(picked.length>=available)break;
    const kind=has(choice.printing,'Duskull')?'Duskull':
      has(choice.printing,'Galarian Articuno V')?'Galarian Articuno V':null;
    if(lockDevelop && kind && newlySelected.has(kind))continue;
    picked.push(choice.token);
    if(kind)newlySelected.add(kind);
  }
  return picked.length>=m.minimumCount && picked.length>0 ?
    {decision:{kind:'select-choices',tokens:picked},
     reason:has(prompt.source.sourcePrinting,'Battle VIP Pass') ?
       'VIP_BASIC_BENCH_SEARCH':'TPE_BASIC_PSYCHIC_BENCH_SEARCH'}:null;
}

function chooseEngineSetup(view,prompt) {
  if(view.phase!==1 || prompt?.source?.sourceKind!=='engine' ||
     prompt.source.sourcePrinting!==null ||
     prompt.source.effectName!==prompt.description) return null;
  const m=prompt.publicMetadata;
  if(prompt.promptType==='ConfirmPrompt' &&
      prompt.description==='GO_FIRST' && m?.selectionType==='confirm' &&
      prompt.choices.length===2){
    const yes=prompt.choices.filter(x=>x.kind==='confirm' && x.label==='Yes');
    const no=prompt.choices.filter(x=>x.kind==='confirm' && x.label==='No');
    if(yes.length!==1 || no.length!==1 || yes[0].token===no[0].token)return null;
    return {decision:{kind:'select-choice',token:no[0].token},
      reason:'NEWMOON_PREFER_GO_SECOND_FOR_FIRST_HORROR_HOUSE'};
  }
  if(prompt.promptType==='SelectPrompt' &&
      prompt.description==='WANT_TO_DRAW_CARDS' && m?.selectionType==='option' &&
      m.allowCancel===false && Number.isSafeInteger(m.count)){
    const rows=prompt.choices.filter(x=>x.kind==='option' &&
      Number.isSafeInteger(x.publicMetadata?.choiceIndex) &&
      x.label===('Draw '+(m.count-1-x.publicMetadata.choiceIndex)+' card(s)'));
    if(rows.length!==prompt.choices.length || rows.length===0)return null;
    const best=rows.slice().sort((a,b)=>
      a.publicMetadata.choiceIndex-b.publicMetadata.choiceIndex)[0];
    return {decision:{kind:'select-choice',token:best.token},
      reason:'MULLIGAN_MAXIMUM_EXTRA_CARDS'};
  }
  if(prompt.promptType!=='ChooseCardsPrompt' ||
      prompt.description!=='CHOOSE_STARTING_POKEMONS' ||
      m?.selectionType!=='card-combination' || m.sourceZone!=='hand' ||
      m.ownerSeat!=='actor' || m.isOwnerVisible!==true || m.isSecret!==false ||
      m.allowCancel!==false || ![0,1].includes(m.minimumCount) ||
      !Number.isSafeInteger(m.maximumCount) ||
      m.maximumCount<m.minimumCount)return null;
  const cards=prompt.choices.filter(x=>x.kind==='card' &&
      typeof x.printing==='string' && Number.isSafeInteger(x.publicMetadata?.selectionIndex) &&
      x.publicMetadata.sourceZone==='hand' && x.publicMetadata.ownerSeat==='actor' &&
      x.publicMetadata.isOwnerVisible===true);
  if(cards.length===0){
    const empty=prompt.choices.find(x=>x.kind==='empty-selection');
    return m.minimumCount===0 && empty ?
      {decision:{kind:'select-choice',token:empty.token},
       reason:'NO_STARTING_BASIC_ELIGIBLE'}:null;
  }
  if(cards.length+Number(m.minimumCount===0)!==prompt.choices.length)return null;
  const energy=(view.ownHand??[]).some(x=>has(x,'Psychic Energy'));
  const starterScore=name=>{
    if(has(name,'Gengar & Mimikyu-GX'))return energy?115:88;
    if(has(name,'Mewtwo & Mew-GX'))return 100;
    if(has(name,'Duskull'))return 85;
    if(has(name,'Galarian Articuno V'))return 81;
    if(has(name,'Latias ex'))return 78;
    if(has(name,"Lillie's Clefairy ex"))return 72;
    if(has(name,'Unown'))return 65;
    if(has(name,'Squawkabilly ex'))return 63;
    if(has(name,'Solrock'))return 58;
    if(has(name,'Lunatone'))return 55;
    if(has(name,'Klefki'))return 52;
    return 0;
  };
  const ordered=cards.slice().sort((a,b)=>
    starterScore(b.printing)-starterScore(a.printing) ||
    a.publicMetadata.selectionIndex-b.publicMetadata.selectionIndex);
  // Keep Bench capacity for Telepathic Psychic Energy while retaining
  // one or two backups against the opponent's first attack.
  const maximum=Math.min(m.maximumCount,m.minimumCount===1?3:2);
  const count=Math.max(m.minimumCount,Math.min(maximum,ordered.length));
  const picked=ordered.slice(0,count).map(x=>x.token);
  return picked.length ? {decision:{kind:'select-choices',tokens:picked},
    reason:'STARTER_GENGAR_PERFECTION_AND_BACKUP'}:null;
}

function choosePrompt(view,prompt) {
  const p=position(view);
  if (prompt?.source?.classification!=='actor-choice' ||
      !Array.isArray(prompt.choices)) return null;
  if(prompt.source?.sourceKind==='engine') return chooseEngineSetup(view,prompt);
  if(prompt.source?.sourceKind!=='card-effect') return null;
  const tpe=chooseBasicBenchSearch(view,prompt);
  if(tpe)return tpe;
  const fog=chooseFogCrystalSearch(view,prompt);
  if(fog)return fog;
  const starSearch=chooseStarAlchemyMissingResource(view,prompt);
  if(starSearch)return starSearch;
  if (!p) return null; // passive Perfection copies attacks via root ATTACK_ACTION
  const m=prompt.publicMetadata;
  const effect=prompt.source.effectName;
  if (prompt.promptType==='ChoosePokemonPrompt' && m?.selectionType==='pokemon' &&
      m.minimumCount===1 && m.maximumCount===1) {
    const mine=(c)=>c.kind==='pokemon' && c.publicMetadata?.isOwnerVisible===true;
    let found;
    if (effect==='Tool Jammer' && p.activeDus && !p.jammerActive &&
        p.active.tools?.length===0) {
      found=prompt.choices.find(c=>mine(c) && c.publicMetadata.ownerSeat==='actor' &&
        c.publicMetadata.targetZone==='active' &&
        c.printing===p.active.printing);
    } else if (effect==='Cursed Blast' && p.jammerActive && p.activeDus) {
      found=prompt.choices.find(c=>mine(c) && c.publicMetadata.ownerSeat==='opponent' &&
        c.publicMetadata.targetZone==='active' && c.printing===p.bus.printing);
    }
    return found ? {decision:{kind:'select-choices',tokens:[found.token]},reason:'PROMPT_'+effect.replace(/\s+/g,'_').toUpperCase()+'_TARGET'}:null;
  }
  if (prompt.promptType==='ChooseCardsPrompt' && effect==='Star Alchemy' &&
      m?.selectionType==='card-combination' && m?.sourceZone==='deck' &&
      m?.ownerSeat==='actor' && m?.isOwnerVisible===true &&
      m.minimumCount===1 && m.maximumCount===1 && p.activeDus &&
      p.active.tools?.length===0) {
    const c=prompt.choices.find(x=>x.kind==='card' && has(x.printing,'Tool Jammer') &&
      x.publicMetadata?.ownerSeat==='actor' && x.publicMetadata?.isOwnerVisible===true);
    return c ? {decision:{kind:'select-choices',tokens:[c.token]},reason:'STAR_ALCHEMY_CHOOSE_JAMMER'}:null;
  }
  return null;
}
function createPolicy({role,seat,policyVersion,config}) {
  if (role!=='candidate' || ![0,1].includes(seat) ||
      policyVersion!==POLICY_VERSION || !config || typeof config!=='object' ||
      Array.isArray(config) || Object.keys(config).length!==0)
    throw Error('NEWMOON_V2_PROFILE_MISMATCH'); // production init requires config:{};
  // The exact 60-card DECK_SHA is a source/role-manifest identity, not an IPC
  // configuration parameter. Host must bind actual deck and policy bundles.
  const evaluate=request=>{
    if (request?.role!==role || request.seat!==seat ||
        request.observation?.actorSeat!==seat) return null;
    const v=request.observation;
    if (v.decisionKind==='owner-root' && request.prompt===null)
      return chooseRoot(v,request.actionFrontier);
    if (v.decisionKind==='owner-prompt' && request.prompt?.actingSeat===seat)
      return choosePrompt(v,request.prompt);
    return null;
  };
  function wrap(request) {
    const d=evaluate(request), source=request?.prompt?.choices??request?.actionFrontier?.items??[];
    const decision=d?.decision??{kind:'abstain',reasonCode:'NO_SUPPORTED_ACTION'};
    const selected=decision.token?[decision.token]:decision.tokens??[];
    const policyAudit={schema:'agent6-policy-audit-v1',policyVersion:POLICY_VERSION,
      decisionKind:request?.observation?.decisionKind??'unknown',decisionType:decision.kind,
      selectionRuleCode:d?.reason??'ABSTAIN_POLICY_DECISION',tieBreakCode:'NONE',
      selectedTokens:selected,evaluations:source.map(x=>({token:x.token,
        status:selected.includes(x.token)?'rule-selected':'not-evaluated',score:null,
        reasonCode:selected.includes(x.token)?(d?.reason??'SELECTED'):'UNSUPPORTED_IN_RESEARCH_SLICE'}))};
    return {decision,policyAudit};
  }
  return {decide:request=>wrap(request).decision,decideWithAudit:wrap};
}
module.exports={POLICY_VERSION,DECK_SHA,createPolicy};

return module.exports;})();
const DECK_PATH='results/als/new-moon-dusknoir-shadow-bind-v3-60.json';
const DECK_SHA='0db19a75d0d1ce43128b9a9fdc4fe3013833eaaba4641972af7af30f4b41e7dd'; // sorted UTF-8 id:count lines + final newline
const has=(x,s)=>typeof x==='string'&&(x.includes(s)||
 (x==='Psychic Energy SVE'&&['Basic Psychic Energy','Psychic Energy'].includes(s))||
 (x==='Telepath [P] Energy M3'&&['Telepathic Psychic Energy','Psychic Energy'].includes(s)));
const isInt=x=>Number.isSafeInteger(x);
const slots=p=>[p?.active,...(Array.isArray(p?.bench)?p.bench:[])].filter(Boolean);
function live(slot,ability){
 if(!Array.isArray(slot?.abilities)||!slot.abilities.includes(ability))return false;
 const s=slot.abilitySuppressions?.find(x=>x.abilityName===ability);
 return s?.suppressed===false;
}
const noTool=p=>Array.isArray(p?.tools)&&p.tools.length===0;
const attackSafe=p=>Array.isArray(p?.specialConditions)&&!p.specialConditions.some(x=>
    isInt(x)||['ASLEEP','PARALYZED','CONFUSED'].includes(String(x).toUpperCase()));
const targets=[
 {name:'Regidrago VSTAR',hp:280,attack:'Night Watch',damage:150},
 {name:'Mega Absol ex',hp:280,attack:'Night Watch',damage:150},
 {name:'Mega Lopunny ex',hp:330,attack:'Miraculous Duo-GX',damage:200},
 {name:'Mega Kangaskhan ex',hp:300,attack:'Miraculous Duo-GX',damage:200},
 {name:'Iron Thorns ex',hp:230,attack:'Miraculous Duo-GX',damage:200}
];
const select=(item,why)=>item?{decision:{kind:'select-action',token:item.token},reason:why}:null;
function verifiedAttackDamage(x,expected) {
 const m=x?.publicMetadata;
 if(!m||m.attackCostPayable!==true||
    m.damagePrevented===true || m.hasUnmodeledModifier===true ||
    (Number.isFinite(m.damageReduced)&&m.damageReduced>0) ||
    (Number.isFinite(m.damageAfterResistance)&&m.damageAfterResistance<expected)) return false;
 return true;
}

function sourceAttack(items,own,attackName) {
 const active=own.active;
 if(!active||!attackSafe(active))return null;
 return items.find(x=>{
   if(x.kind!=='attack'||x.attackName!==attackName||
       !verifiedAttackDamage(x,attackName==='Night Watch'?150:200))return false;
   const s=x.publicMetadata?.attackSource;
   if(attackName==='Miraculous Duo-GX'){
     return has(active.printing,'Mewtwo & Mew-GX') &&
       x.actorPrinting===active.printing &&
       s?.sourceKind==='active-pokemon' && s.sourceSlot==='ACTIVE' &&
       s.sourceCardFullName===active.printing &&
       own.publicTurnRestrictions?.gxUsed===false;
   }
   if(has(active.printing,'Trevenant & Dusknoir-GX')){
     return x.actorPrinting===active.printing&&
       s?.sourceKind==='active-pokemon'&&s.sourceSlot==='ACTIVE'&&
       s.sourceCardFullName===active.printing;
   }
   if(!has(active.printing,'Mewtwo & Mew-GX')||!live(active,'Perfection')||
      !Array.isArray(own.bench))return false;
   return own.bench.some((d,i)=>has(d?.printing,'Trevenant & Dusknoir-GX') &&
     x.actorPrinting===d.printing &&
     s?.sourceKind==='bench-pokemon'&&s.sourceSlot==='BENCH'&&
     s.sourceIndex===i&&s.sourceCardFullName===d.printing&&
     s.attackName==='Night Watch');
 });
}
function validTarget(view){
 const opp=view?.opponentPublic,own=view?.ownPublic,t=opp?.active;
 if(!own||!opp||!t||!Array.isArray(own.bench)||
   !isInt(view.globalTurn)||!isInt(own.prizeCount)||
   !isInt(opp.prizeCount)||!isInt(t.hp)||!isInt(t.damage)||
   !Number.isFinite(t.hp-t.damage)||t.damage>=t.hp||
   opp.prizeCount<=1||own.prizeCount<1||
   !noTool(t))return null;
 // No uncertain target Tool effects, variable HP printing, or previously
 // established damage prevention: these narrow printing gates are hypotheses,
 // not damage certifiers.
 const row=targets.find(x=>has(t.printing,x.name)&&t.hp===x.hp);
 if(!row)return null;
 const rem=t.hp-t.damage;
 if(rem<=row.damage||rem>row.damage+130)return null;
 return {row,rem};
}
function ready(view,items) {
 const check=validTarget(view);
 if(!check||!Array.isArray(items))return null;
 const own=view.ownPublic;
 const donors=own.bench.map((s,i)=>({s,i})).filter(x=>
   has(x.s?.printing,'Dusknoir')&&
   !has(x.s?.printing,'Trevenant & Dusknoir-GX')&&live(x.s,'Cursed Blast'));
 if(!donors.length)return null;
 const attack=sourceAttack(items,own,check.row.attack);
 if(!attack)return null;
 const ability=items.find(x=>x.kind==='use-ability'&&
   x.publicMetadata?.abilityName==='Cursed Blast'&&
   x.publicMetadata?.sourceZone==='bench'&&
   donors.some(d=>d.i===x.publicMetadata.sourceIndex&&
     (!x.actorPrinting||x.actorPrinting===d.s.printing)));
 return ability?{ability,attack,check,donor:donors.find(d=>d.i===ability.publicMetadata.sourceIndex)}:null;
}

/*
 * Structural v3 alternative: a paid Stage2 Shadow Bind takes the 140HP
 * Hooded BUS Vileplume directly. Unlike Cursed Blast it concedes no Prize.
 * The printed Stage2 attacker is not subject to BUS's Basic-only attack ban.
 */
function shadowBindBus(view,items) {
 const active=view?.ownPublic?.active,target=view?.opponentPublic?.active;
 if(!active||!target||!Array.isArray(items)||
   !has(active.printing,'Dusknoir')||has(active.printing,'Trevenant & Dusknoir-GX')||
   !has(target.printing,'Vileplume BUS')||target.hp!==140||
   !isInt(target.damage)||target.damage>=140||!attackSafe(active)||
   !Array.isArray(target.tools)||!target.tools.every(x=>has(x,'Stealthy Hood')))
   return null;
 const attack=items.find(x=>x.kind==='attack'&&x.attackName==='Shadow Bind'&&
   x.actorPrinting===active.printing&&verifiedAttackDamage(x,150)&&
   x.publicMetadata?.attackSource?.sourceKind==='active-pokemon'&&
   x.publicMetadata.attackSource.sourceSlot==='ACTIVE'&&
   x.publicMetadata.attackSource.sourceCardFullName===active.printing);
 return select(attack,'V3_PAID_STAGE2_SHADOW_BIND_KOS_HOODED_BUS_WITHOUT_SELF_KO');
}



function chooseStage2BusEscape(view,items) {
 const own=view?.ownPublic,opp=view?.opponentPublic;
 const target=opp?.active,active=own?.active;
 if(!own||!opp||!active||!target||!Array.isArray(own.bench)||
  !Array.isArray(items)||!has(target.printing,'Vileplume BUS')||
  target.hp!==140||!Array.isArray(target.tools)||
  !target.tools.some(x=>has(x,'Stealthy Hood'))||
  !live(target,'Disgusting Pollen'))return null;
 const pendingStage2=Array.isArray(view.ownHand)&&view.ownHand.some(x=>
  has(x,'Dusknoir')&&!has(x,'Trevenant & Dusknoir-GX'));
 const all=[{s:active,zone:'active',index:0},...own.bench.map((s,index)=>
  ({s,zone:'bench',index}))].filter(({s})=>s);
 const nPsi=x=>Array.isArray(x.s?.energies)?x.s.energies.filter(e=>
   has(e,'Basic Psychic Energy')||has(e,'Telepathic Psychic Energy')).length:0;
 const shadow=all.find(x=>has(x.s.printing,'Dusknoir')&&
  !has(x.s.printing,'Trevenant & Dusknoir-GX')&&x.zone==='bench'&&nPsi(x)>=3);
 if(shadow){
  const retire=items.find(i=>i.kind==='retreat'&&
    i.publicMetadata?.targetSeat==='actor'&&
    i.publicMetadata?.targetZone==='bench'&&
    i.publicMetadata.targetIndex===shadow.index&&
    i.targetPrinting===shadow.s.printing);
  if(retire)return select(retire,'V3_PROMOTE_PAID_STAGE2_SHADOW_BIND_ATTACKER');
 }
 const d=all.filter(x=>has(x.s.printing,'Dusclops')&&
  !has(x.s.printing,'Dusknoir'));
 const base=all.filter(x=>has(x.s.printing,'Duskull'));
 const mature=all.filter(x=>has(x.s.printing,'Dusknoir')&&
   !has(x.s.printing,'Trevenant & Dusknoir-GX'));
 if(!d.length && base.length && Array.isArray(view.ownHand) &&
   view.ownHand.some(x=>has(x,'Dusclops'))) {
   for(const x of base) {
     const evolve=items.find(i=>i.kind==='play-card'&&
      i.publicMetadata?.cardType==='pokemon'&&
      has(i.actorPrinting,'Dusclops')&&
      i.publicMetadata?.targetSeat==='actor'&&
      i.publicMetadata?.targetZone===x.zone&&
      (x.zone==='active'||i.publicMetadata.targetIndex===x.index)&&
      (!i.targetPrinting||i.targetPrinting===x.s.printing));
     if(evolve)return select(evolve,'V3_EVOLVE_ESTABLISHED_DUSKULL_INTO_LOCK_BREAKER');
   }
 }
 if(!d.length&&!base.length&&Array.isArray(view.ownHand)&&
   view.ownHand.some(x=>has(x,'Duskull'))&&
   own.bench.filter(Boolean).length<5) {
   const benchDusk=items.find(i=>i.kind==='play-card'&&
    i.publicMetadata?.cardType==='pokemon'&&has(i.actorPrinting,'Duskull')&&
    (i.publicMetadata?.targetZone===undefined||
    (i.publicMetadata.targetZone==='bench'&&
     i.publicMetadata.targetSeat==='actor')));
   if(benchDusk)return select(benchDusk,'V3_BENCH_DUSKULL_FOR_STAGE2_LOCK_BREAK');
 }
 if(!d.length&&!base.length&&
   own.bench.filter(Boolean).length<5&&
   view.ownTurnResources?.energyPlayedTurn!==view.globalTurn&&
   active.printed?.types?.includes('Psychic')===true) {
   const tpe=items.find(i=>i.kind==='play-card'&&
    i.publicMetadata?.cardType==='energy'&&
    has(i.actorPrinting,'Telepathic Psychic Energy')&&
    i.publicMetadata?.targetSeat==='actor'&&
    i.publicMetadata.targetZone==='active'&&
    (!i.targetPrinting||i.targetPrinting===active.printing));
   if(tpe)return select(tpe,'V3_TPE_RECRUIT_DUSKULL_UNDER_ITEM_AND_BASIC_LOCK');
 }

 if(!d.length&&!base.length&&!mature.length)return null;
 // Strongest currently funded Stage1 is developed first; the actual host
 // action frontier certifies whether today's evolution is legal.
 const ordered=[...mature,...d,...base].sort((a,b)=>nPsi(b)-nPsi(a)||
  (a.zone==='active'?-1:1));
 if(pendingStage2)for(const x of d){
  const evo=items.find(i=>i.kind==='play-card'&&
   i.publicMetadata?.cardType==='pokemon'&&
   has(i.actorPrinting,'Dusknoir')&&
   i.publicMetadata?.targetSeat==='actor'&&
   i.publicMetadata.targetZone===x.zone&&
   (x.zone==='active'||i.publicMetadata.targetIndex===x.index)&&
   (!i.targetPrinting||i.targetPrinting===x.s.printing));
  if(evo)return select(evo,'V3_EVOLVE_DUSCLOPS_TO_HOODED_BUS_SHADOW_BIND_ATTACKER');
 }
 if(view.ownTurnResources?.energyPlayedTurn!==view.globalTurn){
 const energy=items.find(i=>i.kind==='play-card'&&
  i.publicMetadata?.cardType==='energy'&&
  i.publicMetadata?.targetSeat==='actor'&&
  ordered.some(x=>nPsi(x)<3&&
   i.publicMetadata.targetZone===x.zone&&
   (x.zone==='active'||i.publicMetadata.targetIndex===x.index)&&
   (!i.targetPrinting||i.targetPrinting===x.s.printing))&&
  (has(i.actorPrinting,'Basic Psychic Energy')||
    has(i.actorPrinting,'Telepathic Psychic Energy')));
 if(energy)return select(energy,'V3_FUND_STAGE2_SHADOW_BIND_THROUGH_BUS_LOCK');
 }
 // Powerglass attaches one *Basic* Psychic from the public discard at end of
 // turn only if this carrier is Active. This is future-turn acceleration, not
 // an immediately payable Shadow Bind. Jamming Tower disables its effect.
 const activeStage=all.some(x=>x.zone==='active'&&
  (d.includes(x)||mature.includes(x)));
 const hasDiscardFuel=Array.isArray(own.discard)&&own.discard.some(x=>
  has(x,'Basic Psychic Energy'));
 const tower=[...(own.stadium??[]),...(opp.stadium??[])].some(x=>has(x,'Jamming Tower'));
 if(activeStage&&hasDiscardFuel&&!tower&&
  Array.isArray(active.tools)&&active.tools.length===0&&
  nPsi({s:active})>=1&&nPsi({s:active})<3){
  const glass=items.find(i=>i.kind==='play-card'&&
   has(i.actorPrinting,'Powerglass')&&
   i.publicMetadata?.cardType==='trainer'&&
   i.publicMetadata?.targetSeat==='actor'&&
   i.publicMetadata.targetZone==='active'&&
   (!i.targetPrinting||i.targetPrinting===active.printing));
  if(glass)return select(glass,'V3_POWERGLASS_END_TURN_BASIC_PSYCHIC_ACCELERATION');
 }
 return null;
}



function stage2MissingUnderBus(view){
 const own=view?.ownPublic,opp=view?.opponentPublic;
 if(!own||!opp||!has(opp.active?.printing,'Vileplume BUS')||
  !live(opp.active,'Disgusting Pollen')||
  !Array.isArray(own.bench)||!Array.isArray(view.ownHand))return null;
 const played=slots(own),hand=view.ownHand;
 const have=n=>played.some(x=>has(x.printing,n));
 const held=n=>hand.some(x=>has(x,n));
 if(have('Dusclops')&&!have('Dusknoir')&&!held('Dusknoir'))
   return 'Dusknoir';
 if(have('Duskull')&&!have('Dusclops')&&!held('Dusclops'))
   return 'Dusclops';
 if(!have('Duskull')&&!have('Dusclops')&&!held('Duskull')&&
    own.bench.filter(Boolean).length<5) return 'Duskull';
 return null;
}
function chooseStage2StarRoot(view,items) {
 const own=view?.ownPublic;
 const missing=stage2MissingUnderBus(view);
 if(!missing||!own||!Array.isArray(items))return null;
 const hosts=(own.bench??[]).map((s,index)=>({s,index}))
  .filter(x=>has(x.s?.printing,'Galarian Articuno V'));
 const withStone=hosts.find(x=>Array.isArray(x.s.tools)&&
  x.s.tools.some(t=>has(t,'Forest Seal Stone')));
 if(withStone){
  const star=items.find(x=>x.kind==='use-ability'&&
   x.publicMetadata?.abilityName==='Star Alchemy'&&
   x.publicMetadata?.sourceZone==='bench'&&
   x.publicMetadata.sourceIndex===withStone.index);
  if(star)return select(star,'V3_STAR_ALCHEMY_FOR_MISSING_'+missing.toUpperCase());
 }
 if(!Array.isArray(view.ownHand)||
  !view.ownHand.some(x=>has(x,'Forest Seal Stone')))return null;
 const free=hosts.find(x=>Array.isArray(x.s.tools)&&x.s.tools.length===0);
 if(!free)return null;
 const attach=items.find(x=>x.kind==='play-card'&&
  has(x.actorPrinting,'Forest Seal Stone')&&
  x.publicMetadata?.cardType==='trainer'&&
  x.publicMetadata?.targetSeat==='actor'&&
  x.publicMetadata.targetZone==='bench'&&
  x.publicMetadata.targetIndex===free.index&&
  (!x.targetPrinting||x.targetPrinting===free.s.printing));
 return attach?select(attach,'V3_INSTALL_STONE_ON_ARTICUNO_TO_FIND_'+missing.toUpperCase()):null;
}
function chooseStage2StarPrompt(view,prompt){
 const missing=stage2MissingUnderBus(view);
 const m=prompt?.publicMetadata,src=prompt?.source;
 if(!missing||!src||src.classification!=='actor-choice'||
  src.sourceKind!=='card-effect'||src.effectName!=='Star Alchemy'||
  !has(src.sourcePrinting,'Forest Seal Stone')||
  prompt.promptType!=='ChooseCardsPrompt'||!Array.isArray(prompt.choices)||
  m?.selectionType!=='card-combination'||m.sourceZone!=='deck'||
  m.ownerSeat!=='actor'||m.isOwnerVisible!==true||
  m.minimumCount!==1||m.maximumCount!==1)return null;
 const target=prompt.choices.find(x=>x.kind==='card'&&
   has(x.printing,missing)&&
   (missing!=='Dusknoir'||!has(x.printing,'Trevenant & Dusknoir-GX'))&&
   x.publicMetadata?.ownerSeat==='actor'&&
   x.publicMetadata?.sourceZone==='deck'&&
   x.publicMetadata?.isOwnerVisible===true);
 return target?{decision:{kind:'select-choices',tokens:[target.token]},
  reason:'V3_STAR_SEARCH_' +missing.toUpperCase()}:null;
}


function actualOwnedAttack(own,row){
 const src=row?.publicMetadata?.attackSource,active=own?.active;
 if(!src||!active||row.kind!=='attack'||row.attackName!==src.attackName||
  row.publicMetadata?.attackCostPayable!==true)return false;
 if(src.sourceKind==='active-pokemon'){
  return src.sourceSlot==='ACTIVE'&&src.sourceIndex===0&&
   src.sourceCardFullName===active.printing&&row.actorPrinting===active.printing;
 }
 if(src.sourceKind==='bench-pokemon'){
  if(!has(active.printing,'Mewtwo & Mew-GX')||
   !live(active,'Perfection')||src.sourceSlot!=='BENCH'||
   !isInt(src.sourceIndex)||!Array.isArray(own.bench))return false;
  const donor=own.bench[src.sourceIndex];
  return !!donor&&src.sourceCardFullName===donor.printing&&
   row.actorPrinting===donor.printing&&
   (has(donor.printing,'-GX')||has(donor.printing,'-EX'));
 }
 return false;
}
function chooseCertifiedLethal(view,items){
 const own=view?.ownPublic,opp=view?.opponentPublic;
 if(!own||!opp||!own.active||!opp.active||
  !attackSafe(own.active)||!Array.isArray(items)||
  !isInt(opp.active.hp)||!isInt(opp.active.damage)||
  opp.active.hp<=opp.active.damage)return null;
 const remaining=opp.active.hp-opp.active.damage;
 const legal=items.filter(x=>{
  if(!actualOwnedAttack(own,x))return false;
  const m=x.publicMetadata;
  if(!Number.isFinite(m.damageAfterResistance)||
    m.damageAfterResistance<remaining||
    m.damagePrevented===true||m.hasUnmodeledModifier===true||
    (Number.isFinite(m.damageReduced)&&m.damageReduced>0))return false;
  if(m.targetHp!==undefined&&m.targetHp!==opp.active.hp)return false;
  if(m.targetDamage!==undefined&&m.targetDamage!==opp.active.damage)return false;
  const gx=has(x.attackName,'-GX');
  return !gx||own.publicTurnRestrictions?.gxUsed===false;
 });
 legal.sort((a,b)=>{
  const x=has(a.attackName,'-GX')?1:0,y=has(b.attackName,'-GX')?1:0;
  if(x!==y)return x-y;
  return b.publicMetadata.damageAfterResistance-
    a.publicMetadata.damageAfterResistance;
 });
 return select(legal[0],'V3_CERTIFIED_PAID_LETHAL_ATTACK_NO_SELF_KO');
}


function chooseMidgameRefill(view,items){
 if(!view||!Array.isArray(view.ownHand)||!Array.isArray(items)||
  !Number.isSafeInteger(view.globalTurn)||view.globalTurn<3||
  view.ownHand.length>3||
  view.ownTurnResources?.supporterPlayedTurn===view.globalTurn)return null;
 const protectedCard=view.ownHand.some(x=>
  has(x,'Secret Box')||has(x,'Dusknoir')||
  (has(x,'Forest Seal Stone')&&
    view.ownPublic?.publicTurnRestrictions?.vstarUsed===false));
 if(protectedCard)return null;
 const lillie=items.find(x=>x.kind==='play-card'&&
  has(x.actorPrinting,"Lillie's Determination")&&
  x.publicMetadata?.cardType==='trainer');
 return lillie?select(lillie,'V3_REFILL_THIN_HAND_WITH_LILLIE_BEFORE_ATTACK'):null;
}
function choosePaidPressure(view,items){
 const own=view?.ownPublic,opp=view?.opponentPublic;
 if(view?.decisionKind!=='owner-root'||!own||!opp||!own.active||
  !opp.active||!attackSafe(own.active)||!Array.isArray(items)||
  !isInt(opp.active.hp)||!isInt(opp.active.damage)||
  opp.active.hp<=opp.active.damage)return null;
 const rem=opp.active.hp-opp.active.damage;
 if(rem>150){
  const night=sourceAttack(items,own,'Night Watch');
  if(night&&actualOwnedAttack(own,night)&&
    typeof night.publicMetadata.attackSource.sourceCardName==='string')
    return select(night,'V3_PAID_NIGHT_WATCH_DAMAGE_AND_TWO_CARD_HAND_DENIAL');
  const shadow=items.find(x=>x.attackName==='Shadow Bind'&&
   actualOwnedAttack(own,x)&&
   has(own.active.printing,'Dusknoir')&&
   !has(own.active.printing,'Trevenant & Dusknoir-GX')&&
   verifiedAttackDamage(x,150)&&
   typeof x.publicMetadata.attackSource.sourceCardName==='string');
  if(shadow)return select(shadow,'V3_PAID_SHADOW_BIND_TO_SET_UP_TWO_HIT_KO');
 }
 // Full Moon Rondo uses only public Bench counts for its positive base damage.
 // Prefer a paid two-Energy Basic attacker over ending the turn with no attack.
 const benchCount=own.bench.filter(Boolean).length+
   (Array.isArray(opp.bench)?opp.bench.filter(Boolean).length:0);
 if(has(own.active.printing,"Lillie's Clefairy ex")&&benchCount>0){
  const rondo=items.find(x=>x.attackName==='Full Moon Rondo'&&
   actualOwnedAttack(own,x)&&
   typeof x.publicMetadata.attackSource.sourceCardName==='string'&&
   x.publicMetadata?.hasUnmodeledModifier!==true&&
   x.publicMetadata?.damagePrevented!==true&&
   !(Number.isFinite(x.publicMetadata?.damageReduced)&&
     x.publicMetadata.damageReduced>0));
  if(rondo)return select(rondo,'V3_PAID_TWO_ENERGY_FULL_MOON_RONDO_PUBLIC_BENCH_DAMAGE');
 }
 // Joust's before-damage effect strips the opposing Active's Tool. A real
 // Active BUS Disgusting Pollen still forbids a Basic Klefki attack.
 if(has(own.active.printing,'Klefki')&&Array.isArray(opp.active.tools)&&
  opp.active.tools.some(x=>['Stealthy Hood','Forest Seal Stone','Powerglass',
   'Tool Jammer','Float Stone'].some(n=>has(x,n)))&&
  !(has(opp.active.printing,'Vileplume BUS')&&
   live(opp.active,'Disgusting Pollen'))) {
  const joust=items.find(x=>x.attackName==='Joust'&&actualOwnedAttack(own,x)&&
   typeof x.publicMetadata.attackSource.sourceCardName==='string');
  if(joust)return select(joust,'V3_PAID_JOUST_DISCARDS_OPPONENT_ACTIVE_TOOL');
 }
 if(rem>50){
  const willow=items.find(x=>x.attackName==='Will-O-Wisp'&&
   actualOwnedAttack(own,x)&&has(own.active.printing,'Dusclops')&&
   verifiedAttackDamage(x,50)&&
   typeof x.publicMetadata.attackSource.sourceCardName==='string');
  if(willow)return select(willow,'V3_PAID_DUSCLOPS_CHIP_TO_SET_UP_KO');
 }
 return null;
}


/*
 * The native Mewtwo & Mew-GX Perfection ChooseAttackPrompt can offer donor
 * attacks from either an actor-owned Bench GX/EX or actor-owned discard GX/EX.
 * Choosing the parent attack action does not choose the donor attack.
 * Use only the host's actual already-cost-legal offered prompt options;
 * never materialize or infer a discard attack root into actionFrontier.
 */
function choosePerfectionPrompt(view,prompt) {
 const own=view?.ownPublic,active=own?.active,source=prompt?.source,meta=prompt?.publicMetadata;
 if(!own||view?.decisionKind!=='owner-prompt'||!active||
  !has(active.printing,'Mewtwo & Mew-GX')||
  !live(active,'Perfection')||
  !attackSafe(active)||
  !Array.isArray(own.bench)||!Array.isArray(own.discard)||
  prompt?.actingSeat!==view.actorSeat||
  prompt?.promptType!=='ChooseAttackPrompt'||
  !Array.isArray(prompt.choices)||
  meta?.selectionType!=='attack'||
  source?.classification!=='actor-choice'||
  source?.sourceKind!=='card-effect'||
  source?.effectName!=='Perfection'||
  source?.sourcePrinting!==active.printing)return null;
 const eligible=[];
 for(const choice of prompt.choices) {
  if(choice?.kind!=='attack'||!choice.printing||
     choice.publicMetadata?.ownerSeat!=='actor'||
     choice.publicMetadata?.isOwnerVisible!==true||
     !['board','bench','discard','mixed'].includes(choice.publicMetadata?.sourceZone))continue;
  const n=choice.printing;
  const isDonor=(has(n,'-GX')||has(n,'-EX')) &&
    (own.discard.includes(n)||own.bench.some(x=>x?.printing===n));
  if(!isDonor)continue;
  const attack=choice.publicMetadata?.sourceAttack;
  if(!['Night Watch','Poltergeist','Horror House-GX','Pale Moon-GX'].includes(attack))continue;
  if(attack.endsWith('-GX')&&own.publicTurnRestrictions?.gxUsed!==false)continue;
  let priority=attack==='Night Watch'?200:attack==='Poltergeist'?20:
    attack==='Horror House-GX'?10:0;
  const target=view.opponentPublic?.active,remaining=target?.hp-target?.damage;
  if(attack==='Night Watch'&&Number.isFinite(remaining)&&remaining>0&&remaining<=150)
    priority+=300;
  if(attack==='Poltergeist'&&view.opponentPublic?.handCount===0)
    priority=-100;
  if(attack==='Horror House-GX'&&Number.isSafeInteger(view.globalTurn)&&
     view.globalTurn<=4&&view.opponentPublic?.handCount>=4)priority=250;
  eligible.push({choice,priority});
 }
 eligible.sort((a,b)=>b.priority-a.priority||
  String(a.choice.token).localeCompare(String(b.choice.token)));
 const picked=eligible[0]?.choice;
 return picked?{decision:{kind:'select-choice',token:picked.token},
  reason:'V3_SELECT_REAL_OWNER_PERFECTION_PRINTED_DONOR_ATTACK'}:null;
}

function treasureNeed(view){
 const own=view?.ownPublic,hand=view?.ownHand;
 if(!own||!Array.isArray(hand)||!Array.isArray(own.bench))return null;
 const units=slots(own),inPlay=n=>units.some(x=>has(x.printing,n));
 const held=n=>hand.some(x=>has(x,n));
 if(inPlay('Dusclops')&&!inPlay('Dusknoir')&&!held('Dusknoir'))
   return 'Dusknoir';
 if(inPlay('Duskull')&&!inPlay('Dusclops')&&!held('Dusclops'))
   return 'Dusclops';
 if(!inPlay('Duskull')&&!inPlay('Dusclops')&&!held('Duskull')&&
    own.bench.filter(Boolean).length<5) return 'Duskull';
 return null;
}
function treasureDiscardable(view){
 return Array.isArray(view?.ownHand)&&
  Number.isSafeInteger(view.globalTurn)&&view.globalTurn>2&&
  view.ownHand.some(x=>has(x,'Battle VIP Pass'));
}
function chooseTreasureRoot(view,items){
 const target=treasureNeed(view);
 if(!target||!treasureDiscardable(view)||!Array.isArray(items))return null;
 // A no-cost access path to a Basic is strictly better than consuming a
 // protected hand card to fetch the same Duskull.
 if(target==='Duskull'&&items.some(x=>
  x.kind==='play-card'&&has(x.actorPrinting,'Fog Crystal')))return null;
 const item=items.find(x=>x.kind==='play-card'&&
  has(x.actorPrinting,'Mysterious Treasure')&&
  x.publicMetadata?.cardType==='trainer');
 return item?select(item,'V3_TREASURE_PAY_DEAD_VIP_FOR_MISSING_'+target.toUpperCase()):null;
}
function chooseTreasurePrompt(view,prompt){
 const m=prompt?.publicMetadata,src=prompt?.source;
 if(!src||src.classification!=='actor-choice'||
  src.sourceKind!=='card-effect'||!has(src.sourcePrinting,'Mysterious Treasure')||
  prompt.promptType!=='ChooseCardsPrompt'||!Array.isArray(prompt.choices)||
  m?.selectionType!=='card-combination'||m?.ownerSeat!=='actor'||
  m?.isOwnerVisible!==true||m.minimumCount!==1||m.maximumCount!==1)return null;
 const cards=prompt.choices.filter(c=>c.kind==='card'&&
  c.publicMetadata?.ownerSeat==='actor'&&
  c.publicMetadata?.isOwnerVisible===true&&
  c.publicMetadata.sourceZone===m.sourceZone);
 if(m.sourceZone==='hand'){
  if(!treasureDiscardable(view))return null;
  const payment=cards.find(c=>has(c.printing,'Battle VIP Pass'));
  return payment?{decision:{kind:'select-choices',tokens:[payment.token]},
    reason:'V3_TREASURE_DISCARD_POST_TURN1_DEAD_VIP'}:null;
 }
 if(m.sourceZone==='deck'){
  const target=treasureNeed(view);
  const found=cards.find(c=>target&&has(c.printing,target)&&
    (target!=='Dusknoir'||!has(c.printing,'Trevenant & Dusknoir-GX')));
  return found?{decision:{kind:'select-choices',tokens:[found.token]},
    reason:'V3_TREASURE_SEARCH_MISSING_'+target.toUpperCase()}:null;
 }
 return null;
}

function aceSafe(view){
 const hand=view?.ownHand;
 if(!Array.isArray(hand))return false; // unknown hand cannot price its own loss
 if(hand.some(x=>has(x,'Secret Box')))return false;
 if(view?.ownPublic?.publicTurnRestrictions?.vstarUsed===false &&
    hand.some(x=>has(x,'Forest Seal Stone')))return false;
 return true;
}


const COMMON_SETUP_REASONS = new Set([
 'NEWMOON_PREFER_GO_SECOND_FOR_FIRST_HORROR_HOUSE',
 'STARTER_GENGAR_PERFECTION_AND_BACKUP','NO_STARTING_BASIC_ELIGIBLE',
 'MULLIGAN_MAXIMUM_EXTRA_CARDS','BENCH_HELD_GENGAR_DONOR_BEFORE_SEARCH',
 'ATTACH_TPE_FOR_ATTACK_AND_SEARCH','ATTACH_BASIC_PSYCHIC_TO_ATTACK',
 'FIRST_TURN_BATTLE_VIP_BEFORE_ATTACK','FOG_CRYSTAL_FIND_ENERGY_OR_GENGAR',
 'FOG_CRYSTAL_CHOOSE_MISSING_PIECE','VIP_BASIC_BENCH_SEARCH',
 'TPE_BASIC_PSYCHIC_BENCH_SEARCH',
 'EARLY_NATIVE_HORROR_HOUSE_HAND_LOCK',
 'PERFECTION_DIRECT_COPIED_GENGAR_ATTACK',
 'LILLIE_DRAW_TO_FIND_MISSING_PSYCHIC'
]);
function preservedCommonSetup(request,policy){
 const x=policy.decideWithAudit(request),rule=x?.policyAudit?.selectionRuleCode;
 if(!COMMON_SETUP_REASONS.has(rule)||x.decision?.kind==='abstain')return null;
 // The old tool-jammer 60 is not v3: never use its Jammer search/lock line.
 // Even its generic Lillie draw is unsuitable with a critical held Dusknoir.
 if(rule==='LILLIE_DRAW_TO_FIND_MISSING_PSYCHIC'&&
    (request.observation?.ownHand??[]).some(y=>
       has(y,'Dusknoir')||has(y,'Secret Box')||has(y,'Forest Seal Stone')))
    return null;
 return {decision:x.decision,reason:'V3_REUSE_'+rule};
}

function createPolicy({role,seat,policyVersion,config}) {
 if(role!=='candidate'||![0,1].includes(seat)||
   policyVersion!==POLICY_VERSION||!config||typeof config!=='object'||
   Array.isArray(config)||Object.keys(config).length!==0)throw Error('V3_RESEARCH_PROFILE_MISMATCH');
 const baseSetup=oldSetup.createPolicy({role,seat,policyVersion:oldSetup.POLICY_VERSION,config:{}});
 let pending=null;
 function decideOne(request){
   if(request?.seat!==seat||request?.role!==role||
      request.observation?.actorSeat!==seat){pending=null;return null;}
   const v=request.observation;
   if(!isInt(v.globalTurn)){pending=null;return null;}
   if(pending && v.globalTurn!==pending.turn)pending=null;
   if(v.decisionKind==='owner-prompt'){
     const p=request.prompt;
     if(!pending)return choosePerfectionPrompt(v,p)??chooseStage2StarPrompt(v,p)??chooseTreasurePrompt(v,p);
     if(!pending||pending.phase!=='target'||p?.actingSeat!==seat||
       p?.source?.classification!=='actor-choice'||
       p?.source?.sourceKind!=='card-effect'||
       p?.source?.effectName!=='Cursed Blast'||
       !has(p?.source?.sourcePrinting,'Dusknoir')||
       p.promptType!=='ChoosePokemonPrompt'||
       p.publicMetadata?.selectionType!=='pokemon'||
       p.publicMetadata?.minimumCount!==1||
       p.publicMetadata?.maximumCount!==1||!Array.isArray(p.choices)){
         pending=null;return null;
     }
     const opponent=v.opponentPublic?.active;
     if(!opponent||opponent.printing!==pending.target ||
        opponent.damage!==pending.initialDamage){pending=null;return null;}
     const c=p.choices.find(x=>x.kind==='pokemon'&&
       x.publicMetadata?.isOwnerVisible===true&&
       x.publicMetadata?.ownerSeat==='opponent'&&
       x.publicMetadata?.targetZone==='active'&&x.printing===pending.target);
     if(!c){pending=null;return null;}
     pending.phase='settle';
     return {decision:{kind:'select-choices',tokens:[c.token]},
       reason:'V3_TARGET_ACTIVE_FOR_SAME_TURN_FINISH'};
   }
   if(v.decisionKind!=='owner-root'||request.prompt!==null||
      !Array.isArray(request.actionFrontier?.items)){pending=null;return null;}
   const items=request.actionFrontier.items;
   const own=v.ownPublic,opp=v.opponentPublic;
   if(pending){
     const target=opp?.active;
     const valid=target?.printing===pending.target&&
       target?.hp===pending.hp&&
       target?.damage>=pending.initialDamage+130&&
       target?.damage<target?.hp&&
       opp.prizeCount===pending.opponentPrizesBefore-1&&
       own?.prizeCount===pending.ownPrizesBefore&&
       own?.active?.printing===pending.attacker;
     if(!valid){pending=null;return null;}
     const attack=sourceAttack(items,own,pending.attackName);
     if(!attack){pending=null;return null;}
     const rem=target.hp-target.damage;
     if(rem>pending.attackDamage){pending=null;return null;}
     if(pending.phase==='settle'&&aceSafe(v)&&
         own.prizeCount>pending.targetPrizeValue&&
         own.prizeCount>opp.prizeCount&&
         opp.handCount>3&&
         v.ownTurnResources?.supporterPlayedTurn!==v.globalTurn){
       const ace=items.find(x=>x.kind==='play-card'&&has(x.actorPrinting,'Ace Trainer'));
       if(ace){pending.phase='ace';
         return select(ace,'V3_ACE_TRAINER_ONLY_AFTER_CONFIRMED_BLAST');}
     }
     pending=null;
     return select(attack,'V3_FINISH_ATTACK_AFTER_SETTLED_BLAST');
   }
   const p=ready(v,items);
   if(!p)return shadowBindBus(v,items)??chooseStage2BusEscape(v,items)??chooseStage2StarRoot(v,items)??chooseTreasureRoot(v,items)??chooseCertifiedLethal(v,items);
   pending={
     turn:v.globalTurn,phase:'target',target:opp.active.printing,
     hp:opp.active.hp,initialDamage:opp.active.damage,
     opponentPrizesBefore:opp.prizeCount,ownPrizesBefore:own.prizeCount,
     attacker:own.active.printing,attackName:p.check.row.attack,
     attackDamage:p.check.row.damage,
     targetPrizeValue:has(opp.active.printing,'Mega ')?3:
       has(opp.active.printing,'Regidrago VSTAR')?2:2
   };
   return select(p.ability,'V3_BEGIN_PAID_SAME_TURN_DUSKNOIR_FINISH');
 }
 function decideWithAudit(request) {
   const x=decideOne(request)??preservedCommonSetup(request,baseSetup)??
     (request?.observation?.decisionKind==='owner-root'&&request.prompt===null?
      (chooseMidgameRefill(request.observation,request.actionFrontier?.items)??
       choosePaidPressure(request.observation,request.actionFrontier?.items)):null);
   const reason=request?.prompt?.promptType==='ChooseAttackPrompt'? 
     'NO_COPY_ATTACK_CHOICE':request?.observation?.decisionKind==='owner-root'?
     'NO_SUPPORTED_ROOT_ACTION':'UNTRUSTED_PROMPT';
   const decision=x?.decision??{kind:'abstain',reasonCode:reason};
   const source=request?.prompt?.choices??request?.actionFrontier?.items??[];
   const selected=decision.token?[decision.token]:decision.tokens??[];
   return {decision,policyAudit:{
     schema:'agent6-policy-audit-v1',policyVersion:POLICY_VERSION,
     decisionKind:request?.observation?.decisionKind??'unknown',
     decisionType:decision.kind,selectionRuleCode:x?.reason??'V3_ABSTAIN',
     tieBreakCode:'NONE',selectedTokens:selected,
     evaluations:source.map(i=>({token:i.token,
       status:selected.includes(i.token)?'rule-selected':'not-evaluated',
       score:null,reasonCode:selected.includes(i.token)?x.reason:'UNSUPPORTED_IN_V3_SLICE'}))
   }};
 }
 return {decide:r=>decideWithAudit(r).decision,decideWithAudit};
}
module.exports={POLICY_VERSION,DECK_PATH,DECK_SHA,createPolicy,ready,validTarget,sourceAttack,shadowBindBus,aceSafe,verifiedAttackDamage,preservedCommonSetup,COMMON_SETUP_REASONS,chooseStage2BusEscape,treasureNeed,chooseTreasureRoot,chooseTreasurePrompt,stage2MissingUnderBus,chooseStage2StarRoot,chooseStage2StarPrompt,actualOwnedAttack,chooseCertifiedLethal,chooseMidgameRefill,choosePaidPressure,choosePerfectionPrompt};

return module.exports;})();
const {openingDecision}=/* Static opening recovery module, private lexical scope. */
(()=>{const module={exports:{}};
'use strict';
// A22 developmental opening recovery. All choices use owner-visible cards
// and actual offered tokens, never a hidden future draw or a guessed action.
const has=(x,n)=>typeof x==='string'&&x.includes(n);
const basicEnergy=x=>has(x,'Basic Psychic Energy')||x==='Psychic Energy SVE';
const tele=x=>has(x,'Telepathic Psychic Energy')||x==='Telepath [P] Energy M3';
const energy=x=>basicEnergy(x)||tele(x);
const slots=o=>[o?.active,...(Array.isArray(o?.bench)?o.bench:[])].filter(Boolean);
const attacker=p=>has(p,'Gengar & Mimikyu-GX')||has(p,'Mewtwo & Mew-GX')||has(p,'Trevenant & Dusknoir-GX');
const gengar=p=>has(p,'Gengar & Mimikyu-GX');
const mewtwo=p=>has(p,'Mewtwo & Mew-GX');
const basicNames=['Gengar & Mimikyu-GX','Mewtwo & Mew-GX','Trevenant & Dusknoir-GX','Tapu Lele-GX','Galarian Articuno V','Latias ex',"Lillie's Clefairy ex",'Squawkabilly ex','Unown','Duskull','Solrock','Lunatone','Klefki'];
const basic=p=>basicNames.some(n=>has(p,n));
const action=(x,reason)=>x?{decision:{kind:'select-action',token:x.token},reason}:null;
const choices=(xs,reason)=>xs.length?{decision:{kind:'select-choices',tokens:xs.map(x=>x.token)},reason}:null;
const handHas=(v,n)=>v.ownHand.some(x=>has(x,n));
const boardHas=(v,n)=>slots(v.ownPublic).some(s=>has(s.printing,n));
const donor=(v,n)=>v.ownPublic.bench.some(x=>has(x?.printing,n))||(v.ownPublic.discard??[]).some(x=>has(x,n));
const item=(items,n)=>items.find(x=>x.kind==='play-card'&&has(x.actorPrinting,n));
const benchPlay=(items,n)=>items.find(x=>x.kind==='play-card'&&x.publicMetadata?.cardType==='pokemon'&&x.publicMetadata.targetZone==='bench'&&has(x.actorPrinting,n));
const openBench=o=>o.bench.filter(x=>!x).length;
const pEnergy=(v,s)=>Array.isArray(s?.energies)?s.energies.filter(x=>basicEnergy(x)||tele(x)&&![...(v.ownPublic.stadium??[]),...(v.opponentPublic?.stadium??[])].some(n=>has(n,'Temple of Sinnoh'))).length:0;
function native(v){return v?.phase===2&&Number.isSafeInteger(v.globalTurn)&&v.globalTurn>=1&&v.turnSeat===v.actorSeat&&Array.isArray(v.ownHand)&&Array.isArray(v.ownPublic?.bench)&&v.ownPublic.active&&v.ownTurnResources;}
function deckCards(p){const m=p?.publicMetadata;return p?.promptType==='ChooseCardsPrompt'&&p.source?.classification==='actor-choice'&&p.source?.sourceKind==='card-effect'&&m?.selectionType==='card-combination'&&m.sourceZone==='deck'&&m.ownerSeat==='actor'&&m.isOwnerVisible===true&&Array.isArray(p.choices)?p.choices.filter(x=>x.kind==='card'&&x.publicMetadata?.sourceZone==='deck'&&x.publicMetadata.ownerSeat==='actor'&&x.publicMetadata.isOwnerVisible===true):null;}
function findBenchSearch(v,p){
 const cards=deckCards(p),source=p?.source?.sourcePrinting,m=p?.publicMetadata;
 if(!cards||!(has(source,'Battle VIP Pass')||tele(source))||m.maximumCount>2)return null;
 const n=Math.min(openBench(v.ownPublic),m.maximumCount);
 if(n<1||n<m.minimumCount)return null;
 const existing=slots(v.ownPublic).map(x=>x.printing);
 const picked=[],known=(name)=>[...existing,...picked.map(x=>x.printing)].some(x=>has(x,name));
 const active=v.ownPublic.active.printing;
 const score=c=>{
  const x=c.printing;if(!basic(x)||tele(source)&&has(x,'Squawkabilly ex'))return -1000;
  if(known(x))return -40;
  const anyAtk=[...existing,...picked.map(x=>x.printing)].some(attacker);
  if(!attacker(active)&&!known('Latias ex')&&!handHas(v,'Latias ex')&&has(x,'Latias ex'))return 240;
  if(!anyAtk&&gengar(x))return 230;
  if(!anyAtk&&mewtwo(x))return 195;
  if(mewtwo(active)&&!donor(v,'Gengar & Mimikyu-GX')&&gengar(x))return 220;
  if(gengar(x)&&!known('Gengar & Mimikyu-GX'))return 150;
  if(mewtwo(x))return 145;
  if(has(x,'Duskull'))return known('Duskull')?45:130;
  if(has(x,'Lunatone'))return known('Solrock')?155:75;
  if(has(x,'Solrock'))return known('Lunatone')?155:75;
  if(has(x,'Galarian Articuno V'))return handHas(v,'Forest Seal Stone')?140:65;
  if(has(x,'Unown'))return 90;
  if(has(x,"Lillie's Clefairy ex"))return 85;
  if(has(x,'Latias ex'))return 60;
  if(has(x,'Trevenant & Dusknoir-GX'))return mewtwo(active)?140:50;
  if(has(x,'Tapu Lele-GX')||has(x,'Squawkabilly ex'))return 5;
  return has(x,'Klefki')?40:0;
 };
 for(let i=0;i<n;i++){
  const ranked=cards.filter(x=>!picked.some(y=>y.token===x.token)).map(x=>({x,s:score(x)})).filter(y=>y.s>0).sort((a,b)=>b.s-a.s);
  if(!ranked.length)break;picked.push(ranked[0].x);
 }
 if(picked.length>=m.minimumCount&&picked.length>0)return choices(picked,'A22_DIVERSE_BENCH_SEARCH_PIVOT_AND_ATTACKER');
 const empty=p.choices.find(x=>x.kind==='empty-selection');
 return m.minimumCount===0&&empty?{decision:{kind:'select-choice',token:empty.token},reason:'A22_DECLINE_REDUNDANT_BENCH_FILL'}:null;
}
function findFog(v,p){
 const cards=deckCards(p),m=p?.publicMetadata;
 if(!cards||!has(p.source.sourcePrinting,'Fog Crystal')||m.maximumCount!==1)return null;
 const own=v.ownPublic,active=own.active,benchAtk=own.bench.some(x=>attacker(x?.printing));
 const choose=n=>cards.find(x=>n(x.printing));let c=null;
 if(!attacker(active.printing)&&benchAtk&&!boardHas(v,'Latias ex')&&!handHas(v,'Latias ex'))c=choose(x=>has(x,'Latias ex'));
 if(!c&&!attacker(active.printing)&&!benchAtk&&!v.ownHand.some(attacker))c=choose(gengar)??choose(mewtwo);
 if(!c&&v.ownTurnResources.energyPlayedTurn!==v.globalTurn&&!v.ownHand.some(energy))c=choose(basicEnergy);
 if(!c&&mewtwo(active.printing)&&!donor(v,'Gengar & Mimikyu-GX')&&!handHas(v,'Gengar & Mimikyu-GX'))c=choose(gengar);
 if(!c&&openBench(own)>0&&!boardHas(v,'Duskull')&&!handHas(v,'Duskull'))c=choose(x=>has(x,'Duskull'));
 if(!c&&openBench(own)>0)c=choose(x=>has(x,'Unown'));
 if(!c)c=choose(basicEnergy);
 return c?choices([c],'A22_FOG_CRYSTAL_VISIBLE_MISSING_RESOURCE'):null;
}

function chooseOptional(p,selected,reason){
 const min=p.publicMetadata?.minimumCount??0,max=p.publicMetadata?.maximumCount??0;
 if(selected.length>=min&&selected.length>0&&selected.length<=max)return choices(selected,reason);
 if(min===0){const empty=p.choices.find(x=>x.kind==='empty-selection');if(empty)return {decision:{kind:'select-choice',token:empty.token},reason:'A22_DECLINE_OPTIONAL_SEARCH'};}
 return null;
}
function hasPair(v){return boardHas(v,'Solrock')&&boardHas(v,'Lunatone');}
function isTrev(p){return has(p,'Trevenant & Dusknoir-GX');}
function usefulDonor(v,name){return slots(v.ownPublic).some(s=>mewtwo(s.printing))||v.ownHand.some(mewtwo);}
function reserveBasic(v){return !v.ownPublic.discard.some(basicEnergy);}
function compressorTargets(v,cs){
 const result=[],own=v.ownPublic;
 if(usefulDonor(v)&&!donor(v,'Gengar & Mimikyu-GX')&&!handHas(v,'Gengar & Mimikyu-GX')&&!gengar(own.active.printing)){const c=cs.find(x=>gengar(x.printing));if(c)result.push(c);}
 if(usefulDonor(v)&&!donor(v,'Trevenant & Dusknoir-GX')&&!handHas(v,'Trevenant & Dusknoir-GX')&&!isTrev(own.active.printing)){const c=cs.find(x=>isTrev(x.printing));if(c)result.push(c);}
 // Preserve the last Basic Psychic in the deck for Fog Crystal unless a
 // manual attachment is already funded; unknown Prize cards are not assumed.
 const basics=cs.filter(x=>basicEnergy(x.printing));
 if(reserveBasic(v)&& (basics.length>1||v.ownHand.some(energy))&&
   (handHas(v,'Powerglass')||own.active.tools?.some(x=>has(x,'Powerglass'))||handHas(v,'Adventure Bag'))&&basics.length)result.push(basics[0]);
 return result;
}
function usefulCompressor(v){const own=v.ownPublic;return usefulDonor(v)&&(!donor(v,'Trevenant & Dusknoir-GX')&&!handHas(v,'Trevenant & Dusknoir-GX')||!donor(v,'Gengar & Mimikyu-GX')&&!handHas(v,'Gengar & Mimikyu-GX')&&!gengar(own.active.printing))||reserveBasic(v)&&v.ownHand.some(energy)&&(handHas(v,'Powerglass')||handHas(v,'Adventure Bag')||own.active.tools?.some(x=>has(x,'Powerglass')));}
function toolTargets(v,cs){
 const own=v.ownPublic,held=v.ownHand,chosen=[];
 if(attacker(own.active.printing)&&own.active.tools?.length===0&&!held.some(x=>has(x,'Powerglass'))){const c=cs.find(x=>has(x.printing,'Powerglass'));if(c)chosen.push(c);}
 if(!v.ownTurnResources.vstarUsed&&!held.some(x=>has(x,'Forest Seal Stone'))&&boardHas(v,'Galarian Articuno V')){const c=cs.find(x=>has(x.printing,'Forest Seal Stone'));if(c)chosen.push(c);}
 return chosen;
}

const ITEM_NAMES=['Battle VIP Pass','Fog Crystal','Mysterious Treasure','Hisuian Heavy Ball','Rescue Carrier','Battle Compressor','Adventure Bag','Escape Rope','Counter Catcher','Field Blower','Canceling Cologne'];
const SUPPORTER_NAMES=["Lillie's Determination",'Ace Trainer'];
const TOOL_NAMES=['Powerglass','Forest Seal Stone'];
const STADIUM_NAMES=['Sky Field','Path to the Peak'];
const category=p=>[ITEM_NAMES,TOOL_NAMES,SUPPORTER_NAMES,STADIUM_NAMES].findIndex(ns=>ns.some(n=>has(p,n)));
function discardScore(v,p){
 const own=v.ownPublic,held=v.ownHand.filter(x=>x===p).length;
 if(has(p,'Battle VIP Pass')&&v.globalTurn>2)return 100;
 if(gengar(p)&&usefulDonor(v)&&!donor(v,'Gengar & Mimikyu-GX')&&!gengar(own.active.printing))return 95;
 if(isTrev(p)&&usefulDonor(v)&&!donor(v,'Trevenant & Dusknoir-GX')&&!isTrev(own.active.printing))return 95;
 if(basicEnergy(p)&&reserveBasic(v)&&v.ownHand.filter(energy).length>=2&&(handHas(v,'Powerglass')||own.active.tools?.some(x=>has(x,'Powerglass'))||handHas(v,'Secret Box')))return 85;
 if(has(p,'Battle VIP Pass')&&v.globalTurn<=2&&openBench(own)===0)return 80;
 if(has(p,'Forest Seal Stone')&&v.ownTurnResources.vstarUsed)return 90;
 if(has(p,'Powerglass')&&own.active.tools?.some(x=>has(x,'Powerglass'))&&held>1)return 65;
 if(has(p,'Ace Trainer')&&held>1)return 70;
 if(has(p,'Duskull')&&boardHas(v,'Duskull')&&held>1)return 65;
 if(has(p,'Dusclops')&&held>1)return 65;
 if(has(p,'Fog Crystal')&&held>1&&v.ownHand.some(energy))return 60;
 if(has(p,'Path to the Peak')&&held>1)return 60;
 if(has(p,'Hisuian Heavy Ball')&&held>1)return 55;
 if(has(p,'Rescue Carrier')&&held>1)return 55;
 if(has(p,'Battle Compressor')&&held>1)return 55;
 if(has(p,'Mewtwo & Mew-GX')&&boardHas(v,'Mewtwo & Mew-GX')&&held>1)return 55;
 return -1;
}
function safePayments(v,cs,count){
 const ranked=cs.map((x,i)=>({x,i,s:discardScore(v,x.printing)})).filter(y=>y.s>=0).sort((a,b)=>b.s-a.s||a.i-b.i);
 const out=[],used={};
 for(const y of ranked){
   const p=y.x.printing,limit=has(p,'Battle VIP Pass')&&v.globalTurn>2?99:1;
   if((used[p]??0)>=limit)continue;
   out.push(y.x);used[p]=(used[p]??0)+1;
   if(out.length===count)break;
 }
 return out;
}
function searchScore(v,p){
 const own=v.ownPublic,a=own.active,energyNeed=pEnergy(v,a)<(gengar(a.printing)?2:3),c=category(p);
 if(c===0){
  if(has(p,'Battle VIP Pass'))return v.globalTurn<=2&&openBench(own)>0?115:-1;
  if(has(p,'Fog Crystal'))return energyNeed&&!v.ownHand.some(energy)?110:50;
  if(has(p,'Battle Compressor'))return usefulCompressor(v)?120:10;
  if(has(p,'Mysterious Treasure'))return safePayments(v,v.ownHand.map(printing=>({printing})),1).length?80:30;
  if(has(p,'Field Blower'))return v.opponentPublic.stadium?.length||v.opponentPublic.bench.some(x=>x?.tools?.length)?105:50;
  if(has(p,'Hisuian Heavy Ball'))return 65;
  if(has(p,'Adventure Bag'))return a.tools?.length===0?75:20;
  if(has(p,'Rescue Carrier'))return own.discard.some(x=>has(x,'Unown')||has(x,'Duskull'))?70:25;
  if(has(p,'Counter Catcher'))return own.prizeCount>v.opponentPublic.prizeCount?75:40;
  if(has(p,'Canceling Cologne'))return a.abilitySuppressions?.some(x=>x.suppressed===true)?125:35;
  return 20;
 }
 if(c===1){if(has(p,'Powerglass'))return a.tools?.length===0&&energyNeed?100:10;return v.ownTurnResources.vstarUsed?-1:boardHas(v,'Galarian Articuno V')?120:60;}
 if(c===2){if(has(p,'Ace Trainer'))return own.prizeCount>v.opponentPublic.prizeCount?115:30;return 100;}
 if(c===3){if(has(p,'Path to the Peak'))return hasPair(v)||gengar(a.printing)||isTrev(a.printing)?120:20;return openBench(own)===0?115:80;}
 return -1;
}
function trainerSearch(v,p){
 const m=p?.publicMetadata,src=p?.source?.sourcePrinting,cs=p?.choices?.filter(x=>x.kind==='card'&&x.publicMetadata?.ownerSeat==='actor'&&x.publicMetadata?.isOwnerVisible===true);
 if(!cs||p.promptType!=='ChooseCardsPrompt'||m?.selectionType!=='card-combination'||p.source?.classification!=='actor-choice')return null;
 if(has(src,'Secret Box')){
  if(m.sourceZone==='hand'&&m.minimumCount===3&&m.maximumCount===3){const pay=safePayments(v,cs,3);return pay.length===3?choices(pay,'A22_SECRET_BOX_CONTEXTUAL_DISCARD_PAYMENT'):null;}
  if(m.sourceZone==='deck'){
   const picked=[];
   for(let c=0;c<4;c++){
    const ranked=cs.filter(x=>category(x.printing)===c).map(x=>({x,s:searchScore(v,x.printing)})).filter(y=>y.s>=0).sort((a,b)=>b.s-a.s);
    if(ranked.length)picked.push(ranked[0].x);
   }
   return chooseOptional(p,picked.slice(0,m.maximumCount),'A22_SECRET_BOX_FOUR_COMPLEMENTARY_RESOURCES');
  }
 }
 if(has(src,'Mysterious Treasure')){
  if(m.sourceZone==='hand'){const pay=safePayments(v,cs,1);return choices(pay,'A22_TREASURE_CONTEXTUAL_DISCARD_PAYMENT');}
  if(m.sourceZone==='deck'){
   const own=v.ownPublic,a=own.active;
   const targets=[];
   if(mewtwo(a.printing)&&!donor(v,'Gengar & Mimikyu-GX')&&!handHas(v,'Gengar & Mimikyu-GX'))targets.push('Gengar & Mimikyu-GX');
   if(boardHas(v,'Duskull')&&!handHas(v,'Dusclops'))targets.push('Dusclops');
   if(boardHas(v,'Dusclops')&&!handHas(v,'Dusknoir'))targets.push('Dusknoir SFA');
   if(!boardHas(v,'Duskull')&&!boardHas(v,'Dusclops')&&!boardHas(v,'Dusknoir SFA'))targets.push('Duskull');
   if(boardHas(v,'Solrock')&&!boardHas(v,'Lunatone'))targets.push('Lunatone');
   if(boardHas(v,'Lunatone')&&!boardHas(v,'Solrock'))targets.push('Solrock');
   if(!slots(own).some(x=>attacker(x.printing)))targets.unshift('Mewtwo & Mew-GX','Gengar & Mimikyu-GX');
   if(!boardHas(v,'Latias ex')&&!attacker(a.printing))targets.unshift('Latias ex');
   targets.push('Tapu Lele-GX','Unown','Galarian Articuno V');
   for(const name of targets){const c=cs.find(x=>has(x.printing,name));if(c)return choices([c],'A22_TREASURE_MISSING_ENGINE_PIECE');}
   return chooseOptional(p,[],'A22_TREASURE_NO_USEFUL_TARGET');
  }
 }
 if(has(src,'Tapu Lele-GX')&&m.sourceZone==='deck'){
  const cs2=cs.filter(x=>SUPPORTER_NAMES.some(n=>has(x.printing,n))).sort((a,b)=>searchScore(v,b.printing)-searchScore(v,a.printing));
  return chooseOptional(p,cs2.slice(0,1),'A22_WONDER_TAG_CONTEXTUAL_SUPPORTER');
 }
 if(has(src,'Rescue Carrier')&&m.sourceZone==='discard'){
  const ranked=cs.map(x=>({x,s:has(x.printing,'Duskull')&&!boardHas(v,'Duskull')?120:has(x.printing,'Unown')?100:has(x.printing,'Duskull')?30:-1})).filter(y=>y.s>=0).sort((a,b)=>b.s-a.s);
  return chooseOptional(p,ranked.slice(0,m.maximumCount).map(y=>y.x),'A22_RESCUE_REUSABLE_DRAW_AND_DUSKULL');
 }
 return null;
}
function trainerEngine(v,items){
 const own=v.ownPublic,a=own.active,energyNeed=pEnergy(v,a)<(gengar(a.printing)?2:3);
 const hand=v.ownHand.map((printing,i)=>({printing,token:String(i)}));
 const box=item(items,'Secret Box');
 if(box&&safePayments(v,hand,3).length===3&&energyNeed)return action(box,'A22_SECRET_BOX_MULTI_AXIS_SETUP');
 const treasure=item(items,'Mysterious Treasure');
 if(treasure&&safePayments(v,hand,1).length===1&&(boardHas(v,'Duskull')&&!handHas(v,'Dusclops')||mewtwo(a.printing)&&!donor(v,'Gengar & Mimikyu-GX')||!slots(own).some(x=>attacker(x.printing))||boardHas(v,'Lunatone')&&!boardHas(v,'Solrock')||boardHas(v,'Solrock')&&!boardHas(v,'Lunatone')))return action(treasure,'A22_TREASURE_MISSING_ENGINE_PIECE');
 if(openBench(own)>0&&v.ownTurnResources.supporterPlayedTurn!==v.globalTurn&&!v.ownHand.some(p=>SUPPORTER_NAMES.some(n=>has(p,n)))&&(energyNeed||v.ownHand.length<=4)){
  const lele=benchPlay(items,'Tapu Lele-GX');if(lele&&own.deckCount>1)return action(lele,'A22_BENCH_LELE_FOR_DRAW_SUPPORTER');
 }
 if(openBench(own)>0&&own.discard.some(x=>has(x,'Unown')||has(x,'Duskull')&&!boardHas(v,'Duskull'))&&v.ownHand.length<=5){
  const carrier=item(items,'Rescue Carrier');if(carrier)return action(carrier,'A22_RESCUE_ENGINE_RESOURCES');
 }
 return null;
}

function resourcePrompt(v,p){
 const cs=deckCards(p),src=p?.source?.sourcePrinting,m=p?.publicMetadata;
 const trainer=trainerSearch(v,p);if(trainer)return trainer;
 if(cs&&has(src,'Battle Compressor'))return chooseOptional(p,compressorTargets(v,cs).slice(0,m.maximumCount),'A22_COMPRESSOR_DONORS_AND_GLASS_FUEL');
 if(cs&&has(src,'Adventure Bag'))return chooseOptional(p,toolTargets(v,cs).slice(0,m.maximumCount),'A22_BAG_REAL_ATTACKER_TOOLS');
 if(p?.promptType==='ChooseAttackPrompt'&&m?.selectionType==='attack'&&mewtwo(v.ownPublic.active?.printing)&&has(src,'Mewtwo & Mew-GX')&&v.ownPublic.active.abilitySuppressions?.find(x=>x.abilityName==='Perfection')?.suppressed!==true){
  const n=pEnergy(v,v.ownPublic.active),gx=v.ownPublic.publicTurnRestrictions?.gxUsed===false;
  const eligible=p.choices.filter(x=>x.kind==='attack'&&x.publicMetadata?.ownerSeat==='actor'&&x.publicMetadata?.isOwnerVisible===true&&(v.ownPublic.discard.includes(x.printing)||v.ownPublic.bench.some(b=>b?.printing===x.printing)));
  const get=(name)=>eligible.find(x=>x.publicMetadata.sourceAttack===name);
  let c=null;
  if(gx&&n>=1&&v.globalTurn<=2&&v.opponentPublic.handCount>=3)c=get('Horror House-GX');
  if(!c&&n>=3)c=get('Night Watch');
  if(!c&&n>=2&&v.opponentPublic.handCount>0)c=get('Poltergeist');
  if(!c&&gx&&n>=1&&v.globalTurn<=4)c=get('Horror House-GX');
  if(c)return {decision:{kind:'select-choice',token:c.token},reason:'A22_PERFECTION_REAL_DONOR_ATTACK'};
 }
 if(p?.promptType==='AttachEnergyPrompt'&&m?.selectionType==='energy-attachment'&&has(src,'Powerglass')&&m.sourceZone==='discard'&&m.zone==='active'){
  const c=p.choices.find(x=>x.kind==='energy'&&basicEnergy(x.printing)&&x.publicMetadata?.ownerSeat==='actor'&&x.publicMetadata?.sourceZone==='discard'&&x.publicMetadata?.zone==='active');
  if(c)return {decision:{kind:'select-choice',token:c.token},reason:'A22_POWERGLASS_BASIC_PSYCHIC_TO_ACTIVE'};
 }
 if(p?.promptType==='ConfirmPrompt'&&p.source?.classification==='actor-choice'&&(has(src,'Powerglass')||has(src,'Tapu Lele-GX'))){
  const yes=p.choices.find(x=>x.kind==='confirm'&&x.label==='Yes');if(yes)return {decision:{kind:'select-choice',token:yes.token},reason:has(src,'Powerglass')?'A22_CONFIRM_POWERGLASS':'A22_CONFIRM_WONDER_TAG'};
 }
 return null;
}
function engineRecovery(v,p){
 const m=p?.publicMetadata;
 if(!p||p.actingSeat!==v.actorSeat||!Array.isArray(p.choices))return null;
 if(has(p.source?.sourcePrinting,'Powerglass')&&v.ownPublic?.active)return resourcePrompt(v,p);
 if(p.promptType==='ChoosePrizePrompt'&&m?.selectionType==='prize-slots'&&m.ownerSeat==='actor'&&m.isOwnerVisible===false){
  const cs=p.choices.filter(x=>x.kind==='prize'&&x.publicMetadata?.ownerSeat==='actor').slice(0,m.requiredCount);
  if(cs.length===m.requiredCount&&cs.length>0)return choices(cs,'A22_TAKE_OWN_PRIZES_FIXED_ORDER');
 }
 if(p.promptType==='ChoosePokemonPrompt'&&m?.selectionType==='pokemon'&&p.source?.sourceKind==='engine'&&m.minimumCount===1&&m.maximumCount===1&&!v.ownPublic?.active){
  const cs=p.choices.filter(x=>x.kind==='pokemon'&&x.publicMetadata?.ownerSeat==='actor'&&x.publicMetadata?.targetZone==='bench');
  const rank=c=>{const b=v.ownPublic.bench[c.publicMetadata.benchIndex];if(!b)return -1;return 30*pEnergy(v,b)+(attacker(b.printing)?50:0)+(has(b.printing,'Latias ex')?10:0);};
  cs.sort((a,b)=>rank(b)-rank(a));return choices(cs.slice(0,1),'A22_PROMOTE_FUNDED_ATTACKER');
 }
 return null;
}
function engineSetupRoot(v,items){
 const own=v.ownPublic,active=own.active;
 const evolve=items.find(x=>x.kind==='play-card'&&x.publicMetadata?.cardType==='pokemon'&&has(x.actorPrinting,'Dusclops')&&has(x.targetPrinting,'Duskull'));
 if(evolve)return action(evolve,'A22_EVOLVE_CURSED_BLAST_BASE');
 // Prioritize the existing one-of pair, rather than add multiple competing
 // three-Prize attackers to the bench.
 if(openBench(own)>0){
  for(const name of ['Solrock','Lunatone']){
   if(!boardHas(v,name)&&(handHas(v,'Path to the Peak')||boardHas(v,name==='Solrock'?'Lunatone':'Solrock'))){
    const b=benchPlay(items,name);if(b)return action(b,'A22_BUILD_NEW_MOON_PAIR');
   }
  }
  if(mewtwo(active.printing)&&!donor(v,'Trevenant & Dusknoir-GX')&&pEnergy(v,active)>=2){
   const b=benchPlay(items,'Trevenant & Dusknoir-GX');if(b)return action(b,'A22_BENCH_NIGHT_WATCH_DONOR');
  }
 }
 const comp=item(items,'Battle Compressor');
 if(comp&&usefulCompressor(v))return action(comp,'A22_COMPRESSOR_TO_ENABLE_CORE_ATTACK_LINE');
 const bag=item(items,'Adventure Bag');
 if(bag&&attacker(active.printing)&&active.tools?.length===0&&!handHas(v,'Powerglass')&&(reserveBasic(v)===false||handHas(v,'Battle Compressor')))return action(bag,'A22_BAG_FOR_POWERGLASS');
 const glass=items.find(x=>x.kind==='play-card'&&has(x.actorPrinting,'Powerglass')&&x.publicMetadata?.targetZone==='active'&&x.targetPrinting===active.printing);
 if(glass&&attacker(active.printing)&&pEnergy(v,active)<(gengar(active.printing)?2:3)&&!reserveBasic(v))return action(glass,'A22_ATTACH_GLASS_BEFORE_ATTACK');
 const trainer=trainerEngine(v,items);if(trainer)return trainer;
 const path=item(items,'Path to the Peak');
 if(path&&(hasPair(v)||gengar(active.printing)||isTrev(active.printing))&&!own.stadium?.some(x=>has(x,'Path to the Peak'))&&!v.opponentPublic.stadium?.some(x=>has(x,'Path to the Peak')))return action(path,'A22_PATH_WITHOUT_SELF_LOCKING_ATTACKER');
 const ace=item(items,'Ace Trainer');
 if(ace&&own.prizeCount>v.opponentPublic.prizeCount&&v.ownTurnResources.supporterPlayedTurn!==v.globalTurn&&(v.opponentPublic.handCount>3||v.ownHand.length<=4))return action(ace,'A22_ACE_FROM_ACTUAL_PRIZE_DEFICIT');
 return null;
}

function preRoot(v,items){
 const own=v.ownPublic,active=own.active;
 
 if(v.globalTurn<=2&&openBench(own)>0&&item(items,'Battle VIP Pass'))return null;
 const benchAtk=own.bench.some(x=>attacker(x?.printing));
 if(!attacker(active.printing)&&benchAtk){
  const retreat=items.filter(x=>x.kind==='retreat'&&attacker(x.targetPrinting)&&(boardHas(v,'Latias ex')||pEnergy(v,active)>0)).sort((a,b)=>Number(gengar(b.targetPrinting))-Number(gengar(a.targetPrinting)));
  if(retreat.length)return action(retreat[0],'A22_PIVOT_STRANDED_STARTER_TO_ATTACKER');
  const latias=benchPlay(items,'Latias ex');
  if(latias&&!boardHas(v,'Latias ex'))return action(latias,'A22_BENCH_FREE_RETREAT_PIVOT');
 }
 const draw=items.find(x=>x.kind==='use-ability'&&x.publicMetadata?.abilityName==='Farewell Letter'&&x.publicMetadata.sourceZone==='bench'&&x.publicMetadata.sourceSeat==='actor');
 if(draw&&own.deckCount>1&&(v.ownHand.length<=5||openBench(own)<2))return action(draw,'A22_FAREWELL_LETTER_DRAW_AND_FREE_BENCH');
 return engineSetupRoot(v,items);
}
function fallbackRoot(v,items){
 const own=v.ownPublic,active=own.active,early=v.globalTurn<=4;
 const benchAtk=own.bench.some(x=>attacker(x?.printing));
 const activeEnergy=pEnergy(v,active);
 const goal=gengar(active.printing)?2:3;
 const hasEnergy=v.ownHand.some(energy);
 const missingFuel=activeEnergy<goal;
 const attach=items.filter(x=>x.kind==='play-card'&&x.publicMetadata?.cardType==='energy'&&x.publicMetadata.targetSeat==='actor'&&x.publicMetadata.targetZone==='active'&&energy(x.actorPrinting));
 if(attacker(active.printing)&&v.ownTurnResources.energyPlayedTurn!==v.globalTurn&&missingFuel&&attach.length){
  const pick=attach.find(x=>tele(x.actorPrinting)&&openBench(own)>0)??attach.find(x=>basicEnergy(x.actorPrinting))??attach[0];
  return action(pick,'A22_FUND_ACTIVE_ATTACKER_WITH_NATIVE_ENERGY_ALIAS');
 }
 if(openBench(own)>0){
  if(!attacker(active.printing)&&!benchAtk){
   const atk=benchPlay(items,'Gengar & Mimikyu-GX')??benchPlay(items,'Mewtwo & Mew-GX');
   if(atk)return action(atk,'A22_ESTABLISH_ATTACKER_FROM_HAND');
  }
  if(!boardHas(v,'Duskull')){const b=benchPlay(items,'Duskull');if(b)return action(b,'A22_ESTABLISH_DUSKULL_EVOLUTION_BASE');}
  const letter=benchPlay(items,'Unown');
  if(letter&&own.deckCount>1&&v.ownHand.length<=5)return action(letter,'A22_BENCH_UNOWN_FOR_DRAW');
  if(mewtwo(active.printing)&&!donor(v,'Gengar & Mimikyu-GX')){
   const b=benchPlay(items,'Gengar & Mimikyu-GX');if(b)return action(b,'A22_BENCH_GENGAR_COPY_DONOR');
  }
 }
 const glass=items.find(x=>x.kind==='play-card'&&has(x.actorPrinting,'Powerglass')&&x.publicMetadata?.targetZone==='active'&&x.targetPrinting===active.printing);
 if(attacker(active.printing)&&missingFuel&&glass&&own.discard.some(basicEnergy))return action(glass,'A22_POWERGLASS_WITH_DISCARD_FUEL');
 const fog=item(items,'Fog Crystal');
 if(fog&&(!attacker(active.printing)||v.ownTurnResources.energyPlayedTurn!==v.globalTurn&&!v.ownHand.some(energy)||mewtwo(active.printing)&&!donor(v,'Gengar & Mimikyu-GX')))return action(fog,'A22_SEARCH_MISSING_ATTACKER_PIVOT_OR_ENERGY');
 if(v.ownTurnResources.supporterPlayedTurn!==v.globalTurn&&own.deckCount>0&&(v.ownHand.length<=4||missingFuel&&!hasEnergy)){
  const lillie=item(items,"Lillie's Determination");
  if(lillie)return action(lillie,'A22_REFILL_AFTER_AVAILABLE_SETUP');
 }
 const perfection=items.find(x=>x.kind==='use-ability'&&x.publicMetadata?.abilityName==='Perfection'&&x.publicMetadata.sourceZone==='active'&&x.actorPrinting===active.printing);
 if(perfection&&mewtwo(active.printing)&&active.abilitySuppressions?.find(x=>x.abilityName==='Perfection')?.suppressed!==true){
  const n=pEnergy(v,active);
  if((n>=3&&donor(v,'Trevenant & Dusknoir-GX'))||(n>=2&&donor(v,'Gengar & Mimikyu-GX')&&v.opponentPublic.handCount>0)||(early&&n>=1&&own.publicTurnRestrictions?.gxUsed===false&&donor(v,'Gengar & Mimikyu-GX')))return action(perfection,'A22_OFFERED_FUNDED_PERFECTION');
 }
 const direct=items.find(x=>x.kind==='attack'&&x.attackName==='Horror House-GX'&&gengar(active.printing)&&own.publicTurnRestrictions?.gxUsed===false&&early);
 if(direct&&pEnergy(v,active)>=1)return action(direct,'A22_EARLY_DIRECT_HORROR_HOUSE');
 const paid=items.filter(x=>x.kind==='attack'&&x.publicMetadata?.attackCostPayable!==false&&x.publicMetadata?.damagePrevented!==true&&['Night Watch','Poltergeist','Full Moon Rondo','Shadow Bind','Will-O-Wisp','Joust','Hidden Power','Psyray','Scorching Light'].includes(x.attackName));
 if(paid.length)return action(paid.sort((a,b)=>(b.publicMetadata.damageAfterResistance??0)-(a.publicMetadata.damageAfterResistance??0))[0],'A22_NATIVE_PAID_PRESSURE_FALLBACK');
 return action(items.find(x=>x.kind==='pass'),'A22_DEV_PASS_NO_SUPPORTED_PRODUCTIVE_ACTION');
}
function openingDecision(request,stage){
 const v=request?.observation;
 if(stage==='before'&&v?.decisionKind==='owner-prompt'){const recovery=engineRecovery(v,request.prompt);if(recovery)return recovery;}
 if(!native(v))return null;
 if(v.decisionKind==='owner-prompt')return stage==='before'?(resourcePrompt(v,request.prompt)??findBenchSearch(v,request.prompt)??findFog(v,request.prompt)):null;
 if(v.decisionKind!=='owner-root'||request.prompt!==null||!Array.isArray(request.actionFrontier?.items))return null;
 return stage==='before'?preRoot(v,request.actionFrontier.items):fallbackRoot(v,request.actionFrontier.items);
}
module.exports={openingDecision,findBenchSearch,findFog,compressorTargets,resourcePrompt,engineSetupRoot,safePayments,trainerSearch,trainerEngine};

return module.exports;})();
const {createSlice,visiblePrintedDuoDamage,DIRECT_GUST_TARGETS}=/* Static countercatcher sequence module, private lexical scope. */
(()=>{const module={exports:{}};
'use strict';
/**
 * Research-only actor-frontier contingent execution for exact New Moon v3.
 * Root -> Dusknoir Cursed Blast bench target prompt -> selfKO settlement ->
 * newly legal Counter Catcher -> opponent Bench selection prompt ->
 * paid Mewtwo attack: Miraculous Duo-GX for Mega 3-Prize target, or
 * donor-certified Night Watch for a 2-Prize Regidrago VSTAR.
 *
 * Never manufactures actions or guesses hidden zones. Only exact source,
 * actor/turn, Bench index, current hand, Prize count, damage and prompt tokens.
 * State is held solely within one createSlice instance and is reset on turn,
 * seat or any phase mismatch. Not full-game policy, not a native game.
 */
const has=(x,s)=>typeof x==='string'&&(x.includes(s)||
 (x==='Psychic Energy SVE'&&['Basic Psychic Energy','Psychic Energy'].includes(s))||
 (x==='Telepath [P] Energy M3'&&['Telepathic Psychic Energy','Psychic Energy'].includes(s)));
const int=x=>Number.isSafeInteger(x)&&x>=0;
const select=(x,reason)=>({decision:{kind:'select-action',token:x.token},reason});
// Every direct-gust target is anchored to a distinct *published* Aichi
// card printing's exact HP and two-/three-Prize rule, crosschecked against
// resources/cards/en and the 29 authenticated original source 60s. This
// deliberately excludes unknown rule-box identities and single-Prizers.
const DIRECT_GUST_TARGETS=Object.freeze([
 ['Mega Lopunny ex',330,3],['Mega Kangaskhan ex',300,3],
 ['Mega Absol ex',280,3],['Mega Dragonite ex',370,3],
 ['Regidrago VSTAR',280,2],
 ['Dedenne-GX',160,2],['Tapu Lele-GX',170,2],
 ['Squawkabilly ex',160,2],['Crobat V',180,2],
 ['Genesect V',190,2],['Pidgeot ex',280,2],
 ['Articuno-GX',170,2],['Rotom V',190,2],
 ['Iron Thorns ex',230,2]
]);
const TOPS=Object.freeze([
 {name:'Mega Lopunny ex',hp:330,prizes:3,attackName:'Miraculous Duo-GX',attackDamage:200},
 {name:'Mega Kangaskhan ex',hp:300,prizes:3,attackName:'Miraculous Duo-GX',attackDamage:200},
 {name:'Mega Absol ex',hp:280,prizes:3,attackName:'Miraculous Duo-GX',attackDamage:200},
 {name:'Mega Dragonite ex',hp:370,prizes:3,attackName:'Miraculous Duo-GX',attackDamage:200},
 {name:'Regidrago VSTAR',hp:280,prizes:2,attackName:'Night Watch',attackDamage:150},
 // Two-Prize support cards are especially strong tie-2-2 conversion
 // targets: 130 counters leave each exact printed HP>130 alive, and a
 // funded printed Mewtwo GX200 takes our final two after Item gust.
 ...DIRECT_GUST_TARGETS.filter(([name,,prizes])=>
   prizes===2&&name!=='Regidrago VSTAR').map(([name,hp,prizes])=>
   ({name,hp,prizes,attackName:'Miraculous Duo-GX',attackDamage:200}))
]);
// For voluntary Abilities, the *actual offered native USE_ABILITY_ACTION*
// establishes that the engine presently considers the Ability legal.
// An observation-v4 suppressed:null is uncertainty, not a prohibition.
// An explicit suppressed:true still disqualifies the line.
function abilitySource(own,items){
 if(!Array.isArray(own?.bench)||!Array.isArray(items))return null;
 for(const [index,p] of own.bench.entries()){
  if(!p||!has(p.printing,'Dusknoir')||has(p.printing,'Trevenant & Dusknoir-GX')||
     !Array.isArray(p.abilities)||!p.abilities.includes('Cursed Blast')||
     p.abilitySuppressions?.find(x=>x.abilityName==='Cursed Blast')?.suppressed===true)
   continue;
  const a=items.find(x=>x.kind==='use-ability'&&
   x.publicMetadata?.abilityName==='Cursed Blast'&&
   x.publicMetadata?.sourceZone==='bench'&&
   x.publicMetadata?.sourceIndex===index&&
   (!x.actorPrinting||x.actorPrinting===p.printing));
  if(a)return a;
 }
 return null;
}
function nightWatchDonor(own){
 return Array.isArray(own?.bench)&&own.bench.some(s=>
   has(s?.printing,'Trevenant & Dusknoir-GX'))||
   Array.isArray(own?.discard)&&own.discard.some(s=>
   has(s,'Trevenant & Dusknoir-GX'));
}
function psychicCostPhysicallyReady(own,opponent){
 const p=own?.active;
 if(!p||!Array.isArray(p.energies)||!Array.isArray(p.specialConditions)||
    p.specialConditions.some(x=>['ASLEEP','PARALYZED','CONFUSED'].includes(String(x).toUpperCase()))||
    !Array.isArray(own.stadium)||!Array.isArray(opponent?.stadium))return false;
 const basic=p.energies.filter(e=>has(e,'Basic Psychic Energy')).length;
 const telepathic=p.energies.filter(e=>has(e,'Telepathic Psychic Energy')).length;
 // This is a pre-root guard against burning Dusknoir for a *hypothetical*
 // Night Watch. The real Perfection ChooseAttackPrompt still checks payment.
 // Temple of Sinnoh makes TPE Colorless. Unknown special-Energy modifiers
 // must remain an unverified native-game limitation, never promised damage.
 const temple=[...own.stadium,...opponent.stadium].some(e=>
   has(e,'Temple of Sinnoh'));
 return basic+(temple?0:telepathic)>=3;
}
// Perfection follows the same native-action-witness rule: passive Ability
// calculations (such as Fairy Zone) remain strictly false-certified.
function offeredMewtwoAttack(own,items,name='Miraculous Duo-GX',opponent=null){
 if(!has(own?.active?.printing,'Mewtwo & Mew-GX')||
    !Array.isArray(items)||!Array.isArray(own.bench)||
    !['Miraculous Duo-GX','Night Watch'].includes(name))return null;
 const active=own.active;
 if(name==='Night Watch'){
  if(!Array.isArray(active.abilities)||
     !active.abilities.includes('Perfection')||
     active.abilitySuppressions?.find(y=>y.abilityName==='Perfection')?.suppressed===true||
     !nightWatchDonor(own)||!psychicCostPhysicallyReady(own,opponent))
   return null;
  return items.find(x=>x.kind==='use-ability'&&
    x.publicMetadata?.abilityName==='Perfection'&&
    x.publicMetadata.sourceZone==='active'&&
    x.publicMetadata.sourceSeat==='actor'&&
    x.publicMetadata.sourceIndex===0&&
    x.actorPrinting===active.printing)??null;
 }
 if(own.publicTurnRestrictions?.gxUsed!==false)return null;
 return items.find(x=>{
  if(x.kind!=='attack'||x.attackName!==name||
     x.publicMetadata?.attackCostPayable!==true)return false;
  const s=x.publicMetadata.attackSource;
  return x.actorPrinting===active.printing&&
     s?.sourceKind==='active-pokemon'&&s.sourceSlot==='ACTIVE'&&
     s.sourceCardFullName===active.printing;
 })??null;
}
function ownerPerfectionNightWatchPrompt(p,seat,own,targetPrinting){
 if(!p||p.actingSeat!==seat||p.promptType!=='ChooseAttackPrompt'||
    p.source?.classification!=='actor-choice'||
    p.source.sourceKind!=='card-effect'||
    p.source.effectName!=='Perfection'||
    p.source.sourcePrinting!==own.active?.printing||
    p.publicMetadata?.selectionType!=='attack'||
    !Array.isArray(p.choices))return null;
 const donors=[
  ...(Array.isArray(own?.bench)?own.bench.map(s=>s?.printing):[]),
  ...(Array.isArray(own?.discard)?own.discard:[])
 ].filter(s=>has(s,'Trevenant & Dusknoir-GX'));
 if(!donors.length||!targetPrinting)return null;
 return p.choices.find(c=>c.kind==='attack'&&
   c.publicMetadata?.ownerSeat==='actor'&&
   c.publicMetadata.isOwnerVisible===true&&
   ['board','bench','discard','mixed'].includes(c.publicMetadata.sourceZone)&&
   c.publicMetadata.sourceAttack==='Night Watch'&&
   donors.includes(c.printing))??null;
}
function liveFairyZone(own){
 return Array.isArray(own?.bench)&&own.bench.some(p=>
   has(p?.printing,"Lillie's Clefairy ex")&&
   Array.isArray(p.abilities)&&p.abilities.includes('Fairy Zone')&&
   p.abilitySuppressions?.find(s=>s.abilityName==='Fairy Zone')?.suppressed===false);
}
function validRootTarget(target,own){
 if(!target||!int(target.hp)||!int(target.damage)||!Array.isArray(target.tools)||
    target.tools.length>0||target.damage>=target.hp)return null;
 const def=TOPS.find(t=>has(target.printing,t.name)&&target.hp===t.hp);
 if(!def)return null;
 const remaining=target.hp-target.damage;
 // No later gust if Blast alone KOs. Printed Dragonite 370 exceeds
 // 130+Miraculous200 unless already damaged >=40 OR live, actor-visible
 // Lillie's Clefairy Fairy Zone gives the Dragon target Psychic Weakness x2.
 // Do not assume general weakness for other named targets. Later recheck
 // the native post-gust damage regardless of this structural screen.
 const dragonWeak=def.name==='Mega Dragonite ex'&&
   liveFairyZone(own)&&(!Array.isArray(target.printed?.types)||
     target.printed.types.includes('Dragon'));
 const maxAfterBlast=130+def.attackDamage*(dragonWeak?2:1);
 return remaining>130&&remaining<=maxAfterBlast?
   {def,remaining,dragonFairyZoneProjected:dragonWeak}:null;
}
function visiblePrintedDuoDamage(own,opp,target){
 // The pinned action frontier does NOT expose damageAfterResistance, only
 // attackCostPayable and source. This is a narrow *nominal printed* estimate,
 // not an actual Store damage receipt: previously imposed effects can persist.
 if(!has(own?.active?.printing,'Mewtwo & Mew-GX')||
    !Array.isArray(own.active.attacks)||
    !own.active.attacks.some(a=>a?.name==='Miraculous Duo-GX'&&a.damage===200)||
    !Array.isArray(own.stadium)||!Array.isArray(opp?.stadium)||
    own.stadium.length||opp.stadium.length||
    !Array.isArray(own.active.tools)||own.active.tools.length||
    !Array.isArray(target?.tools)||target.tools.length||
    !Array.isArray(target.printed?.resistance)||
    target.printed.resistance.some(r=>r?.type==='Psychic')||
    !DIRECT_GUST_TARGETS.some(([n,h])=>has(target.printing,n)&&target.hp===h))
   return null;
 const dragon=has(target.printing,'Mega Dragonite ex')&&
   Array.isArray(target.printed.types)&&
   target.printed.types.includes('Dragon')&&liveFairyZone(own);
 return 200*(dragon?2:1);
}
function certifiedDamage(attack,target,own,opp){
 const m=attack?.publicMetadata;
 if(!m||m.attackCostPayable!==true||
    m.damagePrevented===true||m.hasUnmodeledModifier===true||
    (typeof m.damageReduced==='number'&&m.damageReduced>0)||
    (m.targetHp!==undefined&&m.targetHp!==target.hp)||
    (m.targetDamage!==undefined&&m.targetDamage!==target.damage))return false;
 const dmg=Number.isFinite(m.damageAfterResistance)?
   m.damageAfterResistance:visiblePrintedDuoDamage(own,opp,target);
 return Number.isFinite(dmg)&&dmg>=target.hp-target.damage;
}
function ownerBenchChoice(p,seat,source,print,index){
 if(!p||p.actingSeat!==seat||p.promptType!=='ChoosePokemonPrompt'||
    p.source?.classification!=='actor-choice'||
    p.source.sourceKind!=='card-effect'||
    p.source.effectName!==source||
    !has(p.source.sourcePrinting,source==='Cursed Blast'?'Dusknoir':source)||
    p.publicMetadata?.selectionType!=='pokemon'||
    p.publicMetadata?.minimumCount!==1||
    p.publicMetadata?.maximumCount!==1||
    !Array.isArray(p.choices))return null;
 return p.choices.find(x=>x.kind==='pokemon'&&
    x.publicMetadata?.isOwnerVisible===true&&
    x.publicMetadata.ownerSeat==='opponent'&&
    x.publicMetadata.targetZone==='bench'&&
    x.publicMetadata.benchIndex===index&&x.printing===print)??null;
}
function createSlice({seat}){
 if(seat!==0&&seat!==1)throw Error('ACTOR_SEAT_REQUIRED');
 let pending=null;
 const reset=()=>{pending=null;};
 function decide(request){
  const v=request?.observation,items=request?.actionFrontier?.items;
  if(request?.seat!==seat||request.role!=='candidate'||
     v?.actorSeat!==seat||!int(v?.globalTurn)){
   reset();return null;
  }
  if(pending&&pending.turn!==v.globalTurn){reset();return null;}
  const own=v.ownPublic,opp=v.opponentPublic;
  if(!own||!opp||!Array.isArray(opp.bench)||!Array.isArray(own.bench)||
     !int(own.prizeCount)||!int(opp.prizeCount)){reset();return null;}
  if(v.decisionKind==='owner-prompt'){
   if(!pending||request.actionFrontier!==null){reset();return null;}
   const p=request.prompt,idx=pending.benchIndex;
   if(pending.phase==='blast-target'){
    // Enemy Bench still holds the same un-removed card, as visible at root.
    const slot=opp.bench[idx];
    if(slot?.printing!==pending.targetPrinting||
       slot.hp!==pending.hp||slot.damage!==pending.startDamage){reset();return null;}
    const choice=ownerBenchChoice(p,seat,'Cursed Blast',pending.targetPrinting,idx);
    if(!choice){reset();return null;}
    pending.phase='post-blast';
    return {decision:{kind:'select-choices',tokens:[choice.token]},
     reason:'A22_COUNTERCATCHER_TARGET_BENCHED_PRIZE_POKEMON'};
   }
   if(pending.phase==='gust-target'){
    const target=opp.bench[idx];
    if(target?.printing!==pending.targetPrinting||
       target.hp!==pending.hp||
       target.damage<pending.startDamage+130){reset();return null;}
    const choice=ownerBenchChoice(p,seat,'Counter Catcher',
      pending.targetPrinting,idx);
    if(!choice){reset();return null;}
    pending.phase='post-gust';
    return {decision:{kind:'select-choices',tokens:[choice.token]},
     reason:'A22_COUNTERCATCHER_GUST_DAMAGED_PRIZE_POKEMON'};
   }
   if(pending.phase==='perfection-attack-prompt'){
    const t=opp.active;
    if(!t||t.printing!==pending.targetPrinting||
       t.hp!==pending.hp||t.damage<pending.startDamage+130||
       t.hp-t.damage>150||!nightWatchDonor(own)||
       !psychicCostPhysicallyReady(own,opp)){reset();return null;}
    const choice=ownerPerfectionNightWatchPrompt(p,seat,own,pending.targetPrinting);
    if(!choice){reset();return null;}
    reset();
    return {decision:{kind:'select-choice',token:choice.token},
      reason:'A22_PERFECTION_SELECT_ACTUAL_PAID_NIGHT_WATCH_TERMINAL'};
   }
   reset();return null;
  }
  if(v.decisionKind!=='owner-root'||request.prompt!==null||
     !Array.isArray(items)){reset();return null;}
  if(pending){
   if(own.prizeCount!==pending.ownPrizes||
      opp.prizeCount!==pending.opponentPrizes-1||
      own.active?.printing!==pending.attackerPrinting){
    reset();return null;
   }
   if(pending.phase==='post-blast'){
    const t=opp.bench[pending.benchIndex];
    if(!t||t.printing!==pending.targetPrinting||
       t.hp!==pending.hp||t.damage<pending.startDamage+130||
       t.damage>=t.hp||!Array.isArray(t.tools)||t.tools.length>0){
      reset();return null;
    }
    // A literal offered native Item token after selfKO is indispensable:
    // never assume Counter Catcher remains playable because it is in hand.
    const cc=items.find(x=>x.kind==='play-card'&&
      has(x.actorPrinting,'Counter Catcher')&&
      x.publicMetadata?.cardType==='trainer'&&
      int(x.publicMetadata.handIndex)&&Array.isArray(v.ownHand)&&
      has(v.ownHand[x.publicMetadata.handIndex],'Counter Catcher'));
    if(!cc){reset();return null;}
    pending.phase='gust-target';
    return select(cc,'A22_PLAY_NEWLY_LEGAL_COUNTERCATCHER_AFTER_SELFKO');
   }
   if(pending.phase==='post-gust'){
    const t=opp.active;
    if(!t||t.printing!==pending.targetPrinting||
       t.hp!==pending.hp||t.damage<pending.startDamage+130||
       !Array.isArray(t.tools)||t.tools.length>0){
      reset();return null;
    }
    const attackName=pending.attackName;
    const a=offeredMewtwoAttack(own,items,attackName,opp);
    if(!a){reset();return null;}
    if(attackName==='Night Watch'){
      // Perfection is an Ability, not a fabricated Bench-sourced Attack
      // action. It raises an owner ChooseAttackPrompt whose eligible choices
      // encode native payment; selection performs the copied attack.
      if(t.hp-t.damage>150){reset();return null;}
      pending.phase='perfection-attack-prompt';
      return select(a,'A22_USE_ACTUAL_PERFECTION_FOR_NIGHT_WATCH');
    }
    if(!certifiedDamage(a,t,own,opp)){reset();return null;}
    reset();
    return select(a,Number.isFinite(a.publicMetadata?.damageAfterResistance)?
      'A22_MIRACULOUS_GX_NATIVE_ANNOTATED_TERMINAL':
      'A22_MIRACULOUS_GX_PRINTED_BASE_CONDITIONAL_TERMINAL');
   }
   reset();return null;
  }
  // Tied Prizes: self-KO *newly unlocks* Counter Catcher.
  // At 3-2: the Item is already legal, but Blast supplies otherwise
  // missing 130 damage to a full-HP three-Prize target, and self-KO
  // leaves opponent at one Prize (not an immediate loss).
  const newlyEnables=own.prizeCount===opp.prizeCount;
  const stillPlayable=own.prizeCount===3&&opp.prizeCount===2;
  if(!(newlyEnables||stillPlayable)||own.prizeCount<=1||
     !Array.isArray(v.ownHand)||
     !v.ownHand.some(x=>has(x,'Counter Catcher')))return null;
  const blast=abilitySource(own,items);
  if(!blast)return null;
  for(let i=0;i<opp.bench.length;i++){
   const t=opp.bench[i],check=validRootTarget(t,own);
   if(!check||check.def.prizes!==own.prizeCount)continue;
   // Miraculous must be directly printed and already payable. Night
   // Watch is available only through an offered Perfection Ability plus a
   // visible Psychic payment and eligible Benched/discarded GX donor; the
   // actual paid attack is *not* a direct native action.
   const paid=offeredMewtwoAttack(own,items,check.def.attackName,opp);
   // An opponent's *current Active* might prevent Basic attack damage.
   // That does not prevent paid use of an attack after Counter Catcher gusts
   // a different target. Do not import a pre-gust damagePrevented flag into
   // the new Active; revalidate actual damage once the target is promoted.
   if(!paid||paid.publicMetadata?.hasUnmodeledModifier===true)continue;
   pending={turn:v.globalTurn,phase:'blast-target',
    benchIndex:i,targetPrinting:t.printing,hp:t.hp,startDamage:t.damage,
    attackName:check.def.attackName,
    ownPrizes:own.prizeCount,opponentPrizes:opp.prizeCount,
    attackerPrinting:own.active.printing};
   return select(blast,newlyEnables?
     'A22_BEGIN_BLAST_TO_ENABLE_COUNTERCATCHER_TERMINAL':
     'A22_BEGIN_BLAST_TO_DAMAGE_FOR_ALREADY_LEGAL_COUNTERCATCHER');
  }
  return null;
 }
 return {decide,reset,peek:()=>pending?{...pending}:null};
}
module.exports={createSlice,validRootTarget,offeredMewtwoAttack,
 abilitySource,ownerBenchChoice,certifiedDamage,
 nightWatchDonor,psychicCostPhysicallyReady,ownerPerfectionNightWatchPrompt,
 visiblePrintedDuoDamage,DIRECT_GUST_TARGETS};

return module.exports;})();
const {createDirectGustSlice}=/* Static direct gust module, private lexical scope. */
(()=>{const module={exports:{}};
'use strict';
/**
 * Research-only direct gust-and-attack FINISHER for unchanged New Moon v3.
 * Unlike Dusknoir self-KO's tied-Prize conversion, here Counter Catcher is
 * ALREADY LEGAL (own Prizes > opponent Prizes), so Dusk is not expended.
 *
 * Native actor-root Item -> owner ChoosePokemonPrompt -> new native root
 * printed Miraculous Duo-GX or UseAbility/Perfection -> ChooseAttackPrompt.
 * No hidden zone reads, guessed tokens or actual native game claims.
 */
const {offeredMewtwoAttack,ownerBenchChoice,ownerPerfectionNightWatchPrompt,visiblePrintedDuoDamage,psychicCostPhysicallyReady,nightWatchDonor,certifiedDamage,DIRECT_GUST_TARGETS}=/* Static countercatcher sequence for direct gust module, private lexical scope. */
(()=>{const module={exports:{}};
'use strict';
/**
 * Research-only actor-frontier contingent execution for exact New Moon v3.
 * Root -> Dusknoir Cursed Blast bench target prompt -> selfKO settlement ->
 * newly legal Counter Catcher -> opponent Bench selection prompt ->
 * paid Mewtwo attack: Miraculous Duo-GX for Mega 3-Prize target, or
 * donor-certified Night Watch for a 2-Prize Regidrago VSTAR.
 *
 * Never manufactures actions or guesses hidden zones. Only exact source,
 * actor/turn, Bench index, current hand, Prize count, damage and prompt tokens.
 * State is held solely within one createSlice instance and is reset on turn,
 * seat or any phase mismatch. Not full-game policy, not a native game.
 */
const has=(x,s)=>typeof x==='string'&&(x.includes(s)||
 (x==='Psychic Energy SVE'&&['Basic Psychic Energy','Psychic Energy'].includes(s))||
 (x==='Telepath [P] Energy M3'&&['Telepathic Psychic Energy','Psychic Energy'].includes(s)));
const int=x=>Number.isSafeInteger(x)&&x>=0;
const select=(x,reason)=>({decision:{kind:'select-action',token:x.token},reason});
// Every direct-gust target is anchored to a distinct *published* Aichi
// card printing's exact HP and two-/three-Prize rule, crosschecked against
// resources/cards/en and the 29 authenticated original source 60s. This
// deliberately excludes unknown rule-box identities and single-Prizers.
const DIRECT_GUST_TARGETS=Object.freeze([
 ['Mega Lopunny ex',330,3],['Mega Kangaskhan ex',300,3],
 ['Mega Absol ex',280,3],['Mega Dragonite ex',370,3],
 ['Regidrago VSTAR',280,2],
 ['Dedenne-GX',160,2],['Tapu Lele-GX',170,2],
 ['Squawkabilly ex',160,2],['Crobat V',180,2],
 ['Genesect V',190,2],['Pidgeot ex',280,2],
 ['Articuno-GX',170,2],['Rotom V',190,2],
 ['Iron Thorns ex',230,2]
]);
const TOPS=Object.freeze([
 {name:'Mega Lopunny ex',hp:330,prizes:3,attackName:'Miraculous Duo-GX',attackDamage:200},
 {name:'Mega Kangaskhan ex',hp:300,prizes:3,attackName:'Miraculous Duo-GX',attackDamage:200},
 {name:'Mega Absol ex',hp:280,prizes:3,attackName:'Miraculous Duo-GX',attackDamage:200},
 {name:'Mega Dragonite ex',hp:370,prizes:3,attackName:'Miraculous Duo-GX',attackDamage:200},
 {name:'Regidrago VSTAR',hp:280,prizes:2,attackName:'Night Watch',attackDamage:150},
 // Two-Prize support cards are especially strong tie-2-2 conversion
 // targets: 130 counters leave each exact printed HP>130 alive, and a
 // funded printed Mewtwo GX200 takes our final two after Item gust.
 ...DIRECT_GUST_TARGETS.filter(([name,,prizes])=>
   prizes===2&&name!=='Regidrago VSTAR').map(([name,hp,prizes])=>
   ({name,hp,prizes,attackName:'Miraculous Duo-GX',attackDamage:200}))
]);
// For voluntary Abilities, the *actual offered native USE_ABILITY_ACTION*
// establishes that the engine presently considers the Ability legal.
// An observation-v4 suppressed:null is uncertainty, not a prohibition.
// An explicit suppressed:true still disqualifies the line.
function abilitySource(own,items){
 if(!Array.isArray(own?.bench)||!Array.isArray(items))return null;
 for(const [index,p] of own.bench.entries()){
  if(!p||!has(p.printing,'Dusknoir')||has(p.printing,'Trevenant & Dusknoir-GX')||
     !Array.isArray(p.abilities)||!p.abilities.includes('Cursed Blast')||
     p.abilitySuppressions?.find(x=>x.abilityName==='Cursed Blast')?.suppressed===true)
   continue;
  const a=items.find(x=>x.kind==='use-ability'&&
   x.publicMetadata?.abilityName==='Cursed Blast'&&
   x.publicMetadata?.sourceZone==='bench'&&
   x.publicMetadata?.sourceIndex===index&&
   (!x.actorPrinting||x.actorPrinting===p.printing));
  if(a)return a;
 }
 return null;
}
function nightWatchDonor(own){
 return Array.isArray(own?.bench)&&own.bench.some(s=>
   has(s?.printing,'Trevenant & Dusknoir-GX'))||
   Array.isArray(own?.discard)&&own.discard.some(s=>
   has(s,'Trevenant & Dusknoir-GX'));
}
function psychicCostPhysicallyReady(own,opponent){
 const p=own?.active;
 if(!p||!Array.isArray(p.energies)||!Array.isArray(p.specialConditions)||
    p.specialConditions.some(x=>['ASLEEP','PARALYZED','CONFUSED'].includes(String(x).toUpperCase()))||
    !Array.isArray(own.stadium)||!Array.isArray(opponent?.stadium))return false;
 const basic=p.energies.filter(e=>has(e,'Basic Psychic Energy')).length;
 const telepathic=p.energies.filter(e=>has(e,'Telepathic Psychic Energy')).length;
 // This is a pre-root guard against burning Dusknoir for a *hypothetical*
 // Night Watch. The real Perfection ChooseAttackPrompt still checks payment.
 // Temple of Sinnoh makes TPE Colorless. Unknown special-Energy modifiers
 // must remain an unverified native-game limitation, never promised damage.
 const temple=[...own.stadium,...opponent.stadium].some(e=>
   has(e,'Temple of Sinnoh'));
 return basic+(temple?0:telepathic)>=3;
}
// Perfection follows the same native-action-witness rule: passive Ability
// calculations (such as Fairy Zone) remain strictly false-certified.
function offeredMewtwoAttack(own,items,name='Miraculous Duo-GX',opponent=null){
 if(!has(own?.active?.printing,'Mewtwo & Mew-GX')||
    !Array.isArray(items)||!Array.isArray(own.bench)||
    !['Miraculous Duo-GX','Night Watch'].includes(name))return null;
 const active=own.active;
 if(name==='Night Watch'){
  if(!Array.isArray(active.abilities)||
     !active.abilities.includes('Perfection')||
     active.abilitySuppressions?.find(y=>y.abilityName==='Perfection')?.suppressed===true||
     !nightWatchDonor(own)||!psychicCostPhysicallyReady(own,opponent))
   return null;
  return items.find(x=>x.kind==='use-ability'&&
    x.publicMetadata?.abilityName==='Perfection'&&
    x.publicMetadata.sourceZone==='active'&&
    x.publicMetadata.sourceSeat==='actor'&&
    x.publicMetadata.sourceIndex===0&&
    x.actorPrinting===active.printing)??null;
 }
 if(own.publicTurnRestrictions?.gxUsed!==false)return null;
 return items.find(x=>{
  if(x.kind!=='attack'||x.attackName!==name||
     x.publicMetadata?.attackCostPayable!==true)return false;
  const s=x.publicMetadata.attackSource;
  return x.actorPrinting===active.printing&&
     s?.sourceKind==='active-pokemon'&&s.sourceSlot==='ACTIVE'&&
     s.sourceCardFullName===active.printing;
 })??null;
}
function ownerPerfectionNightWatchPrompt(p,seat,own,targetPrinting){
 if(!p||p.actingSeat!==seat||p.promptType!=='ChooseAttackPrompt'||
    p.source?.classification!=='actor-choice'||
    p.source.sourceKind!=='card-effect'||
    p.source.effectName!=='Perfection'||
    p.source.sourcePrinting!==own.active?.printing||
    p.publicMetadata?.selectionType!=='attack'||
    !Array.isArray(p.choices))return null;
 const donors=[
  ...(Array.isArray(own?.bench)?own.bench.map(s=>s?.printing):[]),
  ...(Array.isArray(own?.discard)?own.discard:[])
 ].filter(s=>has(s,'Trevenant & Dusknoir-GX'));
 if(!donors.length||!targetPrinting)return null;
 return p.choices.find(c=>c.kind==='attack'&&
   c.publicMetadata?.ownerSeat==='actor'&&
   c.publicMetadata.isOwnerVisible===true&&
   ['board','bench','discard','mixed'].includes(c.publicMetadata.sourceZone)&&
   c.publicMetadata.sourceAttack==='Night Watch'&&
   donors.includes(c.printing))??null;
}
function liveFairyZone(own){
 return Array.isArray(own?.bench)&&own.bench.some(p=>
   has(p?.printing,"Lillie's Clefairy ex")&&
   Array.isArray(p.abilities)&&p.abilities.includes('Fairy Zone')&&
   p.abilitySuppressions?.find(s=>s.abilityName==='Fairy Zone')?.suppressed===false);
}
function validRootTarget(target,own){
 if(!target||!int(target.hp)||!int(target.damage)||!Array.isArray(target.tools)||
    target.tools.length>0||target.damage>=target.hp)return null;
 const def=TOPS.find(t=>has(target.printing,t.name)&&target.hp===t.hp);
 if(!def)return null;
 const remaining=target.hp-target.damage;
 // No later gust if Blast alone KOs. Printed Dragonite 370 exceeds
 // 130+Miraculous200 unless already damaged >=40 OR live, actor-visible
 // Lillie's Clefairy Fairy Zone gives the Dragon target Psychic Weakness x2.
 // Do not assume general weakness for other named targets. Later recheck
 // the native post-gust damage regardless of this structural screen.
 const dragonWeak=def.name==='Mega Dragonite ex'&&
   liveFairyZone(own)&&(!Array.isArray(target.printed?.types)||
     target.printed.types.includes('Dragon'));
 const maxAfterBlast=130+def.attackDamage*(dragonWeak?2:1);
 return remaining>130&&remaining<=maxAfterBlast?
   {def,remaining,dragonFairyZoneProjected:dragonWeak}:null;
}
function visiblePrintedDuoDamage(own,opp,target){
 // The pinned action frontier does NOT expose damageAfterResistance, only
 // attackCostPayable and source. This is a narrow *nominal printed* estimate,
 // not an actual Store damage receipt: previously imposed effects can persist.
 if(!has(own?.active?.printing,'Mewtwo & Mew-GX')||
    !Array.isArray(own.active.attacks)||
    !own.active.attacks.some(a=>a?.name==='Miraculous Duo-GX'&&a.damage===200)||
    !Array.isArray(own.stadium)||!Array.isArray(opp?.stadium)||
    own.stadium.length||opp.stadium.length||
    !Array.isArray(own.active.tools)||own.active.tools.length||
    !Array.isArray(target?.tools)||target.tools.length||
    !Array.isArray(target.printed?.resistance)||
    target.printed.resistance.some(r=>r?.type==='Psychic')||
    !DIRECT_GUST_TARGETS.some(([n,h])=>has(target.printing,n)&&target.hp===h))
   return null;
 const dragon=has(target.printing,'Mega Dragonite ex')&&
   Array.isArray(target.printed.types)&&
   target.printed.types.includes('Dragon')&&liveFairyZone(own);
 return 200*(dragon?2:1);
}
function certifiedDamage(attack,target,own,opp){
 const m=attack?.publicMetadata;
 if(!m||m.attackCostPayable!==true||
    m.damagePrevented===true||m.hasUnmodeledModifier===true||
    (typeof m.damageReduced==='number'&&m.damageReduced>0)||
    (m.targetHp!==undefined&&m.targetHp!==target.hp)||
    (m.targetDamage!==undefined&&m.targetDamage!==target.damage))return false;
 const dmg=Number.isFinite(m.damageAfterResistance)?
   m.damageAfterResistance:visiblePrintedDuoDamage(own,opp,target);
 return Number.isFinite(dmg)&&dmg>=target.hp-target.damage;
}
function ownerBenchChoice(p,seat,source,print,index){
 if(!p||p.actingSeat!==seat||p.promptType!=='ChoosePokemonPrompt'||
    p.source?.classification!=='actor-choice'||
    p.source.sourceKind!=='card-effect'||
    p.source.effectName!==source||
    !has(p.source.sourcePrinting,source==='Cursed Blast'?'Dusknoir':source)||
    p.publicMetadata?.selectionType!=='pokemon'||
    p.publicMetadata?.minimumCount!==1||
    p.publicMetadata?.maximumCount!==1||
    !Array.isArray(p.choices))return null;
 return p.choices.find(x=>x.kind==='pokemon'&&
    x.publicMetadata?.isOwnerVisible===true&&
    x.publicMetadata.ownerSeat==='opponent'&&
    x.publicMetadata.targetZone==='bench'&&
    x.publicMetadata.benchIndex===index&&x.printing===print)??null;
}
function createSlice({seat}){
 if(seat!==0&&seat!==1)throw Error('ACTOR_SEAT_REQUIRED');
 let pending=null;
 const reset=()=>{pending=null;};
 function decide(request){
  const v=request?.observation,items=request?.actionFrontier?.items;
  if(request?.seat!==seat||request.role!=='candidate'||
     v?.actorSeat!==seat||!int(v?.globalTurn)){
   reset();return null;
  }
  if(pending&&pending.turn!==v.globalTurn){reset();return null;}
  const own=v.ownPublic,opp=v.opponentPublic;
  if(!own||!opp||!Array.isArray(opp.bench)||!Array.isArray(own.bench)||
     !int(own.prizeCount)||!int(opp.prizeCount)){reset();return null;}
  if(v.decisionKind==='owner-prompt'){
   if(!pending||request.actionFrontier!==null){reset();return null;}
   const p=request.prompt,idx=pending.benchIndex;
   if(pending.phase==='blast-target'){
    // Enemy Bench still holds the same un-removed card, as visible at root.
    const slot=opp.bench[idx];
    if(slot?.printing!==pending.targetPrinting||
       slot.hp!==pending.hp||slot.damage!==pending.startDamage){reset();return null;}
    const choice=ownerBenchChoice(p,seat,'Cursed Blast',pending.targetPrinting,idx);
    if(!choice){reset();return null;}
    pending.phase='post-blast';
    return {decision:{kind:'select-choices',tokens:[choice.token]},
     reason:'A22_COUNTERCATCHER_TARGET_BENCHED_PRIZE_POKEMON'};
   }
   if(pending.phase==='gust-target'){
    const target=opp.bench[idx];
    if(target?.printing!==pending.targetPrinting||
       target.hp!==pending.hp||
       target.damage<pending.startDamage+130){reset();return null;}
    const choice=ownerBenchChoice(p,seat,'Counter Catcher',
      pending.targetPrinting,idx);
    if(!choice){reset();return null;}
    pending.phase='post-gust';
    return {decision:{kind:'select-choices',tokens:[choice.token]},
     reason:'A22_COUNTERCATCHER_GUST_DAMAGED_PRIZE_POKEMON'};
   }
   if(pending.phase==='perfection-attack-prompt'){
    const t=opp.active;
    if(!t||t.printing!==pending.targetPrinting||
       t.hp!==pending.hp||t.damage<pending.startDamage+130||
       t.hp-t.damage>150||!nightWatchDonor(own)||
       !psychicCostPhysicallyReady(own,opp)){reset();return null;}
    const choice=ownerPerfectionNightWatchPrompt(p,seat,own,pending.targetPrinting);
    if(!choice){reset();return null;}
    reset();
    return {decision:{kind:'select-choice',token:choice.token},
      reason:'A22_PERFECTION_SELECT_ACTUAL_PAID_NIGHT_WATCH_TERMINAL'};
   }
   reset();return null;
  }
  if(v.decisionKind!=='owner-root'||request.prompt!==null||
     !Array.isArray(items)){reset();return null;}
  if(pending){
   if(own.prizeCount!==pending.ownPrizes||
      opp.prizeCount!==pending.opponentPrizes-1||
      own.active?.printing!==pending.attackerPrinting){
    reset();return null;
   }
   if(pending.phase==='post-blast'){
    const t=opp.bench[pending.benchIndex];
    if(!t||t.printing!==pending.targetPrinting||
       t.hp!==pending.hp||t.damage<pending.startDamage+130||
       t.damage>=t.hp||!Array.isArray(t.tools)||t.tools.length>0){
      reset();return null;
    }
    // A literal offered native Item token after selfKO is indispensable:
    // never assume Counter Catcher remains playable because it is in hand.
    const cc=items.find(x=>x.kind==='play-card'&&
      has(x.actorPrinting,'Counter Catcher')&&
      x.publicMetadata?.cardType==='trainer'&&
      int(x.publicMetadata.handIndex)&&Array.isArray(v.ownHand)&&
      has(v.ownHand[x.publicMetadata.handIndex],'Counter Catcher'));
    if(!cc){reset();return null;}
    pending.phase='gust-target';
    return select(cc,'A22_PLAY_NEWLY_LEGAL_COUNTERCATCHER_AFTER_SELFKO');
   }
   if(pending.phase==='post-gust'){
    const t=opp.active;
    if(!t||t.printing!==pending.targetPrinting||
       t.hp!==pending.hp||t.damage<pending.startDamage+130||
       !Array.isArray(t.tools)||t.tools.length>0){
      reset();return null;
    }
    const attackName=pending.attackName;
    const a=offeredMewtwoAttack(own,items,attackName,opp);
    if(!a){reset();return null;}
    if(attackName==='Night Watch'){
      // Perfection is an Ability, not a fabricated Bench-sourced Attack
      // action. It raises an owner ChooseAttackPrompt whose eligible choices
      // encode native payment; selection performs the copied attack.
      if(t.hp-t.damage>150){reset();return null;}
      pending.phase='perfection-attack-prompt';
      return select(a,'A22_USE_ACTUAL_PERFECTION_FOR_NIGHT_WATCH');
    }
    if(!certifiedDamage(a,t,own,opp)){reset();return null;}
    reset();
    return select(a,Number.isFinite(a.publicMetadata?.damageAfterResistance)?
      'A22_MIRACULOUS_GX_NATIVE_ANNOTATED_TERMINAL':
      'A22_MIRACULOUS_GX_PRINTED_BASE_CONDITIONAL_TERMINAL');
   }
   reset();return null;
  }
  // Tied Prizes: self-KO *newly unlocks* Counter Catcher.
  // At 3-2: the Item is already legal, but Blast supplies otherwise
  // missing 130 damage to a full-HP three-Prize target, and self-KO
  // leaves opponent at one Prize (not an immediate loss).
  const newlyEnables=own.prizeCount===opp.prizeCount;
  const stillPlayable=own.prizeCount===3&&opp.prizeCount===2;
  if(!(newlyEnables||stillPlayable)||own.prizeCount<=1||
     !Array.isArray(v.ownHand)||
     !v.ownHand.some(x=>has(x,'Counter Catcher')))return null;
  const blast=abilitySource(own,items);
  if(!blast)return null;
  for(let i=0;i<opp.bench.length;i++){
   const t=opp.bench[i],check=validRootTarget(t,own);
   if(!check||check.def.prizes!==own.prizeCount)continue;
   // Miraculous must be directly printed and already payable. Night
   // Watch is available only through an offered Perfection Ability plus a
   // visible Psychic payment and eligible Benched/discarded GX donor; the
   // actual paid attack is *not* a direct native action.
   const paid=offeredMewtwoAttack(own,items,check.def.attackName,opp);
   // An opponent's *current Active* might prevent Basic attack damage.
   // That does not prevent paid use of an attack after Counter Catcher gusts
   // a different target. Do not import a pre-gust damagePrevented flag into
   // the new Active; revalidate actual damage once the target is promoted.
   if(!paid||paid.publicMetadata?.hasUnmodeledModifier===true)continue;
   pending={turn:v.globalTurn,phase:'blast-target',
    benchIndex:i,targetPrinting:t.printing,hp:t.hp,startDamage:t.damage,
    attackName:check.def.attackName,
    ownPrizes:own.prizeCount,opponentPrizes:opp.prizeCount,
    attackerPrinting:own.active.printing};
   return select(blast,newlyEnables?
     'A22_BEGIN_BLAST_TO_ENABLE_COUNTERCATCHER_TERMINAL':
     'A22_BEGIN_BLAST_TO_DAMAGE_FOR_ALREADY_LEGAL_COUNTERCATCHER');
  }
  return null;
 }
 return {decide,reset,peek:()=>pending?{...pending}:null};
}
module.exports={createSlice,validRootTarget,offeredMewtwoAttack,
 abilitySource,ownerBenchChoice,certifiedDamage,
 nightWatchDonor,psychicCostPhysicallyReady,ownerPerfectionNightWatchPrompt,
 visiblePrintedDuoDamage,DIRECT_GUST_TARGETS};

return module.exports;})();
const int=x=>Number.isSafeInteger(x)&&x>=0;
const has=(x,s)=>typeof x==='string'&&x.includes(s);
const select=(x,reason)=>({decision:{kind:'select-action',token:x.token},reason});
function targetPrizesAndHp(t){
 if(!t||!int(t.hp)||!int(t.damage)||t.damage>=t.hp||
    !Array.isArray(t.tools)||t.tools.length)return null;
 const k=DIRECT_GUST_TARGETS.find(([n,h])=>has(t.printing,n)&&t.hp===h);
 return k?{prize:k[2],remaining:t.hp-t.damage}:null;
}
function choosePotentialFinish(own,opp,items,t){
 const current=targetPrizesAndHp(t);
 if(!current||!int(own?.prizeCount)||own.prizeCount<1||current.prize<own.prizeCount)return null;
 // A terminal paid printed attack is better than Ability-powered copied
 // damage, especially when gusting Iron Thorns ex into Active turns off
 // Mewtwo's Perfection ability. GX conservation has no value after a win.
 const printed=offeredMewtwoAttack(own,items,'Miraculous Duo-GX',opp);
 const amount=visiblePrintedDuoDamage(own,opp,t);
 if(printed&&Number.isFinite(amount)&&amount>=current.remaining)
   return {attackName:'Miraculous Duo-GX',rootAction:printed,
    requiredDamage:current.remaining,projectedDamage:amount};
 if(has(t.printing,'Iron Thorns ex'))return null;
 const night=offeredMewtwoAttack(own,items,'Night Watch',opp);
 if(night&&current.remaining<=150)
   return {attackName:'Night Watch',rootAction:night,requiredDamage:150};
 return null;
}
function itemFromOwnHand(view,items){
 if(!Array.isArray(view?.ownHand)||!Array.isArray(items))return null;
 return items.find(x=>x.kind==='play-card'&&
   has(x.actorPrinting,'Counter Catcher')&&
   x.publicMetadata?.cardType==='trainer'&&
   int(x.publicMetadata.handIndex)&&
   has(view.ownHand[x.publicMetadata.handIndex],'Counter Catcher'))??null;
}
function createDirectGustSlice({seat}){
 if(seat!==0&&seat!==1)throw Error('ACTOR_SEAT_REQUIRED');
 let state=null;
 const peek=()=>state?{...state}:null;
 const reset=()=>{state=null;};
 function decide(req){
  const v=req?.observation,items=req?.actionFrontier?.items;
  if(req?.role!=='candidate'||req.seat!==seat||v?.actorSeat!==seat||
     !int(v?.globalTurn)||!v.ownPublic||!v.opponentPublic){
   reset();return null;
  }
  const own=v.ownPublic,opp=v.opponentPublic;
  if(!int(own.prizeCount)||own.prizeCount<1||own.prizeCount>6||
     !int(opp.prizeCount)||opp.prizeCount<1||opp.prizeCount>6||
     !Array.isArray(own.bench)||!Array.isArray(opp.bench)){
   reset();return null;
  }
  if(state&&state.turn!==v.globalTurn){reset();return null;}
  if(v.decisionKind==='owner-prompt'){
   if(!state||req.actionFrontier!==null||own.prizeCount!==state.ownPrizes||
      opp.prizeCount!==state.opponentPrizes){reset();return null;}
   if(state.phase==='gust-target'){
    const t=opp.bench[state.index];
    if(t?.printing!==state.printing||t.hp!==state.hp||
       t.damage!==state.initialDamage){reset();return null;}
    const item=ownerBenchChoice(req.prompt,seat,'Counter Catcher',
      state.printing,state.index);
    if(!item){reset();return null;}
    state.phase='post-gust';
    return {decision:{kind:'select-choices',tokens:[item.token]},
     reason:'A22_DIRECT_CC_SELECT_PRIZE_CARRIER'};
   }
   if(state.phase==='perfection-attack-prompt'){
    const t=opp.active;
    if(t?.printing!==state.printing||t.hp!==state.hp||
       t.hp-t.damage>150||!psychicCostPhysicallyReady(own,opp)||
       !nightWatchDonor(own)){reset();return null;}
    const a=ownerPerfectionNightWatchPrompt(req.prompt,seat,own,
      state.printing);
    if(!a){reset();return null;}
    reset();
    return {decision:{kind:'select-choice',token:a.token},
     reason:'A22_DIRECT_CC_PERFECTION_SELECT_PAID_NIGHT_WATCH'};
   }
   reset();return null;
  }
  if(v.decisionKind!=='owner-root'||req.prompt!==null||
     !Array.isArray(items)){reset();return null;}
  if(state){
   if(state.phase!=='post-gust'||own.prizeCount!==state.ownPrizes||
      opp.prizeCount!==state.opponentPrizes||
      own.active?.printing!==state.actorPrinting||
      opp.active?.printing!==state.printing||opp.active.hp!==state.hp||
      opp.active.damage<state.initialDamage||!int(opp.active.damage)||
      opp.active.damage>=opp.active.hp||
      !Array.isArray(opp.active.tools)||opp.active.tools.length){
     reset();return null;
   }
   const action=offeredMewtwoAttack(own,items,state.attackName,opp);
   if(!action){reset();return null;}
   if(state.attackName==='Night Watch'){
    if(opp.active.hp-opp.active.damage>150){reset();return null;}
    state.phase='perfection-attack-prompt';
    return select(action,'A22_DIRECT_CC_USE_NATIVE_PERFECTION');
   }
   if(!certifiedDamage(action,opp.active,own,opp)){reset();return null;}
   const reason=Number.isFinite(action.publicMetadata?.damageAfterResistance)?
      'A22_DIRECT_CC_NATIVE_ANNOTATED_GX_TERMINAL':
      'A22_DIRECT_CC_PRINTED_GX_CONDITIONAL_TERMINAL';
   reset();return select(action,reason);
  }
  // Item must actually be PLAYABLE before choosing this branch. Physically
  // inferior Prize counts cannot be inferred from a card in hand.
  if(own.prizeCount<=opp.prizeCount||own.prizeCount>3||
     own.prizeCount<2)return null;
  const item=itemFromOwnHand(v,items);
  if(!item)return null;
  const alternatives=[];
  for(let i=0;i<opp.bench.length;i++){
   const t=opp.bench[i],choice=choosePotentialFinish(own,opp,items,t);
   if(!choice)continue;
   alternatives.push({index:i,target:t,choice});
  }
  if(!alternatives.length)return null;
  // Terminal printed attacks avoid extra copy prompts/Ability lock.
  // Within the same attack family prefer the smallest remaining HP, then
  // a deterministic owner-visible physical Bench index.
  alternatives.sort((a,b)=>
    Number(a.choice.attackName!=='Miraculous Duo-GX')-
    Number(b.choice.attackName!=='Miraculous Duo-GX')||
    (a.target.hp-a.target.damage)-(b.target.hp-b.target.damage)||
    a.index-b.index);
  const picked=alternatives[0];
  state={turn:v.globalTurn,phase:'gust-target',
   index:picked.index,printing:picked.target.printing,hp:picked.target.hp,
   initialDamage:picked.target.damage,
   actorPrinting:own.active.printing,
   ownPrizes:own.prizeCount,opponentPrizes:opp.prizeCount,
   attackName:picked.choice.attackName};
  return select(item,'A22_DIRECT_CC_GUST_NO_DUSK_SELF_KO_TERMINAL');
 }
 return {decide,peek,reset};
}
module.exports={createDirectGustSlice,targetPrizesAndHp,
 choosePotentialFinish,itemFromOwnHand};

return module.exports;})();
const {createAbilityTerminalSlice}=/* Static ability-only terminal module, private lexical scope. */
(()=>{const module={exports:{}};
'use strict';
/**
 * Research-only Cursed Blast *immediate* finish from an actual actor frontier.
 * Opponent Active last in play OR prize-valued Active/Bench KO closes our
 * Prize count. Require Bench Dusk source, surviving own Active, opponent
 * >=2 Prizes (Dusk selfKO must not hand opponent the game), visible no-Tool
 * target, known exact printed prize class when >=2 are necessary.
 * Actual PlaceDamageCountersEffect can still be prevented by effects not
 * represented in actor view: proposals are conditional, not game receipts.
 */
const {abilitySource,DIRECT_GUST_TARGETS}=/* Static countercatcher sequence for ability-only module, private lexical scope. */
(()=>{const module={exports:{}};
'use strict';
/**
 * Research-only actor-frontier contingent execution for exact New Moon v3.
 * Root -> Dusknoir Cursed Blast bench target prompt -> selfKO settlement ->
 * newly legal Counter Catcher -> opponent Bench selection prompt ->
 * paid Mewtwo attack: Miraculous Duo-GX for Mega 3-Prize target, or
 * donor-certified Night Watch for a 2-Prize Regidrago VSTAR.
 *
 * Never manufactures actions or guesses hidden zones. Only exact source,
 * actor/turn, Bench index, current hand, Prize count, damage and prompt tokens.
 * State is held solely within one createSlice instance and is reset on turn,
 * seat or any phase mismatch. Not full-game policy, not a native game.
 */
const has=(x,s)=>typeof x==='string'&&(x.includes(s)||
 (x==='Psychic Energy SVE'&&['Basic Psychic Energy','Psychic Energy'].includes(s))||
 (x==='Telepath [P] Energy M3'&&['Telepathic Psychic Energy','Psychic Energy'].includes(s)));
const int=x=>Number.isSafeInteger(x)&&x>=0;
const select=(x,reason)=>({decision:{kind:'select-action',token:x.token},reason});
// Every direct-gust target is anchored to a distinct *published* Aichi
// card printing's exact HP and two-/three-Prize rule, crosschecked against
// resources/cards/en and the 29 authenticated original source 60s. This
// deliberately excludes unknown rule-box identities and single-Prizers.
const DIRECT_GUST_TARGETS=Object.freeze([
 ['Mega Lopunny ex',330,3],['Mega Kangaskhan ex',300,3],
 ['Mega Absol ex',280,3],['Mega Dragonite ex',370,3],
 ['Regidrago VSTAR',280,2],
 ['Dedenne-GX',160,2],['Tapu Lele-GX',170,2],
 ['Squawkabilly ex',160,2],['Crobat V',180,2],
 ['Genesect V',190,2],['Pidgeot ex',280,2],
 ['Articuno-GX',170,2],['Rotom V',190,2],
 ['Iron Thorns ex',230,2]
]);
const TOPS=Object.freeze([
 {name:'Mega Lopunny ex',hp:330,prizes:3,attackName:'Miraculous Duo-GX',attackDamage:200},
 {name:'Mega Kangaskhan ex',hp:300,prizes:3,attackName:'Miraculous Duo-GX',attackDamage:200},
 {name:'Mega Absol ex',hp:280,prizes:3,attackName:'Miraculous Duo-GX',attackDamage:200},
 {name:'Mega Dragonite ex',hp:370,prizes:3,attackName:'Miraculous Duo-GX',attackDamage:200},
 {name:'Regidrago VSTAR',hp:280,prizes:2,attackName:'Night Watch',attackDamage:150},
 // Two-Prize support cards are especially strong tie-2-2 conversion
 // targets: 130 counters leave each exact printed HP>130 alive, and a
 // funded printed Mewtwo GX200 takes our final two after Item gust.
 ...DIRECT_GUST_TARGETS.filter(([name,,prizes])=>
   prizes===2&&name!=='Regidrago VSTAR').map(([name,hp,prizes])=>
   ({name,hp,prizes,attackName:'Miraculous Duo-GX',attackDamage:200}))
]);
// For voluntary Abilities, the *actual offered native USE_ABILITY_ACTION*
// establishes that the engine presently considers the Ability legal.
// An observation-v4 suppressed:null is uncertainty, not a prohibition.
// An explicit suppressed:true still disqualifies the line.
function abilitySource(own,items){
 if(!Array.isArray(own?.bench)||!Array.isArray(items))return null;
 for(const [index,p] of own.bench.entries()){
  if(!p||!has(p.printing,'Dusknoir')||has(p.printing,'Trevenant & Dusknoir-GX')||
     !Array.isArray(p.abilities)||!p.abilities.includes('Cursed Blast')||
     p.abilitySuppressions?.find(x=>x.abilityName==='Cursed Blast')?.suppressed===true)
   continue;
  const a=items.find(x=>x.kind==='use-ability'&&
   x.publicMetadata?.abilityName==='Cursed Blast'&&
   x.publicMetadata?.sourceZone==='bench'&&
   x.publicMetadata?.sourceIndex===index&&
   (!x.actorPrinting||x.actorPrinting===p.printing));
  if(a)return a;
 }
 return null;
}
function nightWatchDonor(own){
 return Array.isArray(own?.bench)&&own.bench.some(s=>
   has(s?.printing,'Trevenant & Dusknoir-GX'))||
   Array.isArray(own?.discard)&&own.discard.some(s=>
   has(s,'Trevenant & Dusknoir-GX'));
}
function psychicCostPhysicallyReady(own,opponent){
 const p=own?.active;
 if(!p||!Array.isArray(p.energies)||!Array.isArray(p.specialConditions)||
    p.specialConditions.some(x=>['ASLEEP','PARALYZED','CONFUSED'].includes(String(x).toUpperCase()))||
    !Array.isArray(own.stadium)||!Array.isArray(opponent?.stadium))return false;
 const basic=p.energies.filter(e=>has(e,'Basic Psychic Energy')).length;
 const telepathic=p.energies.filter(e=>has(e,'Telepathic Psychic Energy')).length;
 // This is a pre-root guard against burning Dusknoir for a *hypothetical*
 // Night Watch. The real Perfection ChooseAttackPrompt still checks payment.
 // Temple of Sinnoh makes TPE Colorless. Unknown special-Energy modifiers
 // must remain an unverified native-game limitation, never promised damage.
 const temple=[...own.stadium,...opponent.stadium].some(e=>
   has(e,'Temple of Sinnoh'));
 return basic+(temple?0:telepathic)>=3;
}
// Perfection follows the same native-action-witness rule: passive Ability
// calculations (such as Fairy Zone) remain strictly false-certified.
function offeredMewtwoAttack(own,items,name='Miraculous Duo-GX',opponent=null){
 if(!has(own?.active?.printing,'Mewtwo & Mew-GX')||
    !Array.isArray(items)||!Array.isArray(own.bench)||
    !['Miraculous Duo-GX','Night Watch'].includes(name))return null;
 const active=own.active;
 if(name==='Night Watch'){
  if(!Array.isArray(active.abilities)||
     !active.abilities.includes('Perfection')||
     active.abilitySuppressions?.find(y=>y.abilityName==='Perfection')?.suppressed===true||
     !nightWatchDonor(own)||!psychicCostPhysicallyReady(own,opponent))
   return null;
  return items.find(x=>x.kind==='use-ability'&&
    x.publicMetadata?.abilityName==='Perfection'&&
    x.publicMetadata.sourceZone==='active'&&
    x.publicMetadata.sourceSeat==='actor'&&
    x.publicMetadata.sourceIndex===0&&
    x.actorPrinting===active.printing)??null;
 }
 if(own.publicTurnRestrictions?.gxUsed!==false)return null;
 return items.find(x=>{
  if(x.kind!=='attack'||x.attackName!==name||
     x.publicMetadata?.attackCostPayable!==true)return false;
  const s=x.publicMetadata.attackSource;
  return x.actorPrinting===active.printing&&
     s?.sourceKind==='active-pokemon'&&s.sourceSlot==='ACTIVE'&&
     s.sourceCardFullName===active.printing;
 })??null;
}
function ownerPerfectionNightWatchPrompt(p,seat,own,targetPrinting){
 if(!p||p.actingSeat!==seat||p.promptType!=='ChooseAttackPrompt'||
    p.source?.classification!=='actor-choice'||
    p.source.sourceKind!=='card-effect'||
    p.source.effectName!=='Perfection'||
    p.source.sourcePrinting!==own.active?.printing||
    p.publicMetadata?.selectionType!=='attack'||
    !Array.isArray(p.choices))return null;
 const donors=[
  ...(Array.isArray(own?.bench)?own.bench.map(s=>s?.printing):[]),
  ...(Array.isArray(own?.discard)?own.discard:[])
 ].filter(s=>has(s,'Trevenant & Dusknoir-GX'));
 if(!donors.length||!targetPrinting)return null;
 return p.choices.find(c=>c.kind==='attack'&&
   c.publicMetadata?.ownerSeat==='actor'&&
   c.publicMetadata.isOwnerVisible===true&&
   ['board','bench','discard','mixed'].includes(c.publicMetadata.sourceZone)&&
   c.publicMetadata.sourceAttack==='Night Watch'&&
   donors.includes(c.printing))??null;
}
function liveFairyZone(own){
 return Array.isArray(own?.bench)&&own.bench.some(p=>
   has(p?.printing,"Lillie's Clefairy ex")&&
   Array.isArray(p.abilities)&&p.abilities.includes('Fairy Zone')&&
   p.abilitySuppressions?.find(s=>s.abilityName==='Fairy Zone')?.suppressed===false);
}
function validRootTarget(target,own){
 if(!target||!int(target.hp)||!int(target.damage)||!Array.isArray(target.tools)||
    target.tools.length>0||target.damage>=target.hp)return null;
 const def=TOPS.find(t=>has(target.printing,t.name)&&target.hp===t.hp);
 if(!def)return null;
 const remaining=target.hp-target.damage;
 // No later gust if Blast alone KOs. Printed Dragonite 370 exceeds
 // 130+Miraculous200 unless already damaged >=40 OR live, actor-visible
 // Lillie's Clefairy Fairy Zone gives the Dragon target Psychic Weakness x2.
 // Do not assume general weakness for other named targets. Later recheck
 // the native post-gust damage regardless of this structural screen.
 const dragonWeak=def.name==='Mega Dragonite ex'&&
   liveFairyZone(own)&&(!Array.isArray(target.printed?.types)||
     target.printed.types.includes('Dragon'));
 const maxAfterBlast=130+def.attackDamage*(dragonWeak?2:1);
 return remaining>130&&remaining<=maxAfterBlast?
   {def,remaining,dragonFairyZoneProjected:dragonWeak}:null;
}
function visiblePrintedDuoDamage(own,opp,target){
 // The pinned action frontier does NOT expose damageAfterResistance, only
 // attackCostPayable and source. This is a narrow *nominal printed* estimate,
 // not an actual Store damage receipt: previously imposed effects can persist.
 if(!has(own?.active?.printing,'Mewtwo & Mew-GX')||
    !Array.isArray(own.active.attacks)||
    !own.active.attacks.some(a=>a?.name==='Miraculous Duo-GX'&&a.damage===200)||
    !Array.isArray(own.stadium)||!Array.isArray(opp?.stadium)||
    own.stadium.length||opp.stadium.length||
    !Array.isArray(own.active.tools)||own.active.tools.length||
    !Array.isArray(target?.tools)||target.tools.length||
    !Array.isArray(target.printed?.resistance)||
    target.printed.resistance.some(r=>r?.type==='Psychic')||
    !DIRECT_GUST_TARGETS.some(([n,h])=>has(target.printing,n)&&target.hp===h))
   return null;
 const dragon=has(target.printing,'Mega Dragonite ex')&&
   Array.isArray(target.printed.types)&&
   target.printed.types.includes('Dragon')&&liveFairyZone(own);
 return 200*(dragon?2:1);
}
function certifiedDamage(attack,target,own,opp){
 const m=attack?.publicMetadata;
 if(!m||m.attackCostPayable!==true||
    m.damagePrevented===true||m.hasUnmodeledModifier===true||
    (typeof m.damageReduced==='number'&&m.damageReduced>0)||
    (m.targetHp!==undefined&&m.targetHp!==target.hp)||
    (m.targetDamage!==undefined&&m.targetDamage!==target.damage))return false;
 const dmg=Number.isFinite(m.damageAfterResistance)?
   m.damageAfterResistance:visiblePrintedDuoDamage(own,opp,target);
 return Number.isFinite(dmg)&&dmg>=target.hp-target.damage;
}
function ownerBenchChoice(p,seat,source,print,index){
 if(!p||p.actingSeat!==seat||p.promptType!=='ChoosePokemonPrompt'||
    p.source?.classification!=='actor-choice'||
    p.source.sourceKind!=='card-effect'||
    p.source.effectName!==source||
    !has(p.source.sourcePrinting,source==='Cursed Blast'?'Dusknoir':source)||
    p.publicMetadata?.selectionType!=='pokemon'||
    p.publicMetadata?.minimumCount!==1||
    p.publicMetadata?.maximumCount!==1||
    !Array.isArray(p.choices))return null;
 return p.choices.find(x=>x.kind==='pokemon'&&
    x.publicMetadata?.isOwnerVisible===true&&
    x.publicMetadata.ownerSeat==='opponent'&&
    x.publicMetadata.targetZone==='bench'&&
    x.publicMetadata.benchIndex===index&&x.printing===print)??null;
}
function createSlice({seat}){
 if(seat!==0&&seat!==1)throw Error('ACTOR_SEAT_REQUIRED');
 let pending=null;
 const reset=()=>{pending=null;};
 function decide(request){
  const v=request?.observation,items=request?.actionFrontier?.items;
  if(request?.seat!==seat||request.role!=='candidate'||
     v?.actorSeat!==seat||!int(v?.globalTurn)){
   reset();return null;
  }
  if(pending&&pending.turn!==v.globalTurn){reset();return null;}
  const own=v.ownPublic,opp=v.opponentPublic;
  if(!own||!opp||!Array.isArray(opp.bench)||!Array.isArray(own.bench)||
     !int(own.prizeCount)||!int(opp.prizeCount)){reset();return null;}
  if(v.decisionKind==='owner-prompt'){
   if(!pending||request.actionFrontier!==null){reset();return null;}
   const p=request.prompt,idx=pending.benchIndex;
   if(pending.phase==='blast-target'){
    // Enemy Bench still holds the same un-removed card, as visible at root.
    const slot=opp.bench[idx];
    if(slot?.printing!==pending.targetPrinting||
       slot.hp!==pending.hp||slot.damage!==pending.startDamage){reset();return null;}
    const choice=ownerBenchChoice(p,seat,'Cursed Blast',pending.targetPrinting,idx);
    if(!choice){reset();return null;}
    pending.phase='post-blast';
    return {decision:{kind:'select-choices',tokens:[choice.token]},
     reason:'A22_COUNTERCATCHER_TARGET_BENCHED_PRIZE_POKEMON'};
   }
   if(pending.phase==='gust-target'){
    const target=opp.bench[idx];
    if(target?.printing!==pending.targetPrinting||
       target.hp!==pending.hp||
       target.damage<pending.startDamage+130){reset();return null;}
    const choice=ownerBenchChoice(p,seat,'Counter Catcher',
      pending.targetPrinting,idx);
    if(!choice){reset();return null;}
    pending.phase='post-gust';
    return {decision:{kind:'select-choices',tokens:[choice.token]},
     reason:'A22_COUNTERCATCHER_GUST_DAMAGED_PRIZE_POKEMON'};
   }
   if(pending.phase==='perfection-attack-prompt'){
    const t=opp.active;
    if(!t||t.printing!==pending.targetPrinting||
       t.hp!==pending.hp||t.damage<pending.startDamage+130||
       t.hp-t.damage>150||!nightWatchDonor(own)||
       !psychicCostPhysicallyReady(own,opp)){reset();return null;}
    const choice=ownerPerfectionNightWatchPrompt(p,seat,own,pending.targetPrinting);
    if(!choice){reset();return null;}
    reset();
    return {decision:{kind:'select-choice',token:choice.token},
      reason:'A22_PERFECTION_SELECT_ACTUAL_PAID_NIGHT_WATCH_TERMINAL'};
   }
   reset();return null;
  }
  if(v.decisionKind!=='owner-root'||request.prompt!==null||
     !Array.isArray(items)){reset();return null;}
  if(pending){
   if(own.prizeCount!==pending.ownPrizes||
      opp.prizeCount!==pending.opponentPrizes-1||
      own.active?.printing!==pending.attackerPrinting){
    reset();return null;
   }
   if(pending.phase==='post-blast'){
    const t=opp.bench[pending.benchIndex];
    if(!t||t.printing!==pending.targetPrinting||
       t.hp!==pending.hp||t.damage<pending.startDamage+130||
       t.damage>=t.hp||!Array.isArray(t.tools)||t.tools.length>0){
      reset();return null;
    }
    // A literal offered native Item token after selfKO is indispensable:
    // never assume Counter Catcher remains playable because it is in hand.
    const cc=items.find(x=>x.kind==='play-card'&&
      has(x.actorPrinting,'Counter Catcher')&&
      x.publicMetadata?.cardType==='trainer'&&
      int(x.publicMetadata.handIndex)&&Array.isArray(v.ownHand)&&
      has(v.ownHand[x.publicMetadata.handIndex],'Counter Catcher'));
    if(!cc){reset();return null;}
    pending.phase='gust-target';
    return select(cc,'A22_PLAY_NEWLY_LEGAL_COUNTERCATCHER_AFTER_SELFKO');
   }
   if(pending.phase==='post-gust'){
    const t=opp.active;
    if(!t||t.printing!==pending.targetPrinting||
       t.hp!==pending.hp||t.damage<pending.startDamage+130||
       !Array.isArray(t.tools)||t.tools.length>0){
      reset();return null;
    }
    const attackName=pending.attackName;
    const a=offeredMewtwoAttack(own,items,attackName,opp);
    if(!a){reset();return null;}
    if(attackName==='Night Watch'){
      // Perfection is an Ability, not a fabricated Bench-sourced Attack
      // action. It raises an owner ChooseAttackPrompt whose eligible choices
      // encode native payment; selection performs the copied attack.
      if(t.hp-t.damage>150){reset();return null;}
      pending.phase='perfection-attack-prompt';
      return select(a,'A22_USE_ACTUAL_PERFECTION_FOR_NIGHT_WATCH');
    }
    if(!certifiedDamage(a,t,own,opp)){reset();return null;}
    reset();
    return select(a,Number.isFinite(a.publicMetadata?.damageAfterResistance)?
      'A22_MIRACULOUS_GX_NATIVE_ANNOTATED_TERMINAL':
      'A22_MIRACULOUS_GX_PRINTED_BASE_CONDITIONAL_TERMINAL');
   }
   reset();return null;
  }
  // Tied Prizes: self-KO *newly unlocks* Counter Catcher.
  // At 3-2: the Item is already legal, but Blast supplies otherwise
  // missing 130 damage to a full-HP three-Prize target, and self-KO
  // leaves opponent at one Prize (not an immediate loss).
  const newlyEnables=own.prizeCount===opp.prizeCount;
  const stillPlayable=own.prizeCount===3&&opp.prizeCount===2;
  if(!(newlyEnables||stillPlayable)||own.prizeCount<=1||
     !Array.isArray(v.ownHand)||
     !v.ownHand.some(x=>has(x,'Counter Catcher')))return null;
  const blast=abilitySource(own,items);
  if(!blast)return null;
  for(let i=0;i<opp.bench.length;i++){
   const t=opp.bench[i],check=validRootTarget(t,own);
   if(!check||check.def.prizes!==own.prizeCount)continue;
   // Miraculous must be directly printed and already payable. Night
   // Watch is available only through an offered Perfection Ability plus a
   // visible Psychic payment and eligible Benched/discarded GX donor; the
   // actual paid attack is *not* a direct native action.
   const paid=offeredMewtwoAttack(own,items,check.def.attackName,opp);
   // An opponent's *current Active* might prevent Basic attack damage.
   // That does not prevent paid use of an attack after Counter Catcher gusts
   // a different target. Do not import a pre-gust damagePrevented flag into
   // the new Active; revalidate actual damage once the target is promoted.
   if(!paid||paid.publicMetadata?.hasUnmodeledModifier===true)continue;
   pending={turn:v.globalTurn,phase:'blast-target',
    benchIndex:i,targetPrinting:t.printing,hp:t.hp,startDamage:t.damage,
    attackName:check.def.attackName,
    ownPrizes:own.prizeCount,opponentPrizes:opp.prizeCount,
    attackerPrinting:own.active.printing};
   return select(blast,newlyEnables?
     'A22_BEGIN_BLAST_TO_ENABLE_COUNTERCATCHER_TERMINAL':
     'A22_BEGIN_BLAST_TO_DAMAGE_FOR_ALREADY_LEGAL_COUNTERCATCHER');
  }
  return null;
 }
 return {decide,reset,peek:()=>pending?{...pending}:null};
}
module.exports={createSlice,validRootTarget,offeredMewtwoAttack,
 abilitySource,ownerBenchChoice,certifiedDamage,
 nightWatchDonor,psychicCostPhysicallyReady,ownerPerfectionNightWatchPrompt,
 visiblePrintedDuoDamage,DIRECT_GUST_TARGETS};

return module.exports;})();
const int=x=>Number.isSafeInteger(x)&&x>=0;
const has=(x,s)=>typeof x==='string'&&x.includes(s);
function targetPrizeValue(t){
 if(!t||typeof t.printing!=='string'||!int(t.hp))return null;
 const pair=DIRECT_GUST_TARGETS.find(([name,hp])=>has(t.printing,name)&&t.hp===hp);
 return pair?pair[2]:null;
}
function qualifyingTarget(t,ownPrizes,opponentBenchEmpty,active){
 if(!t||typeof t.printing!=='string'||!int(t.hp)||
    !int(t.damage)||t.damage>=t.hp||t.hp-t.damage>130||
    !Array.isArray(t.tools)||t.tools.length!==0)return null;
 if(opponentBenchEmpty&&active)
   return {mode:'no-opponent-pokemon',prizes:targetPrizeValue(t)};
 const prize=targetPrizeValue(t);
 if(prize!==null&&prize>=ownPrizes)
   return {mode:'all-prizes',prizes:prize};
 return null;
}
function createAbilityTerminalSlice({seat}){
 if(seat!==0&&seat!==1)throw Error('ACTOR_SEAT_REQUIRED');
 let pending=null;
 const peek=()=>pending?{...pending}:null,reset=()=>{pending=null;};
 function decide(req){
  const v=req?.observation;
  if(req?.role!=='candidate'||req.seat!==seat||v?.actorSeat!==seat||
     !int(v?.globalTurn)||!v?.ownPublic||!v?.opponentPublic){
   reset();return null;
  }
  const own=v.ownPublic,opp=v.opponentPublic;
  if(!int(own.prizeCount)||own.prizeCount<1||own.prizeCount>6||
     !int(opp.prizeCount)||opp.prizeCount<2||opp.prizeCount>6||
     !Array.isArray(opp.bench)||!Array.isArray(own.bench)||
     !own.active?.printing){reset();return null;}
  if(pending&&pending.turn!==v.globalTurn){reset();return null;}
  if(v.decisionKind==='owner-prompt'){
   if(!pending||req.actionFrontier!==null||
      req.prompt?.actingSeat!==seat||
      req.prompt.promptType!=='ChoosePokemonPrompt'||
      req.prompt.source?.classification!=='actor-choice'||
      req.prompt.source.sourceKind!=='card-effect'||
      req.prompt.source.effectName!=='Cursed Blast'||
      !has(req.prompt.source.sourcePrinting,'Dusknoir')||
      req.prompt.publicMetadata?.selectionType!=='pokemon'||
      req.prompt.publicMetadata?.minimumCount!==1||
      req.prompt.publicMetadata?.maximumCount!==1||
      !Array.isArray(req.prompt.choices)){reset();return null;}
   const t=pending.zone==='active'?opp.active:opp.bench[pending.index];
   if(!t||t.printing!==pending.printing||t.hp!==pending.hp||
      t.damage!==pending.damage||!Array.isArray(t.tools)||t.tools.length||
      // State may alter between root and prompt; no speculative KO.
      !qualifyingTarget(t,own.prizeCount,
        opp.bench.filter(Boolean).length===0,pending.zone==='active')){
     reset();return null;
   }
   const selection=req.prompt.choices.find(c=>c.kind==='pokemon'&&
     c.printing===pending.printing&&c.publicMetadata?.ownerSeat==='opponent'&&
     c.publicMetadata.isOwnerVisible===true&&
     c.publicMetadata.targetZone===pending.zone&&
     (pending.zone==='active'||c.publicMetadata.benchIndex===pending.index));
   if(!selection){reset();return null;}
   const mode=pending.mode;reset();
   return {decision:{kind:'select-choices',tokens:[selection.token]},
    reason:mode==='no-opponent-pokemon'?
      'A22_BLAST_LAST_OPPONENT_POKEMON_WIN_PROMPT':
      'A22_BLAST_FINAL_PRIZE_WIN_PROMPT'};
  }
  if(v.decisionKind!=='owner-root'||req.prompt!==null||
     !Array.isArray(req.actionFrontier?.items)){reset();return null;}
  if(pending){reset();return null;}
  const a=abilitySource(own,req.actionFrontier.items);
  if(!a)return null;
  const benchEmpty=opp.bench.filter(Boolean).length===0;
  const targets=[];
  const collect=(t,zone,index)=>{
   const d=qualifyingTarget(t,own.prizeCount,benchEmpty,zone==='active');
   if(d)targets.push({target:t,zone,index,mode:d.mode});
  };
  collect(opp.active,'active',0);
  opp.bench.forEach((t,i)=>collect(t,'bench',i));
  if(!targets.length)return null;
  targets.sort((a,b)=>
    Number(a.mode!=='all-prizes')-Number(b.mode!=='all-prizes')||
    Number(a.zone!=='active')-Number(b.zone!=='active')||
    a.target.hp-a.target.damage-(b.target.hp-b.target.damage)||
    a.index-b.index);
  const best=targets[0];
  pending={turn:v.globalTurn,zone:best.zone,index:best.index,
   printing:best.target.printing,hp:best.target.hp,
   damage:best.target.damage,mode:best.mode};
  return {decision:{kind:'select-action',token:a.token},
   reason:best.mode==='no-opponent-pokemon'?
     'A22_BLAST_LAST_OPPONENT_POKEMON_WIN':
     'A22_BLAST_FINAL_PRIZE_WIN',
   target:pending.printing,
   projectedTerminalMode:best.mode,
   note:'Conditional: native damage-counter placement and self-KO resolution untested'};
 }
 return {decide,peek,reset};
}
module.exports={createAbilityTerminalSlice,targetPrizeValue,qualifyingTarget};

return module.exports;})();
const DECK_PATH=parent.DECK_PATH,DECK_SHA=parent.DECK_SHA;
function directTerminal(v,items){
 if(!v||!Array.isArray(items)||!v.opponentPublic?.active||
    !Number.isSafeInteger(v.ownPublic?.prizeCount)||
    v.ownPublic.prizeCount<1||v.ownPublic.prizeCount>6)return null;
 const target=v.opponentPublic.active,need=v.ownPublic.prizeCount;
 // Match only a published target family and its exact printed HP.
 // This includes all 2-Prize support targets as well as the Mega 3-Prizers;
 // unknown Rule-box cards are never assigned a Prize value by inference.
 const family=DIRECT_GUST_TARGETS.find(([name,hp])=>
   target.printing?.includes(name)&&target.hp===hp);
 const prize=family?.[2]??null;
 const lastOpponentPokemon=Array.isArray(v.opponentPublic.bench)&&
   v.opponentPublic.bench.filter(Boolean).length===0;
 if(!(prize!==null&&prize>=need||lastOpponentPokemon))return null;
 const nativeAnnotated=parent.chooseCertifiedLethal(v,items);
 if(nativeAnnotated)return {
   ...nativeAnnotated,reason:'A22_NATIVE_ANNOTATED_DIRECT_TERMINAL'};
 const own=v.ownPublic,op=v.opponentPublic;
 const nominal=visiblePrintedDuoDamage(own,op,target);
 if(!Number.isFinite(nominal)||
    !Number.isSafeInteger(target.hp)||!Number.isSafeInteger(target.damage)||
    target.hp<=target.damage||nominal<target.hp-target.damage||
    own.publicTurnRestrictions?.gxUsed!==false)return null;
 const active=own.active;
 const a=items.find(x=>x.kind==='attack'&&
   x.attackName==='Miraculous Duo-GX'&&
   x.actorPrinting===active.printing&&
   x.publicMetadata?.attackCostPayable===true&&
   x.publicMetadata.attackSource?.sourceKind==='active-pokemon'&&
   x.publicMetadata.attackSource.sourceSlot==='ACTIVE'&&
   x.publicMetadata.attackSource.sourceCardFullName===active.printing);
 return a?{decision:{kind:'select-action',token:a.token},
   reason:'A22_PRINTED_DIRECT_BASE_DAMAGE_TERMINAL_PROJECTION'}:null;
}
function supportedDirectTerminal(v,items){
 return directTerminal(v,items)!==null;
}
function createPolicy({role,seat,policyVersion,config}){
 if(role!=='candidate'||![0,1].includes(seat)||
    policyVersion!==POLICY_VERSION||!config||typeof config!=='object'||
    Array.isArray(config)||Object.keys(config).length!==0)
   throw Error('A22_NEWMOON_V3_CC_PROFILE_MISMATCH');
 const base=parent.createPolicy({role,seat,policyVersion:parent.POLICY_VERSION,config:{}});
 const seq=createSlice({seat});
 const directGust=createDirectGustSlice({seat});
 const abilityOnly=createAbilityTerminalSlice({seat});
 function withAudit(request,action){
  const decision=action.decision;
  const all=request?.prompt?.choices??request?.actionFrontier?.items??[];
  const selected=decision.token?[decision.token]:decision.tokens??[];
  return {decision,policyAudit:{
   schema:'agent6-policy-audit-v1',policyVersion:POLICY_VERSION,
   decisionKind:request?.observation?.decisionKind??'unknown',
   decisionType:decision.kind,selectionRuleCode:action.reason,
   tieBreakCode:'NONE',selectedTokens:selected,
   evaluations:all.map(i=>({
    token:i.token,status:selected.includes(i.token)?'rule-selected':'not-evaluated',
    score:null,reasonCode:selected.includes(i.token)?
      action.reason:'A22_COUNTERCATCHER_NONSELECTED'
   }))
  }};
 }
 function decideWithAudit(request){
  const v=request?.observation,items=request?.actionFrontier?.items;
  const hadBlast=seq.peek()!==null,hadDirectGust=directGust.peek()!==null,
    hadAbilityOnly=abilityOnly.peek()!==null;
  if(!hadBlast&&!hadDirectGust&&!hadAbilityOnly){
   // Already-payable damage to the current Active is strictly better than
   // burning our singleton Item, and a direct Item gust is better than
   // sacrificing Dusknoir to enable the same gust.
   if(v?.decisionKind==='owner-root'){
    const immediate=directTerminal(v,items);
    if(immediate)return withAudit(request,immediate);
   }
   const direct=directGust.decide(request);
   if(direct)return withAudit(request,direct);
   // Ability-only KO closes all Prizes or removes the final opposing
   // Pokemon; do not spend the singleton Item or an attack if the Ability
   // already wins. The native Cursed Blast prompt is revalidated.
   const ability=abilityOnly.decide(request);
   if(ability)return withAudit(request,ability);
   const blast=seq.decide(request);
   if(blast)return withAudit(request,blast);
  }else{
   // A started sequence cannot silently switch to an unrelated branch.
   const chosen=hadDirectGust?directGust.decide(request):
     hadAbilityOnly?abilityOnly.decide(request):seq.decide(request);
   if(chosen)return withAudit(request,chosen);
   const reasonCode=v?.decisionKind==='owner-root'?
     'NO_SUPPORTED_ROOT_ACTION':'UNTRUSTED_PROMPT';
   return withAudit(request,{decision:{kind:'abstain',reasonCode},
    reason:hadDirectGust?'A22_DIRECT_GUST_SEQUENCE_ABORTED':
      hadAbilityOnly?'A22_ABILITY_TERMINAL_PROMPT_ABORTED':
      'A22_COUNTERCATCHER_SEQUENCE_ABORTED'});
  }
  const opening=openingDecision(request,'before');
  if(opening)return withAudit(request,opening);
  const out=base.decideWithAudit(request);
  if(out.decision?.kind==='abstain'){
   const recovery=openingDecision(request,'after');
   if(recovery)return withAudit(request,recovery);
  }
  return {...out,policyAudit:{...out.policyAudit,policyVersion:POLICY_VERSION}};
 }
 return {decide:r=>decideWithAudit(r).decision,decideWithAudit};
}
module.exports={POLICY_VERSION,DECK_PATH,DECK_SHA,createPolicy,
 supportedDirectTerminal,directTerminal};
