'use strict';

// Fixed candidate, exact source list, both physical seats, fully synthetic
// deals. Reuse Agent10's isolated worker + validated native Store route.
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const runner=require('./agent36-v3-runner.cjs');
const {play}=require('./agent10-development-game.cjs');
const {resolveManifest}=require('../../twinleaf/resolve-field.cjs');
const ROOT=path.resolve(__dirname,'../../..');
const OUT=path.join(ROOT,'artifacts/agent17-copycat-live-development');
const git=(...args)=>execFileSync('git',args,{cwd:ROOT,encoding:'utf8'}).trim();
const read=relative=>JSON.parse(fs.readFileSync(path.join(ROOT,relative),'utf8'));
const OPPONENTS={
  1:{path:runner.V3_FIXTURE.opponentWorkerPolicyPath,options:runner.V3_FIXTURE_OPPONENT_POLICY_OPTIONS},
  3:{path:'simulation/evaluation/2026-11/agent17-rank3-native-development-policy.cjs',options:{}},
  10:{path:'simulation/evaluation/2026-11/agent17-rank10-native-development-policy.cjs',
    options:{phantomDiveAllocation:'complete-choice-token-v1'}},
  26:{path:'simulation/evaluation/2026-12/agent21-rank26-native-development-policy.cjs',options:{}}
};
async function main(){
  const rank=Number(process.argv[2]??10),seed=process.argv[3]??'agent17-live-copycat-20261201-01';
  const candidatePolicy=process.argv[4]??'original';
  const fuelPath='simulation/evaluation/2026-12/agent21-hood-shield-opening-fuel-policy.cjs';
  const candidatePaths={original:runner.V3_FIXTURE.candidateWorkerPolicyPath,fuel:fuelPath,
    'fuel-guard':fuelPath,'fuel-guard-all':fuelPath};
  const guard=candidatePolicy==='fuel-guard'?'non-trigger':candidatePolicy==='fuel-guard-all'?'all-backups':null;
  const candidateOptions=guard?{...runner.V3_FIXTURE_CANDIDATE_POLICY_OPTIONS,setupGuard:guard}:runner.V3_FIXTURE_CANDIDATE_POLICY_OPTIONS;
  assert.ok(Object.hasOwn(candidatePaths,candidatePolicy));
  assert.ok(OPPONENTS[rank]);
  assert.match(seed,/^[a-zA-Z0-9._-]{1,100}$/);
  const revision=git('rev-parse','HEAD'),enginePin=git('-C','vendor/twinleaf','rev-parse','HEAD');
  assert.equal(enginePin,runner.V3_FIXTURE.engineCommit);
  process.env.AGENT36_TWINLEAF_COMMIT_SHA=enginePin;
  const native=runner.loadNativeRoleDependencies({enginePin});
  const candidate=read(runner.V3_FIXTURE.candidatePath),field=read(runner.V3_FIXTURE.fieldPath);
  const opponent=field.decks.find(d=>d.rank===rank);
  assert.ok(opponent);
  assert.equal(runner.printed60Fingerprint(candidate),runner.V3_FIXTURE.candidateDeckSha256);
  const pool=native.CardManager.getInstance().getAllCards();
  const candidateDeck=runner.resolvePrintedDeck(candidate,pool,{label:'Hood Shield'});
  // Source rank is unchanged. The shared resolver admits only its explicit
  // same-type Basic Energy art aliases and existing Japanese promo hook.
  const mapped=resolveManifest({...field,decks:[opponent]},{
    allowEquivalentBasicEnergies:true,allowJapanesePromoHooks:true
  }).decks[0];
  assert.equal(mapped.deckSize,60,JSON.stringify(mapped.unresolved));
  assert.deepEqual(mapped.unresolved,[]);
  assert.equal(mapped.playableUnderEngine,true,'source deck engine validation');
  const opponentDeck={fullNames:mapped.cardIds,total:mapped.deckSize,
    sourceCards:opponent.cards,modifications:mapped.modifications,
    researchJapanesePromo:mapped.modifications.some(m=>m.reason==='research-only-japanese-promo-implementation')};
  const dir=path.join(OUT,'rank-'+rank,candidatePolicy);
  fs.mkdirSync(dir,{recursive:true});
  fs.writeFileSync(path.join(dir,'resolved-decks.json'),JSON.stringify({candidateDeck,opponentDeck},null,2)+'\n');
  const outcomes=[];
  for(const candidateSeat of [0,1]){
    outcomes.push(await play({candidateSeat,seed,native,candidateDeck,opponentDeck,revision,enginePin,
      experiment:{outDir:dir,trialPrefix:'agent17-live-copycat-rank-'+rank,
        copycatLiveHistory:true,candidateDeckSha256:runner.printed60Fingerprint(candidate),
        opponentDeckSha256:runner.printed60Fingerprint(opponent),
        roles:{candidate:candidatePaths[candidatePolicy],opponent:OPPONENTS[rank].path},
        roleOptions:{candidate:candidateOptions,opponent:OPPONENTS[rank].options}}}));
  }
  fs.writeFileSync(path.join(dir,'summary.json'),JSON.stringify(outcomes,null,2)+'\n');
  if(outcomes.some(row=>!row.finished||row.failureCode))process.exitCode=1;
}
if(require.main===module)main().catch(error=>{console.error(error.stack??error);process.exitCode=1;});
module.exports={main,OPPONENTS};
