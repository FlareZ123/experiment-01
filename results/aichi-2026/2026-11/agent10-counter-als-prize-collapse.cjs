'use strict';
/* Exact six-Prize access bound for the Mimikyu + Dialga counter-ALS.
 * Roles: M = Mimikyu copies, D = Dialga-GX copies, H = Hisuian Heavy Ball,
 * G = Gladion. Every unprized H/G is optimistically treated as usable once.
 * This is an access bound, not a matchup or win-rate model.
 */
const TOTAL=60,PRIZES=6,HAND=7,BASICS=14;
function choose(n,k) {
  if(!Number.isSafeInteger(n)||!Number.isSafeInteger(k)) throw TypeError('integer n,k');
  if(n<0||k<0||k>n) return 0;
  k=Math.min(k,n-k);
  let out=1;
  for(let i=1;i<=k;i++) out=out*(n-i+1)/i;
  return Math.round(out);
}
function openingBasicProfile({multiPrizeBasics,singlePrizeBasics}) {
  if(!Number.isInteger(multiPrizeBasics)||multiPrizeBasics<0||
    !Number.isInteger(singlePrizeBasics)||singlePrizeBasics<0||
    multiPrizeBasics+singlePrizeBasics<1||multiPrizeBasics+singlePrizeBasics>TOTAL)
    throw TypeError('Expected non-negative Basic prize-class counts summing to 1..60');
  const nonBasic=TOTAL-multiPrizeBasics-singlePrizeBasics;
  const denominator=choose(TOTAL,HAND);
  const valid=1-choose(nonBasic,HAND)/denominator;
  let noSinglePrizeBasic=0;
  for(let k=1;k<=Math.min(multiPrizeBasics,HAND);k++)
    noSinglePrizeBasic+=choose(multiPrizeBasics,k)*choose(nonBasic,HAND-k)/denominator;
  return Object.freeze({multiPrizeBasics,singlePrizeBasics,
    validOpeningProbability:valid,
    noSinglePrizeBasicProbability:noSinglePrizeBasic,
    conditionalNoSinglePrizeBasic:noSinglePrizeBasic/valid});
}
function onlyBasicCategoryOpeningProbability({targetCopies,otherBasicCopies}) {
  if(!Number.isInteger(targetCopies)||targetCopies<1||
    !Number.isInteger(otherBasicCopies)||otherBasicCopies<0||
    targetCopies+otherBasicCopies>TOTAL)
    throw TypeError('Expected positive target copies and non-negative other Basic copies');
  const nonBasic=TOTAL-targetCopies-otherBasicCopies;
  const denominator=choose(TOTAL,HAND);
  const valid=1-choose(nonBasic,HAND)/denominator;
  let targetOnly=0;
  for(let k=1;k<=Math.min(targetCopies,HAND);k++)
    targetOnly+=choose(targetCopies,k)*choose(nonBasic,HAND-k)/denominator;
  return Object.freeze({targetCopies,otherBasicCopies,validOpeningProbability:valid,
    targetOnlyBasicProbability:targetOnly,
    conditionalTargetOnlyBasic:targetOnly/valid});
}
function patternProbability(pattern,{basicCount=BASICS}={}) {
  if(!Array.isArray(pattern)||pattern.length<3||pattern.length>12||
    pattern.some(x=>!['M','D','H','G'].includes(x)))
    throw TypeError('Expected an array of M/D/H/G physical-card roles');
  const mCount=pattern.filter(x=>x==='M').length;
  const dCount=pattern.filter(x=>x==='D').length;
  const hCount=pattern.filter(x=>x==='H').length;
  const gCount=pattern.filter(x=>x==='G').length;
  if(mCount<1||dCount<1) throw TypeError('At least one M and one D are required');
  const specialBasic=mCount+dCount;
  const recoveryCount=hCount+gCount;
  if(!Number.isInteger(basicCount)||basicCount<specialBasic||
    basicCount>TOTAL-recoveryCount) throw TypeError('basicCount out of bounds');
  const otherBasic=basicCount-specialBasic;
  const otherNonBasic=TOTAL-basicCount-recoveryCount;
  const prizeDenominator=choose(TOTAL,PRIZES);
  const acceptedHandDenominator=choose(TOTAL-PRIZES,HAND);
  let unconditionalBad=0,conditionalBadAndAccepted=0,accepted=0;
  for(let mask=0;mask<(1<<pattern.length);mask++) {
    let markedPrizeCount=0,mPrized=0,dPrized=0,hPrized=0,gPrized=0;
    for(let i=0;i<pattern.length;i++) if(mask&(1<<i)) {
      markedPrizeCount++;
      if(pattern[i]==='M') mPrized++;
      else if(pattern[i]==='D') dPrized++;
      else if(pattern[i]==='H') hPrized++;
      else gPrized++;
    }
    if(markedPrizeCount>PRIZES) continue;
    const needed=Number(mPrized===mCount)+Number(dPrized===dCount);
    const available=(hCount-hPrized)+(gCount-gPrized);
    const otherPrizeCount=PRIZES-markedPrizeCount;
    for(let otherBasicsPrized=0;otherBasicsPrized<=otherPrizeCount;otherBasicsPrized++) {
      const otherNonBasicsPrized=otherPrizeCount-otherBasicsPrized;
      const number=choose(otherBasic,otherBasicsPrized)*
        choose(otherNonBasic,otherNonBasicsPrized);
      if(!number) continue;
      const remainingNonBasic=TOTAL-basicCount-hPrized-gPrized-otherNonBasicsPrized;
      const accepts=1-choose(remainingNonBasic,HAND)/acceptedHandDenominator;
      const mass=number/prizeDenominator;
      const acceptedMass=mass*accepts;
      accepted+=acceptedMass;
      if(needed>available) {
        unconditionalBad+=mass;
        conditionalBadAndAccepted+=acceptedMass;
      }
    }
  }
  const expectedAccepted=1-choose(TOTAL-basicCount,HAND)/choose(TOTAL,HAND);
  if(Math.abs(accepted-expectedAccepted)>1e-12)
    throw new Error('Prize partition does not reproduce accepted-opening probability');
  const conditional=conditionalBadAndAccepted/accepted;
  return Object.freeze({
    pattern:pattern.join(''),basicCount,
    acceptedOpeningProbability:accepted,
    unconditionalPrizeCollapse:unconditionalBad,
    conditionalPrizeCollapse:conditional,
    conditionalImmediateRecoverability:1-conditional
  });
}
if(require.main===module) {
  const scenarios=[
    ['Current M1 D1 H1',['M','D','H'],14],
    ['Second Heavy Ball',['M','D','H','H'],14],
    ['Heavy Ball + Gladion',['M','D','H','G'],14],
    ['Three Heavy Balls',['M','D','H','H','H'],14],
    ['Second Mimikyu, non-Basic cut',['M','M','D','H'],15],
    ['Second Dialga, non-Basic cut',['M','D','D','H'],15],
    ['Second Mimikyu, Basic cut',['M','M','D','H'],14],
    ['Second Dialga, Basic cut',['M','D','D','H'],14],
    ['Second Mimikyu + second Dialga',['M','M','D','D','H'],16],
    ['Second Mimikyu + second Heavy Ball',['M','M','D','H','H'],15],
    ['Second Dialga + second Heavy Ball',['M','D','D','H','H'],15]
  ];
  const rows=scenarios.map(([label,pattern,basicCount])=>({label,...patternProbability(pattern,{basicCount})}));
  const openingProfiles=[
    {label:'Current: 10 multi-Prize / 4 single-Prize Basics',...openingBasicProfile({multiPrizeBasics:10,singlePrizeBasics:4})},
    {label:'Second Mimikyu, non-Basic cut',...openingBasicProfile({multiPrizeBasics:10,singlePrizeBasics:5})},
    {label:'Second Dialga-GX, non-Basic cut',...openingBasicProfile({multiPrizeBasics:11,singlePrizeBasics:4})},
    {label:'Second Mimikyu + second Dialga-GX',...openingBasicProfile({multiPrizeBasics:11,singlePrizeBasics:5})}
  ];
  const onlyBasicStarts=[
    {label:'Current: Dialga-GX is only Basic',...onlyBasicCategoryOpeningProbability({targetCopies:1,otherBasicCopies:13})},
    {label:'Second Mimikyu: Dialga-GX is only Basic',...onlyBasicCategoryOpeningProbability({targetCopies:1,otherBasicCopies:14})},
    {label:'Second Dialga-GX: Dialga-GX is only Basic',...onlyBasicCategoryOpeningProbability({targetCopies:2,otherBasicCopies:13})},
    {label:'Second Mimikyu: Mimikyu is only Basic',...onlyBasicCategoryOpeningProbability({targetCopies:2,otherBasicCopies:13})},
    {label:'Second Dialga-GX: Mimikyu is only Basic',...onlyBasicCategoryOpeningProbability({targetCopies:1,otherBasicCopies:14})}
  ];
  const matchedChallengerProfiles=[
    {label:'Actual M2/D1/H1 challenger: remove Trevenant & Dusknoir-GX, add Mimikyu',...openingBasicProfile({multiPrizeBasics:9,singlePrizeBasics:5})},
    {label:'Actual M1/D2/H1 challenger: remove Trevenant & Dusknoir-GX, add Dialga-GX',...openingBasicProfile({multiPrizeBasics:10,singlePrizeBasics:4})}
  ];
  const matchedChallengerOnlyBasicStarts=[
    {label:'Actual M2/D1/H1: Mimikyu is only Basic',...onlyBasicCategoryOpeningProbability({targetCopies:2,otherBasicCopies:12})},
    {label:'Actual M2/D1/H1: Dialga-GX is only Basic',...onlyBasicCategoryOpeningProbability({targetCopies:1,otherBasicCopies:13})},
    {label:'Actual M1/D2/H1: Dialga-GX is only Basic',...onlyBasicCategoryOpeningProbability({targetCopies:2,otherBasicCopies:12})},
    {label:'Actual M1/D2/H1: Mimikyu is only Basic',...onlyBasicCategoryOpeningProbability({targetCopies:1,otherBasicCopies:13})}
  ];
  process.stdout.write(JSON.stringify({
    kind:'exact-combinatorial-access-not-winrate',
    assumptions:'60 cards; six Prizes; seven-card accepted opening hand with at least one Basic; unprized H/G each recover one Prized card once; no access/lock/tempo model',
    rows,openingProfiles,onlyBasicStarts,matchedChallengerProfiles,matchedChallengerOnlyBasicStarts
  },null,2)+'\n');
}
module.exports={choose,patternProbability,openingBasicProfile,onlyBasicCategoryOpeningProbability};
