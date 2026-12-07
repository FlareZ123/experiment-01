'use strict';
/* Cross-archetype developmental triage. Same fixed lists in every game.
 * Opponent pilot coverage is explicit; never a qualified win-rate estimate.
 * Uses synthetic hidden-state traces for post-game analysis only. */
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),zlib=require('node:zlib'),crypto=require('node:crypto');
const {resolveManifest}=require('../resolve-field.cjs');
const {runMatch}=require('../headless.cjs');
const {installFangPilot}=require('./agent13-fang-native-pilot.cjs');
const {installFangSetupShield}=require('./agent13-fang-setup-shield.cjs');
const {installFastFang}=require('./agent13-fast-fang.cjs');
const {installCaptureAttachmentDedup}=require('./agent47-capture-attachment-dedup.cjs');
const {installCynthiaDiscardContinuation}=require('./agent47-cynthia-discard-continuation.cjs');
const {installFangCountersPaperHook,registerClaydol}=require('./agent47-fang-counters-paper-hook.cjs');
const {installPhantomFangPaperHooks}=require('./agent13-phantom-fang-paper-hooks.cjs');
const {installRegidragoPilot}=require('../2026-11/agent48-regidrago-native-pilot.cjs');
const {installThornsPilot}=require('../2026-11/agent48-native-thorns-pilot-v4.cjs');
const {installEnginePilot}=require('../2026-11/agent48-shadow-rider-engine-pilot.cjs');
const {installStallOpponent}=require('../2026-11/agent48-native-stall-opponent.cjs');
const {installAbsolWall}=require('../2026-11/agent48-absol-wall-pilot.cjs');
const {installOpeningPressurePolicy}=require('../2026-11/agent48-opening-pressure-v3.cjs');
const {installWallEndurancePilot}=require('../2026-11/agent48-wall-endurance-pilot.cjs');
const {installWallClosurePilot}=require('../2026-11/agent48-wall-closure-pilot.cjs');
const {installWallClosureV7}=require('../2026-11/agent48-wall-closure-v7.cjs');
const {installControlBreakPilot}=require('../2026-11/agent48-control-break-pilot.cjs');
const {installPrizeTempoPilot}=require('../2026-11/agent48-prize-tempo-pilot.cjs');
const {installStallResilience}=require('../2026-11/agent48-stall-resilience.cjs');
const {installControlMobility}=require('../2026-11/agent48-control-mobility.cjs');
const {installConnectorConversionV16}=require('../2026-11/agent48-connector-conversion-v16.cjs');
const {installRegidragoTempoV17}=require('../2026-11/agent48-regidrago-tempo-v17.cjs');
const {installWallRecursionV18}=require('../2026-11/agent48-wall-recursion-v18.cjs');
const {installWallEscapeV20}=require('../2026-11/agent48-wall-escape-v20.cjs');
// Same complete candidate wrapper stack as Agent48's combined-v21 runner.
// Opponent policy and engine flags are shared with Fang in this comparator.
function installWallV21(ai,seat,ids){
 const audits=[
 installOpeningPressurePolicy(ai,seat,ids,{protectControl:true}),
 installEnginePilot(ai,seat,ids,{tempo:true,stallResilience:true,protectControl:true,regidragoTempoV17:true,radiantGateSearch:false}),
 installWallEndurancePilot(ai,seat),
 installWallClosurePilot(ai,seat,ids),
 installWallClosureV7(ai,seat,ids),
 installControlBreakPilot(ai,seat,ids,{deferDenial:true}),
 installPrizeTempoPilot(ai,seat,ids,{singleDoorPath:true,protectControl:true,regidragoTempoV17:true}),
 installStallResilience(ai,seat),
 installControlMobility(ai,seat,{v14:true,v15:true,deckIds:ids}),
 installConnectorConversionV16(ai,seat),
 installRegidragoTempoV17(ai,seat,{v19:true,v22:false,v24:false}),
 installWallRecursionV18(ai,seat),
 installWallEscapeV20(ai,seat)];
 // Arrays are populated during play; expose them at serialization time.
 return audits;
}
const root=path.resolve(__dirname,'../../..');
const read=f=>JSON.parse(fs.readFileSync(path.join(root,f),'utf8'));
const git=a=>cp.execFileSync('git',a,{cwd:root,encoding:'utf8'}).trim();
const field=read('results/aichi-2026/full-decklists.json');
const args=process.argv.slice(2);
const variants=(args[0]||'v8,v9').split(',');
const arms={
 catchpenny21:{absoluteFile:'results/aichi-2026/2026-12/agent48-wall2-catcher-penny-v1.json',wallV21:true},
 catchpenny21m:{absoluteFile:'results/aichi-2026/2026-12/agent13-catchpenny21-mightyena-60.json',wallV21:true,fangAttack:true},
 dualclef21:{absoluteFile:'results/aichi-2026/2026-12/agent48-dual-clefairy-boss-v1.json',wallV21:true},
 v8:{file:'direct-mirage-wall-v8-fang-60.json'},
 v8r:{file:'direct-mirage-wall-v8-fang-60.json',directAware:true},
 v8t:{file:'direct-mirage-wall-v8-fang-60.json',directAware:true,directTempo:true},
 v9:{file:'direct-mirage-wall-v9-phantom-fang-60.json',phantom:true},
 v10:{file:'direct-mirage-wall-v10-tempo-fang-60.json',phantom:true,tempo:true},
 v11:{file:'direct-mirage-wall-v11-bonnet-fang-60.json',tempo:true,bonnetOnly:true},
 v12:{file:'direct-fang-v12-rescue-60.json',directAware:true},
 v12t:{file:'direct-fang-v12-rescue-60.json',directAware:true,directTempo:true},
 v13t:{file:'direct-fang-v13-vessel-60.json',directAware:true,directTempo:true,directVessel:true},
 v8u:{file:'direct-mirage-wall-v8-fang-60.json',directAware:true,directTempo:true,directUtility:true},
 v8a:{file:'direct-mirage-wall-v8-fang-60.json',directAware:true,directTempo:true,directAttack:true},
 v14u:{file:'direct-fang-v14-endurance-60.json',directAware:true,directTempo:true,directUtility:true},
 v15p:{file:'direct-fang-v15-piers-60.json',directAware:true,directTempo:true,directPiers:true},
 v15a:{file:'direct-fang-v15-piers-60.json',directAware:true,directTempo:true,directPiers:true,directAttack:true},
 v15ao:{file:'direct-fang-v15-piers-60.json',directAware:true,directTempo:true,directPiers:true,directAttack:true,directOpening:true},
 v16ao:{file:'direct-fang-v16-poison-hybrid-60.json',directAware:true,directTempo:true,directPiers:true,directAttack:true,directOpening:true,directHybrid:true},
 v16e:{file:'direct-fang-v16-poison-hybrid-60.json',directAware:true,directTempo:true,directPiers:true,directAttack:true,directOpening:true,directHybrid:true,directEconomy:true},
 v16a:{absoluteFile:'results/decks/2026-12/agent47/direct-fang-v16-arven-60.json',directAware:true,directTempo:true,directPiers:true,directAttack:true,directOpening:true,directHybrid:true,directEconomy:true,directArven:true},
 v16ac:{absoluteFile:'results/decks/2026-12/agent47/direct-fang-v16-arven-60.json',directAware:true,directTempo:true,directPiers:true,directAttack:true,directOpening:true,directHybrid:true,directEconomy:true,directArven:true,directConversion:true},
 v16m:{absoluteFile:'results/decks/2026-12/agent47/direct-fang-v16-mobility-60.json',directAware:true,directTempo:true,directPiers:true,directAttack:true,directOpening:true,directHybrid:true,directEconomy:true,directArven:true,directConversion:true},
 v16ar:{absoluteFile:'results/decks/2026-12/agent47/direct-fang-v16-arven-60.json',directAware:true,directTempo:true,directPiers:true,directAttack:true,directOpening:true,directHybrid:true,directEconomy:true,directArven:true,directResilient:true},
 v16r:{absoluteFile:'results/decks/2026-12/agent47/direct-fang-v16-resilient-60.json',directAware:true,directTempo:true,directPiers:true,directAttack:true,directOpening:true,directHybrid:true,directEconomy:true,directArven:true,directResilient:true},
 v16rt:{absoluteFile:'results/decks/2026-12/agent47/direct-fang-v16-resilient-60.json',directAware:true,directTempo:true,directPiers:true,directAttack:true,directOpening:true,directHybrid:true,directEconomy:true,directArven:true,directResilient:true,directOpeningTempo:true},
 v16rtg:{absoluteFile:'results/decks/2026-12/agent47/direct-fang-v16-resilient-60.json',directAware:true,directTempo:true,directPiers:true,directAttack:true,directOpening:true,directHybrid:true,directEconomy:true,directArven:true,directResilient:true,directOpeningTempo:true,directPrizeGust:true},
 v16rtwg:{absoluteFile:'results/decks/2026-12/agent47/direct-fang-v16-resilient-60.json',directAware:true,directTempo:true,directPiers:true,directAttack:true,directOpening:true,directHybrid:true,directEconomy:true,directArven:true,directResilient:true,directOpeningTempo:true,directPrizeGust:true,directShieldTempo:true},
 v16rtw:{absoluteFile:'results/decks/2026-12/agent47/direct-fang-v16-resilient-60.json',directAware:true,directTempo:true,directPiers:true,directAttack:true,directOpening:true,directHybrid:true,directEconomy:true,directArven:true,directResilient:true,directOpeningTempo:true,directShieldTempo:true},
 v25wm:{absoluteFile:'results/decks/2026-12/agent13/direct-fang-v25-wall-mobility-60.json',directAware:true,directTempo:true,directPiers:true,directAttack:true,directOpening:true,directHybrid:true,directEconomy:true,directArven:true,directResilient:true,directOpeningTempo:true,directShieldTempo:true},
 v16rtu:{absoluteFile:'results/decks/2026-12/agent47/direct-fang-v16-resilient-60.json',directAware:true,directTempo:true,directPiers:true,directAttack:true,directOpening:true,directHybrid:true,directEconomy:true,directArven:true,directResilient:true,directOpeningTempo:true,directAdaptiveSearch:true},
 v16rtwu:{absoluteFile:'results/decks/2026-12/agent47/direct-fang-v16-resilient-60.json',directAware:true,directTempo:true,directPiers:true,directAttack:true,directOpening:true,directHybrid:true,directEconomy:true,directArven:true,directResilient:true,directOpeningTempo:true,directShieldTempo:true,directAdaptiveSearch:true},
 v24pg:{absoluteFile:'results/decks/2026-12/agent13/direct-fang-v24pg-60.json',directAware:true,directTempo:true,directPiers:true,directAttack:true,directOpening:true,directHybrid:true,directEconomy:true,directArven:true,directResilient:true,directOpeningTempo:true,directDisrupt:true,directDrawGear:true},
 v23b:{absoluteFile:'results/decks/2026-12/agent13/direct-fang-v23b-60.json',directAware:true,directTempo:true,directPiers:true,directAttack:true,directOpening:true,directHybrid:true,directEconomy:true,directArven:true,directResilient:true,directOpeningTempo:true,directDrawEngine:true},
 v23g:{absoluteFile:'results/decks/2026-12/agent13/direct-fang-v23g-60.json',directAware:true,directTempo:true,directPiers:true,directAttack:true,directOpening:true,directHybrid:true,directEconomy:true,directArven:true,directResilient:true,directOpeningTempo:true,directDrawGear:true},
 v22d:{absoluteFile:'results/decks/2026-12/agent13/direct-fang-v22d-60.json',directAware:true,directTempo:true,directPiers:true,directAttack:true,directOpening:true,directHybrid:true,directEconomy:true,directArven:true,directResilient:true,directOpeningTempo:true,directDisrupt:true},
 v22p:{absoluteFile:'results/decks/2026-12/agent13/direct-fang-v22p-60.json',directAware:true,directTempo:true,directPiers:true,directAttack:true,directOpening:true,directHybrid:true,directEconomy:true,directArven:true,directResilient:true,directOpeningTempo:true,directPersistent:true},
 v21s:{file:'direct-fang-v21s-60.json',directAware:true,directTempo:true,directPiers:true,directAttack:true,directOpening:true,directHybrid:true,directEconomy:true,directArven:true,directResilient:true,directOpeningTempo:true,directFastFang:true},
 v21a:{file:'direct-fang-v21a-60.json',directAware:true,directTempo:true,directPiers:true,directAttack:true,directOpening:true,directHybrid:true,directEconomy:true,directArven:true,directResilient:true,directOpeningTempo:true,directFastFang:true,directFastRulebox:true},
 v20s:{file:'direct-fang-v20s-60.json',directAware:true,directTempo:true,directPiers:true,directAttack:true,directOpening:true,directHybrid:true,directEconomy:true,directArven:true,directResilient:true,directOpeningTempo:true,directSetupBoost:true,directSetupShield:false},
 v20p:{file:'direct-fang-v20p-60.json',directAware:true,directTempo:true,directPiers:true,directAttack:true,directOpening:true,directHybrid:true,directEconomy:true,directArven:true,directResilient:true,directOpeningTempo:true,directSetupBoost:false,directSetupShield:true},
 v20sp:{file:'direct-fang-v20sp-60.json',directAware:true,directTempo:true,directPiers:true,directAttack:true,directOpening:true,directHybrid:true,directEconomy:true,directArven:true,directResilient:true,directOpeningTempo:true,directSetupBoost:true,directSetupShield:true},
 v19:{absoluteFile:'results/decks/2026-12/agent47/direct-fang-v19-denial-60.json',directAware:true,directTempo:true,directPiers:true,directAttack:true,directOpening:true,directHybrid:true,directEconomy:true,directArven:true,directResilient:true,directOpeningTempo:true,directDenial:true},
 v18b:{absoluteFile:'results/decks/2026-12/agent47/direct-fang-v18-opening-tempo-60.json',directAware:true,directTempo:true,directPiers:true,directAttack:true,directOpening:true,directHybrid:true,directEconomy:true,directArven:true,directResilient:true,directOpeningTempo:true},
 v17c:{absoluteFile:'results/decks/2026-12/agent47/direct-fang-v17-claydol-charm-60.json',directAware:true,directTempo:true,directPiers:true,directAttack:true,directOpening:true,directHybrid:true,directEconomy:true,directArven:true,directResilient:true,directClaydol:true,claydol:true},
 v17d:{absoluteFile:'results/decks/2026-12/agent47/direct-fang-v17-claydol-dew-60.json',directAware:true,directTempo:true,directPiers:true,directAttack:true,directOpening:true,directHybrid:true,directEconomy:true,directArven:true,directResilient:true,directClaydol:true,claydol:true},
 v15e:{file:'direct-fang-v15-piers-60.json',directAware:true,directTempo:true,directPiers:true,directAttack:true,directOpening:true,directEconomy:true}
};
const ranks=args[1]==='known'||!args[1]?field.decks.map(x=>x.rank):args[1].split(',').map(Number);
const seeds=(args[2]||'580314927').split(',').map(Number),cap=Number(args[3]||350),rankSeedMode=args[4]||'shared',dragoSource=args[5]||'v1',fangSemantics=args[6]||'paper-counters';
const captureAttachmentDedup=args[7]==='source-continuations-v2';
const sourcePromptContinuations=args[7]==='source-continuations'||captureAttachmentDedup;
const safeSummary=args[8]==='safe-summary';
const diagnosticFull=args[8]==='full';
const cells=args[9]?args[9].split(',').map(x=>x.split(':').map(Number)):null;
if(cells&&(!safeSummary||rankSeedMode!=='shared'||cells.some(x=>x.length!==2||!ranks.includes(x[0])||!Number.isSafeInteger(x[1])||x[1]<0||x[1]>0xffffffff)||new Set(cells.map(x=>x.join(':'))).size!==cells.length))throw Error('Invalid focal cell list');
const seedsForRank=rank=>cells?cells.filter(x=>x[0]===rank).map(x=>x[1]):seeds;
const rankSeed=(base,rank)=>rankSeedMode==='decorrelated'?crypto.createHash('sha256').update('agent13-fang-v1:'+base+':'+rank).digest().readUInt32BE(0):base;
if(!['paper-counters','legacy-damage'].includes(fangSemantics)||!['v1','v6'].includes(dragoSource)||!['shared','decorrelated'].includes(rankSeedMode)||!variants.length||variants.length>(safeSummary?4:2)||variants.some(x=>!arms[x])||
   ranks.some(x=>!field.decks.some(d=>d.rank===x))||new Set(ranks).size!==ranks.length||
   !seeds.length||seeds.length>4||seeds.some(x=>!Number.isSafeInteger(x)||x<0||x>0xffffffff)||
   (cells?cells.length:ranks.length*seeds.length)*variants.length*2>120||!Number.isSafeInteger(cap)||cap<20||cap>900)
  throw Error('Invalid bounded sweep parameters (at most 120 games)');
const pin=git(['rev-parse','HEAD:vendor/twinleaf']);
if(git(['-C','vendor/twinleaf','rev-parse','HEAD'])!==pin)throw Error('Wrong submodule checkout');
const outDir='artifacts/agent13-fang-sweep';fs.mkdirSync(outDir,{recursive:true});
const result={researchSha:git(['rev-parse','HEAD']),twinleafGitlink:pin,variants,ranks,seeds,rankSeedMode,dragoSource,fangSemantics,sourcePromptContinuations,captureAttachmentDedup,safeSummary,cells,cap,unknownRanks:[23,25,28],evidenceClass:'developmental only; not qualified',outcomes:[]};
function save(){fs.writeFileSync(path.join(outDir,'summary.json'),JSON.stringify(result,null,2)+'\n');}
function resolve(deck,label){
 const d=resolveManifest({source:label,decks:[{...deck,cards:deck.cards.map(c=>({...c,name:c.nativeName||c.name}))}]},{allowEquivalentBasicEnergies:true,allowJapanesePromoHooks:true,allowClaydolHook:!!arms[label]?.claydol}).decks[0];
 if(!d?.playableUnderEngine||d.cardIds.length!==60)throw Error('Unresolved '+label+': '+JSON.stringify(d.unresolved??d));
 return d;
}
function opponentPolicy(rank){
 if(rank===30&&safeSummary)return {label:'agent8-rank30-engine2',install:(ai,seat)=>{const a=require('./agent8-rank30-native-engine.cjs').installRank30Engine(ai,seat,{reserveV2:true});return require('./agent8-rank30-native-tactics.cjs').installRank30Tactics(ai,seat,{beforeAttack:a.beforeAttack});}};
 if([3,7].includes(rank))return {label:'agent48-source-stall',install:(ai,seat,ids)=>installStallOpponent(ai,seat,rank,ids)};
 if([6,24,29].includes(rank))return {label:'agent48-thorns-v4',install:(ai,seat)=>installThornsPilot(ai,seat)};
 if(rank===1)return {label:'agent48-shadow-rider-engine',install:(ai,seat,ids)=>installEnginePilot(ai,seat,ids,{tempo:true,stallResilience:true,protectControl:true})};
 if([8,11,16,22].includes(rank))return {label:'agent48-absol-wall',install:installAbsolWall};
 if([10,12,13,14,18,20,21,27,32].includes(rank))return dragoSource==='v6'?{label:'agent48-regidrago-v6',install:(ai,seat,ids)=>{const a=installRegidragoPilot(ai,seat,ids,{tacticsV2:true,engineV3:true});require('../2026-11/agent45-drago-opening-rescue.cjs').installDragoOpeningRescue(ai,seat,a,{version:'v6'});return a;}}:{label:'agent48-regidrago-native',install:installRegidragoPilot};
 return {label:'generic native (weak baseline)',install:()=>[]};
}
const decks=new Map();
if(variants.some(v=>arms[v].claydol))registerClaydol();
for(const variant of variants){
 try{decks.set(variant,resolve(read(arms[variant].absoluteFile||'results/decks/2026-12/agent13/'+arms[variant].file),variant));}
 catch(e){result.outcomes.push({variant,resolutionError:safeSummary?'resolution-error':String(e)});}
}
for(const rank of ranks){
 let opp;const source=field.decks.find(d=>d.rank===rank),policy=opponentPolicy(rank);
 try{opp=resolve(source,'rank '+rank);}catch(e){result.outcomes.push({rank,archetype:source.archetype,resolutionError:safeSummary?'resolution-error':String(e)});save();continue;}
 for(const baseSeed of seedsForRank(rank))for(const variant of variants)for(const seat of [0,1]){
  const seed=rankSeed(baseSeed,rank);
  const own=decks.get(variant);if(!own)continue;
  const label=variant+'-r'+rank+'-s'+seed+'-seat'+seat;
  let ownAudit=[],setupAudit=[],fastAudit=[],opponentAudit=[],sourcePromptAudit=[],captureAudit=[],restores=[],row={label,variant,rank,archetype:source.archetype,seed,baseSeed,seat,opponentPolicy:policy.label};
  try{
   if(captureAttachmentDedup)restores.push(installCaptureAttachmentDedup(captureAudit));
   if(fangSemantics==='paper-counters')restores.push(installFangCountersPaperHook());
   if(arms[variant].phantom||arms[variant].bonnetOnly||arms[variant].directVessel)restores.push(installPhantomFangPaperHooks({tempo:!!arms[variant].tempo}));
   // Full synthetic trace on one focal game per variant; smaller auditable
   // root/decision/public transitions on the rest to control artifact size.
   const full=!safeSummary&&(diagnosticFull||baseSeed===seeds[0]&&((rank===10&&seat===0)||(rank===32&&arms[variant].directAware)));
   const game=runMatch({deckA:seat===0?own.cardIds:opp.cardIds,deckB:seat===0?opp.cardIds:own.cardIds,
    seed,maxActions:cap,label,strictPromptValidation:true,supporterDecisionCorrection:true,
    forestSealSearchCorrection:true,battleCompressorPositiveSelectionCorrection:true,grandTreeFirstTurnCorrection:true,doubleDragonRecovery:true,
    isolatePolicyRandomness:true,isolatePhysicalShuffleRandomness:true,leleEntryAbilityLockCorrection:true,radiantGateLockCorrection:true,
    discardEnergyPromptFallback:true,
    entryDrawLockCorrection:true,mimikyuApexCopycatCompatibility:true,mimikyuDeclaredHistoryCorrection:true,
    regidragoDeclaredHistoryCorrection:true,passClearsLastAttackCorrection:true,snorlaxRetreatStartCorrection:true,
    hisuianHeavyBallPrizeShuffleCorrection:true,distinctAttachTargetsCorrection:true,enforceVisiblePlayLockBothSeats:true,visiblePlayLockBasicBenchFallback:true,
    captureStartingBoard:!safeSummary,captureNativeAbortEvidence:!safeSummary,captureDecisionTrace:!safeSummary,capturePublicAttackTransitions:true,captureFinalPublicBoard:true,
    captureFullStateTrace:full,fullStateTraceLimits:{maxSteps:cap,maxDepth:8,maxNodes:50000},
    onRootAgentsCreated:agents=>{if(arms[variant].wallV21){const wallAudit=installWallV21(agents[seat],seat,own.cardIds);ownAudit=arms[variant].fangAttack?[...wallAudit,installFangPilot(agents[seat],seat,{directAttack:true})]:wallAudit;}else {ownAudit=installFangPilot(agents[seat],seat,arms[variant]);if(arms[variant].directSetupBoost||arms[variant].directSetupShield)setupAudit=installFangSetupShield(agents[seat],seat,arms[variant]);if(arms[variant].directFastFang)fastAudit=installFastFang(agents[seat],seat,arms[variant]);}opponentAudit=policy.install(agents[1-seat],1-seat,opp.cardIds);if(sourcePromptContinuations)sourcePromptAudit=installCynthiaDiscardContinuation(agents[1-seat],1-seat);}
   });
   if(arms[variant].wallV21)ownAudit=ownAudit.flatMap(a=>Array.isArray(a)?a:[]);
   const ownAttacks=game.attackTrace.filter(x=>x.seat===seat);
   row={...row,finished:game.finished,endReason:game.endReason,winnerRaw:game.winner,win:game.finished&&game.winner===seat,
     turns:game.turns,actions:game.actions,sourcePromptAudit,captureAudit,firstTurnSlot:game.firstTurnSlot,prizesRemaining:game.prizesRemaining,
     fangFinishes:ownAudit.filter(x=>x.why==='fang-poisoned-finisher').length,
     firstFangFinishTurn:ownAudit.find(x=>x.why==='fang-poisoned-finisher')?.turn??null,
     primaryMissingObserved:ownAudit.some(x=>x.why==='fang-k1-primary-unavailable'),
     prizeRecoveries:ownAudit.filter(x=>x.why==='fang-own-prize-recovery'),
     avoidedUnpoisonedFuel:ownAudit.filter(x=>x.why==='fang-preserve-fuel-no-poison').length,
     cleanupAttacks:ownAudit.filter(x=>x.why==='fang-ghost-eye-cleanup').length,
     splitFangAttacks:ownAudit.filter(x=>x.why==='fang-deliberate-ghost-eye-setup').length,
     prizeUpgradeGusts:ownAudit.filter(x=>x.why==='fang-prize-upgrade-target').length,
     openTargetGusts:ownAudit.filter(x=>x.why==='fang-gust-open-poison-target').length,
     avoidedExpiringTM:ownAudit.filter(x=>x.why==='fang-avoid-first-player-expiring-tm').length,
     preservedExpiringFuel:ownAudit.filter(x=>x.why==='fang-preserve-expiring-fuel'),
     economyAttackFallbacks:ownAudit.filter(x=>x.why==='fang-economy-attack').length,
     economyPersistentFallbacks:ownAudit.filter(x=>x.why==='fang-economy-persistent').length,
     economyPasses:ownAudit.filter(x=>x.why==='fang-economy-pass').length,
     discardEnergyPromptFallbackEvents:game.discardEnergyPromptFallbackEvents??[],
     discardEnergyPromptFallbacks:game.discardEnergyPromptFallbackEvents?.length??0,
     denialActions:ownAudit.filter(x=>x.why.startsWith('fang-denial-')),
     claydolActions:ownAudit.filter(x=>x.why.startsWith('claydol-')),
     openingTempoActions:ownAudit.filter(x=>x.why.startsWith('fang-tempo-')),
     conversionActions:ownAudit.filter(x=>x.why.startsWith('fang-convert-')),
     resilienceActions:ownAudit.filter(x=>x.why.startsWith('fang-resilient-')),
     arvenUses:ownAudit.filter(x=>x.why==='fang-arven-item-tool-bundle').length,
     piersUses:ownAudit.filter(x=>x.why==='fang-piers-dark-energy-bundle').length,
     chipKnockoutProposals:ownAudit.filter(x=>['fang-small-active-gnaw-ko','fang-chip-ghost-eye-ko','fang-free-poison-ko-pass','fang-free-poison-ko-search'].includes(x.why)).length,
     mightyenaKoProposals:ownAudit.filter(x=>x.why==='fang-free-vmax-ko').length,
     candidateDeckHash:game.deckHashes?.[seat]??null,opponentDeckHash:game.deckHashes?.[1-seat]??null,
     transformations:ownAudit.filter(x=>x.why==='phantom-transform').length,
     vesselUses:ownAudit.filter(x=>['phantom-zero-prize-tool','direct-zero-prize-rat'].includes(x.why)).length,
     attacks:ownAttacks.map(x=>({turn:x.turn,attack:x.attack,pokemon:x.activePokemon})),
     opponentAttacks:game.attackTrace.filter(x=>x.seat===1-seat).map(x=>({turn:x.turn,attack:x.attack,pokemon:x.activePokemon})),
     setupBoostPlays:setupAudit.filter(x=>x.why==='boost-shake-play').length,setupBoostSelections:setupAudit.filter(x=>x.why==='boost-search-selected').map(x=>({turn:x.turn,evolution:x.evolution})),setupParasolPlays:setupAudit.filter(x=>x.why==='attach-active-parasol').length,
     shieldWallOpenings:ownAudit.filter(x=>x.why==='fang-shield-wall-opening').length,adaptiveUltraBalls:ownAudit.filter(x=>x.why==='fang-adaptive-ultra-ball').length,earlyMachokeSelections:ownAudit.filter(x=>x.why==='fang-evolution-targets'&&x.turn<=4&&x.selected?.includes('Machop')).length,
     incisorsUses:ownAudit.filter(x=>x.why==='fang-incisors').length,gearPlays:ownAudit.filter(x=>x.why==='fang-gear').length,gearSelections:ownAudit.filter(x=>x.why==='fang-gear-selection').reduce((n,x)=>n+x.count,0),
     pressurePath:ownAudit.filter(x=>x.why==='fang-pressure-path').length,pressureMarnie:ownAudit.filter(x=>x.why==='fang-pressure-marnie').length,pressurePathPreserved:ownAudit.filter(x=>x.why==='fang-pressure-preserve-path').length,persistentPreloads:ownAudit.filter(x=>x.why==='fang-persistent-preload').length,persistentCompletions:ownAudit.filter(x=>x.why==='fang-persistent-complete').length,persistentRecycles:ownAudit.filter(x=>x.why==='bonnet-recycle-fuel').length,
     fastSalvatorePlays:fastAudit.filter(x=>x.why==='salvatore').length,fastSalvatoreSelections:fastAudit.filter(x=>x.why==='salvatore-raticate-selected').length,fastSecretBoxPlays:fastAudit.filter(x=>x.why==='box').length,fastEntryDraws:fastAudit.filter(x=>['dedenne','fast-squawk-draw'].includes(x.why)).length,fastLelePlays:fastAudit.filter(x=>x.why==='lele').length,
     fullStateTraceCaptured:!!game.fullStateTrace,fullStateTraceError:game.fullStateTraceCaptureError||null};
   if(!safeSummary){const {fullStateTrace,fullStateTraceText,...small}=game;
   fs.writeFileSync(path.join(outDir,label+'.game.json.gz'),zlib.gzipSync(JSON.stringify({...small,ownAudit,opponentAudit})));
   if(fullStateTraceText)fs.writeFileSync(path.join(outDir,label+'.full-state.txt.gz'),zlib.gzipSync(fullStateTraceText));}
  }catch(e){row={...row,finished:false,error:String(e?.stack||e),nativeAbortEvidence:e?.nativeAbortEvidence??null,fullStateTraceCaptureError:e?.fullStateTraceCaptureError??null,ownAudit,opponentAudit};if(!safeSummary&&e?.fullStateTraceText)fs.writeFileSync(path.join(outDir,label+'.abort.full-state.txt.gz'),zlib.gzipSync(e.fullStateTraceText));}
  finally{for(const restore of restores.reverse())restore();}
  if(safeSummary){
   const keys=['label','variant','rank','archetype','seed','baseSeed','seat','opponentPolicy','finished','winnerRaw','win','turns','actions','firstTurnSlot','prizesRemaining','fangFinishes','firstFangFinishTurn','primaryMissingObserved','avoidedUnpoisonedFuel','cleanupAttacks','splitFangAttacks','openTargetGusts','prizeUpgradeGusts','avoidedExpiringTM','economyAttackFallbacks','economyPersistentFallbacks','economyPasses','discardEnergyPromptFallbacks','arvenUses','piersUses','chipKnockoutProposals','mightyenaKoProposals','candidateDeckHash','opponentDeckHash','transformations','vesselUses','attacks','opponentAttacks','setupBoostPlays','setupBoostSelections','setupParasolPlays','shieldWallOpenings','adaptiveUltraBalls','earlyMachokeSelections','incisorsUses','gearPlays','gearSelections','pressurePath','pressureMarnie','pressurePathPreserved','persistentPreloads','persistentCompletions','persistentRecycles','fastSalvatorePlays','fastSalvatoreSelections','fastSecretBoxPlays','fastEntryDraws','fastLelePlays','fullStateTraceCaptured'];
   const clean=Object.fromEntries(keys.filter(k=>Object.hasOwn(row,k)).map(k=>[k,row[k]]));
   if(row.endReason)clean.endReason=/^[\w -]{1,60}$/.test(row.endReason)?row.endReason:'other';
   if(row.error){const allowed=[/POWER_ALREADY_USED/i,/CANNOT_USE_POWER/i,/ChooseCardsPrompt/i,/ChoosePokemonPrompt/i,/TypeError/i,/ReferenceError/i,/CANNOT_PLAY_THIS_CARD/i,/INVALID_PROMPT/i];const code=allowed.find(re=>re.test(row.error));clean.error=code?code.source:'native-exception';}
   row=clean;
  }
  result.outcomes.push(row);save();console.log(JSON.stringify(row));
 }
}
save();
const rows=result.outcomes.filter(x=>x.label);
for(const v of variants){const a=rows.filter(x=>x.variant===v);console.log(JSON.stringify({variant:v,games:a.length,completed:a.filter(x=>x.finished).length,wins:a.filter(x=>x.win).length,unresolved:result.outcomes.filter(x=>x.resolutionError).length}));}
