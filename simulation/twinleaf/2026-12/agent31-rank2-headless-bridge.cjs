'use strict';
// Reuse the existing detached rank2 policy, not another strategy prototype.
// Source role gets only its native actor observation and legal typed choices.
// Generic fallback is explicit and counted; this is developmental, not qualified.
const assert=require('node:assert/strict');
const policy=require('../../evaluation/2026-11/agent45-rank2-vileplume-control-opponent-policy-v2.cjs');
const {buildNativeActionFrontier,dispatchSelectedNativeAction}=require('../../evaluation/2026-11/agent36-native-action-frontier.cjs');
const {createKnownCapFreeActionEnumerator}=require('../../evaluation/2026-11/agent3-known-cap-free-action-enumerator.cjs');
const {projectPrompt,dispatchPromptChoice,hostOnlyPrompt}=require('../../evaluation/2026-11/agent36-prompt-projection.cjs');
const {installPromptProvenanceHook}=require('../../evaluation/2026-11/agent36-prompt-provenance.cjs');
const {installBunnelbyBarrageProvenance}=require('./agent21-bunnelby-barrage-provenance.cjs');
const VERSION='agent31-rank2-detached-v2-native-hybrid-v1';
function seeded(fn){const old=Math.random;let x=0x9e3779b9;Math.random=()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return(x>>>0)/4294967296};try{return fn()}finally{Math.random=old}}
function createRank2Bridge({native,enginePin,seat,mode='hybrid'}){
 assert.ok([0,1].includes(seat));assert.ok(['root','hybrid'].includes(mode));
 const worker=policy.createPolicy({role:'opponent',seat,policyVersion:policy.POLICY_VERSION,config:{}});
 const enumerator=createKnownCapFreeActionEnumerator({native,enginePin});
 let store,provenance,bot,old,last=null,closed=false;
 const audit=[];
 function attachStore(s){assert.ok(!store);store=s;provenance=installBunnelbyBarrageProvenance(store,installPromptProvenanceHook(store),enginePin)}
 function fallback(state,reason,kind,detail){
  const action=old.call(bot,state);
  last={action,row:{turn:state.turn,kind,reason,detail,source:'generic',selected:action?.constructor.name}};
  return action;
 }
 function attachAgent(ai){
  assert.ok(store&&provenance&&!bot);bot=ai;old=bot.decodeNextAction;
  ai.decodeNextAction=function(state){
   if(state!==store.state)return old.call(bot,state);
   if(last){audit.push({...last.row,dispatched:false,reason:'superseded-before-dispatch'});last=null}
   const p=state.prompts.find(p=>p.result===undefined);
   if(p){
    if(mode==='root')return fallback(state,'root-only',p.constructor.name);
    try{
     if(p.playerId!==state.players[seat].id)return fallback(state,'other-player',p.constructor.name);
     const host=hostOnlyPrompt(p,provenance.getPromptProvenance(p));
     if(host)return fallback(state,'host-only',p.constructor.name,host.reason);
     const observation=native.observe(state,seat);
     const projection=projectPrompt({prompt:p,state,actorSeat:seat,native,store,provenanceHook:provenance});
     const req={role:'opponent',seat,observation,prompt:projection.promptProjection,actionFrontier:{items:[]}};
     const d=worker.decide(req);
     if(!d||d.kind==='abstain')return fallback(state,d?.reasonCode??'empty-decision',p.constructor.name);
     const a=dispatchPromptChoice({store,prompt:p,state,actorSeat:seat,projection,decision:d,native,withValidationRandom:seeded,dispatch:false}).action;
     if(!a)return fallback(state,'missing-native-action',p.constructor.name);
     last={action:a,row:{turn:state.turn,kind:p.constructor.name,source:'v2',promptSource:projection.promptProjection.source?.sourcePrinting??null,decision:d.kind}};
     return a;
    }catch(error){return fallback(state,'prompt-projection-or-choice-error',p.constructor.name,String(error.message).slice(0,200))}
   }
   if(state.activePlayer!==seat)return fallback(state,'not-active','root');
   try{
    const observation=native.observe(state,seat);
    const frontier=seeded(()=>buildNativeActionFrontier({state,actorSeat:seat,native,enumerator}));
    const req={role:'opponent',seat,observation,prompt:null,actionFrontier:frontier.actionFrontier};
    const d=worker.decide(req);
    if(d?.kind!=='select-action')return fallback(state,d?.reasonCode??'empty-decision','root');
    const x=frontier.actionFrontier.items.find(y=>y.token===d.token);
    if(!x)return fallback(state,'unknown-token','root');
    // V2 pass is the unsupported-action fallback, not positive strategic evidence.
    if(x.kind==='pass')return fallback(state,'no-positive-v2-root','root');
    const a=dispatchSelectedNativeAction({store,frontier,token:d.token,state,actorSeat:seat,native,withValidationRandom:seeded,dispatch:false});
    if(!a)return fallback(state,'missing-native-action','root');
    last={action:a,row:{turn:state.turn,kind:'root',source:'v2',root:x.kind,card:x.actorPrinting??null,target:x.targetPrinting??null,attack:x.attackName??null,score:policy.scoreAction(x,req)}};
    return a;
   }catch(error){return fallback(state,'frontier-or-selection-error','root',String(error.message).slice(0,200))}
  };
 }
 function onDispatched(s,a,ordinal,actor){
  if(last&&actor===seat){audit.push({...last.row,ordinal,dispatched:a===last.action,actual:a.constructor.name});last=null}
 }
 function close(){if(closed)return;closed=true;if(bot)bot.decodeNextAction=old;provenance?.restore()}
 return {attachStore,attachAgent,onDispatched,close,audit,version:VERSION+'+'+policy.POLICY_VERSION+'-'+mode};
}
module.exports={VERSION,createRank2Bridge};
