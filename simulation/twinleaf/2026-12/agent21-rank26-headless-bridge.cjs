'use strict';
// Developer-only same-process bridge. Not an isolated or qualified policy run.
// The policy receives only the same frozen actor views and typed choices as v3.
const assert=require('node:assert/strict');
const policy=require('../../evaluation/2026-12/agent21-rank26-native-development-policy.cjs');
const {buildNativeActionFrontier,dispatchSelectedNativeAction}=require('../../evaluation/2026-11/agent36-native-action-frontier.cjs');
const {createKnownCapFreeActionEnumerator}=require('../../evaluation/2026-11/agent3-known-cap-free-action-enumerator.cjs');
const {projectPrompt,dispatchPromptChoice,hostOnlyPrompt,resolveHostOnlyPrompt}=require('../../evaluation/2026-11/agent36-prompt-projection.cjs');
const {installPromptProvenanceHook}=require('../../evaluation/2026-11/agent36-prompt-provenance.cjs');
const {installBunnelbyBarrageProvenance}=require('./agent21-bunnelby-barrage-provenance.cjs');
const {installDamagePumpSingleSourceHook}=require('../damage-pump-single-source-hook.cjs');
const protocol=require('../../evaluation/2026-11/agent49-policy-protocol.cjs');
function rng(seed){
 let x=seed>>>0||0x9e3779b9;
 return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296};
}
function withValidationRandom(fn){
 const old=Math.random;Math.random=rng(0x9e3779b9);
 try{return fn()}finally{Math.random=old}
}
function createRank26HeadlessBridge({native,enginePin,seat,seed}){
 assert.ok([0,1].includes(seat));
 const worker=policy.createPolicy({role:'opponent',seat,policyVersion:policy.POLICY_VERSION,config:{}});
 const enumerator=createKnownCapFreeActionEnumerator({native,enginePin});
 const hostExtraRandom=rng((seed^0x73c0f1ad)>>>0);
 let store=null,provenance=null,agent=null,originalDecode=null,last=null,closed=false;
 const audit=[];
 const restorePump=installDamagePumpSingleSourceHook();
 function attachStore(live){assert.equal(store,null);store=live;provenance=installBunnelbyBarrageProvenance(store,installPromptProvenanceHook(store),enginePin)}
 function attachAgent(bot){
  assert.ok(store&&provenance&&!agent);agent=bot;originalDecode=agent.decodeNextAction;
  agent.decodeNextAction=function(state){
   assert.equal(store.state,state,'rank26 source must use live native Store');
   assert.equal(last,null,'rank26 decision not dispatched');
   const p=state.prompts.find(p=>p.result===undefined);
   let action,selection,decision,auditRow;
   if(p){
    assert.equal(p.playerId,state.players[seat].id);
    const host=hostOnlyPrompt(p,provenance.getPromptProvenance(p));
    if(host){
     // Headless already resolves ordinary deck shuffles and coin flips with
     // its physical RNG. Other host-only prompts use a separate fixed stream.
     assert.ok(!['CoinFlipPrompt','ShuffleDeckPrompt'].includes(host.reason));
     const h=resolveHostOnlyPrompt({prompt:p,state,store,native,physicalRandom:hostExtraRandom,provenanceHook:provenance,enginePin,dispatch:false});
     action=h.action;auditRow={turn:state.turn,prompt:p.constructor.name,hostOnly:host.reason,summary:h.summary};
    }else{
     const observation=native.observe(state,seat);
     let projection;
     try {projection=projectPrompt({prompt:p,state,actorSeat:seat,native,store,provenanceHook:provenance});}
     catch(error){
      // Record only prompt type and public context, never raw choice cards.
      audit.push({turn:state.turn,phase:state.phase,prompt:p.constructor.name,message:p.message??null,hasProvenance:!!provenance.getPromptProvenance(p),previous:audit.at(-1)?.root??null,dispatched:false,error:String(error.message)});
      throw error;
     }
     const req={role:'opponent',seat,observation,prompt:projection.promptProjection,actionFrontier:{items:[]}};
     const d=worker.decideWithAudit(req);decision=d.decision;
     protocol.validatePolicyAudit(d.policyAudit,req,decision,policy.POLICY_VERSION);
     if(decision.kind==='abstain'){
      audit.push({turn:state.turn,prompt:p.constructor.name,source:projection.promptProjection.source,publicMetadata:projection.promptProjection.publicMetadata,choices:projection.promptProjection.choices,ownHand:observation.ownHand,decision,dispatched:false});
      throw Error('rank26 prompt abstention: '+p.constructor.name+' '+decision.reasonCode);
     }
     action=dispatchPromptChoice({store,prompt:p,state,actorSeat:seat,projection,decision,native,withValidationRandom,dispatch:false}).action;
     auditRow={turn:state.turn,prompt:p.constructor.name,source:projection.promptProjection.source,decision};
    }
   }else{
    assert.equal(state.activePlayer,seat);
    const observation=native.observe(state,seat);
    const frontier=withValidationRandom(()=>buildNativeActionFrontier({state,actorSeat:seat,native,enumerator}));
    const req={role:'opponent',seat,observation,actionFrontier:frontier.actionFrontier};
    const d=worker.decideWithAudit(req);decision=d.decision;
    protocol.validatePolicyAudit(d.policyAudit,req,decision,policy.POLICY_VERSION);
    if(decision.kind!=='select-action')throw Error('rank26 root abstention: '+decision.reasonCode);
    selection=frontier.actionFrontier.items.find(x=>x.token===decision.token);
    assert.ok(selection,'rank26 selected unknown action');
    action=dispatchSelectedNativeAction({store,frontier,token:decision.token,state,actorSeat:seat,native,withValidationRandom,dispatch:false});
    auditRow={turn:state.turn,root:selection,decision};
   }
   assert.ok(action);last={action,auditRow};return action;
  };
 }
 function onDispatched(_store,action,ordinal,actorSeat){
  assert.equal(_store,store);
  if(last){
   assert.equal(actorSeat,seat,'rank26 source decision dispatched for wrong seat');
   assert.equal(action,last.action,'rank26 source decision rewritten by headless wrapper');
   audit.push({...last.auditRow,ordinal,dispatched:true});last=null;
  }
 }
 function close(){
  if(closed)return;closed=true;
  if(agent)agent.decodeNextAction=originalDecode;
  try{provenance?.restore()}finally{restorePump()}
 }
 return {attachStore,attachAgent,onDispatched,close,audit,version:policy.POLICY_VERSION};
}
module.exports={createRank26HeadlessBridge};
