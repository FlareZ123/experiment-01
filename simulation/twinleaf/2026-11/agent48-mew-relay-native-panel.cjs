'use strict';
const {installFirstTurnWonder}=require('./agent48-first-turn-wonder.cjs');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const cp = require('node:child_process');
const {resolveManifest} = require('../resolve-field.cjs');
const {runMatch} = require('../headless.cjs');
const pressureV1=require('./agent48-opening-pressure-policy.cjs');
const pressureV2=require('./agent48-opening-pressure-v2.cjs');
const pressureV3=require('./agent48-opening-pressure-v3.cjs');
const {installThornsPilot}=require('./agent48-native-thorns-pilot.cjs');
const {installThornsPilot:installThornsPilotV2}=require('./agent48-native-thorns-pilot-v2.cjs');
const {installThornsPilot:installThornsPilotV3}=require('./agent48-native-thorns-pilot-v3.cjs');
const {installThornsPilot:installThornsPilotV4}=require('./agent48-native-thorns-pilot-v4.cjs');
const {installEnginePilot}=require('./agent48-shadow-rider-engine-pilot.cjs');
const {installWallEndurancePilot}=require('./agent48-wall-endurance-pilot.cjs');
const {installWallClosurePilot}=require('./agent48-wall-closure-pilot.cjs');
const {installWallClosureV7}=require('./agent48-wall-closure-v7.cjs');
const {installAbsolWall}=require('./agent48-absol-wall-pilot.cjs');
const {installStallResilience,installEarlyControl}=require('./agent48-stall-resilience.cjs');
const {installControlMobility}=require('./agent48-control-mobility.cjs');
const {installConnectorConversionV16}=require('./agent48-connector-conversion-v16.cjs');
const {installRegidragoTempoV17}=require('./agent48-regidrago-tempo-v17.cjs');
const {installWallRecursionV18}=require('./agent48-wall-recursion-v18.cjs');
const {installWallEscapeV20}=require('./agent48-wall-escape-v20.cjs');
const {installWallFirstV23}=require('./agent48-wall-first-v23.cjs');
const {installEnergyPromptRepair}=require('./agent48-energy-prompt-repair.cjs');
const {installPrizeTempoPilot}=require('./agent48-prize-tempo-pilot.cjs');
const {installControlBreakPilot}=require('./agent48-control-break-pilot.cjs');
const {installStallOpponent}=require('./agent48-native-stall-opponent.cjs');
const {installRegidragoPilot}=require('./agent48-regidrago-native-pilot.cjs');
const {installRangerBreak}=require('./agent45-ranger-break.cjs');
const {installRestartPilot}=require('./agent31-restart-pilot.cjs');

const {installDianciePilot}=require('../2026-12/agent16-diancie-pilot.cjs');
const root = path.resolve(__dirname, '../../..');
const experimentalFiles={leanKaren:'results/aichi-2026/2026-12/agent31-lean-karen-v1.json',leanBrock:'results/aichi-2026/2026-12/agent31-lean-brock-v1.json',leanBeach:'results/aichi-2026/2026-12/agent31-lean-beach-v1.json',leanDraw4:'results/aichi-2026/2026-12/agent31-lean-draw4-v1.json',leanBeachDraw:'results/aichi-2026/2026-12/agent31-lean-beach-draw-v1.json',memorySkip:'results/aichi-2026/2026-12/agent31-memory-skip-v1.json',memorySkipGeneric:'results/aichi-2026/2026-12/agent31-memory-skip-v1.json',labLeanPennyGuard:'results/aichi-2026/2026-12/agent31-lab-lean-v1.json',breachTwoPennyGuard:'results/aichi-2026/2026-12/agent31-breach-two-v1.json',breachGeneric:'results/aichi-2026/2026-12/agent31-breach-one-v1.json',breachOne:'results/aichi-2026/2026-12/agent31-breach-one-v1.json',breachTwo:'results/aichi-2026/2026-12/agent31-breach-two-v1.json',breachTwoGeneric:'results/aichi-2026/2026-12/agent31-breach-two-v1.json',articunoBridge:'results/aichi-2026/2026-12/agent50-articuno-bridge-v1.json',leanAcerola:'results/aichi-2026/2026-12/agent31-lean-acerola-v1.json',leanAcerolaPlan:'results/aichi-2026/2026-12/agent31-lean-acerola-v1.json',leanTerminalBundle:'results/aichi-2026/2026-12/agent31-lab-lean-v1.json',leanResilienceBase:'results/aichi-2026/2026-12/agent31-lab-lean-v1.json',leanGardevoir:'results/aichi-2026/2026-12/agent31-lean-gardevoir-v1.json',leanCharm:'results/aichi-2026/2026-12/agent31-lean-charm-v1.json',leanResilient:'results/aichi-2026/2026-12/agent31-lean-resilient-v1.json',leanRondoDefense:'results/aichi-2026/2026-12/agent31-lab-lean-v1.json',leanParallel:'results/aichi-2026/2026-12/agent31-lean-parallel-v1.json',leanHorror:'results/aichi-2026/2026-12/agent31-lean-horror-v1.json',leanHorrorPlan:'results/aichi-2026/2026-12/agent31-lean-horror-v1.json',leanBrigetteRoles:'results/aichi-2026/2026-12/agent31-lean-brigette-v1.json',phantomFang:'results/aichi-2026/2026-12/agent31-phantom-fang-v1.json',phantomFangBase:'results/aichi-2026/2026-12/agent31-phantom-fang-v1.json',leanTM:'results/aichi-2026/2026-12/agent31-lean-tm-evolution-v1.json',leanTMBridge:'results/aichi-2026/2026-12/agent31-lean-tm-bridge-v1.json',leanBrigette:'results/aichi-2026/2026-12/agent31-lean-brigette-v1.json',leanBreeder:'results/aichi-2026/2026-12/agent31-lean-breeder-v1.json',leanSupportEvolution:'results/aichi-2026/2026-12/agent31-lean-support-evolution-v1.json',malamarRondoV2:'results/aichi-2026/2026-12/agent21-malamar-rondo-v2.json',wobHammer:'results/aichi-2026/2026-12/agent21-wob-hammer-v1.json',malamarRondo:'results/aichi-2026/2026-12/agent21-malamar-rondo-v1.json',hammerLock:'results/aichi-2026/2026-12/agent21-hammer-lock-v1.json',wobLock:'results/aichi-2026/2026-12/agent21-wob-lock-v1.json',fabaLoop:'results/aichi-2026/2026-12/agent45-faba-loop-v1.json',megatonFabaLoop:'results/aichi-2026/2026-12/agent45-megaton-faba-loop-v1.json',fusionEchoV2:'results/aichi-2026/2026-12/agent31-fusion-echo-v1.json',fusionEcho:'results/aichi-2026/2026-12/agent31-fusion-echo-v1.json',fusionEchoBase:'results/aichi-2026/2026-12/agent31-fusion-echo-v1.json',earlyDisrupt:'results/aichi-2026/2026-12/agent31-early-disrupt-v1.json',earlyJelly:'results/aichi-2026/2026-12/agent31-early-jelly-v1.json',aurora:'results/aichi-2026/2026-12/agent10-aurora-v1.json',halaDensity:'results/aichi-2026/2026-12/agent31-hala-density-v1.json',tagBridge:'results/aichi-2026/2026-12/agent31-tag-bridge-v1.json',valleyBridge:'results/aichi-2026/2026-12/agent31-valley-bridge-v1.json',valleyDensity:'results/aichi-2026/2026-12/agent31-valley-density-v1.json',dawnZacian:'results/aichi-2026/2026-12/agent10-dawn-zacian-v1.json',dawnCresselia:'results/aichi-2026/2026-12/agent10-dawn-cresselia-v1.json',dawnBoth:'results/aichi-2026/2026-12/agent10-dawn-both-v1.json',fangV16e:'results/decks/2026-12/agent13/direct-fang-v16-poison-hybrid-60.json',leanRapidash:'results/aichi-2026/2026-12/agent31-lean-rapidash-v1.json',leanJet:'results/aichi-2026/2026-12/agent31-lean-jet-v1.json',leanElixir:'results/aichi-2026/2026-12/agent31-lean-elixir-v1.json',leanElixirSwitch:'results/aichi-2026/2026-12/agent31-lean-elixir-switch-v1.json',leanSwitchBoss:'results/aichi-2026/2026-12/agent31-lean-switch-boss-v1.json',leanLady:'results/aichi-2026/2026-12/agent31-lean-lady-v1.json',leanKlara:'results/aichi-2026/2026-12/agent31-lean-klara-v1.json',leanLadyKlara:'results/aichi-2026/2026-12/agent31-lean-lady-klara-v1.json',leanMewRondo:'results/aichi-2026/2026-12/agent31-lean-mew-rondo-v1.json',leanCapsule:'results/aichi-2026/2026-12/agent31-lean-capsule-v1.json',leanMewCapsule:'results/aichi-2026/2026-12/agent31-lean-mew-capsule-v1.json',leanLetter:'results/aichi-2026/2026-12/agent31-lean-letter-v1.json',leanEnergySwitch:'results/aichi-2026/2026-12/agent31-lean-energy-switch-v1.json',leanLetterSwitch:'results/aichi-2026/2026-12/agent31-lean-letter-switch-v1.json',leanShake:'results/aichi-2026/2026-12/agent31-lean-shake-v1.json',leanSoda:'results/aichi-2026/2026-12/agent31-lean-soda-v1.json',leanShakeSoda:'results/aichi-2026/2026-12/agent31-lean-shake-soda-v1.json',labGate:'results/aichi-2026/2026-12/agent31-lab-gate-v1.json',labCarmine:'results/aichi-2026/2026-12/agent31-lab-carmine-v1.json',labGateCarmine:'results/aichi-2026/2026-12/agent31-lab-gate-carmine-v1.json',leanGlasses:'results/aichi-2026/2026-12/agent31-lean-glasses-v1.json',leanHoopa:'results/aichi-2026/2026-12/agent31-lean-hoopa-glasses-v1.json',leanNestOne:'results/aichi-2026/2026-12/agent31-lean-nest-one-v1.json',leanNest2:'results/aichi-2026/2026-12/agent31-lean-nest-two-v1.json',leanNestVip:'results/aichi-2026/2026-12/agent31-lean-nest-vip-v1.json',solarLine:'results/aichi-2026/2026-12/agent31-solar-line-v1.json',solarGate:'results/aichi-2026/2026-12/agent31-solar-gate-v1.json',labOnly:'results/aichi-2026/2026-12/agent31-lab-only-v1.json',labLean:'results/aichi-2026/2026-12/agent31-lab-lean-v1.json',leanNoLab:'results/aichi-2026/2026-12/agent31-lean-no-lab-v1.json',trolley:'results/aichi-2026/2026-12/agent21-catchpenny-trolley-v1.json',trolleyIncense:'results/aichi-2026/2026-12/agent21-catchpenny-trolley-incense-v1.json',catchIncense:'results/aichi-2026/2026-12/agent21-catchpenny-prime-incense-v1.json',kangaskhan:'results/aichi-2026/2026-12/agent21-catchpenny-kangaskhan-v1.json',factorClef:"results/aichi-2026/2026-12/agent48-factor-clef-only-v1.json",factorBoss:"results/aichi-2026/2026-12/agent48-factor-boss-only-v1.json",dualRestart:'results/aichi-2026/2026-12/agent31-dual-restart-v1.json',dualLele:'results/aichi-2026/2026-12/agent31-dual-lele-v1.json',rangerHood:'results/aichi-2026/2026-12/agent45-dual-clefairy-ranger-hood-v1.json',rangerTreasure:'results/aichi-2026/2026-12/agent45-dual-clefairy-ranger-treasure-v1.json',dualClefRanger:'results/aichi-2026/2026-12/agent45-dual-clefairy-ranger-v1.json',dualGate:'results/aichi-2026/2026-12/agent48-dual-gate-v1.json',dualDraw:'results/aichi-2026/2026-12/agent48-dual-draw-v1.json',cassiusEscape:'results/aichi-2026/2026-12/agent48-cassius-escape-v1.json',tateEscape:'results/aichi-2026/2026-12/agent48-tate-escape-v1.json',dualClef:'results/aichi-2026/2026-12/agent48-dual-clefairy-boss-v1.json',brockLoop:'results/aichi-2026/2026-12/agent48-brock-lusamine-loop-v1.json',brockFlex:'results/aichi-2026/2026-12/agent48-brock-lusamine-flex-v1.json',catchPenny:'results/aichi-2026/2026-12/agent48-wall2-catcher-penny-v1.json',catchSwitch:'results/aichi-2026/2026-12/agent48-wall2-catcher-switch-v1.json',diancieStamp:'results/aichi-2026/2026-12/agent16-wall2-diancie-stamp-v1.json',diancieBelt:'results/aichi-2026/2026-12/agent16-wall2-diancie-belt-v1.json'};
Object.assign(experimentalFiles,{leanIronRuleStock:'results/aichi-2026/2026-12/agent10-lean-iron-rule-v1.json',leanIronRule:'results/aichi-2026/2026-12/agent10-lean-iron-rule-v1.json'});
Object.assign(experimentalFiles,{leanComm1:'results/aichi-2026/2026-12/agent10-lean-communication1-v1.json',leanComm2:'results/aichi-2026/2026-12/agent10-lean-communication2-v1.json',leanComm2Stock:'results/aichi-2026/2026-12/agent10-lean-communication2-v1.json'});
Object.assign(experimentalFiles,{leanThinHold:'results/aichi-2026/2026-12/agent31-lean-glasses-v1.json',leanThinLab:'results/aichi-2026/2026-12/agent31-lean-glasses-v1.json'});
Object.assign(experimentalFiles,{leanBarrier:'results/aichi-2026/2026-12/agent10-lean-barrier-v1.json',leanBarrierPilot:'results/aichi-2026/2026-12/agent10-lean-barrier-v1.json'});
Object.assign(experimentalFiles,{leanGeo:'results/aichi-2026/2026-12/agent10-lean-geo-v1.json',leanGeoPilot:'results/aichi-2026/2026-12/agent10-lean-geo-v1.json'});
Object.assign(experimentalFiles,{leanGuardian:'results/aichi-2026/2026-12/agent10-lean-guardian-v1.json',leanGuardianElixir:'results/aichi-2026/2026-12/agent10-lean-guardian-elixir-v1.json',leanGuardianElixirPilot:'results/aichi-2026/2026-12/agent10-lean-guardian-elixir-v1.json',leanGuardianControl:'results/aichi-2026/2026-12/agent10-lean-guardian-control-v1.json'});
Object.assign(experimentalFiles,{leanMimeStock:'results/aichi-2026/2026-12/agent48-lean-mime-v1.json',leanMimePilot:'results/aichi-2026/2026-12/agent48-lean-mime-v1.json',leanMimeGuarded:'results/aichi-2026/2026-12/agent48-lean-mime-v1.json',leanMimeLabStock:'results/aichi-2026/2026-12/agent48-lean-mime-lab-v1.json',leanMimeLabGuarded:'results/aichi-2026/2026-12/agent48-lean-mime-lab-v1.json'});
Object.assign(experimentalFiles,{leanEarlyEconomy:experimentalFiles.leanGlasses||'results/aichi-2026/2026-12/agent31-lean-glasses-v1.json'});
Object.assign(experimentalFiles,{compactBell:'results/aichi-2026/2026-12/agent10-compact-bell-v1.json',leanBell:'results/aichi-2026/2026-12/agent10-lean-bell-v1.json'});
Object.assign(experimentalFiles,{curse2:'results/aichi-2026/2026-12/agent10-compact-curse2-v1.json',curse3:'results/aichi-2026/2026-12/agent10-compact-curse3-v1.json',curse3Safe:'results/aichi-2026/2026-12/agent10-compact-curse3-v1.json'});
Object.assign(experimentalFiles,{barbLock:'results/aichi-2026/2026-12/agent45-hand-block-v1.json',barbGeneric:'results/aichi-2026/2026-12/agent45-hand-block-v1.json',barbSecret:'results/aichi-2026/2026-12/agent45-hand-block-secret-v2.json',barbSecretGeneric:'results/aichi-2026/2026-12/agent45-hand-block-secret-v2.json'});
Object.assign(experimentalFiles,{articunoJoint:'results/aichi-2026/2026-12/agent50-articuno-bridge-v1.json'});
Object.assign(experimentalFiles,{patchRondo:'results/aichi-2026/2026-12/agent50-patch-rondo-v1.json',patchRondoNative:'results/aichi-2026/2026-12/agent50-patch-rondo-v1.json',patchRondoDeferred:'results/aichi-2026/2026-12/agent50-patch-rondo-v1.json',patchRondoConnector:'results/aichi-2026/2026-12/agent50-patch-rondo-v1.json',patchRondo4:'results/aichi-2026/2026-12/agent50-patch-rondo-v2-4patch.json',rondoDensityControl:'results/aichi-2026/2026-12/agent50-rondo-density-control-v1.json',patchRondoValley2:'results/aichi-2026/2026-12/agent50-patch-rondo-valley2.json',patchRondoFront:'results/aichi-2026/2026-12/agent50-patch-rondo-front-v1.json'});
Object.assign(experimentalFiles,{espathraActiveTax:'results/aichi-2026/2026-12/agent45-espathra-tax-v2.json'});
Object.assign(experimentalFiles,{compactFaba:'results/aichi-2026/2026-12/agent45-compact-faba-v1.json',compactDrawBridge:'results/aichi-2026/2026-12/agent45-compact-draw-bridge-v1.json'});
Object.assign(experimentalFiles,{labLeanSealDenial:'results/aichi-2026/2026-12/agent31-lab-lean-v1.json',labLeanGatekeeperV2:'results/aichi-2026/2026-12/agent31-lab-lean-v1.json',espathraGatekeeperV2:'results/aichi-2026/2026-12/agent31-compact-gatekeeper-v1.json',labLeanGatekeeper:'results/aichi-2026/2026-12/agent31-lab-lean-v1.json',espathraGatekeeper:'results/aichi-2026/2026-12/agent31-compact-gatekeeper-v1.json',espathraGatekeeperGeneric:'results/aichi-2026/2026-12/agent31-compact-gatekeeper-v1.json'});
Object.assign(experimentalFiles,{espathraCompact:'results/aichi-2026/2026-12/agent45-espathra-compact-v1.json',espathraCompactGeneric:'results/aichi-2026/2026-12/agent45-espathra-compact-v1.json'});
Object.assign(experimentalFiles,{ariadosTax:'results/aichi-2026/2026-12/agent45-ariados-tax-v1.json',ariadosGeneric:'results/aichi-2026/2026-12/agent45-ariados-tax-v1.json',espathraTax:'results/aichi-2026/2026-12/agent45-espathra-tax-v2.json',espathraGeneric:'results/aichi-2026/2026-12/agent45-espathra-tax-v2.json'});
Object.assign(experimentalFiles,{azelfAbduction:'results/aichi-2026/2026-12/agent8-azelf-abduction-v1.json',azelfAbductionV2:'results/aichi-2026/2026-12/agent8-azelf-abduction-v1.json'});
Object.assign(experimentalFiles,{budewOnly:'results/aichi-2026/2026-12/agent8-budew-only-v1.json',nestOnly:'results/aichi-2026/2026-12/agent8-nest-only-v1.json'});
Object.assign(experimentalFiles,{budewThin:'results/aichi-2026/2026-12/agent8-budew-thin-v1.json',budewBridge:'results/aichi-2026/2026-12/agent8-budew-bridge-v1.json'});
Object.assign(experimentalFiles,{forestBridge:'results/aichi-2026/2026-12/agent8-forest-bridge-v1.json',forestBridgeGeneric:'results/aichi-2026/2026-12/agent8-forest-bridge-v1.json'});
Object.assign(experimentalFiles,{labLeanBreakpoint:'results/aichi-2026/2026-12/agent31-lab-lean-v1.json',leanGlassesBreakpoint:'results/aichi-2026/2026-12/agent31-lean-glasses-v1.json'});
Object.assign(experimentalFiles,{labLeanPreAttack:'results/aichi-2026/2026-12/agent31-lab-lean-v1.json',leanGlassesPreAttack:'results/aichi-2026/2026-12/agent31-lean-glasses-v1.json'});
const files = {
  lockbridge: 'results/aichi-2026/2026-11/agent31-lockbridge-shadow-rider-v1.json',
  direct: 'results/aichi-2026/2026-11/agent48-direct-horror-lockbridge-control-v1.json',
  relay: 'results/aichi-2026/2026-11/agent48-mew-relay-lockbridge-v1.json',
  wall1: 'results/aichi-2026/2026-11/agent48-safeguard-1-lockbridge-v1.json',
  wall2: 'results/aichi-2026/2026-11/agent48-safeguard-2-lockbridge-v1.json',
  wallgate:'results/aichi-2026/2026-11/agent48-wallgate-lockbridge-v1.json',
  wallrecycle:'results/aichi-2026/2026-11/agent48-wallgate-recycle-lockbridge-v1.json',
  hybrid:'results/aichi-2026/2026-11/agent48-horror-wall-hybrid-v1.json',
  endurance:'results/aichi-2026/2026-11/agent48-wallgate-endurance-v1.json',
  cleanup:'results/aichi-2026/2026-12/agent48-horror-wall-cleanup-v1.json',
  wallloop:'results/aichi-2026/2026-12/agent48-safeguard-wallloop-v1.json'
};
const read = file => JSON.parse(fs.readFileSync(path.join(root,file),'utf8'));
const git = args => cp.execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim();

function resolveOne(deck, label) {
  const resolved = resolveManifest({source:label,decks:[deck]},
    {allowEquivalentBasicEnergies:true,allowJapanesePromoHooks:true,allowMewtwoBarrierHook:['leanBarrier','leanBarrierPilot'].includes(label)}).decks[0];
  if (!resolved?.playableUnderEngine || resolved.cardIds.length!==60)
    throw new Error('Unresolved '+label+': '+JSON.stringify(resolved));
  return resolved;
}

Object.assign(experimentalFiles,{jellyLock:'results/aichi-2026/2026-12/agent17-jelly-lock-v1.json',jellyLockGeneric:'results/aichi-2026/2026-12/agent17-jelly-lock-v1.json'});
Object.assign(experimentalFiles,{dewCore:'results/aichi-2026/2026-12/agent17-life-dew-core-v1.json',dewCoreGeneric:'results/aichi-2026/2026-12/agent17-life-dew-core-v1.json'});
Object.assign(experimentalFiles,{parityBoulder:'results/aichi-2026/2026-12/agent17-parity-boulder-v1.json',parityBoulderGeneric:'results/aichi-2026/2026-12/agent17-parity-boulder-v1.json'});

Object.assign(experimentalFiles,{leanParasolCore:'results/aichi-2026/2026-12/agent37-parasol-core-v1.json',leanParasolDense:'results/aichi-2026/2026-12/agent37-parasol-dense-v1.json',leanParasolGeneric:'results/aichi-2026/2026-12/agent37-parasol-dense-v1.json'});
Object.assign(experimentalFiles,{leanParasolCoreV2:'results/aichi-2026/2026-12/agent37-parasol-core-v1.json',leanFuryBeltGeneric:'results/aichi-2026/2026-12/agent37-fury-belt-v1.json',leanFuryBelt:'results/aichi-2026/2026-12/agent37-fury-belt-v1.json',leanFuryMix:'results/aichi-2026/2026-12/agent37-fury-mix-v1.json'});
Object.assign(experimentalFiles,{leanSpreadMew:'results/aichi-2026/2026-12/agent37-spread-mew-v1.json',leanSpreadMewGeneric:'results/aichi-2026/2026-12/agent37-spread-mew-v1.json',leanSpreadCresselia:'results/aichi-2026/2026-12/agent37-spread-cresselia-v1.json',leanSpreadVoltorb:'results/aichi-2026/2026-12/agent37-spread-voltorb-v1.json',leanSpreadVoltorbGeneric:'results/aichi-2026/2026-12/agent37-spread-voltorb-v1.json'});
Object.assign(experimentalFiles,{leanStockWall:'results/aichi-2026/2026-12/agent31-lab-lean-v1.json',leanRecycler:'results/aichi-2026/2026-12/agent37-recycler-v1.json',leanRecyclerGeneric:'results/aichi-2026/2026-12/agent37-recycler-v1.json'});
Object.assign(experimentalFiles,{leanSpreadMewV2:'results/aichi-2026/2026-12/agent37-spread-mew-v1.json'});
Object.assign(experimentalFiles,{leanKeeperGeneric:'results/aichi-2026/2026-12/agent37-energy-keeper-v1.json',leanKeeperPilot:'results/aichi-2026/2026-12/agent37-energy-keeper-v1.json'});
Object.assign(experimentalFiles,{leanGoomy:'results/aichi-2026/2026-12/agent37-goomy-v1.json',leanShuppet:'results/aichi-2026/2026-12/agent37-shuppet-v1.json',leanGhostly:'results/aichi-2026/2026-12/agent37-ghostly-v1.json'});
Object.assign(experimentalFiles,{leanSmoochum:'results/aichi-2026/2026-12/agent37-smoochum-v1.json',leanSigilyph:'results/aichi-2026/2026-12/agent37-sigilyph-v1.json'});
Object.assign(experimentalFiles,{leanHilda:'results/aichi-2026/2026-12/agent37-hilda-v1.json',leanMasterBall:'results/aichi-2026/2026-12/agent37-master-ball-v1.json',leanHildaMaster:'results/aichi-2026/2026-12/agent37-hilda-master-v1.json'});
Object.assign(experimentalFiles,{moon1Generic:'results/aichi-2026/2026-12/agent31-moon-1-v1.json',moon1Pilot:'results/aichi-2026/2026-12/agent31-moon-1-v1.json',moon2Generic:'results/aichi-2026/2026-12/agent31-moon-2-v1.json',moon2Pilot:'results/aichi-2026/2026-12/agent31-moon-2-v1.json',moon1V2:'results/aichi-2026/2026-12/agent31-moon-1-v1.json',moon2V2:'results/aichi-2026/2026-12/agent31-moon-2-v1.json',moon1V3:'results/aichi-2026/2026-12/agent31-moon-1-v1.json'});
Object.assign(experimentalFiles,{phoenix2Generic:'results/aichi-2026/2026-12/agent31-phoenix-2-v1.json',phoenix2Pilot:'results/aichi-2026/2026-12/agent31-phoenix-2-v1.json',phoenix2Hand:'results/aichi-2026/2026-12/agent31-phoenix-2-v1.json',phoenix3Pilot:'results/aichi-2026/2026-12/agent31-phoenix-3-v1.json',phoenixThortonGeneric:'results/aichi-2026/2026-12/agent31-phoenix-thorton-v1.json',phoenixThortonPilot:'results/aichi-2026/2026-12/agent31-phoenix-thorton-v1.json'});
Object.assign(experimentalFiles,{compressorRondo:'results/aichi-2026/2026-12/agent31-compressor-rondo-v1.json'});
Object.assign(experimentalFiles,{counterGlassesGeneric:'results/aichi-2026/2026-12/agent31-counter-glasses-v1.json',counterGlassesPilot:'results/aichi-2026/2026-12/agent31-counter-glasses-v1.json'});
Object.assign(experimentalFiles,{lunarTrolley:'results/aichi-2026/2026-12/agent45-lunar-trolley-v1.json',lunarTrolleyGeneric:'results/aichi-2026/2026-12/agent45-lunar-trolley-v1.json',lunarPrime:'results/aichi-2026/2026-12/agent45-lunar-prime-v1.json',lunarPrimeV2:'results/aichi-2026/2026-12/agent45-lunar-prime-v1.json',lunarFlux:'results/aichi-2026/2026-12/agent45-lunar-flux-v2.json'});
Object.assign(experimentalFiles,{lunarPsystrikeGeneric:'results/aichi-2026/2026-12/agent45-lunar-psystrike-v1.json',lunarPsystrike:'results/aichi-2026/2026-12/agent45-lunar-psystrike-v1.json'});
function runPanel({raichuPilot=false,raichuDefense=false,rank=6,seed=20261130,seat=0,maxActions=450,outDir='artifacts/agent48-mew-relay',arms=Object.keys(files),pressurePolicy=false,captureTrace=true,thornsPilot=false,regidragoPilot=false,energyPromptRepair=false,stallOpponent=false,connectorV16=false,regidragoTempoV17=false,regidragoTempoV19=false,wallRecursionV18=false,wallEscapeV20=false,openingDenialV22=false,wallFirstV23=false,openingEngineV24=false,thinOpeningRescue=false,exitToolPriority=false,thinPreserveFloat=false,thinDenial=false,drawAccess=false,drawAccessTreasure=false,drawAccessHeldLele=false,drawAccessEngineArven=false,earlyControl=false,openingWonder=false,rank26Pilot=false,rank30Tactics=false,setupEntryReserve=false,rondoPassRescue=false,wallResponse=false,labPilot=false,denialPenny=false,thornsWallClock=false,terminalGust=false,costlessOpening=false,championPilot=false,goalArven=false,weaknessKit=false,openingConversion=false,prizeClosure=false,strandedEngine=false,evolutionItems=false,energyItems=false,copyDenial=false,resourceReservation=false,lockSupport=false,elixirPilot=false,alignCandidateTo=false,crossArchitecture=false,heldDrawPassRescue=false,dawnPolicy='v1',firstAttackDenial=false,firstAttackDenialV2=false,valleyBridgePilot=false,wallExitRescue=false,halaBridgePilot=false,earlyDisruptPilot=false,openingCostGuard=false,getLostPilot=false,forecastTemple=false,doorFirstFunding=false,sealDrawPass=false,wobOpening=false,commonLossRescue=false,supportEvolution=false,earlyCoreTM=false,beachLastChance=false,runwayPolicy=false,tempoSolvency=false,rank2Pilot=false,rank15Pilot=false,rank31Pilot=false,rank31Defense=false,barrierSourceAware=false,requireMatchedWeaknessKit=false,quiet=false,stockTelemetry=false,keeperPanel=false,earlyDenialPanel=false,compositePolicy=false,ironRulePanel=false}={}) {
  if(![0,1].includes(seat)||!Number.isSafeInteger(seed)||seed<0||seed>0xffffffff||
     !Number.isSafeInteger(maxActions)||maxActions<1||maxActions>1200)
    throw new Error('Invalid bounded panel parameters');
  if(firstAttackDenial&&firstAttackDenialV2)throw new Error('Choose one first-attack denial version');
  if(![false,true,'v1','v2','v3','v4','v5','v6','v7','v8','v9','v10','v11','v12','v13','v14','v15'].includes(pressurePolicy))throw new Error('Unknown policy');
  if(![false,'control','active','aggressive'].includes(getLostPilot))throw Error('unknown Get Lost pilot');
  if(!['v1','v2'].includes(dawnPolicy))throw new Error('Unknown Dawn policy');
  const policyName=pressurePolicy===true?'v1':pressurePolicy;
  if(connectorV16&&policyName!=='v15')throw new Error('v16 overlay requires v15 baseline');
  if(regidragoTempoV17&&!connectorV16)throw new Error('v17 requires v16 baseline');
  if(openingWonder&&(!drawAccess||!['reserve','prefetch'].includes(openingWonder)))throw Error('first Wonder requires drawAccess and known mode');
  if((drawAccessTreasure||drawAccessHeldLele||drawAccessEngineArven)&&!drawAccess)throw Error('draw rescue requires drawAccess');
  if(thinPreserveFloat&&!thinOpeningRescue)throw new Error('float preservation requires thin opening rescue');
  if((thinOpeningRescue||exitToolPriority||thinDenial||drawAccess)&&!regidragoTempoV17)throw new Error('thin opening rescue requires v17 baseline');
  if(regidragoTempoV19&&!regidragoTempoV17)throw new Error('v19 requires v17 baseline');
  if(wallRecursionV18&&!connectorV16)throw new Error('v18 requires v16 baseline');
  if(openingEngineV24&&!openingDenialV22)throw new Error('v24 requires v22 baseline');
  if(openingDenialV22&&!regidragoTempoV19)throw new Error('v22 requires v19 baseline');
  if(wallEscapeV20&&!wallRecursionV18)throw new Error('v20 requires v18 baseline');
  const pressure=['v3','v4','v5','v6','v7','v8','v9','v10','v11','v12','v13','v14','v15'].includes(policyName)?pressureV3:policyName==='v2'?pressureV2:pressureV1;
  fs.mkdirSync(outDir,{recursive:true});
  const field=read('results/aichi-2026/full-decklists.json');
  const source=field.decks.find(d=>d.rank===rank);
  if(!source)throw new Error('No authenticated source list for rank '+rank);
  const pin=git(['rev-parse','HEAD:vendor/twinleaf']);
  const actualPin=git(['-C','vendor/twinleaf','rev-parse','HEAD']);
  if(pin!==actualPin)throw new Error('Submodule does not match research gitlink');
  if(arms.some(a=>['fusionEcho','fusionEchoBase','fusionEchoV2'].includes(a))&&(!crossArchitecture||pressurePolicy||alignCandidateTo))throw Error('Fusion Echo requires cross-architecture mode without Shadow Rider policy or slot alignment');
  if(arms.some(a=>['phantomFang','phantomFangBase'].includes(a))&&(!crossArchitecture||pressurePolicy||alignCandidateTo))throw Error('Phantom Fang requires independent cross-architecture mode');
  if(arms.includes('malamarRondo')&&(!crossArchitecture||pressurePolicy||alignCandidateTo))throw Error('Malamar Rondo requires explicit cross-architecture mode without Shadow Rider policy or slot alignment');
  if(arms.includes('fangV16e')&&(!crossArchitecture||pressurePolicy||alignCandidateTo))throw Error('Fang requires explicit cross-architecture mode without Shadow Rider policy or slot alignment');
  if(goalArven&&!['engine','engineRetreat','engineFirst'].includes(goalArven))throw Error('Unknown goal Arven mode');
  if(championPilot&&(!['transfer','wall'].includes(championPilot)||rank!==1))throw Error('Champion pilot requires original rank 1 and valid mode');
  if(rank30Tactics&&rank!==30)throw Error('Rank30 tactics requires exact source rank 30');
  let rank26Native=null;
  if(rank26Pilot||(rank2Pilot&&!String(rank2Pilot).startsWith('native-lock'))){
    if(rank26Pilot&&rank!==26)throw Error('Rank26 pilot requires exact source rank 26');
    if(rank2Pilot&&rank!==2)throw Error('Rank2 pilot requires exact source rank 2');
    const runner=require('../../evaluation/2026-11/agent36-v3-runner.cjs');
    if(pin!==runner.V3_FIXTURE.engineCommit)throw Error('Rank26 pilot requires reviewed engine pin');
    process.env.AGENT36_TWINLEAF_COMMIT_SHA=pin;
    // Initialize pinned native registry before resolveManifest/headless.
    rank26Native=runner.loadNativeRoleDependencies({enginePin:pin});
  }
  const opponent=resolveOne(source,'Aichi original rank '+rank);
  const outcomes=[];
  const metadata={evidenceClass:'developmental generic-bot games, not competitive inference',
    researchSha:git(['rev-parse','HEAD']),twinleafGitlink:pin,rank,seed,candidateSeat:seat,maxActions,arms,raichuPilot,raichuDefense,pressurePolicy,captureTrace,thornsPilot,regidragoPilot,energyPromptRepair,stallOpponent,connectorV16,regidragoTempoV17,regidragoTempoV19,wallRecursionV18,wallEscapeV20,openingDenialV22,wallFirstV23,openingEngineV24,thinOpeningRescue,exitToolPriority,thinPreserveFloat,thinDenial,drawAccess,drawAccessTreasure,drawAccessHeldLele,drawAccessEngineArven,earlyControl,openingWonder,rank26Pilot,rank30Tactics,setupEntryReserve,rondoPassRescue,wallResponse,labPilot,denialPenny,thornsWallClock,terminalGust,costlessOpening,championPilot,goalArven,weaknessKit,openingConversion,prizeClosure,strandedEngine,evolutionItems,energyItems,copyDenial,resourceReservation,lockSupport,elixirPilot,alignCandidateTo,crossArchitecture,heldDrawPassRescue,dawnPolicy,firstAttackDenial,valleyBridgePilot,wallExitRescue,halaBridgePilot,earlyDisruptPilot,openingCostGuard,getLostPilot,forecastTemple,doorFirstFunding,sealDrawPass,wobOpening,commonLossRescue,supportEvolution,earlyCoreTM,beachLastChance,runwayPolicy,tempoSolvency,rank2Pilot,rank15Pilot,rank31Pilot,rank31Defense,barrierSourceAware};
  for(const arm of arms) {
    const armFile=files[arm]||experimentalFiles[arm];
    if(!armFile)throw new Error('Unknown arm '+arm);
    const label=arm+'-rank'+rank+'-seed'+seed+'-seat'+seat;
    let record={label,arm,rank,seed,candidateSeat:seat,sourceFile:armFile,raichuPilot,weaknessKitInstalled:false};
    let lunarAudit=[];let raichuAudit=[],moonFix=null,moonAudit=[],phoenixFix=null,phoenixAudit=[],phoenixConvertAudit=[],counterAudit=[];
    let openingAttackAudit=[],directEngineAudit=[],earlyEconomyAudit=[],compositeEvolutionAudit=[],candidateBellAudit=[],curseBridgeAudit=[],rank31Audit=[],rank31DefenseAudit=[],earlyControlAudit=[],restartAudit=[],stallOpponentAudit=[],connectorV16Audit=[],regidragoTempoV17Audit=[],wallRecursionV18Audit=[],wallEscapeV20Audit=[],wallFirstV23Audit=[],diancieAudit=[],pressureAudit=[],thornsAudit=[],engineAudit=[],enduranceAudit=[],closureAudit=[],closureV7Audit=[],regidragoAudit=[],controlAudit=[],tempoAudit=[],energyPromptAudit=[],absolAudit=[],stallAudit=[],mobilityAudit=[],rangerBreakAudit=[];
    let azelfAudit=[],azelfPublicAudit=[];let budewAudit=[];let forestBridgeAudit=[],forestPublicAudit=[];let breakpointAudit=[],preAttackAudit=[];let barbAudit=[],barbFix=null,barbPublicAudit=[];let taxAudit=[],taxPublicAudit=[];const taxMode=arm.startsWith('ariados')?'ariados':arm.startsWith('espathra')?'espathra':null;let phantomFix=null,phantomAudit=[];
    let raichuDefenseAudit=[],benchBarrierAudit=[];let stockAudit=[],stockPublic=[];let keeperFix=null,keeperCandidateAudit=[],keeperSourceAudit=[],keeperPublic=[];let earlyDenialAudit=[],earlyDenialPublic=[];let spreadAudit=[],spreadPublic=[];let thresholdAudit=[],thresholdPublic=[],furyFix=null;let parasolAudit=[],parasolPublicAudit=[];let jellyAudit=[];let dewAudit=[];let parityBoulderAudit=[];let solvencyAudit=[];let runwayAudit=[];let beachAudit=[];let memorySkipAudit=[];let pennyGuardAudit=[];let breachAudit=[];let articunoAudit=[];let articunoJointAudit=[];let patchRondoAudit=[];let acerolaAudit=[];let terminalBundleAudit=[];let resilienceAudit=[],veilFix=null;let rondoDefenseAudit=[];let horrorTempoAudit=[];let commonLossAudit=[],supportEvolutionAudit=[],earlyCoreTMAudit=[];let fusionEchoAudit=[],resourceDenialAudit=[],malamarRondoAudit=[],hammerLockAudit=[],forecastTempleAudit=[],getLostAudit=[],getLostFix=null;
    let gatekeeper=null,sealDenial=null;let rank2Bridge=null,rank15Bridge=null,rank26Bridge=null,setupEntryAudit=[],rank30TacticsAudit=[],rank30EngineAudit=[],rank30CounterAudit=[],ironRuleAudit=[],communicationAudit=[],thinStadiumAudit=[],geoStormAudit=[],guardianMobilityAudit=[],rondoPassRescueAudit=[],wallResponseAudit=[],labPilotAudit=[],solarAudit=[],solarFix=null,thornsWallClockAudit=[],terminalGustAudit=[],costlessOpeningAudit=[],championPilotAudit=null,goalArvenAudit=[],weaknessKitAudit=[],openingConversionAudit=[],prizeClosureAudit=[],gateOpeningAudit=[],strandedEngineAudit=[],evolutionItemsAudit=[],energyItemsAudit=[],copyDenialAudit=[],resourceReservationAudit=[],lockSupportAudit=[],elixirAudit=[],twoPsychicAudit=[],fangAudit=[],heldDrawPassAudit=[],sealDrawPassAudit=[],dawnAudit=[],auroraAudit=[],firstAttackAudit=[],valleyBridgeAudit=[],wallExitRescueAudit=[],halaBridgeAudit=[],earlyDisruptAudit=[],openingCostAudit=[];
    try {
      if(rank15Pilot){if(rank!==15)throw Error('rank15 source pilot requires exact source rank 15');rank15Bridge=require(rank15Pilot==='dual-lock-v2'?'../2026-12/agent31-rank15-source-v2.cjs':'../2026-12/agent31-rank15-source.cjs').createRank15Source({seat:1-seat,mode:rank15Pilot,deckIds:opponent.cardIds});}
      if(rank2Pilot){if(rank!==2)throw Error('rank2 source requires rank 2');rank2Bridge=String(rank2Pilot).startsWith('native-lock')?require('../2026-12/agent31-rank2-native-lock.cjs').createRank2Native({seat:1-seat,deckIds:opponent.cardIds,mode:rank2Pilot}):require('../2026-12/agent31-rank2-headless-bridge.cjs').createRank2Bridge({native:rank26Native,enginePin:pin,seat:1-seat,seed,mode:rank2Pilot});}
      if(rank26Pilot)rank26Bridge=require('../2026-12/agent21-rank26-headless-bridge.cjs').createRank26HeadlessBridge({native:rank26Native,enginePin:pin,seat:1-seat,seed});
      const manifest=read(armFile);
      if(arm.startsWith('phoenix'))phoenixFix=require('../2026-12/agent31-phoenix-paper.cjs').installPhoenixPaper();
       if(arm.startsWith('moon'))moonFix=require('../2026-12/agent31-moon-paper.cjs').installMoonPaper();
      const candidate=resolveOne(arm==='fangV16e'?{...manifest,cards:manifest.cards.map(c=>({...c,name:c.nativeName||c.name}))}:manifest,arm);
      if(alignCandidateTo){
        const refFile=files[alignCandidateTo]||experimentalFiles[alignCandidateTo];
        if(!refFile)throw Error('Unknown alignment reference '+alignCandidateTo);
        const reference=resolveOne(read(refFile),alignCandidateTo).cardIds;
        const {alignSlots}=require('./agent31-slot-alignment.cjs');
        const aligned=alignSlots(reference,candidate.cardIds);
        record.candidateSlotAlignment={reference:alignCandidateTo,changedSlots:aligned.reduce((n,x,i)=>n+Number(x!==reference[i]),0)};
        candidate.cardIds=aligned;
      }
      if(['leanResilienceBase','leanGardevoir','leanCharm','leanResilient'].includes(arm))veilFix=require('./agent31-loving-veil.cjs').installLovingVeilCorrection();
      if(['phantomFang','phantomFangBase'].includes(arm))phantomFix=require('./agent31-phantom-transformation-paper-hook.cjs').installPhantomTransformationCorrection();
      if(getLostPilot)getLostFix=require('../agent29-girafarig-getlost-paper-hook.cjs').installGirafarigGetLostPaperHook();
      if(['solarLine','solarGate'].includes(arm))solarFix=require('./agent31-solar-revelation.cjs').installSolarRevelationCorrection();
      if(['barbGeneric','barbLock','barbSecret','barbSecretGeneric'].includes(arm))barbFix=require('./agent45-hand-block-paper-hook.cjs').installHandBlockPaperHook();
      if(['leanFuryBeltGeneric','leanFuryBelt','leanFuryMix'].includes(arm))furyFix=require('../2026-12/agent37-threshold-defense.cjs').installFuryBeltPaper();
      if(keeperPanel)keeperFix=require('../2026-12/agent37-energy-keeper.cjs').installEnergyKeeperPaper();
      const opts={
        deckA:seat===0?candidate.cardIds:opponent.cardIds,
        deckB:seat===0?opponent.cardIds:candidate.cardIds,
        seed,maxActions,label,
        strictPromptValidation:true,
        ...(raichuPilot?require('./agent48-raichu-setup.cjs').nativeOptions(raichuPilot,1-seat):{}),
        ...(crossArchitecture?{discardEnergyPromptFallback:true,distinctAttachTargetsCorrection:true}:{}),
        supporterDecisionCorrection:true,
        forestSealSearchCorrection:true,
        battleCompressorPositiveSelectionCorrection:true,
        grandTreeFirstTurnCorrection:true,
        doubleDragonRecovery:true,
        isolatePolicyRandomness:true,
        isolatePhysicalShuffleRandomness:true,
        leleEntryAbilityLockCorrection:true,
        radiantGateLockCorrection:true,
        entryDrawLockCorrection:true,
        mimikyuApexCopycatCompatibility:true,
        mimikyuDeclaredHistoryCorrection:true,
        regidragoDeclaredHistoryCorrection:true,
        passClearsLastAttackCorrection:true,
        snorlaxRetreatStartCorrection:true,
        hisuianHeavyBallPrizeShuffleCorrection:true,
        enforceVisiblePlayLockBothSeats:true,
        visiblePlayLockBasicBenchFallback:true,
        captureStartingBoard:true,
        captureDecisionTrace:true,
        captureFullStateTrace:captureTrace,
        fullStateTraceLimits:{maxSteps:maxActions,maxDepth:64,maxNodes:50000},
        capturePublicAttackTransitions:true,
        captureFinalPublicBoard:true,
        captureHorrorHouseRootResolution:true,
        capturePoltergeistEffectTrace:true,
        ...(rank26Bridge?{onRootStoreCreated:rank26Bridge.attachStore,onRootActionDispatched:rank26Bridge.onDispatched}:{}),
        ...(rank2Bridge?{...rank2Bridge.nativeOptions,onRootStoreCreated:rank2Bridge.attachStore,onRootActionDispatched:rank2Bridge.onDispatched}:{}),
        ...(rank15Bridge?{...rank15Bridge.nativeOptions,onRootStoreCreated:rank15Bridge.attachStore}:{}),
        ...(['azelfAbduction','azelfAbductionV2'].includes(arm)?{onRootActionDispatched:(store,action,ordinal,actor,turnBefore)=>require('../2026-12/agent8-azelf-abduction.cjs').observeAbduction(store,seat,ordinal,action,turnBefore,azelfPublicAudit)}:{}),
        ...(['forestBridge','forestBridgeGeneric'].includes(arm)?{onRootActionDispatched:(store,action,ordinal,actor,turnBefore)=>require('../2026-12/agent8-forest-bridge.cjs').observeForest(store,seat,ordinal,action,turnBefore,forestPublicAudit)}:{}),
        ...(taxMode?{onRootActionDispatched:(store,action,ordinal,actor,turnBefore)=>require('./agent45-tax-pilot.cjs').observeTax(store,seat,ordinal,action,turnBefore,taxPublicAudit,taxMode)}:{}),
        ...(barbFix?{onRootActionDispatched:(store,action,ordinal,actor,turnBefore)=>require('./agent45-hand-block-v2.cjs').observePublicLock(store,seat,ordinal,action,turnBefore,barbPublicAudit)}:{}),
        ...((rank15Bridge||rank2Bridge||rank26Bridge)?{onRootActionDispatched:(...args)=>{(rank15Bridge??rank2Bridge??rank26Bridge).onDispatched(...args);if(taxMode){const [store,action,ordinal,actor,turnBefore]=args;require('./agent45-tax-pilot.cjs').observeTax(store,seat,ordinal,action,turnBefore,taxPublicAudit,taxMode);}if(barbFix){const [store,action,ordinal,actor,turnBefore]=args;require('./agent45-hand-block-v2.cjs').observePublicLock(store,seat,ordinal,action,turnBefore,barbPublicAudit);}}}:{}),
        ...((raichuPilot||pressurePolicy||thornsPilot||regidragoPilot||energyPromptRepair||stallOpponent||experimentalFiles[arm]||rank26Bridge||rank30Tactics||setupEntryReserve||costlessOpening||championPilot||goalArven||weaknessKit||openingConversion||prizeClosure||strandedEngine||heldDrawPassRescue||firstAttackDenial||valleyBridgePilot||wallExitRescue||halaBridgePilot||earlyDisruptPilot||openingCostGuard||forecastTemple||sealDrawPass||commonLossRescue||runwayPolicy||tempoSolvency||rank2Bridge||rank15Bridge||rank31Pilot||rank31Defense)?{onRootAgentsCreated:agents=>{
          if(['setup','setup2','setup3','setup4','setup5'].includes(raichuPilot)){if(![4,17].includes(rank))throw Error('Raichu source rank');raichuAudit=require('./agent48-raichu-setup.cjs').installRaichuSetup(agents[1-seat],1-seat,{v2:raichuPilot!=='setup',v3:['setup3','setup4','setup5'].includes(raichuPilot),v4:raichuPilot==='setup4'});if(raichuPilot==='setup4'){const close=require('../2026-12/agent48-raichu-close.cjs').installRaichuClose(agents[1-seat],1-seat);const rootAudit=raichuAudit;raichuAudit={setup:rootAudit,close};}if(raichuPilot==='setup5'){const templeBreak=require('../2026-12/agent48-raichu-temple-break.cjs').installRaichuTempleBreak(agents[1-seat],1-seat);raichuAudit={setup:raichuAudit,templeBreak};}}
          if(pressurePolicy)pressureAudit=pressure.installOpeningPressurePolicy(agents[seat],seat,candidate.cardIds,{protectControl:['v13','v14','v15'].includes(policyName)});
          if(['v4','v5','v6','v7','v8','v9','v10','v11','v12','v13','v14','v15'].includes(policyName))engineAudit=installEnginePilot(agents[seat],seat,candidate.cardIds,{tempo:['v10','v12','v13','v14','v15'].includes(policyName),stallResilience:['v12','v13','v14','v15'].includes(policyName),protectControl:['v13','v14','v15'].includes(policyName),regidragoTempoV17,wobOpening,radiantGateSearch:['dualGate','solarGate','labGate','labGateCarmine'].includes(arm)});
          if(['v5','v6','v7','v8','v9','v10','v11','v12','v13','v14','v15'].includes(policyName))enduranceAudit=installWallEndurancePilot(agents[seat],seat);
          if(['v6','v7','v8','v9','v10','v11','v12','v13','v14','v15'].includes(policyName))closureAudit=installWallClosurePilot(agents[seat],seat,candidate.cardIds);
          if(['v7','v8','v9','v10','v11','v12','v13','v14','v15'].includes(policyName))closureV7Audit=installWallClosureV7(agents[seat],seat,candidate.cardIds);
          if(['v8','v9','v10','v12','v13','v14','v15'].includes(policyName))controlAudit=installControlBreakPilot(agents[seat],seat,candidate.cardIds,{deferDenial:['v10','v12','v13','v14','v15'].includes(policyName),denialPenny});
          if(['v9','v10','v12','v13','v14','v15'].includes(policyName))tempoAudit=installPrizeTempoPilot(agents[seat],seat,candidate.cardIds,{singleDoorPath:['v10','v12','v13','v14','v15'].includes(policyName),protectControl:['v13','v14','v15'].includes(policyName),regidragoTempoV17,doorFirstFunding});
          if(rank31Pilot){if(rank!==31||!['baseline','lock-bomb','lock-bomb-v2','lock-bomb-v3','lock-bomb-v4','lock-bomb-v5','lock-bomb-v6'].includes(rank31Pilot))throw Error('invalid rank31 pilot');rank31Audit=rank31Pilot==='lock-bomb-v4'?require('./agent10-rank31-recovery.cjs').installRank31Recovery(agents[1-seat],1-seat):['lock-bomb-v2','lock-bomb-v3','lock-bomb-v5','lock-bomb-v6'].includes(rank31Pilot)?require('./agent10-rank31-source-v2.cjs').installRank31PilotV2(agents[1-seat],1-seat,{convergent:rank31Pilot!=='lock-bomb-v2',effectGuard:['lock-bomb-v5','lock-bomb-v6'].includes(rank31Pilot),abilityGuard:rank31Pilot==='lock-bomb-v6'}):require('./agent10-rank31-source-pilot.cjs').installRank31Pilot(agents[1-seat],1-seat,rank31Pilot);}
          if(stallOpponent&&[3,7].includes(rank))stallOpponentAudit=installStallOpponent(agents[1-seat],1-seat,rank,opponent.cardIds);
          if(regidragoPilot&&[10,12,13,14,18,20,21,27,32].includes(rank)){
            regidragoAudit=installRegidragoPilot(agents[1-seat],1-seat,opponent.cardIds,{tacticsV2:['v2','v3','v4','v5','v6','v7'].includes(regidragoPilot),engineV3:['v3','v4','v5','v6','v7'].includes(regidragoPilot),taxV7:regidragoPilot==='v7'||earlyDenialPanel});
            if(['v4','v5','v6','v7'].includes(regidragoPilot))require('./agent45-drago-opening-rescue.cjs').installDragoOpeningRescue(agents[1-seat],1-seat,regidragoAudit,{version:regidragoPilot==='v7'?'v6':regidragoPilot});
          }
          if(policyName==='v11')absolAudit=installAbsolWall(agents[seat],seat,candidate.cardIds);
          if(['v12','v13','v14','v15'].includes(policyName))stallAudit=installStallResilience(agents[seat],seat);
          if(['v13','v14','v15'].includes(policyName))mobilityAudit=installControlMobility(agents[seat],seat,{v14:['v14','v15'].includes(policyName),v15:policyName==='v15',deckIds:candidate.cardIds});
          if(['diancieStamp','diancieBelt'].includes(arm))diancieAudit=installDianciePilot(agents[seat],seat,candidate.cardIds);
          if(connectorV16)connectorV16Audit=installConnectorConversionV16(agents[seat],seat);
          if(regidragoTempoV17)regidragoTempoV17Audit=installRegidragoTempoV17(agents[seat],seat,{v19:regidragoTempoV19,v22:openingDenialV22,v24:openingEngineV24,thinOpeningRescue,exitToolPriority,thinPreserveFloat,thinDenial,drawAccess,drawAccessTreasure,drawAccessHeldLele,drawAccessEngineArven,drawAccessLeleCopies:manifest.cards.filter(c=>c.name==='Tapu Lele-GX').reduce((n,c)=>n+c.count,0)});
          if(wallRecursionV18)wallRecursionV18Audit=installWallRecursionV18(agents[seat],seat);
          if(wallEscapeV20)wallEscapeV20Audit=installWallEscapeV20(agents[seat],seat);
          if(wallFirstV23)wallFirstV23Audit=installWallFirstV23(agents[seat],seat,candidate.cardIds);
          if(['dualClefRanger','rangerHood','rangerTreasure'].includes(arm))rangerBreakAudit=installRangerBreak(agents[seat],seat,candidate.cardIds);
          if(arm==='dualRestart')restartAudit=installRestartPilot(agents[seat],seat);
          if(earlyControl)earlyControlAudit=installEarlyControl(agents[seat],seat);
          if(openingWonder)installFirstTurnWonder(agents[seat],seat,regidragoTempoV17Audit,{mode:openingWonder});
          if(['lunarTrolley','lunarPrime'].includes(arm))lunarAudit=require('../2026-12/agent45-lunar-pilot.cjs').installLunar(agents[seat],seat,{trolley:arm==='lunarTrolley'});
          if(['lunarPrimeV2','lunarFlux','lunarPsystrikeGeneric'].includes(arm))lunarAudit=require('../2026-12/agent45-lunar-flux.cjs').installLunarV2(agents[seat],seat);
          if(arm==='lunarPsystrike')lunarAudit=require('../2026-12/agent45-lunar-psystrike.cjs').installLunarPsystrike(agents[seat],seat);
          if(arm==='fangV16e')fangAudit=require('../2026-12/agent13-fang-native-pilot.cjs').installFangPilot(agents[seat],seat,{directAware:true,directTempo:true,directPiers:true,directAttack:true,directOpening:true,directHybrid:true,directEconomy:true});
          if(arm==='phantomFang')phantomAudit=require('./agent31-phantom-fang-pilot.cjs').installPhantomFang(agents[seat],seat);
          if(arm==='fusionEcho')fusionEchoAudit=require('./agent31-fusion-echo-pilot.cjs').installFusionEcho(agents[seat],seat);
          if(arm==='fusionEchoV2')fusionEchoAudit=require('./agent31-fusion-echo-pilot-v2.cjs').installFusionEcho(agents[seat],seat);
          if(energyPromptRepair)energyPromptAudit=agents.map((agent,i)=>installEnergyPromptRepair(agent,i));
          if(['trolley','trolleyIncense','catchIncense'].includes(arm))setupEntryAudit=require('../2026-12/agent21-trolley-setup-pilot.cjs').installTrolleySetup(agents[seat],seat,{trolleyEnabled:arm!=='catchIncense'});
          if(arm==='kangaskhan')setupEntryAudit=require('../2026-12/agent21-kangaskhan-pilot.cjs').installKangaskhanPilot(agents[seat],seat);
          if(setupEntryReserve)setupEntryAudit=require('../2026-12/agent21-setup-entry-reserve.cjs').installSetupEntryReserve(agents[seat],seat);
          if(rondoPassRescue)rondoPassRescueAudit=require('./agent31-rondo-pass-rescue.cjs').installRondoPassRescue(agents[seat],seat);
          if(wallResponse)wallResponseAudit=require('./agent31-wall-response.cjs').installWallResponse(agents[seat],seat,{v2:wallResponse==='v2'||wallResponse==='electrikeReserve',electrike:wallResponse==='electrikeReserve',reserve:wallResponse==='electrikeReserve',wallCopies:candidate.cardIds.filter(c=>c==='Mimikyu PAL').length});
          if(labPilot)labPilotAudit=require('./agent31-lab-pilot.cjs').installLabPilot(agents[seat],seat,candidate.cardIds,{electrike:labPilot==='electrike'});
          if(solarFix)solarAudit=require('./agent31-solar-pilot.cjs').installSolarPilot(agents[seat],seat,{gate:arm==='solarGate'});
          if(thornsWallClock)thornsWallClockAudit=require('./agent31-thorns-wall-clock.cjs').installThornsWallClock(agents[seat],seat);
          if(costlessOpening)costlessOpeningAudit=require('./agent31-costless-opening.cjs').installCostlessOpening(agents[seat],seat);
          if(terminalGust)terminalGustAudit=require('./agent31-terminal-gust.cjs').installTerminalGust(agents[seat],seat);
          if(goalArven)goalArvenAudit=require('./agent31-goal-arven.cjs').installGoalArven(agents[seat],seat,{retreatGuard:goalArven==='engineRetreat',prioritizeHost:goalArven==='engineFirst'});
          if(weaknessKit&&['leanMimeStock','leanMimePilot','leanMimeGuarded','leanMimeLabStock','leanMimeLabGuarded','counterGlassesGeneric','counterGlassesPilot','compressorRondo','phoenix2Generic','phoenix2Pilot','phoenix2Hand','phoenix3Pilot','phoenixThortonGeneric','phoenixThortonPilot','moon1Generic','moon1Pilot','moon2Generic','moon2Pilot','moon1V2','moon2V2','moon1V3','leanIronRuleStock','leanIronRule','leanSmoochum','leanSigilyph','leanHilda','leanMasterBall','leanHildaMaster','leanGoomy','leanShuppet','leanGhostly','leanKeeperGeneric','leanKeeperPilot','leanSpreadMewV2','leanStockWall','leanRecycler','leanRecyclerGeneric','leanSpreadMew','leanSpreadMewGeneric','leanSpreadCresselia','leanSpreadVoltorb','leanSpreadVoltorbGeneric','leanParasolCoreV2','leanFuryBeltGeneric','leanFuryBelt','leanFuryMix','leanThinHold','leanThinLab','leanBarrier','leanBarrierPilot','leanComm1','leanComm2','leanComm2Stock','leanParasolCore','leanParasolDense','leanParasolGeneric','jellyLock','jellyLockGeneric','dewCore','dewCoreGeneric','parityBoulder','parityBoulderGeneric','azelfAbduction','azelfAbductionV2','budewOnly','nestOnly','budewThin','budewBridge','forestBridge','forestBridgeGeneric','leanGeo','leanGeoPilot','leanGuardian','leanGuardianElixirPilot','leanGuardianElixir','leanGuardianControl','leanEarlyEconomy','leanBell','compactBell','curse2','curse3','curse3Safe','leanKaren','leanBrock','compactFaba','compactDrawBridge','espathraActiveTax','espathraCompact','espathraCompactGeneric','labLeanBreakpoint','leanGlassesBreakpoint','labLeanPreAttack','leanGlassesPreAttack','ariadosTax','ariadosGeneric','espathraTax','espathraGeneric','barbLock','barbGeneric','barbSecret','barbSecretGeneric','leanBeach','leanDraw4','leanBeachDraw','memorySkip','memorySkipGeneric','labLeanPennyGuard','breachTwoPennyGuard','breachGeneric','breachOne','breachTwo','breachTwoGeneric','articunoBridge','articunoJoint','patchRondo','patchRondoNative','patchRondoDeferred','patchRondoConnector','patchRondo4','rondoDensityControl','patchRondoValley2','patchRondoFront','leanAcerola','leanAcerolaPlan','leanTerminalBundle','leanResilienceBase','leanGardevoir','leanCharm','leanResilient','leanRondoDefense','leanParallel','leanHorror','leanHorrorPlan','wobLock','hammerLock','wobHammer','fabaLoop','megatonFabaLoop','earlyDisrupt','earlyJelly','halaDensity','tagBridge','valleyBridge','valleyDensity','labLean','labLeanSealDenial','leanGlasses','leanHoopa','leanShake','leanSoda','leanShakeSoda','leanLetter','leanEnergySwitch','leanLetterSwitch','leanMewRondo','leanCapsule','leanMewCapsule','leanLady','leanKlara','leanLadyKlara','leanElixir','leanElixirSwitch','leanSwitchBoss','leanRapidash','leanJet','dawnZacian','dawnCresselia','dawnBoth','aurora'].includes(arm)){weaknessKitAudit=require('./agent31-weakness-kit.cjs').installWeaknessKit(agents[seat],seat,{hoopa:arm==='leanHoopa',defended:weaknessKit==='defended'});record.weaknessKitInstalled=true;}
          if(openingConversion)openingConversionAudit=require('./agent31-opening-conversion.cjs').installOpeningConversion(agents[seat],seat);
          if(prizeClosure)prizeClosureAudit=require('./agent31-prize-closure.cjs').installPrizeClosure(agents[seat],seat,{seal:['seal','combined'].includes(prizeClosure),closure:['closure','combined'].includes(prizeClosure)});
          if(['labGate','labCarmine','labGateCarmine'].includes(arm))gateOpeningAudit=require('./agent31-gate-opening.cjs').installGateOpening(agents[seat],seat,{gate:arm!=='labCarmine',carmine:arm!=='labGate'});
          if(evolutionItems&&['leanShake','leanSoda','leanShakeSoda'].includes(arm))evolutionItemsAudit=require('./agent31-evolution-items.cjs').installEvolutionItems(agents[seat],seat);
          if(energyItems&&['leanLetter','leanEnergySwitch','leanLetterSwitch','leanElixirSwitch','leanSwitchBoss'].includes(arm))energyItemsAudit=require('./agent31-energy-items.cjs').installEnergyItems(agents[seat],seat,{energyCopies:manifest.cards.filter(c=>c.name==='Psychic Energy').reduce((n,c)=>n+c.count,0)});
          if(copyDenial&&['leanMewRondo','leanCapsule','leanMewCapsule'].includes(arm))copyDenialAudit=require('./agent31-copy-denial.cjs').installCopyDenial(agents[seat],seat,{mew:arm!=='leanCapsule',capsule:arm!=='leanMewRondo'});
          if(resourceReservation)resourceReservationAudit=require('./agent31-resource-reservation.cjs').installResourceReservation(agents[seat],seat,{seal:['seal','both'].includes(resourceReservation),sealHost:['seal','both','host','guarded'].includes(resourceReservation),goalMode:['seal','both'].includes(resourceReservation)?'legacy':resourceReservation==='guarded'?'guarded':'off',prime:['prime','both'].includes(resourceReservation),energyCopies:manifest.cards.filter(c=>c.name==='Psychic Energy').reduce((n,c)=>n+c.count,0)});
          if(lockSupport&&['leanLady','leanKlara','leanLadyKlara'].includes(arm))lockSupportAudit=require('./agent31-lock-resilient-support.cjs').installLockResilientSupport(agents[seat],seat,{lady:arm!=='leanKlara',klara:arm!=='leanLady',energyCopies:manifest.cards.filter(c=>c.name==='Psychic Energy').reduce((n,c)=>n+c.count,0)});
          if(elixirPilot&&['leanGuardianElixirPilot','leanGuardianElixir','leanGuardianControl','leanElixir','leanElixirSwitch','leanRapidash','leanJet','dawnZacian','dawnCresselia'].includes(arm))elixirAudit=require('./agent31-elixir.cjs').installElixir(agents[seat],seat,{energyCopies:manifest.cards.filter(c=>c.name==='Psychic Energy').reduce((n,c)=>n+c.count,0)});
          if(['leanRapidash','leanJet'].includes(arm)){const t=require('./agent31-two-psychic.cjs');twoPsychicAudit=t.installTwoPsychic(agents[seat],seat,{name:arm==='leanRapidash'?t.RAPID:t.JET});}
          if(strandedEngine)strandedEngineAudit=require('./agent31-stranded-engine.cjs').installStrandedEngine(agents[seat],seat,{hood:['hood','combined'].includes(strandedEngine),fund:['fund','combined'].includes(strandedEngine)});
          if(firstAttackDenial||firstAttackDenialV2)firstAttackAudit=require('./agent31-first-attack-denial.cjs').installFirstAttackDenial(agents[seat],seat,{minMissing:firstAttackDenialV2?2:1});
          if(heldDrawPassRescue)heldDrawPassAudit=require('./agent31-held-draw-pass.cjs').installHeldDrawPass(agents[seat],seat);
          if(sealDrawPass)sealDrawPassAudit=require('../2026-12/agent21-seal-draw-pass.cjs').installSealDrawPass(agents[seat],seat,manifest.cards);
          if(valleyBridgePilot)valleyBridgeAudit=require('./agent31-valley-bridge.cjs').installValleyBridge(agents[seat],seat);
          if(wallExitRescue)wallExitRescueAudit=require('./agent31-wall-exit-rescue.cjs').installWallExitRescue(agents[seat],seat,wallExitRescue);
          if(halaBridgePilot)halaBridgeAudit=require('./agent31-hala-bridge.cjs').installHalaBridge(agents[seat],seat);
          if(earlyDisruptPilot)earlyDisruptAudit=require('./agent31-early-disrupt.cjs').installEarlyDisrupt(agents[seat],seat,earlyDisruptPilot);
          if(openingCostGuard)openingCostAudit=require('./agent31-opening-cost-guard.cjs').installOpeningCostGuard(agents[seat],seat,openingCostGuard);
          if(['dawnZacian','dawnCresselia','dawnBoth'].includes(arm))dawnAudit=(dawnPolicy==='v2'?require('./agent10-dawn-acceleration-v2.cjs').installDawnV2:require('./agent10-dawn-acceleration.cjs').installDawnAcceleration)(agents[seat],seat,{zacian:arm!=='dawnCresselia',cresselia:arm!=='dawnZacian'});
          if(arm==='aurora')auroraAudit=require('./agent10-aurora.cjs').installAurora(agents[seat],seat);
          if(getLostPilot&&getLostPilot!=='control')getLostAudit=require('./agent45-get-lost-pilot.cjs').installGetLostPilot(agents[seat],seat,{aggressive:getLostPilot==='aggressive'});
           if(['compactFaba','fabaLoop','megatonFabaLoop'].includes(arm))resourceDenialAudit=require('./agent45-resource-denial.cjs').installResourceDenial(agents[seat],seat,{v2:arm==='compactFaba'});
           if(['malamarRondo','malamarRondoV2'].includes(arm))malamarRondoAudit=require('../2026-12/agent21-malamar-rondo.cjs').installMalamarRondo(agents[seat],seat,{v2:arm==='malamarRondoV2'});
           if(['hammerLock','wobHammer'].includes(arm))hammerLockAudit=require('../2026-12/agent21-hammer-lock.cjs').installHammerLock(agents[seat],seat);
           if(['leanMimePilot','leanMimeGuarded','leanMimeLabGuarded'].includes(arm))benchBarrierAudit=require('../2026-12/agent48-bench-barrier.cjs').installBenchBarrier(agents[seat],seat,{guarded:arm!=='leanMimePilot'});
           if(raichuDefense&&raichuDefense!=='coreOnly')raichuDefenseAudit=require('../2026-12/agent48-raichu-defense.cjs').installRaichuDefense(agents[seat],seat,{temple:raichuDefense!=='cut',wob:raichuDefense==='full',cut:raichuDefense==='full'||raichuDefense==='cut'});
           if(['core','coreOnly'].includes(raichuDefense)){const core=require('../2026-12/agent48-raichu-core-cut.cjs').installRaichuCoreCut(agents[seat],seat);raichuDefenseAudit={temple:raichuDefenseAudit,core};}
           if(forecastTemple)forecastTempleAudit=require('./agent31-forecast-temple.cjs').installForecastTemple(agents[seat],seat);
           if(championPilot)championPilotAudit=require('./agent31-champion-mirror-pilot.cjs').installChampionPilot(agents[1-seat],1-seat,opponent.cardIds,championPilot);
          if(commonLossRescue)commonLossAudit=require('./agent31-common-loss-rescue.cjs').installCommonLossRescue(agents[seat],seat,commonLossRescue);
          if(arm==='leanBrigetteRoles')supportEvolutionAudit=require('./agent31-brigette-role-policy.cjs').installBrigetteRoles(agents[seat],seat);
          if(supportEvolution&&['leanBrigette','leanBreeder','leanSupportEvolution'].includes(arm))supportEvolutionAudit=require('./agent31-support-evolution.cjs').installSupportEvolution(agents[seat],seat);
          if(arm==='leanAcerolaPlan')acerolaAudit=require('./agent31-acerola-denial.cjs').installAcerolaDenial(agents[seat],seat);
          if(arm==='leanTerminalBundle')terminalBundleAudit=require('./agent31-terminal-bundle.cjs').installTerminalBundle(agents[seat],seat);
          if(['leanGardevoir','leanCharm','leanResilient'].includes(arm))resilienceAudit=require('./agent31-attack-resilience.cjs').installAttackResilience(agents[seat],seat,{gardevoir:arm!=='leanCharm',charm:arm!=='leanGardevoir'});
          if(['leanRondoDefense','leanParallel'].includes(arm))rondoDefenseAudit=require('./agent31-rondo-defense.cjs').installRondoDefense(agents[seat],seat);
          if(arm==='leanHorrorPlan')horrorTempoAudit=require('./agent31-horror-tempo.cjs').installHorrorTempo(agents[seat],seat);
           if(beachLastChance)beachAudit=agents.map((a,i)=>require('./agent31-beach-lastchance.cjs').installBeachLastChance(a,i));
           if(arm==='counterGlassesPilot')counterAudit=require('../2026-12/agent31-counter-pilot.cjs').installCounterPilot(agents[seat],seat);
            if(['phoenix2Pilot','phoenix3Pilot','phoenixThortonGeneric','phoenixThortonPilot'].includes(arm))phoenixAudit=require('../2026-12/agent31-phoenix-pilot.cjs').installPhoenixPilot(agents[seat],seat);
            if(arm==='phoenix2Hand')phoenixAudit=require('../2026-12/agent31-phoenix-hand-pilot.cjs').installPhoenixPilot(agents[seat],seat);
            if(arm==='phoenixThortonPilot')phoenixConvertAudit=require('../2026-12/agent31-phoenix-convert.cjs').installPhoenixConvert(agents[seat],seat);
            if(['moon1Pilot','moon2Pilot'].includes(arm))moonAudit=require('../2026-12/agent31-moon-pilot.cjs').installMoonPilot(agents[seat],seat);
           if(['moon1V2','moon2V2','moon1V3'].includes(arm))moonAudit=require('../2026-12/agent31-moon-pilot-v2.cjs').installMoonPilotV2(agents[seat],seat,manifest,{conservative:arm==='moon1V3'});
           if(arm==='memorySkip')memorySkipAudit=require('./agent31-memory-skip.cjs').installMemorySkip(agents[seat],seat);
           if(['labLeanPennyGuard','breachTwoPennyGuard'].includes(arm))pennyGuardAudit=require('./agent31-penny-opportunity.cjs').installPennyOpportunity(agents[seat],seat);
           if(['breachOne','breachTwo'].includes(arm))breachAudit=require('./agent31-dimension-breach.cjs').installBreach(agents[seat],seat);
           if(['articunoBridge','articunoJoint'].includes(arm))articunoAudit=require('./agent50-articuno-bridge.cjs').installArticuno(agents[seat],seat);
           if(arm==='articunoJoint')articunoJointAudit=require('./agent50-articuno-joint.cjs').installJoint(agents[seat],seat,manifest);
           if(['patchRondoNative','patchRondoDeferred','patchRondoConnector','patchRondo4','patchRondoValley2','patchRondoFront'].includes(arm))patchRondoAudit=require('./agent50-patch-rondo.cjs').installPatchRondo(agents[seat],seat,{deferAttack:arm!=='patchRondoNative',connector:['patchRondoConnector','patchRondo4','patchRondoValley2','patchRondoFront'].includes(arm)});
          if(arm==='barbLock')barbAudit=require('./agent45-hand-block.cjs').installHandBlock(agents[seat],seat);
          if(arm==='barbSecret')barbAudit=require('./agent45-hand-block-v2.cjs').installHandBlockV2(agents[seat],seat);
          if(['ariadosTax','espathraTax','espathraCompact','espathraGatekeeper','espathraGatekeeperV2','espathraGatekeeperGeneric','espathraActiveTax'].includes(arm))taxAudit=require('./agent45-tax-pilot.cjs').installTax(agents[seat],seat,taxMode,['espathraCompact','espathraGatekeeper','espathraGatekeeperV2','espathraGatekeeperGeneric'].includes(arm)?{copies:1,compact:true}:arm==='espathraActiveTax'?{activeTax:true}:{});
          if(arm.endsWith('Breakpoint'))breakpointAudit=require('./agent45-rondo-breakpoint.cjs').installBreakpoint(agents[seat],seat);
          if(arm.endsWith('PreAttack'))preAttackAudit=require('./agent45-pre-attack-engine.cjs').installPreAttackEngine(agents[seat],seat);
          if(earlyCoreTM)earlyCoreTMAudit=require('./agent31-early-core-tm.cjs').installEarlyCoreTM(agents[seat],seat,{tm:earlyCoreTM==='tm'});
           if(runwayPolicy)runwayAudit=require('./agent31-resource-runway.cjs').installRunway(agents[seat],seat);
           if(tempoSolvency)solvencyAudit=require('./agent31-tempo-solvency.cjs').installSolvency(agents[seat],seat,tempoSolvency);
           if(arm==='leanEarlyEconomy'||compositePolicy)earlyEconomyAudit=require('./agent10-early-economy.cjs').installEarlyEconomy(agents[seat],seat);
           if(['compactBell','leanBell'].includes(arm))candidateBellAudit=require('./agent10-candidate-bell.cjs').installCandidateBell(agents[seat],seat);
           if(['curse2','curse3','curse3Safe'].includes(arm))curseBridgeAudit=require('./agent10-cursed-bridge.cjs').installCursedBridge(agents[seat],seat,{stage2:arm!=='curse2',engineFirst:arm==='curse3Safe'});
           if(rank31Defense)rank31DefenseAudit=require('./agent10-rank31-reserve.cjs').installRank31Defense(agents[seat],seat,rank31Defense);
           if(rank2Bridge)rank2Bridge.attachAgent(agents[1-seat]);
           if(rank15Bridge)rank15Bridge.attachAgent(agents[1-seat]);
           if(rank26Bridge)rank26Bridge.attachAgent(agents[1-seat]);
          if(rank30Tactics){
            if(['engine','engine2','engine2counter','engine3','engine4copycat'].includes(rank30Tactics))rank30EngineAudit=require('../2026-12/agent8-rank30-native-engine.cjs').installRank30Engine(agents[1-seat],1-seat,{reserveV2:rank30Tactics!=='engine',recoveryV3:rank30Tactics==='engine3',copycatV4:rank30Tactics==='engine4copycat'});
            rank30TacticsAudit=require('../2026-12/agent8-rank30-native-tactics.cjs').installRank30Tactics(agents[1-seat],1-seat,{beforeAttack:['engine2','engine2counter','engine3','engine4copycat'].includes(rank30Tactics)?rank30EngineAudit.beforeAttack:undefined,recoveryV3:rank30Tactics==='engine3',reflectionAware:barrierSourceAware,copycatV4:rank30Tactics==='engine4copycat'});
            if(rank30Tactics==='engine2counter')rank30CounterAudit=require('../2026-12/agent8-rank30-counter.cjs').installRank30Counter(agents[seat],seat);
          }
          if(['leanComm1','leanComm2'].includes(arm))communicationAudit=require('./agent10-communication.cjs').installCommunication(agents[seat],seat);
          if(['leanThinHold','leanThinLab'].includes(arm))thinStadiumAudit=require('./agent10-thin-stadium.cjs').installThinStadium(agents[seat],seat,arm==='leanThinLab'?'lab':'hold');
          if(arm==='leanBarrierPilot')require('./agent10-barrier-pilot.cjs').installBarrierPilot(agents[seat],seat);
          if(arm==='leanGeoPilot')geoStormAudit=require('./agent10-geo-storm.cjs').installGeoStorm(agents[seat],seat);
          if(['azelfAbduction','azelfAbductionV2'].includes(arm))azelfAudit=require('../2026-12/agent8-azelf-abduction.cjs').installAbduction(agents[seat],seat,{v2:arm==='azelfAbductionV2'});
          if(['budewOnly','budewThin','budewBridge'].includes(arm))budewAudit=require('../2026-12/agent8-budew-bridge.cjs').installBudewBridge(agents[seat],seat,{copies:arm==='budewBridge'?2:1});
          if(arm==='forestBridge')forestBridgeAudit=require('../2026-12/agent8-forest-bridge.cjs').installForestBridge(agents[seat],seat);
          if(arm==='leanGuardianElixirPilot')guardianMobilityAudit=require('./agent10-guardian-mobility.cjs').installGuardianMobility(agents[seat],seat);
          if(arm==='jellyLock')jellyAudit=require('../2026-12/agent17-jelly-lock.cjs').installJellyLock(agents[seat],seat,manifest);
          if(arm==='dewCore')dewAudit=require('../2026-12/agent17-life-dew.cjs').installDewCore(agents[seat],seat);
          if(arm==='parityBoulder')parityBoulderAudit=require('../2026-12/agent17-parity-boulder.cjs').installParityBoulder(agents[seat],seat,manifest);
          if(['leanStockWall','leanRecycler'].includes(arm))stockAudit=require('../2026-12/agent37-stock-wall.cjs').installStockWall(agents[seat],seat);
          if(arm==='leanSpreadMewV2')spreadAudit=require('../2026-12/agent37-opening-spread.cjs').installSpread(agents[seat],seat,'mew','v2');
          if(['leanSpreadMew','leanSpreadCresselia','leanSpreadVoltorb'].includes(arm))spreadAudit=require('../2026-12/agent37-opening-spread.cjs').installSpread(agents[seat],seat,arm==='leanSpreadMew'?'mew':arm==='leanSpreadCresselia'?'cresselia':'voltorb');
          if(['leanParasolCoreV2','leanFuryBelt','leanFuryMix'].includes(arm))thresholdAudit=require('../2026-12/agent37-threshold-defense.cjs').installThreshold(agents[seat],seat,arm==='leanParasolCoreV2'?'shield':arm==='leanFuryBelt'?'belt':'mix');
          if(['leanParasolCore','leanParasolDense'].includes(arm))parasolAudit=require('../2026-12/agent37-parasol-shield.cjs').installParasol(agents[seat],seat);
          if(thornsPilot&&[6,24,29].includes(rank))thornsAudit=(thornsPilot==='v4'?installThornsPilotV4:thornsPilot==='v3'?installThornsPilotV3:thornsPilot==='v2'?installThornsPilotV2:installThornsPilot)(agents[1-seat],1-seat);
          if(keeperPanel&&[6,24,29].includes(rank))keeperSourceAudit=require('../2026-12/agent37-keeper-pilot.cjs').installKeeperAwareThorns(agents[1-seat],1-seat);
          if(arm==='leanKeeperPilot')keeperCandidateAudit=require('../2026-12/agent37-keeper-pilot.cjs').installKeeperPilot(agents[seat],seat);
          if(compositePolicy)compositeEvolutionAudit=require('./agent10-rank31-evolution-guard.cjs').installEvolutionGuard(agents[seat],seat);
          if(['leanSmoochum','leanSigilyph'].includes(arm))openingAttackAudit=require('../2026-12/agent37-opening-attack-pilot.cjs').installOpeningAttack(agents[seat],seat,arm);
          if(['leanHilda','leanMasterBall','leanHildaMaster'].includes(arm))directEngineAudit=require('../2026-12/agent37-direct-engine-pilot.cjs').installDirectEngine(agents[seat],seat);
          if(['leanGoomy','leanShuppet','leanGhostly'].includes(arm))earlyDenialAudit=require('../2026-12/agent37-early-denial-pilot.cjs').installEarlyDenial(agents[seat],seat,arm);
        }}:{})
      };
      if(['labLeanGatekeeper','espathraGatekeeper','labLeanGatekeeperV2','espathraGatekeeperV2'].includes(arm)){
        gatekeeper=require('../2026-12/agent31-gatekeeper.cjs').createGatekeeper({seat,deckIds:candidate.cardIds,mode:(arm.startsWith('espathra')?'jacq':'bridge')+(arm.endsWith('V2')?'-v2':'')});
        const storeHook=opts.onRootStoreCreated,agentHook=opts.onRootAgentsCreated,dispatchHook=opts.onRootActionDispatched;
        opts.onRootStoreCreated=(...args)=>{storeHook?.(...args);gatekeeper.attachStore(args[0]);};
        opts.onRootAgentsCreated=(agents)=>{agentHook?.(agents);gatekeeper.attachAgent(agents[seat]);};
        opts.onRootActionDispatched=(...args)=>{dispatchHook?.(...args);gatekeeper.onDispatched(...args);};
      }
      if(arm==='labLeanSealDenial'){
        sealDenial=require('../2026-12/agent31-seal-denial.cjs').installSealDenial({seat,deckIds:candidate.cardIds});
        const storeHook=opts.onRootStoreCreated,agentHook=opts.onRootAgentsCreated,dispatchHook=opts.onRootActionDispatched;
        opts.onRootStoreCreated=(...args)=>{storeHook?.(...args);sealDenial.attachStore(args[0]);};
        opts.onRootAgentsCreated=(agents)=>{agentHook?.(agents);sealDenial.attachAgent(agents[seat]);};
        opts.onRootActionDispatched=(...args)=>{dispatchHook?.(...args);sealDenial.onDispatched(...args);};
      }
      if(['leanParasolCore','leanParasolDense','leanParasolGeneric'].includes(arm)){const hook=opts.onRootActionDispatched;opts.onRootActionDispatched=(...args)=>{hook?.(...args);const [store,action,ordinal,actor,turnBefore]=args;require('../2026-12/agent37-parasol-shield.cjs').observeParasol(store,seat,ordinal,action,turnBefore,parasolPublicAudit);};}
      if(['leanParasolCoreV2','leanFuryBeltGeneric','leanFuryBelt','leanFuryMix'].includes(arm)){const hook=opts.onRootActionDispatched;opts.onRootActionDispatched=(...args)=>{hook?.(...args);const [store,action,ordinal,actor,turnBefore]=args;require('../2026-12/agent37-threshold-defense.cjs').observeThreshold(store,seat,ordinal,action,turnBefore,thresholdPublic);};}
      if(['leanSpreadMewV2','leanSpreadMew','leanSpreadMewGeneric','leanSpreadCresselia','leanSpreadVoltorb','leanSpreadVoltorbGeneric'].includes(arm)){const hook=opts.onRootActionDispatched;opts.onRootActionDispatched=(...args)=>{hook?.(...args);const [store,action,ordinal,actor,turnBefore]=args;require('../2026-12/agent37-opening-spread.cjs').observeSpread(store,seat,ordinal,action,turnBefore,spreadPublic);};}
      if(stockTelemetry&&['labLean','leanStockWall','leanRecycler','leanRecyclerGeneric','leanKeeperGeneric','leanKeeperPilot'].includes(arm)&&[6,24,29].includes(rank)){const hook=opts.onRootActionDispatched;opts.onRootActionDispatched=(...args)=>{hook?.(...args);const [store,action,ordinal,actor,turnBefore]=args;require('../2026-12/agent37-stock-wall.cjs').observeStock(store,seat,ordinal,action,turnBefore,stockPublic);};}
      if(phoenixFix){const sh=opts.onRootStoreCreated;opts.onRootStoreCreated=(...args)=>{sh?.(...args);phoenixFix.attachStore(args[0]);};}
       if(moonFix){const sh=opts.onRootStoreCreated;opts.onRootStoreCreated=(...args)=>{sh?.(...args);moonFix.attachStore(args[0]);};}
      if(keeperFix){const sh=opts.onRootStoreCreated,dh=opts.onRootActionDispatched;opts.onRootStoreCreated=(...args)=>{sh?.(...args);keeperFix.attachStore(args[0]);};opts.onRootActionDispatched=(...args)=>{dh?.(...args);require('../2026-12/agent37-keeper-pilot.cjs').observeKeeper(args[0],seat,args[2],keeperPublic);};}
      if(ironRulePanel){const ah=opts.onRootAgentsCreated;opts.onRootAgentsCreated=agents=>{ah?.(agents);const iron=require('./agent10-iron-rule.cjs');if(arm==='leanIronRule')ironRuleAudit=iron.installIronRule(agents[seat],seat);for(const z of [0,1])iron.installAttackLockGuard(agents[z],z);};}
      if(earlyDenialPanel){const dh=opts.onRootActionDispatched;opts.onRootActionDispatched=(...args)=>{dh?.(...args);require('../2026-12/agent37-early-denial-pilot.cjs').observeEarlyDenial(args[0],seat,args[2],earlyDenialPublic);};}
      const game=rank31Pilot?require('./agent10-rank31-source-pilot.cjs').withRank31Paper(()=>runMatch(opts)):runMatch(opts);
      if(requireMatchedWeaknessKit&&(!weaknessKit||!record.weaknessKitInstalled))throw Error('Requested matched weakness-kit was not installed for '+arm);
      closureAudit=[...closureAudit,...closureV7Audit].sort((a,b)=>a.turn-b.turn);
      const {fullStateTrace,fullStateTraceText,...rest}=game;
      fs.writeFileSync(path.join(outDir,label+'.game.json'),JSON.stringify({...rest,weaknessKitInstalled:record.weaknessKitInstalled,...(gatekeeper?{gatekeeperAudit:gatekeeper.audit}:{}),...(sealDenial?{sealDenialAudit:sealDenial.audit}:{}),...(rank15Bridge?{rank15Audit:rank15Bridge.audit,rank15Public:rank15Bridge.public}:{}),...(rank31Pilot?{rank31Audit}:{}),...(rank31Defense?{rank31DefenseAudit}:{}),...(['curse2','curse3','curse3Safe'].includes(arm)?{curseBridgeAudit}:{}),...(arm==='leanEarlyEconomy'?{earlyEconomyAudit}:{}),...(['compactBell','leanBell'].includes(arm)?{candidateBellAudit}:{}),...(runwayPolicy?{runwayAudit}:{}),...(tempoSolvency?{solvencyAudit}:{}),...(rank2Bridge?{rank2Audit:rank2Bridge.audit}:{}),...(arm.endsWith('Breakpoint')?{breakpointAudit}:{}),...(arm.endsWith('PreAttack')?{preAttackAudit}:{}),...(taxMode?{taxAudit,taxPublicAudit}:{}),...(['barbLock','barbSecret'].includes(arm)?{barbAudit}:{}),...(barbFix?{barbPaperAudit:barbFix.audit,barbPublicAudit}:{}),...(beachLastChance?{beachAudit}:{}),...(arm==='memorySkip'?{memorySkipAudit}:{}),...(['labLeanPennyGuard','breachTwoPennyGuard'].includes(arm)?{pennyGuardAudit}:{}),...(['breachOne','breachTwo'].includes(arm)?{breachAudit}:{}),...(['fusionEcho','fusionEchoV2'].includes(arm)?{fusionEchoAudit}:{}),...(['compactFaba','fabaLoop','megatonFabaLoop'].includes(arm)?{resourceDenialAudit}:{}),...(getLostPilot?{getLostAudit}:{}),...(['hammerLock','wobHammer'].includes(arm)?{hammerLockAudit}:{}),...(['malamarRondo','malamarRondoV2'].includes(arm)?{malamarRondoAudit}:{}),...(forecastTemple?{forecastTempleAudit}:{}),pressureAudit,thornsAudit,engineAudit,enduranceAudit,closureAudit,regidragoAudit,controlAudit,tempoAudit,energyPromptAudit,absolAudit,stallAudit,mobilityAudit,stallOpponentAudit,connectorV16Audit,regidragoTempoV17Audit,wallRecursionV18Audit,wallEscapeV20Audit,wallFirstV23Audit,diancieAudit,rangerBreakAudit,restartAudit,earlyControlAudit,...(rondoPassRescue?{rondoPassRescueAudit}:{}),...(wallResponse?{wallResponseAudit}:{}),...(labPilot?{labPilotAudit}:{}),...(solarFix?{solarAudit,solarRevelationAudit:solarFix.audit}:{}),...(thornsWallClock?{thornsWallClockAudit}:{}),...(terminalGust?{terminalGustAudit}:{}),...(costlessOpening?{costlessOpeningAudit}:{}),...(championPilot?{championPilotAudit}:{}),...(goalArven?{goalArvenAudit}:{}),...(weaknessKit?{weaknessKitAudit}:{}),...(openingConversion?{openingConversionAudit}:{}),...(prizeClosure?{prizeClosureAudit}:{}),...(strandedEngine?{strandedEngineAudit}:{}),...(evolutionItems?{evolutionItemsAudit}:{}),...(energyItems?{energyItemsAudit}:{}),...(copyDenial?{copyDenialAudit}:{}),...(resourceReservation?{resourceReservationAudit}:{}),...(lockSupport?{lockSupportAudit}:{}),...(elixirPilot?{elixirAudit}:{}),...(arm==='fangV16e'?{fangAudit}:{}),...(heldDrawPassRescue?{heldDrawPassAudit}:{}),...(sealDrawPass?{sealDrawPassAudit}:{}),...(['dawnZacian','dawnCresselia','dawnBoth'].includes(arm)?{dawnAudit}:{}),...(arm==='aurora'?{auroraAudit}:{}),...(commonLossRescue?{commonLossAudit}:{}),...(supportEvolution?{supportEvolutionAudit}:{}),...(earlyCoreTM?{earlyCoreTMAudit}:{}),...((firstAttackDenial||firstAttackDenialV2)?{firstAttackAudit}:{}),...(valleyBridgePilot?{valleyBridgeAudit}:{}),...(wallExitRescue?{wallExitRescueAudit}:{}),...(halaBridgePilot?{halaBridgeAudit}:{}),...(earlyDisruptPilot?{earlyDisruptAudit}:{}),...(openingCostGuard?{openingCostAudit}:{}),...(['leanRapidash','leanJet'].includes(arm)?{twoPsychicAudit}:{}),...(['labGate','labCarmine','labGateCarmine'].includes(arm)?{gateOpeningAudit}:{}),...(rank30Tactics?{rank30TacticsAudit,rank30EngineAudit,rank30CounterAudit}:{}),...(arm==='leanGeoPilot'?{geoStormAudit}:{}),...(['leanThinHold','leanThinLab'].includes(arm)?{thinStadiumAudit}:{}),...(['leanComm1','leanComm2'].includes(arm)?{communicationAudit}:{}),...(arm==='leanGuardianElixirPilot'?{guardianMobilityAudit}:{})},null,2)+'\n');
      if(typeof fullStateTraceText==='string')
        fs.writeFileSync(path.join(outDir,label+'.trace.txt'),fullStateTraceText);
      if(fullStateTrace)
        fs.writeFileSync(path.join(outDir,label+'.trace.json.gz'),zlib.gzipSync(JSON.stringify(fullStateTrace)));
      record={...record,finished:game.finished,endReason:game.endReason,
        winnerRaw:game.winner,turns:game.turns,actions:game.actions,firstTurnSlot:game.firstTurnSlot,
        policy:game.policy+(pressurePolicy?'+Agent48OpeningPressure-'+policyName+(connectorV16?'+ConnectorV16':'')+(regidragoTempoV17?'+RegidragoTempoV17':'')+(regidragoTempoV19?'+RegidragoTempoV19':'')+(openingDenialV22?'+OpeningDenialV22':'')+(openingEngineV24?'+OpeningEngineV24':'')+(thinOpeningRescue?'+ThinOpeningRescue':'')+(exitToolPriority?'+ExitToolPriority':'')+(thinPreserveFloat?'+ThinPreserveFloat':'')+(thinDenial?'+ThinDenial':'')+(drawAccess?'+DrawAccess':'')+(drawAccessTreasure?'+DrawAccessTreasure':'')+(drawAccessHeldLele?'+DrawAccessHeldLele':'')+(drawAccessEngineArven?'+DrawAccessEngineArven':'')+(earlyControl?'+EarlyControl':'')+(openingWonder?'+FirstWonder-'+openingWonder:'')+(wallRecursionV18?'+WallRecursionV18':'')+(wallEscapeV20?'+WallEscapeV20':'')+(wallFirstV23?'+WallFirstV23':'')+(rondoPassRescue?'+RondoPassRescue':'')+(wallResponse?(wallResponse==='v2'?'+WallResponseV2':wallResponse==='electrikeReserve'?'+WallResponseElectrikeReserve':'+WallResponse'):'')+(labPilot?(labPilot==='electrike'?'+LabPilotElectrike':'+LabPilot'):'')+(denialPenny?'+DenialPenny':'')+(arm==='dualRestart'?'+RestartPilot':'')+(solarFix?'+SolarPilot':'')+(thornsWallClock?'+ThornsWallClock':'')+(terminalGust?'+TerminalGust':'')+(costlessOpening?'+CostlessOpening':'')+'@seat'+seat:''),pressureAudit,thornsAudit,engineAudit,enduranceAudit,closureAudit,regidragoAudit,controlAudit,tempoAudit,energyPromptAudit,absolAudit,stallAudit,mobilityAudit,stallOpponentAudit,connectorV16Audit,regidragoTempoV17Audit,wallRecursionV18Audit,wallEscapeV20Audit,wallFirstV23Audit,diancieAudit,rangerBreakAudit,restartAudit,earlyControlAudit,deckHashes:game.deckHashes,
        resolvedCandidateMods:candidate.modifications,resolvedOpponentMods:opponent.modifications,
        traceComplete:fullStateTrace?.complete??false,traceSteps:fullStateTrace?.stepCount??null,
        traceErrors:[game.fullStateTraceCaptureError,game.fullStateTracePublicBoardError,game.fullStateTraceHumanSummaryError].filter(Boolean),
        candidateAttacks:(game.attackTrace||[]).filter(row=>row.seat===seat),
        opponentAttacks:(game.attackTrace||[]).filter(row=>row.seat!==seat),
        horrorHouseRootTrace:game.horrorHouseRootTrace??null,
        finalPublicBoard:game.finalPublicBoard??null};
    } catch(error) {
      record={...record,finished:false,endReason:'exception',error:String(error?.message||error),pressureAudit,thornsAudit,engineAudit,enduranceAudit,closureAudit,regidragoAudit,controlAudit,tempoAudit,energyPromptAudit,absolAudit,stallAudit,mobilityAudit,stallOpponentAudit,connectorV16Audit,regidragoTempoV17Audit,wallRecursionV18Audit,wallEscapeV20Audit,wallFirstV23Audit,diancieAudit,rangerBreakAudit,restartAudit,earlyControlAudit};
      fs.writeFileSync(path.join(outDir,label+'.error.txt'),String(error?.stack||error)+'\n');
      if(error?.fullStateTrace)fs.writeFileSync(path.join(outDir,label+'.abort.trace.json.gz'),zlib.gzipSync(JSON.stringify(error.fullStateTrace)));
      if(typeof error?.fullStateTraceText==='string')fs.writeFileSync(path.join(outDir,label+'.abort.trace.txt'),error.fullStateTraceText);
    } finally {
      if(stockTelemetry&&['labLean','leanStockWall','leanRecycler','leanRecyclerGeneric','leanKeeperGeneric','leanKeeperPilot'].includes(arm)&&[6,24,29].includes(rank)){record.stockAudit=stockAudit;record.stockPublic=stockPublic;}
      if(['leanSpreadMewV2','leanSpreadMew','leanSpreadMewGeneric','leanSpreadCresselia','leanSpreadVoltorb','leanSpreadVoltorbGeneric'].includes(arm)){record.spreadAudit=spreadAudit;record.spreadPublic=spreadPublic;}
      if(arm==='counterGlassesPilot')record.counterAudit=counterAudit;
       if(phoenixFix){record.phoenixPaperAudit=phoenixFix.audit;record.phoenixAudit=phoenixAudit;record.phoenixConvertAudit=phoenixConvertAudit;phoenixFix.restore();}
       if(moonFix){record.moonPaperAudit=moonFix.audit;record.moonAudit=moonAudit;moonFix.restore();}
      if(keeperFix){record.keeperPaperAudit=keeperFix.audit;record.keeperCandidateAudit=keeperCandidateAudit;record.keeperSourceAudit=keeperSourceAudit;record.keeperPublic=keeperPublic;keeperFix.restore();}
      if(arm==='leanIronRule')record.ironRuleAudit=ironRuleAudit;
      if(earlyDenialPanel){record.earlyDenialAudit=earlyDenialAudit;record.earlyDenialPublic=earlyDenialPublic;}
      if(furyFix)furyFix();if(['leanParasolCoreV2','leanFuryBeltGeneric','leanFuryBelt','leanFuryMix'].includes(arm)){record.thresholdAudit=thresholdAudit;record.thresholdPublic=thresholdPublic;}
      if(['leanParasolCore','leanParasolDense','leanParasolGeneric'].includes(arm)){record.parasolAudit=parasolAudit;record.parasolPublicAudit=parasolPublicAudit;}
      if(raichuPilot)record.raichuAudit=raichuAudit;
      if(arm.endsWith('Breakpoint'))record.breakpointAudit=breakpointAudit;
      if(arm.endsWith('PreAttack'))record.preAttackAudit=preAttackAudit;
      if(taxMode){record.taxAudit=taxAudit;record.taxPublicAudit=taxPublicAudit;}
      if(['barbLock','barbSecret'].includes(arm))record.barbAudit=barbAudit;
      if(barbFix){record.barbPaperAudit=barbFix.audit;record.barbPublicAudit=barbPublicAudit;barbFix.restore();}
      if(runwayPolicy)record.runwayAudit=runwayAudit;
      if(tempoSolvency)record.solvencyAudit=solvencyAudit;
      if(beachLastChance)record.beachAudit=beachAudit;
      if(arm==='memorySkip')record.memorySkipAudit=memorySkipAudit;
      if(['labLeanPennyGuard','breachTwoPennyGuard'].includes(arm))record.pennyGuardAudit=pennyGuardAudit;
      if(['breachOne','breachTwo'].includes(arm))record.breachAudit=breachAudit;
      if(['articunoBridge','articunoJoint'].includes(arm))record.articunoAudit=articunoAudit;
      if(arm==='articunoJoint')record.articunoJointAudit=articunoJointAudit;
      if(['patchRondoNative','patchRondoDeferred','patchRondoConnector','patchRondo4','patchRondoValley2','patchRondoFront'].includes(arm))record.patchRondoAudit=patchRondoAudit;
       if(arm==='jellyLock')record.jellyAudit=jellyAudit;
       if(arm==='dewCore')record.dewAudit=dewAudit;
       if(arm==='parityBoulder')record.parityBoulderAudit=parityBoulderAudit;
       if(arm==='leanAcerolaPlan')record.acerolaAudit=acerolaAudit;
      if(arm==='leanTerminalBundle')record.terminalBundleAudit=terminalBundleAudit;
      if(veilFix){record.lovingVeilAudit=veilFix.audit;record.resilienceAudit=resilienceAudit;veilFix.restore();}
      if(phantomFix){record.phantomPaperAudit=phantomFix.audit;record.phantomAudit=phantomAudit;phantomFix.restore();}
      if(getLostFix){record.getLostAudit=getLostAudit;getLostFix();}
      if(raichuDefense)record.raichuDefenseAudit=raichuDefenseAudit;
      if(['leanMimePilot','leanMimeGuarded','leanMimeLabGuarded'].includes(arm))record.benchBarrierAudit=benchBarrierAudit;
      if(forecastTemple)record.forecastTempleAudit=forecastTempleAudit;
      if(['compactFaba','fabaLoop','megatonFabaLoop'].includes(arm))record.resourceDenialAudit=resourceDenialAudit;
      if(['hammerLock','wobHammer'].includes(arm))record.hammerLockAudit=hammerLockAudit;
      if(['malamarRondo','malamarRondoV2'].includes(arm))record.malamarRondoAudit=malamarRondoAudit;
      if(arm==='leanGeoPilot')record.geoStormAudit=geoStormAudit;
      if(['azelfAbduction','azelfAbductionV2'].includes(arm)){record.azelfAudit=azelfAudit;record.azelfPublicAudit=azelfPublicAudit;}
      if(['budewOnly','budewThin','budewBridge'].includes(arm))record.budewAudit=budewAudit;
      if(['forestBridge','forestBridgeGeneric'].includes(arm)){record.forestBridgeAudit=forestBridgeAudit;record.forestPublicAudit=forestPublicAudit;}
      if(arm==='leanGuardianElixirPilot')record.guardianMobilityAudit=guardianMobilityAudit;
      if(rank30Tactics){record.rank30TacticsAudit=rank30TacticsAudit;record.rank30EngineAudit=rank30EngineAudit;record.rank30CounterAudit=rank30CounterAudit;}
      if(rondoPassRescue)record.rondoPassRescueAudit=rondoPassRescueAudit;
      if(wallResponse)record.wallResponseAudit=wallResponseAudit;
      if(labPilot)record.labPilotAudit=labPilotAudit;
      if(rank31Pilot)record.rank31Audit=rank31Audit;
      if(rank31Defense)record.rank31DefenseAudit=rank31DefenseAudit;
      if(['curse2','curse3','curse3Safe'].includes(arm))record.curseBridgeAudit=curseBridgeAudit;
      if(arm==='leanEarlyEconomy'||compositePolicy)record.earlyEconomyAudit=earlyEconomyAudit;
      if(compositePolicy)record.compositeEvolutionAudit=compositeEvolutionAudit;
      if(['leanSmoochum','leanSigilyph'].includes(arm))record.openingAttackAudit=openingAttackAudit;
      if(['leanHilda','leanMasterBall','leanHildaMaster'].includes(arm))record.directEngineAudit=directEngineAudit;
      if(['compactBell','leanBell'].includes(arm))record.candidateBellAudit=candidateBellAudit;
      if(solarFix){record.solarAudit=solarAudit;record.solarRevelationAudit=solarFix.audit;solarFix.restore();}
      if(thornsWallClock)record.thornsWallClockAudit=thornsWallClockAudit;
      if(terminalGust)record.terminalGustAudit=terminalGustAudit;
      if(costlessOpening)record.costlessOpeningAudit=costlessOpeningAudit;
      if(championPilot)record.championPilotAudit=championPilotAudit;
      if(goalArven)record.goalArvenAudit=goalArvenAudit;
      if(weaknessKit)record.weaknessKitAudit=weaknessKitAudit;
      if(openingConversion)record.openingConversionAudit=openingConversionAudit;
      if(strandedEngine)record.strandedEngineAudit=strandedEngineAudit;
      if(evolutionItems)record.evolutionItemsAudit=evolutionItemsAudit;
      if(energyItems)record.energyItemsAudit=energyItemsAudit;
      if(copyDenial)record.copyDenialAudit=copyDenialAudit;
      if(resourceReservation)record.resourceReservationAudit=resourceReservationAudit;
      if(lockSupport)record.lockSupportAudit=lockSupportAudit;
      if(elixirPilot)record.elixirAudit=elixirAudit;
      if(arm==='fangV16e')record.fangAudit=fangAudit;
      if(['fusionEcho','fusionEchoV2'].includes(arm))record.fusionEchoAudit=fusionEchoAudit;
      if(heldDrawPassRescue)record.heldDrawPassAudit=heldDrawPassAudit;
      if(sealDrawPass)record.sealDrawPassAudit=sealDrawPassAudit;
      if(commonLossRescue)record.commonLossAudit=commonLossAudit;
      if(supportEvolution)record.supportEvolutionAudit=supportEvolutionAudit;
      if(arm==='leanHorrorPlan')record.horrorTempoAudit=horrorTempoAudit;
      if(['leanRondoDefense','leanParallel'].includes(arm))record.rondoDefenseAudit=rondoDefenseAudit;
      if(earlyCoreTM)record.earlyCoreTMAudit=earlyCoreTMAudit;
      if(firstAttackDenial||firstAttackDenialV2)record.firstAttackAudit=firstAttackAudit;
      if(valleyBridgePilot)record.valleyBridgeAudit=valleyBridgeAudit;
      if(wallExitRescue)record.wallExitRescueAudit=wallExitRescueAudit;
      if(halaBridgePilot)record.halaBridgeAudit=halaBridgeAudit;
      if(earlyDisruptPilot)record.earlyDisruptAudit=earlyDisruptAudit;
      if(openingCostGuard)record.openingCostAudit=openingCostAudit;
      if(['leanRapidash','leanJet'].includes(arm))record.twoPsychicAudit=twoPsychicAudit;
      if(['dawnZacian','dawnCresselia','dawnBoth'].includes(arm))record.dawnAudit=dawnAudit;
      if(arm==='aurora')record.auroraAudit=auroraAudit;
      if(prizeClosure)record.prizeClosureAudit=prizeClosureAudit;
      if(['labGate','labCarmine','labGateCarmine'].includes(arm))record.gateOpeningAudit=gateOpeningAudit;
      if(setupEntryReserve||['kangaskhan','trolley','trolleyIncense','catchIncense'].includes(arm))record.setupEntryAudit=setupEntryAudit;
      if(gatekeeper){record.gatekeeperAudit=gatekeeper.audit;gatekeeper.close();}
      if(sealDenial){record.sealDenialAudit=sealDenial.audit;sealDenial.close();}
      if(rank15Bridge){record.rank15PilotVersion=rank15Bridge.version;record.rank15Audit=rank15Bridge.audit;record.rank15Public=rank15Bridge.public;rank15Bridge.close();}
      if(rank2Bridge){record.rank2PilotVersion=rank2Bridge.version;record.rank2Audit=rank2Bridge.audit;record.rank2Public=rank2Bridge.public;rank2Bridge.close();}
      if(rank26Bridge){record.rank26PilotVersion=rank26Bridge.version;record.rank26PilotAudit=rank26Bridge.audit;rank26Bridge.close();}
    }
    if(arm.startsWith('lunar'))record.lunarAudit=lunarAudit;
    outcomes.push(record);
    fs.writeFileSync(path.join(outDir,'summary.json'),JSON.stringify({...metadata,outcomes},null,2)+'\n');
    if(!quiet)console.log(JSON.stringify({arm,finished:record.finished,endReason:record.endReason,
      winnerRaw:record.winnerRaw,turns:record.turns,actions:record.actions,firstTurnSlot:record.firstTurnSlot,
      traceComplete:record.traceComplete,traceSteps:record.traceSteps,traceErrors:record.traceErrors,
      candidateAttacks:record.candidateAttacks?.map(a=>[a.turn,a.activePokemon,a.attack]),
      opponentAttacks:record.opponentAttacks?.map(a=>[a.turn,a.activePokemon,a.attack]),pressureAudit:record.pressureAudit,thornsAudit:record.thornsAudit,engineAudit:record.engineAudit,enduranceAudit:record.enduranceAudit,closureAudit:record.closureAudit,error:record.error}));
  }
  return {...metadata,outcomes};
}
if(require.main===module){
  const [rank,seed,seat,cap,arms,pressure,trace,thorns]=process.argv.slice(2);
  runPanel({rank:Number(rank||6),seed:Number(seed||20261130),seat:Number(seat||0),
    maxActions:Number(cap||450),arms:arms?arms.split(','):Object.keys(files),pressurePolicy:pressure==='true'?'v1':['v1','v2','v3','v4','v5','v6','v7','v8','v9','v10','v11','v12','v13','v14','v15'].includes(pressure)?pressure:false,captureTrace:trace!=='false',thornsPilot:['v2','v3','v4'].includes(thorns)?thorns:thorns==='true'});
}
module.exports={runPanel};
