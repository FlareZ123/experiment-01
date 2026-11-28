'use strict';
const assert=require('node:assert/strict');
/** Install the owner-turn KO observer before prompt provenance, then restore in reverse order. */
function installKoTrackedPromptProvenanceHook(store,{
  installStoreKnockoutTurnTracker,installPromptProvenanceHook,
  provenanceContext=null,knowledge=null,installPaperHook=null,paperHookId=null
}={}){
  assert.ok(store&&typeof store==='object');
  assert.equal(typeof installStoreKnockoutTurnTracker,'function');
  assert.equal(typeof installPromptProvenanceHook,'function');
  if(installPaperHook!==null)assert.equal(typeof installPaperHook,'function');
  let paperHook=null,koHook=null,provenanceHook=null;
  let restoreAttempted=false,koUninstalled=false,paperRestored=false,hook=null;
  function restore(){
    if(restoreAttempted)return;
    restoreAttempted=true;
    const failures=[];
    try{provenanceHook?.restore?.();}catch(error){failures.push(error);}
    try{if(koHook){koHook.uninstall();koUninstalled=true;}}catch(error){failures.push(error);}
    try{if(paperHook){paperHook.restore();paperRestored=true;}}catch(error){failures.push(error);}
    if(provenanceContext?.current===hook)provenanceContext.current=null;
    if(failures.length===1)throw failures[0];
    if(failures.length>1)throw new AggregateError(failures,'Store hook cleanup failed in reverse order');
  }
  try{
    if(installPaperHook!==null){paperHook=installPaperHook();
      assert.equal(paperHook?.installed,true,'paper target hook failed to install');}
    koHook=installStoreKnockoutTurnTracker(store);
    assert.ok(koHook?.tracker&&typeof koHook.uninstall==='function','KO tracker handle missing');
    provenanceHook=installPromptProvenanceHook(store);
    assert.ok(provenanceHook&&typeof provenanceHook.getPromptProvenance==='function'&&
      typeof provenanceHook.restore==='function','prompt provenance hook handle missing');
    hook={
      knockoutTracker:koHook.tracker,
      getPromptProvenance(prompt){return provenanceHook.getPromptProvenance(prompt);},
      restore,
      get activeEffectDepth(){return provenanceHook.activeEffectDepth??0;},
      get installed(){return !restoreAttempted&&!koUninstalled&&provenanceHook.restored!==true&&
        (!paperHook||paperHook.installed===true);},
      get restored(){return restoreAttempted&&provenanceHook.restored===true&&koUninstalled&&
        (!paperHook||(paperRestored&&(paperHook.restored===undefined||paperHook.restored===true)));},
      get paperAstralBarrageTargets(){return paperHook?.installed===true?paperHookId:null;}
    };
    if(typeof knowledge?.bindStore==='function')knowledge.bindStore(store,hook);
    if(provenanceContext&&typeof provenanceContext==='object')provenanceContext.current=hook;
    return hook;
  }catch(error){
    const failures=[error];
    try{restore();}catch(cleanupError){
      if(cleanupError instanceof AggregateError)failures.push(...cleanupError.errors);
      else failures.push(cleanupError);
    }
    if(failures.length===1)throw error;
    throw new AggregateError(failures,'Store hook installation failed and cleanup also failed');
  }
}
module.exports={installKoTrackedPromptProvenanceHook};
