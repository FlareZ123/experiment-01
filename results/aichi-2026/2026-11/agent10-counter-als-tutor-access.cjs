'use strict';
const CATS=['M','D','H','F','T','Q','C','A','B','O'];
const TOTAL=60;
function countsOf(cards) {
  const out=Object.fromEntries(CATS.map(k=>[k,0]));
  for(const c of cards) out[c]++;
  return out;
}
function canAccessCounterline({hand,prizes,draws,total}) {
  const seen=Object.fromEntries(CATS.map(k=>[k,(hand[k]||0)+(draws[k]||0)]));
  const remaining=Object.fromEntries(CATS.map(k=>[k,total[k]-(prizes[k]||0)-seen[k]]));
  const mLoc=seen.M>0?'seen':remaining.M>0?'deck':'prize';
  const dLoc=seen.D>0?'seen':remaining.D>0?'deck':'prize';
  if(mLoc==='prize'&&dLoc==='prize') return false;
  const arven=seen.A>0;
  const fetches=[null];
  if(arven) for(const item of ['H','F','T','Q','C']) if(remaining[item]>0) fetches.push(item);
  for(const fetch of fetches) {
    const H=(seen.H>0)||(fetch==='H');
    const F=seen.F+(fetch==='F'?1:0);
    const T=seen.T+(fetch==='T'?1:0);
    const Q=seen.Q+(fetch==='Q'?1:0);
    const C=seen.C+(fetch==='C'?1:0);
    const tq=T+Q;
    if((mLoc==='prize'||dLoc==='prize')&&!H) continue;
    let ok=false;
    if(mLoc==='deck'&&dLoc==='deck') ok=(C>=1&&(F+T+Q)>=1)||tq>=2;
    else if(mLoc==='deck'&&(dLoc==='seen'||dLoc==='prize')) ok=tq>=1;
    else if(mLoc==='seen'&&dLoc==='deck') ok=(C>=1)||tq>=2;
    else if(mLoc==='seen'&&dLoc==='seen') ok=tq>=1;
    else if(mLoc==='seen'&&dLoc==='prize') ok=H&&tq>=1;
    else if(mLoc==='prize'&&dLoc==='deck') ok=H&&((C>=1)||tq>=2);
    else if(mLoc==='prize'&&dLoc==='seen') ok=H&&tq>=1;
    if(ok) return true;
  }
  return false;
}
function mulberry32(seed) {
  return function() {
    let t=seed+=0x6D2B79F5;
    t=Math.imul(t^(t>>>15),t|1);
    t^=t+Math.imul(t^(t>>>7),t|61);
    return ((t^(t>>>14))>>>0)/4294967296;
  };
}
function makeDeck({m,d}) {
  const counts={M:m,D:d,H:1,F:4,T:4,Q:1,C:1,A:1,B:14-m-d};
  counts.O=TOTAL-Object.values(counts).reduce((a,b)=>a+b,0);
  const deck=[];
  for(const c of CATS) for(let i=0;i<counts[c];i++) deck.push(c);
  if(deck.length!==TOTAL) throw new Error('deck must contain 60 cards');
  return {deck,counts};
}
function simulate({m,d,n=200000,seed=20261128,naturalDraws=2}) {
  const {deck,counts:total}=makeDeck({m,d});
  const rng=mulberry32(seed);
  let valid=0,accessible=0;
  for(let trial=0;trial<n;trial++) {
    const cards=deck.slice();
    const sampleSize=13+naturalDraws;
    for(let i=0;i<sampleSize;i++) {
      const j=i+Math.floor(rng()*(TOTAL-i));
      [cards[i],cards[j]]=[cards[j],cards[i]];
    }
    const hand=countsOf(cards.slice(0,7));
    if(hand.M+hand.D+hand.B===0) continue;
    valid++;
    const prizes=countsOf(cards.slice(7,13));
    const draws=countsOf(cards.slice(13,13+naturalDraws));
    if(canAccessCounterline({hand,prizes,draws,total})) accessible++;
  }
  const p=accessible/valid;
  const se=Math.sqrt(p*(1-p)/valid);
  return {m,d,n,seed,naturalDraws,validOpeners:valid,accessible,p,se,ci95:[p-1.96*se,p+1.96*se],assumptions:'optimistic two-zone access: all seen cards usable; one Arven may fetch one Item; no Item lock, Supporter conflict, discard-fodder, energy, KO-trigger, or GX/attack-history constraint; Teammates/Raihan/VS Seeker/Night Stretcher not modeled'};
}
if(require.main===module) {
  const n=Number(process.argv[2]||200000);
  const drawsArg=process.argv[3]||'0,2,4';
  const seed=Number(process.argv[4]||20261128);
  const drawCounts=drawsArg.split(',').map(Number);
  const rows=[];
  for(const naturalDraws of drawCounts) {
    for(const [arm,m,d] of [['baseline',1,1],['M2',2,1],['D2',1,2]]) {
      rows.push({arm,...simulate({m,d,n,seed,naturalDraws})});
    }
  }
  process.stdout.write(JSON.stringify({kind:'optimistic-tutor-access-screen-not-game-result',deck:'Hood Shield Shadow Rider challenger',rows},null,2)+'\n');
}
module.exports={CATS,countsOf,canAccessCounterline,makeDeck,simulate};
