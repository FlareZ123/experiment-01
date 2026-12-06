'use strict';
// Capture Energy's printed search is a one-shot consequence of a physical
// hand-to-Pokemon attachment, not of the number of card traversal entries.
const assert=require('node:assert/strict'),path=require('node:path');
const load=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
const VERSION='agent47-capture-single-attachment-search-v1';
function installCaptureAttachmentDedup(audit=[],deps={}){
 const CaptureEnergy=deps.CaptureEnergy??load('sets/09-sword-and-shield/set-rebel-clash/capture-energy').CaptureEnergy;
 const AttachEnergyEffect=deps.AttachEnergyEffect??load('game/store/effects/play-card-effects').AttachEnergyEffect;
 const original=Object.getOwnPropertyDescriptor(CaptureEnergy.prototype,'reduceEffect');
 assert.equal(typeof original?.value,'function');
 const seen=new WeakMap();
 function wrapped(store,state,effect){
   if(effect instanceof AttachEnergyEffect&&effect.energyCard===this){
     let states=seen.get(effect);
     if(!states){states=new WeakSet();seen.set(effect,states);}
     if(states.has(state)){
       if(!store.calculatingPlayability)audit.push({kind:'capture-duplicate-effect',turn:state.turn,owner:effect.player.id,cardId:this.id});
       return state;
     }
     states.add(state);
     // Printed trigger is only a hand attachment; an empty deck has no search.
     if(!effect.player.hand.cards.includes(this)||effect.player.deck.cards.length===0)return state;
   }
   return original.value.call(this,store,state,effect);
 }
 Object.defineProperty(CaptureEnergy.prototype,'reduceEffect',{...original,value:wrapped});
 return ()=>{assert.equal(CaptureEnergy.prototype.reduceEffect,wrapped);Object.defineProperty(CaptureEnergy.prototype,'reduceEffect',original);};
}
module.exports={VERSION,installCaptureAttachmentDedup};
