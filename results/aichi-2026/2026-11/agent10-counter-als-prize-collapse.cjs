'use strict';
/*
 * Exact 6-Prize hypergeometric collapse for Hood Shield Shadow Rider's
 * two-singleton counter-ALS: Mimikyu GRI 58 + Dialga-GX UPR 100.
 *
 * The 60 contains 14 Basic Pokemon, including Mimikyu and Dialga.
 * H=Hisuian Heavy Ball ASR 146 (Item, retrieves one Prized Basic).
 * G=Gladion CIN 95 (Supporter, retrieves one Prized card).
 *
 * Compute both naive uniform six-of-60 and conditioned on a legal opening
 * seven-card hand containing >=1 Basic. Prize cards are dealt from the
 * remaining 53 after that accepted starting hand. This is a *necessary*
 * access upper bound, never a win-rate estimate: unprized recovery cards
 * are optimistically treated as available and usable immediately, ignores
 * competing Prize demands, Item/Supporter locks, K0/K1 and opponent actions.
 */
const TOTAL=60,PRIZES=6,HAND=7,BASICS=14;
function choose(n,k) {
  if(!Number.isSafeInteger(n)||!Number.isSafeInteger(k))throw TypeError('integer n,k');
  if(n<0||k<0||k>n)return 0;
  k=Math.min(k,n-k);
  let out=1;
  for(let i=1;i<=k;i++)out=out*(n-i+1)/i;
  return Math.round(out);
}
function patternProbability(pattern,{basicCount=BASICS}={}) {
  if(!Array.isArray(pattern)||pattern.length<3||pattern.length>12||
    pattern[0]!=='M'||pattern[1]!=='D'||
    pattern.slice(2).some(x=>!['H','G'].includes(x)))
    throw TypeError('Expected [M,D,H/G,...] structural roles');
  if(!Number.isInteger(basicCount)||basicCount<2||
    basicCount> TOTAL-pattern.length)throw TypeError('basicCount out of bounds');
  const specialBasic=2;
  const otherBasic=basicCount-specialBasic;
  const otherNonBasic=TOTAL-basicCount-(pattern.length-specialBasic);
  const denominator=choose(TOTAL,PRIZES);
  const acceptDenominator=choose(TOTAL-PRIZES,HAND);
  let unconditionalBad=0,conditionalBadAndAccepted=0,accepted=0;
  // Mask picks exactly which named special singleton/recovery copies
  // are in the six initial Prize cards (copies are distinct physical cards).
  for(let mask=0;mask<1<<pattern.length;mask++){
    let markedPrizeCount=0,neededPrized=0,unprizedRecovery=0,
      markedNonBasicPrized=0;
    for(let i=0;i<pattern.length;i++){
      const isPrized=(mask&(1<<i))!==0;
      if(isPrized) {
        markedPrizeCount++;
        if(pattern[i]==='M'||pattern[i]==='D') neededPrized++;
        else markedNonBasicPrized++;
      } else if(pattern[i]==='H'||pattern[i]==='G'){
        unprizedRecovery++;
      }
    }
    if(markedPrizeCount>PRIZES)continue;
    const otherPrizeCount=PRIZES-markedPrizeCount;
    for(let otherBasicsPrized=0;otherBasicsPrized<=otherPrizeCount;
      otherBasicsPrized++){
      const number=choose(otherBasic,otherBasicsPrized)*
        choose(otherNonBasic,otherPrizeCount-otherBasicsPrized);
      if(!number)continue;
      const otherNonBasicsPrized=otherPrizeCount-otherBasicsPrized;
      const remainingNonBasic=TOTAL-basicCount-
        markedNonBasicPrized-otherNonBasicsPrized;
      const accepts=1-choose(remainingNonBasic,HAND)/acceptDenominator;
      const fail=neededPrized>unprizedRecovery;
      const uncondMass=number/denominator;
      const condAcceptedMass=uncondMass*accepts;
      accepted+=condAcceptedMass;
      if(fail){
        unconditionalBad+=uncondMass;
        conditionalBadAndAccepted+=condAcceptedMass;
      }
    }
  }
  return Object.freeze({
    pattern:pattern.join(''),
    basicCount,
    acceptedOpeningProbability:accepted,
    unconditionalPrizeCollapse:unconditionalBad,
    conditionalPrizeCollapse:conditionalBadAndAccepted/accepted,
    conditionalImmediateRecoverability:
      1-conditionalBadAndAccepted/accepted
  });
}
if(require.main===module){
  const rows=[
    patternProbability(['M','D','H']),
    patternProbability(['M','D','H','H']),
    patternProbability(['M','D','H','G']),
    patternProbability(['M','D','H','H','H'])
  ];
  process.stdout.write(JSON.stringify({
    kind:'exact-combinatorial-access-not-winrate',
    assumptions:'14 Basics, accepted starting hand of 7, six Prize cards, every unprized recovery usable',
    rows
  },null,2)+'\n');
}
module.exports={choose,patternProbability};
