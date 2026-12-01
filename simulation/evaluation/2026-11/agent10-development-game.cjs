'use strict';

// Independent developmental route: same native Store, same actor-only
// protocol, same role worker isolation. No procedural acceptance gate.
// Synthetic game logs are explicitly development-only and may be read
// after play; no live policy receives these logs or physical randomness.
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const runner=require('./agent36-v3-runner.cjs');
const nativeGame=require('./agent49-native-fixture-game.cjs');
const launcher=require('./agent36-docker-policy-worker.cjs');
const {createDockerPolicySession}=require('./agent36-async-docker-policy-session.cjs');
const {installPromptProvenanceHook}=require('./agent36-prompt-provenance.cjs');
const {installUnderworldDoorPsychicRecipientHook}=require('../../twinleaf/underworld-door-psychic-recipient-hook.cjs');
const diagnostic=require('../../twinleaf/2026-11/agent43-full-state-diagnostic.cjs');

const ROOT=path.resolve(__dirname,'../../..');
const OUT=path.join(ROOT,'artifacts/agent10-development-game');
function jsonFile(filename,value) {
  fs.writeFileSync(filename,JSON.stringify(value,null,2)+'\n');
}
function git(...args){return execFileSync('git',args,{cwd:ROOT,encoding:'utf8'}).trim();}
function read(p){return JSON.parse(fs.readFileSync(path.join(ROOT,p),'utf8'));}

async function play({candidateSeat,seed,native,candidateDeck,opponentDeck,revision,enginePin,experiment={}}){
  const dir=path.join(experiment.outDir??OUT,'candidate-seat-'+candidateSeat);
  fs.mkdirSync(dir,{recursive:true});
  const roleOptions=experiment.roleOptions??{
    candidate:runner.V3_FIXTURE_CANDIDATE_POLICY_OPTIONS,
    opponent:runner.V3_FIXTURE_OPPONENT_POLICY_OPTIONS
  };
  const roles=experiment.roles??{
    candidate:runner.V3_FIXTURE.candidateWorkerPolicyPath,
    opponent:runner.V3_FIXTURE.opponentWorkerPolicyPath
  };
  const seats={candidate:candidateSeat,opponent:1-candidateSeat};
  const policies=Object.fromEntries(Object.entries(roles).map(([role,p])=>
    [role,runner.loadWorkerPolicyModule(ROOT,p,role)]));
  const audit=runner.createV3WorkerExecutionAudit({
    candidateSeat,opponentSeat:1-candidateSeat,
    candidatePolicyVersion:policies.candidate.POLICY_VERSION,
    opponentPolicyVersion:policies.opponent.POLICY_VERSION,
    seedDisclosureDecision:'public-reproducible'
  });
  const registered=runner.resolveFixtureSeatAssignment({
    candidateSeat,opponentSeat:1-candidateSeat,
    candidateDeck:candidateDeck.fullNames,opponentDeck:opponentDeck.fullNames
  });
  const provenanceContext={current:null};
  const bundles=[],sessions=[];
  const bindings={revision,enginePin,seed,candidateSeat,opponentSeat:1-candidateSeat,
    candidateDeckSha256:experiment.candidateDeckSha256??runner.V3_FIXTURE.candidateDeckSha256,
    opponentDeckSha256:experiment.opponentDeckSha256??runner.V3_FIXTURE.opponentDeckSha256,
    policies,roleOptions,copycatLiveHistory:experiment.copycatLiveHistory===true,
    fixtureOnly:true,competitiveGameQualified:false};
  // Keep the summary compact: detailed native trace and actor packets are
  // separate artifacts, including the first failed action/prompt if any.
  jsonFile(path.join(dir,'bindings.json'),bindings);
  let result=null, failure=null, restoreHook=null, copycatAdapter=null;
  try {
    restoreHook=installUnderworldDoorPsychicRecipientHook();
    assert.equal(restoreHook.isInstalled,true);
    if(experiment.copycatLiveHistory===true){
      copycatAdapter=require('../../twinleaf/agent17-live-copycat-development.cjs')
        .installLiveCopycatDevelopmentAdapter();
    }
    const sessionsBySeat={};
    for(const role of ['candidate','opponent']){
      const built=runner.buildRoleWorkerBundle({repositoryRoot:ROOT,
        policyModulePath:roles[role],policyOptions:roleOptions[role]});
      bundles.push(built.bundle);
      assert.equal(built.policySha256,policies[role].policySha256);
      audit.roles[role].policySha256=built.policySha256;
      audit.roles[role].bundleSha256=built.bundle.bundleSha256;
      const session=await createDockerPolicySession({
        bundle:built.bundle,role,seat:seats[role],policyVersion:policies[role].POLICY_VERSION
      });
      sessions.push(session);
      sessionsBySeat[seats[role]]=session;
    }
    const resolver=runner.createV3WorkerDecisionResolver({
      sessionsBySeat,candidateSeat,opponentSeat:1-candidateSeat,native,
      workerAudit:audit,provenanceContext,
      ...(copycatAdapter?{eventReceipt:copycatAdapter.eventReceipt}:{})
    });
    result=await nativeGame.runNativeFixtureGameAsync({
      ...registered,candidateSeat,originalSourceSeat:1-candidateSeat,seed,native,
      trialId:(experiment.trialPrefix??'agent10-development')+'-'+seed+'-seat-'+candidateSeat,
      botOptionsBySeat:native.botOptionsBySeat,maxActions:1200,
      diagnosticSnapshot:diagnostic.snapshotFullGameState,
      requireFullStateDiagnostics:true,
      onStoreCreated(store){
        const hook=copycatAdapter?copycatAdapter.onStoreCreated(store):installPromptProvenanceHook(store);
        provenanceContext.current=hook;
        return hook;
      },
      onGameReady({state}){
        jsonFile(path.join(dir,'initial-state.json'),
          diagnostic.snapshotFullGameState(state,{stage:'initial'}));
      },
      onAction(record,{state}){
        // This is the host-only post-action observer. It receives synthetic
        // engine state, never feeds a worker and never reads credentials.
        const snapshot=diagnostic.snapshotFullGameState(state,{stage:'post-action',
          actionOrdinal:record.actionOrdinal});
        fs.appendFileSync(path.join(dir,'moves.jsonl'),JSON.stringify({
          record,postState:snapshot
        })+'\n');
      }
    },resolver);
  } catch(error) {
    result=error.fixtureGamePartial??null;
    failure={code:error.code??'DEVELOPMENT_FAILURE',message:String(error.message),
      stack:String(error.stack??'').split('\n').slice(0,12).join('\n'),
      nativeFixtureFailure:error.nativeFixtureFailure??null};
  } finally {
    const cleanup=[];
    for(const session of sessions.reverse()){
      try {await session.close();}catch(e){cleanup.push(String(e.message));}
    }
    for(const bundle of bundles.reverse()){
      try {launcher.cleanupPolicyBundle(bundle);}catch(e){cleanup.push(String(e.message));}
    }
    if(copycatAdapter){try{copycatAdapter.restore();}catch(e){cleanup.push(String(e.message));}}
    if(restoreHook){try{restoreHook();}catch(e){cleanup.push(String(e.message));}}
    if(cleanup.length)failure={...(failure??{}),cleanup};
  }
  // moves.jsonl already contains each accepted action and full post-state.
  // Write top-level result arrays element by element: long games can exceed
  // V8's 512MiB maximum string size when the entire game is stringified.
  if(result){
    const fd=fs.openSync(path.join(dir,'game.json'),'w');
    try{
      fs.writeSync(fd,'{\n');
      let first=true;
      for(const [key,value] of Object.entries(result)){
        if(value===undefined)continue;
        fs.writeSync(fd,(first?'':',\n')+JSON.stringify(key)+':');
        first=false;
        if(Array.isArray(value)){
          fs.writeSync(fd,'[\n');
          for(let i=0;i<value.length;i++){
            fs.writeSync(fd,(i?',\n':'')+(JSON.stringify(value[i])??'null'));
          }
          fs.writeSync(fd,'\n]');
        }else fs.writeSync(fd,JSON.stringify(value));
      }
      fs.writeSync(fd,'\n}\n');
    }finally{fs.closeSync(fd);}
  }
  if(failure)jsonFile(path.join(dir,'failure.json'),failure);
  jsonFile(path.join(dir,'worker-audit.json'),audit);
  const failed=result?.failedWorkerDecision?.workerDecisionTrace;
  if(failed){
    const choices=failed.promptProjection?.choices??failed.actionFrontier?.items??[];
    jsonFile(path.join(dir,'failed-decision-compact.json'),{
      role:failed.role,promptType:failed.promptProjection?.promptType,source:failed.promptProjection?.source,
      promptMetadata:failed.promptProjection?.publicMetadata,decision:failed.decision,
      choices:choices.map(x=>({kind:x.kind,token:x.token,printing:x.printing,actorPrinting:x.actorPrinting,targetPrinting:x.targetPrinting,attackName:x.attackName,label:x.label,publicMetadata:x.publicMetadata})),
      audit:failed.policyAudit??null
    });
  }
  const summary={fixtureOnly:true,competitiveGameQualified:false,
    revision,enginePin,seed,candidateSeat,finished:result?.finished===true,
    winnerSeat:result?.winnerSeat??null,turns:result?.turns??null,
    acceptedActions:result?.actions??result?.acceptedActions??0,
    failureCode:failure?.code??null,failureMessage:failure?.message??null,
    lastAbstention:failed?.decision?.reasonCode??null,
    failedRole:failed?.role??null,
    failedPrompt:failed?.promptProjection?.promptType??null,
    failedSource:failed?.promptProjection?.source??null,
    candidateDecisions:audit.roles.candidate.decisionCount,
    opponentDecisions:audit.roles.opponent.decisionCount};
  jsonFile(path.join(dir,'summary.json'),summary);
  console.log('DEVELOPMENT_GAME '+JSON.stringify(summary));
  return summary;
}

async function main(){
  fs.mkdirSync(OUT,{recursive:true});
  const revision=git('rev-parse','HEAD');
  const enginePin=git('-C','vendor/twinleaf','rev-parse','HEAD');
  assert.equal(enginePin,runner.V3_FIXTURE.engineCommit,
    'development experiment must use the current reviewed engine adapter pin');
  process.env.AGENT36_TWINLEAF_COMMIT_SHA=enginePin;
  const seed=process.argv[2]??'agent10-dev-20261130-01';
  assert.match(seed,/^[a-zA-Z0-9._-]{1,100}$/);
  const native=runner.loadNativeRoleDependencies({enginePin});
  const fixture=runner.V3_FIXTURE;
  const candidate=read(fixture.candidatePath), field=read(fixture.fieldPath);
  const opponent=field.decks.find(d=>d.rank===1);
  assert.equal(runner.printed60Fingerprint(candidate),fixture.candidateDeckSha256);
  assert.equal(runner.printed60Fingerprint(opponent),fixture.opponentDeckSha256);
  const cards=native.CardManager.getInstance().getAllCards();
  const candidateDeck=runner.resolvePrintedDeck(candidate,cards,{label:'Hood Shield'});
  const opponentDeck=runner.resolvePrintedDeck(opponent,cards,{label:'Aichi rank 1'});
  jsonFile(path.join(OUT,'resolved-decks.json'),{candidateDeck,opponentDeck});
  const outcomes=[];
  for(const candidateSeat of [0,1]){
    outcomes.push(await play({candidateSeat,seed,native,candidateDeck,opponentDeck,revision,enginePin}));
  }
  jsonFile(path.join(OUT,'summary.json'),outcomes);
  if(outcomes.some(row=>!row.finished||row.failureCode))process.exitCode=1;
}
if(require.main===module)main().catch(e=>{console.error(e.stack??e);process.exitCode=1;});
module.exports={play,main};
