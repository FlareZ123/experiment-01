'use strict';

// Developmental integration of the existing pinned-engine history repairs.
// Keep native card references on the host. The policy receives only the
// turn-stamped detached public receipt and typed prompt choice projection.
const assert=require('node:assert/strict');
const {installCopycatMultiAttackHistory}=require('./copycat-multiattack-history.cjs');
const {attachPreviousOpponentTurnReceipt}=require('./agent7-copycat-history-root.cjs');
const {publicEventReceipt}=require('./agent8-public-event-receipt.cjs');
const {installMimikyuNonGxCopycatHook}=require('./copycat-compat.cjs');
const {installDeclaredCopyHistoryHook}=require('./copycat-declared-history-hook.cjs');
const {installPromptProvenanceHook}=require('../evaluation/2026-11/agent36-prompt-provenance.cjs');

const VERSION='agent17-live-copycat-development-v1';

// The ordinary single preceding attack is executable by the existing native
// prefab, with the established Apex exception. A Barrage pair needs an
// explicit attack-choice adapter; this integration does not pretend to
// support it. Do not silently substitute an earlier/stale native attack.
function certifiedSingleChoice(state,seat,tracker){
  const opponent=state.players[1-seat];
  const snapshot=tracker.getPreviousTurnSnapshot(opponent.id);
  if(!snapshot||snapshot.turn>=state.turn)return null;
  const choices=tracker.getCopycatChoices(opponent.id);
  if(choices.length!==1)return null;
  const row=choices[0];
  if(row.barragePairId!==undefined||row.turn!==snapshot.turn||
    row.gxAttack!==false)return null;
  if(row.copycatAttack===true&&!(row.sourceCardFullName==='Regidrago VSTAR SIT'&&
    row.attackName==='Apex Dragon'))return null;
  const native=state.playerLastAttack?.[opponent.id];
  if(native?.sourceCard?.fullName!==row.sourceCardFullName||
    native?.attack?.name!==row.attackName)return null;
  return row;
}

function buildLiveReceipt(state,seat,view,tracker){
  assert.equal(view.actorSeat,seat);
  assert.equal(view.globalTurn,state.turn);
  const snapshot=tracker.getPreviousTurnSnapshot(state.players[1-seat].id);
  // Setup can change active seat without incrementing the game turn.
  if(!snapshot||snapshot.turn>=state.turn)return publicEventReceipt(state,seat);
  const receipt=attachPreviousOpponentTurnReceipt(view,state,seat,tracker).publicEventReceipt;
  if(receipt.opponentCopycatChoices?.length&&!certifiedSingleChoice(state,seat,tracker)){
    // Distinguish an unsupported execution branch from a known-empty history.
    return Object.freeze({...receipt,opponentCopycatChoices:null,mimikyuCopycatCompatible:null});
  }
  return receipt;
}

function copiedApexPromptProvenance(prompt,base,state,tracker){
  if(!base||prompt?.constructor?.name!=='ChooseAttackPrompt')return base;
  const seat=state.activePlayer;
  if((seat!==0&&seat!==1)||state.players.length!==2)return base;
  const owner=state.players[seat];
  if(prompt.playerId!==owner.id)return base;
  const root=tracker.getCurrentTurnAttacks(owner.id).at(-1);
  if(root?.attackName!=='Copycat'||root.sourceCardFullName!=='Mimikyu GRI'||
    root.turn!==state.turn||owner.active.getPokemonCard()!==root.sourceCard)return base;
  const row=certifiedSingleChoice(state,seat,tracker);
  if(row?.sourceCardFullName!=='Regidrago VSTAR SIT'||row.attackName!=='Apex Dragon')return base;
  // Depending on delegation depth, Twinleaf records either the declared
  // Mimikyu effect or its typed Apex reducer. Both must match tracked play.
  const source=base.sourceCard?.fullName;
  if(!((source==='Mimikyu GRI'&&base.effectName==='Copycat')||
    (source==='Regidrago VSTAR SIT'&&base.effectName==='Apex Dragon')))return base;
  return Object.freeze({...base,sourceCard:root.sourceCard,effectName:'Copycat',
    copiedSourcePrinting:row.sourceCardFullName,copiedAttackName:row.attackName});
}

function installLiveCopycatDevelopmentAdapter(){
  const restoreDeclared=installDeclaredCopyHistoryHook({mimikyu:true,regidrago:true});
  let restoreCompatibility;
  try{restoreCompatibility=installMimikyuNonGxCopycatHook();}
  catch(error){restoreDeclared();throw error;}
  let tracker=null,provenance=null,liveStore=null,storeRestored=false,restored=false;
  function restoreStore(){
    if(storeRestored)return;
    try{provenance?.restore();}finally{tracker?.restore();storeRestored=true;}
  }
  return {
    version:VERSION,
    onStoreCreated(store){
      assert.equal(liveStore,null,'one live adapter per developmental game');
      liveStore=store;
      tracker=installCopycatMultiAttackHistory(store);
      try{provenance=installPromptProvenanceHook(store);}
      catch(error){restoreStore();throw error;}
      return {
        getPromptProvenance(prompt){
          return copiedApexPromptProvenance(prompt,provenance.getPromptProvenance(prompt),
            liveStore.state,tracker);
        },
        get activeEffectDepth(){return provenance.activeEffectDepth;},
        get restored(){return storeRestored&&provenance.restored;},
        restore:restoreStore
      };
    },
    eventReceipt(state,seat,_oldAttacks,_oldTurn,observation){
      assert.ok(tracker&&liveStore?.state===state,'live receipt requires the actual observed Store');
      return buildLiveReceipt(state,seat,observation,tracker);
    },
    restore(){
      if(restored)return;
      try{restoreStore();}finally{
        try{restoreCompatibility();}finally{restoreDeclared();restored=true;}
      }
    },
    get restored(){return restored;}
  };
}
module.exports={VERSION,certifiedSingleChoice,buildLiveReceipt,copiedApexPromptProvenance,
  installLiveCopycatDevelopmentAdapter};
