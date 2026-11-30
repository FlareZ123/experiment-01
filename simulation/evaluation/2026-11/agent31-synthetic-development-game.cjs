'use strict';

// Development-only real Twinleaf games. This route deliberately does not issue
// V3 admission receipts. It retains the same Docker role workers and native
// action/prompt validation. Only allowlisted synthetic card-state fields are
// persisted by the host; raw Store graphs, environment and worker process
// objects are never exported, or given to either policy.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const {execFileSync}=require('node:child_process');
const v3=require('./agent36-v3-runner.cjs');
const driver=require('./agent49-native-fixture-game.cjs');
const launcher=require('./agent36-docker-policy-worker.cjs');
const {createDockerPolicySession}=require('./agent36-async-docker-policy-session.cjs');
const {installPromptProvenanceHook}=require('./agent36-prompt-provenance.cjs');
const {installUnderworldDoorPsychicRecipientHook}=require('../../twinleaf/underworld-door-psychic-recipient-hook.cjs');
const {visiblePokemon,publicPlayer}=require('../../twinleaf/actor-observation-contract.cjs');
const ROOT=path.resolve(__dirname,'../../..');
const OUT=path.join(ROOT,'artifacts/agent31-synthetic-development');
const SEED=0x8ac4e31b; // fixed before any observation of the game
const MAX_ACTIONS=400;
const digest=value=>createHash('sha256').update(value).digest('hex');
const read=relative=>fs.readFileSync(path.join(ROOT,relative));
const text=value=>typeof value==='string'?value:null;
const integer=value=>Number.isSafeInteger(value)?value:null;
const scalar=value=>typeof value==='boolean'||typeof value==='string'||Number.isFinite(value)?value:null;
const zone=collection=>(collection?.cards??[]).map(card=>({
  printing:card.fullName,
  id:integer(card.id)??text(card.id)
}));
function boardSlot(slot){
  const pokemon=visiblePokemon(slot);
  return pokemon?{pokemon,physicalCards:zone(slot),physicalEnergies:zone(slot.energies),
    physicalTools:(slot.tools??[]).map(card=>({printing:card.fullName,id:integer(card.id)??text(card.id)}))}:null;
}
function syntheticSnapshot(state){
  assert.equal(state.players.length,2);
  return {
    turn:integer(state.turn),phase:scalar(state.phase),activeSeat:integer(state.activePlayer),
    players:state.players.map((player,seat)=>({
      seat,deck:zone(player.deck),hand:zone(player.hand),discard:zone(player.discard),
      lostZone:zone(player.lostzone),prizes:player.prizes.map((slot,index)=>({
        index,faceUp:slot.faceUpPrize===true,cards:zone(slot)
      })),
      active:boardSlot(player.active),bench:player.bench.map(boardSlot),
      stadium:zone(player.stadium),supporter:zone(player.supporter),
      stadiumDirection:scalar(player.stadium?.stadiumDirection),
      turnResources:{
        supporterTurn:integer(player.supporterTurn),energyPlayedTurn:integer(player.energyPlayedTurn),
        retreatedTurn:integer(player.retreatedTurn),stadiumPlayedTurn:integer(player.stadiumPlayedTurn),
        stadiumUsedTurn:integer(player.stadiumUsedTurn)
      },
      restrictions:publicPlayer(player).publicTurnRestrictions,
    })),
    pending:state.prompts.filter(prompt=>prompt.result===undefined).map(prompt=>({
      type:prompt.constructor.name,id:integer(prompt.id),playerId:integer(prompt.playerId),
      message:text(prompt.message),min:integer(prompt.min),max:integer(prompt.max)
    }))
  };
}
// The original resolver already bounds and validates worker requests/audits.
// Export a specific set of game-decision fields only, for offline review.
function projectDecision(trace){
  if(!trace)return null;
  return {role:trace.role,seat:trace.seat,actionOrdinal:trace.actionOrdinal,
    decisionKind:trace.decisionKind,traceStatus:trace.traceStatus,
    failureCode:trace.failureCode,decision:trace.decision,
    actorInput:trace.actorInput,actionFrontier:trace.actionFrontier,
    promptProjection:trace.promptProjection,publicEventReceipt:trace.publicEventReceipt,
    selectedItems:trace.selectedItems,policyAudit:trace.policyAudit,
    validationReceipt:trace.validationReceipt};
}
function projectAction(record){
  return {
    ordinal:record.actionOrdinal,seat:record.actingSeat,turnBefore:record.turnBefore,
    phaseBefore:record.phaseBefore,name:record.actionName,
    pendingPrompt:record.pendingPromptType,status:record.dispatchStatus,
    // These are synthetic native action parameters, not process/Store internals.
    payload:record.actionPayload,selectedCard:record.selectedCardIdentity,
    target:record.targetProjection,decision:projectDecision(record.workerDecisionTrace)
  };
}
function cardText(cards){return cards.map(card=>card.printing+(card.id==null?'':' #'+card.id)).join(', ')||'—';}
function slotText(slot){
  if(!slot)return '—';
  const p=slot.pokemon;
  return cardText(slot.physicalCards)+'; '+p.damage+'/'+p.hp+' damage/HP; Energy: '+cardText(slot.physicalEnergies)+
    '; Tools: '+cardText(slot.physicalTools)+'; conditions: '+JSON.stringify(p.specialConditions);
}
function formatState(snapshot){
  if(!snapshot)return 'No state captured.';
  const lines=['Turn '+snapshot.turn+' / phase '+snapshot.phase+' / active seat '+snapshot.activeSeat];
  for(const p of snapshot.players){
    lines.push('Seat '+p.seat+' — Active: '+slotText(p.active));
    p.bench.forEach((s,i)=>{if(s)lines.push('  Bench '+i+': '+slotText(s));});
    lines.push('  Hand: '+cardText(p.hand),'  Deck (native order): '+cardText(p.deck),
      '  Prizes: '+p.prizes.map(x=>x.index+': '+cardText(x.cards)+(x.faceUp?' [face up]':'')).join(' | '),
      '  Discard: '+cardText(p.discard),'  Lost Zone: '+cardText(p.lostZone),
      '  Stadium: '+cardText(p.stadium),'  Supporter: '+cardText(p.supporter),
      '  Turn resources: '+JSON.stringify(p.turnResources),'  Restrictions: '+JSON.stringify(p.restrictions));
  }
  lines.push('Pending prompts: '+JSON.stringify(snapshot.pending));
  return lines.join('\n');
}
function formatReport(report){
  const lines=['# Developmental synthetic game — candidate seat '+report.candidateSeat,
    'Engine '+report.engineCommit+'; research '+report.researchCommit+'; seed '+report.seed,
    'Outcome: '+JSON.stringify(report.outcome),'Initial state:',formatState(report.initial)];
  for(const row of report.steps){
    lines.push('\n## Action '+row.action.ordinal+' | seat '+row.action.seat+' | '+row.action.name,
      'Move: '+JSON.stringify({card:row.action.selectedCard,target:row.action.target,payload:row.action.payload}));
    const d=row.action.decision;
    if(d){
      lines.push('Worker decision: '+JSON.stringify(d.decision),'Selected: '+JSON.stringify(d.selectedItems));
      const alternatives=d.policyAudit?.evaluations;
      if(Array.isArray(alternatives))lines.push('Policy evaluations: '+JSON.stringify(alternatives));
    }
    lines.push(formatState(row.after));
  }
  if(report.failure){
    lines.push('\n## Failed decision (not a loss/win label)',JSON.stringify(report.failure,null,2),
      formatState(report.failureState));
  }
  lines.push('\nWorker cleanup: '+JSON.stringify(report.cleanup));
  return lines.join('\n')+'\n';
}
async function runSeat(native,candidateDeck,opponentDeck,candidateSeat,metadata){
  const opponentSeat=1-candidateSeat;
  const assignment=v3.resolveFixtureSeatAssignment({candidateSeat,opponentSeat,
    candidateDeck:candidateDeck.fullNames,opponentDeck:opponentDeck.fullNames});
  const report={schema:'agent31-synthetic-development-game-v1',developmentOnly:true,
    competitiveGameQualified:false,...metadata,candidateSeat,opponentSeat,seed:SEED,
    initial:null,steps:[],outcome:null,failure:null,failureState:null,cleanup:[]};
  const lock=driver.acquireNativeFixtureProcessLock('agent31-synthetic-development');
  const bundles=[],sessions=[];
  const provenanceContext={current:null};
  let restore,liveStore;
  const audit=v3.createV3WorkerExecutionAudit({candidateSeat,opponentSeat,
    candidatePolicyVersion:metadata.policies.candidate.version,
    opponentPolicyVersion:metadata.policies.opponent.version,
    seedDisclosureDecision:'public-reproducible'});
  try{
    restore=installUnderworldDoorPsychicRecipientHook();
    assert.equal(restore.isInstalled,true);
    const roles=[
      {role:'candidate',seat:candidateSeat,policyModulePath:v3.V3_FIXTURE.candidateWorkerPolicyPath,
        policyOptions:v3.V3_FIXTURE_CANDIDATE_POLICY_OPTIONS},
      {role:'opponent',seat:opponentSeat,policyModulePath:v3.V3_FIXTURE.opponentWorkerPolicyPath,
        policyOptions:v3.V3_FIXTURE_OPPONENT_POLICY_OPTIONS}
    ];
    const sessionsBySeat={};
    for(const role of roles){
      const built=v3.buildRoleWorkerBundle({repositoryRoot:ROOT,
        policyModulePath:role.policyModulePath,policyOptions:role.policyOptions});
      bundles.push({role:role.role,bundle:built.bundle});
      assert.equal(built.policySha256,metadata.policies[role.role].sha256);
      audit.roles[role.role].bundleSha256=built.bundle.bundleSha256;
      audit.roles[role.role].policySha256=built.policySha256;
      const session=await createDockerPolicySession({bundle:built.bundle,role:role.role,
        seat:role.seat,policyVersion:metadata.policies[role.role].version});
      sessions.push(session);
      sessionsBySeat[role.seat]=session;
      audit.roles[role.role].policyStreamProtocol=session.ready?.policyStreamProtocol??null;
      audit.roles[role.role].policyDrawCount=session.ready?.policyDrawCount??null;
    }
    const result=await driver.runNativeFixtureGameAsync({
      deckA:assignment.deckA,deckB:assignment.deckB,playerNames:assignment.playerNames,
      candidateSeat,originalSourceSeat:opponentSeat,seed:SEED,native,
      botOptionsBySeat:native.botOptionsBySeat,maxActions:MAX_ACTIONS,processLockToken:lock,
      onStoreCreated(store){
        liveStore=store;
        const hook=installPromptProvenanceHook(store);
        provenanceContext.current=hook;
        return hook;
      },
      onGameReady({store,state}){
        assert.strictEqual(store,liveStore);
        report.initial=syntheticSnapshot(state);
      },
      onAction(record,{store,state}){
        assert.strictEqual(store,liveStore);
        assert.equal(record.dispatchStatus,'succeeded');
        assert.equal(record.actionOrdinal,report.steps.length);
        report.steps.push({action:projectAction(record),after:syntheticSnapshot(state)});
      }
    },v3.createV3WorkerDecisionResolver({sessionsBySeat,candidateSeat,opponentSeat,native,
      workerAudit:audit,provenanceContext}));
    assert.equal(result.actions,report.steps.length);
    assert.equal(result.finished,true);
    report.outcome={finished:true,endReason:result.endReason,actions:result.actions,
      turns:result.turns,actualFirstPlayerSeat:result.actualFirstPlayerSeat,
      winnerSeat:result.winnerSeat,candidateWon:result.winnerSeat===candidateSeat};
  }catch(error){
    const failure=error.fixtureGamePartial;
    // Do not export arbitrary exception text or stack/environment objects.
    report.failure={code:error.code??failure?.failure?.code??'DEVELOPMENT_ERROR',
      stage:failure?.failure?.stage??null,
      actionOrdinal:failure?.failure?.actionOrdinal??report.steps.length,
      failedDecision:projectDecision(failure?.failedWorkerDecision?.workerDecisionTrace),
      failedAction:failure?.failedAction?projectAction(failure.failedAction):null,
      roles:Object.fromEntries(Object.entries(audit.roles).map(([role,value])=>[
        role,{lastFailureCode:value.lastFailureCode,lastAbstentionReasonCode:value.lastAbstentionReasonCode}
      ]))};
    report.outcome={finished:false,acceptedActions:report.steps.length,candidateWon:null};
    try{if(liveStore?.state?.players?.length===2)report.failureState=syntheticSnapshot(liveStore.state);}
    catch{report.failureState=null;}
  }finally{
    for(const session of sessions.reverse()){
      try{
        const r=await session.close();
        report.cleanup.push({role:session.role,closed:r.closed===true,
          processClosed:r.processClosed===true,containerRemoved:r.containerRemoved===true});
      }catch{report.cleanup.push({role:session.role,closed:false});}
    }
    for(const b of bundles.reverse()){
      try{report.cleanup.push({role:b.role,bundleRemoved:launcher.cleanupPolicyBundle(b.bundle)===true});}
      catch{report.cleanup.push({role:b.role,bundleRemoved:false});}
    }
    try{if(restore)restore();}finally{driver.releaseNativeFixtureProcessLock(lock);}
  }
  report.workerCounts={totalWorkerDecisions:audit.totalWorkerDecisions,
    totalHostOnlyPrompts:audit.totalHostOnlyPrompts,totalAbstentions:audit.totalAbstentions,
    totalFailures:audit.totalFailures};
  fs.mkdirSync(OUT,{recursive:true});
  fs.writeFileSync(path.join(OUT,'seat-'+candidateSeat+'.json'),JSON.stringify(report,null,2)+'\n');
  fs.writeFileSync(path.join(OUT,'seat-'+candidateSeat+'.md'),formatReport(report));
  console.log(JSON.stringify({candidateSeat,outcome:report.outcome,
    failure:report.failure?{code:report.failure.code,stage:report.failure.stage,
      roles:report.failure.roles}:null,workerCounts:report.workerCounts,cleanup:report.cleanup}));
  return report;
}
async function main(){
  const engineCommit=execFileSync('git',['-C',path.join(ROOT,'vendor/twinleaf'),'rev-parse','HEAD'],
    {encoding:'utf8'}).trim();
  const researchCommit=execFileSync('git',['-C',ROOT,'rev-parse','HEAD'],{encoding:'utf8'}).trim();
  assert.equal(engineCommit,process.env.AGENT36_TWINLEAF_COMMIT_SHA);
  const cbytes=read(v3.V3_FIXTURE.candidatePath),fbytes=read(v3.V3_FIXTURE.fieldPath);
  const candidate=JSON.parse(cbytes),opponent=JSON.parse(fbytes).decks.find(d=>d.rank===1);
  assert.equal(v3.printed60Fingerprint(candidate),v3.V3_FIXTURE.candidateDeckSha256);
  assert.equal(v3.printed60Fingerprint(opponent),v3.V3_FIXTURE.opponentDeckSha256);
  const policies={};
  for(const [role,p] of [['candidate',v3.V3_FIXTURE.candidateWorkerPolicyPath],
    ['opponent',v3.V3_FIXTURE.opponentWorkerPolicyPath]]){
    const spec=v3.loadWorkerPolicyModule(ROOT,p,role);
    policies[role]={path:p,version:spec.POLICY_VERSION,sha256:spec.policySha256};
  }
  const metadata={engineCommit,researchCommit,policies,
    candidateDeckSha256:v3.printed60Fingerprint(candidate),
    opponentDeckSha256:v3.printed60Fingerprint(opponent),
    candidateSourceSha256:digest(cbytes),fieldSourceSha256:digest(fbytes),
    protocolSha256:digest(read(v3.V3_FIXTURE.protocolPath)),actionCap:MAX_ACTIONS};
  const native=v3.loadNativeRoleDependencies({enginePin:engineCommit});
  const pool=native.CardManager.getInstance().getAllCards();
  const candidateDeck=v3.resolvePrintedDeck(candidate,pool,{label:'Hood Shield'});
  const opponentDeck=v3.resolvePrintedDeck(opponent,pool,{label:'Aichi rank 1'});
  const reports=[];
  for(const seat of [0,1])reports.push(await runSeat(native,candidateDeck,opponentDeck,seat,metadata));
  if(reports.some(report=>!report.outcome.finished||report.cleanup.some(x=>
    x.closed===false||x.processClosed===false||x.containerRemoved===false||x.bundleRemoved===false)))process.exitCode=1;
}
if(require.main===module)main().catch(error=>{console.error('Development startup failed: '+(error.code??error.name));process.exitCode=1;});
module.exports={syntheticSnapshot,projectDecision,projectAction,formatReport};
