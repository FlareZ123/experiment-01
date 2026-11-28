'use strict';

/*
 * Experimental actor-private K1 Prize inference. This module NEVER reads
 * face-down Prize cards: at an owner-authenticated full-deck inspection
 * it subtracts the owner's complete visible 54+ cards (hand/deck/board/
 * discard/lost/supporter/stadium/etc) from their known fixed 60.
 *
 * The HOST, not the actor, must certify that the player is currently
 * entitled to inspect the entire remaining deck, and supply the complete
 * printed multiset. A filtered-only card search, mismatched zone inventory,
 * unresolved card crossing ownership, or untrusted provenance FAILS CLOSED.
 *
 * Not yet wired to the common host / frozen PR104. K1 is a snapshot,
 * invalid after subsequent unobserved Prize movement or hidden-zone effects.
 */
const CLOSED=Object.freeze({state:'K0',prizePrintings:null,reason:'UNAUTHORIZED_OR_INCOMPLETE'});

function asStrings(values,label) {
  if(!Array.isArray(values))throw TypeError(label+' must be an array');
  if(values.some(x=>typeof x!=='string'||!x.trim()))
    throw TypeError(label+' must contain nonempty exact card printings');
  return values;
}
function multiset(values){
  const m=new Map();
  for(const p of values)m.set(p,(m.get(p)||0)+1);
  return m;
}
function deriveK1PrizeInventory({
  fixed60,
  ownVisibleOutsidePrize,
  fullOwnDeckObservedDuringSearch,
  currentDeckCount,
  currentPrizeCount,
  searchCertificate
}) {
  // A boolean flag or an actor-requested "inspect" is never permission.
  // These fields must be stamped by the authenticated native host.
  if(searchCertificate?.actorChoice !== true ||
      searchCertificate?.ownerSeat!=='actor' ||
      searchCertificate?.sourceZone!=='deck' ||
      searchCertificate?.completeOwnDeckInspection!==true)
    return CLOSED;
  const deck=asStrings(fullOwnDeckObservedDuringSearch,'fullOwnDeckObservedDuringSearch');
  const seen=asStrings(ownVisibleOutsidePrize,'ownVisibleOutsidePrize');
  const originals=asStrings(fixed60,'fixed60');
  if(originals.length!==60||
      !Number.isSafeInteger(currentDeckCount)||currentDeckCount<0||
      !Number.isSafeInteger(currentPrizeCount)||
      currentPrizeCount<0||currentPrizeCount>6||
      deck.length!==currentDeckCount||
      seen.length+deck.length+currentPrizeCount!==60)
    return CLOSED;

  const remaining=multiset(originals);
  for(const p of [...seen,...deck]) {
    const count=remaining.get(p);
    // Missing/cross-owned/duplicated cards, wrong printings, card transfers
    // or incomplete source projections never justify a guessed Prize map.
    if(!Number.isSafeInteger(count)||count<=0)return CLOSED;
    if(count===1)remaining.delete(p);
    else remaining.set(p,count-1);
  }
  const unknown=[];
  for(const [printing,count] of remaining)
    for(let i=0;i<count;i++)unknown.push(printing);
  if(unknown.length!==currentPrizeCount)return CLOSED;
  unknown.sort();
  return Object.freeze({
    state:'K1',
    prizePrintings:Object.freeze(unknown),
    counts:Object.freeze([...multiset(unknown)].sort((a,b)=>a[0].localeCompare(b[0]))
      .map(([printing,count])=>Object.freeze({printing,count}))),
    // The exact face-down Prize SLOT is still unknown until revealed:
    slotAssignmentsKnown:false,
    snapshotOnly:true
  });
}

module.exports={deriveK1PrizeInventory,CLOSED};
