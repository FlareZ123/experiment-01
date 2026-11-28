'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {installKoTrackedPromptProvenanceHook}=require('../simulation/twinleaf/agent46-ko-v5-store-hook.cjs');
function fixture({promptRestoreFails=false,koRestoreFails=false,paperRestoreFails=false}={}){
  const events=[],tracker={id:'tracker'};
  const paper={installed:true,restored:false,restore(){events.push('paper-restore');
    if(paperRestoreFails)throw new Error('paper restore');this.installed=false;this.restored=true;}};
  const ko={tracker,uninstall(){events.push('ko-uninstall');if(koRestoreFails)throw new Error('ko restore');}};
  const prompt={restored:false,activeEffectDepth:2,getPromptProvenance(){return 'source';},
    restore(){events.push('prompt-restore');if(promptRestoreFails)throw new Error('prompt restore');this.restored=true;}};
  const context={current:null};
  const hook=installKoTrackedPromptProvenanceHook({}, {provenanceContext:context,
    installPaperHook(){events.push('paper-install');return paper;},paperHookId:'paper-v1',
    installStoreKnockoutTurnTracker(){events.push('ko-install');return ko;},
    installPromptProvenanceHook(){events.push('prompt-install');return prompt;},
    knowledge:{bindStore(_store,value){events.push('knowledge-bind');assert.equal(value.knockoutTracker,tracker);}}
  });
  return {events,hook,context};
}
test('installs KO tracker before provenance and restores in LIFO order exactly once',()=>{
  const f=fixture();
  assert.deepEqual(f.events,['paper-install','ko-install','prompt-install','knowledge-bind']);
  assert.equal(f.context.current,f.hook);
  assert.equal(f.hook.knockoutTracker.id,'tracker');
  assert.equal(f.hook.paperAstralBarrageTargets,'paper-v1');
  assert.equal(f.hook.activeEffectDepth,2);
  assert.equal(f.hook.installed,true);
  f.hook.restore();f.hook.restore();
  assert.deepEqual(f.events,['paper-install','ko-install','prompt-install','knowledge-bind',
    'prompt-restore','ko-uninstall','paper-restore']);
  assert.equal(f.hook.restored,true);
  assert.equal(f.hook.installed,false);
  assert.equal(f.context.current,null);
});
test('partial installation restores earlier hooks when prompt installation fails',()=>{
  const events=[];
  assert.throws(()=>installKoTrackedPromptProvenanceHook({}, {
    installPaperHook(){events.push('paper-install');return {installed:true,restored:false,
      restore(){events.push('paper-restore');this.restored=true;}};},
    installStoreKnockoutTurnTracker(){events.push('ko-install');return {tracker:{},uninstall(){events.push('ko-uninstall');}};},
    installPromptProvenanceHook(){events.push('prompt-install');throw new Error('prompt install');}
  }),/prompt install/);
  assert.deepEqual(events,['paper-install','ko-install','prompt-install','ko-uninstall','paper-restore']);
});
test('restore attempts every hook and aggregates failures without retrying',()=>{
  const f=fixture({promptRestoreFails:true,koRestoreFails:true,paperRestoreFails:true});
  assert.throws(()=>f.hook.restore(),error=>error instanceof AggregateError&&error.errors.length===3);
  const count=f.events.length;
  f.hook.restore();
  assert.equal(f.events.length,count);
  assert.equal(f.context.current,null);
  assert.equal(f.hook.restored,false);
});
