'use strict';
// A reproducible opening opportunity envelope, NOT a game win-rate model.
// Perfect prize information when allocating legal searches gives an optimistic
// allocation bound within the modeled actions; omitted effects can add routes.
const K=['P','T','V','L','C','G','E','F','M','H','S','D','B','X'];
const I=Object.fromEntries(K.map((k,i)=>[k,i])),basic=['P','V','L','C','G'];
const shape=(p,t,b)=>{const a={P:p,T:t,V:4,L:1,C:6,G:1,E:12,F:4,M:3,H:1,S:2,D:1,B:b};a.X=60-Object.values(a).reduce((x,y)=>x+y,0);if(a.X<0)throw Error('negative filler');return a;};
const vec=a=>K.map(k=>a[k]||0);
function take(a,k){if(a[I[k]]<=0)return null;const out=a.slice();out[I[k]]--;return out;}
function grab(s,k){
 const out=[],i=I[k];
 const hand=take(s.h,k);if(hand)out.push({...s,h:hand});
 if(s.d[i]>0&&['P','V','L','E'].includes(k)){
  const h=take(s.h,'F');if(h)out.push({...s,h,d:take(s.d,k)});
 }
 if(s.d[i]>0&&['P','V','L'].includes(k)){
  const h=take(s.h,'M'),cost=h&&take(h,'X');if(cost)out.push({...s,h:cost,d:take(s.d,k)});
 }
 if(s.pr[i]>0&&['P','V','L'].includes(k)){
  const h=take(s.h,'H');if(h)out.push({...s,h,pr:take(s.pr,k)});
 }
 return out;
}
function sequence(s,ks){
 let states=[s];
 for(const k of ks){const next=[];for(const x of states)next.push(...grab(x,k));states=next;if(!states.length)break;}
 return states;
}
function plans(start,goingFirst){
 const target=goingFirst?'B':'E',need=[];
 if(start!=='V')need.push('V');if(start!=='P')need.push('P');
 const cores=need.length===2?[need,need.slice().reverse()]:[need],out=[];
 for(const a of cores){
  if(start==='P'||start==='L'){
   out.push([...a,target]);if(!goingFirst)out.push([...a,'D']);
  }else{
   for(const pivot of ['S','L']){
    out.push([...a,pivot,target]);if(!goingFirst)out.push([...a,pivot,'D']);
   }
   if(start==='C'){
    if(goingFirst)out.push([...a,'E','B']);else out.push([...a,'E','D']);
   }
  }
 }
 return out;
}
function evaluate(initial,draw,prize,deck,goingFirst){
 if(deck[I.T]<=0)return false; // Ascension/Shake must find an evolution in deck
 const starts=basic.filter(k=>initial[I[k]]>0);
 const h=initial.slice();h[I[draw]]++;
 for(const starter of starts){
  const s={h:take(h,starter),d:deck,pr:prize};
  for(const plan of plans(starter,goingFirst))if(sequence(s,plan).length)return true;
 }
 return false;
}
function rng(seed){let x=seed>>>0||1;return()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296}}
function experiment({p,t,b,n=20000,seed=2764321197}){
 const random=rng(seed),list=K.flatMap(k=>Array(shape(p,t,b)[k]).fill(k));
 let accepted=0,attempts=0,first=0,second=0,starterP=0,noT=0;
 while(accepted<n){
  attempts++;const a=list.slice();
  // Only 14 cards sampled: 7 initial, 6 prizes, 1 draw; rest in deck.
  for(let j=0;j<14;j++){const k=j+Math.floor(random()*(a.length-j));[a[j],a[k]]=[a[k],a[j]]}
  const initial=vec({}),prize=vec({}),deck=vec(shape(p,t,b));
  for(let j=0;j<14;j++){const k=a[j];deck[I[k]]--;if(j<7)initial[I[k]]++;else if(j<13)prize[I[k]]++}
  if(!basic.some(k=>initial[I[k]]))continue;
  accepted++;if(initial[I.P])starterP++;if(!deck[I.T])noT++;
  if(evaluate(initial,a[13],prize,deck,true))first++;
  if(evaluate(initial,a[13],prize,deck,false))second++;
 }
 return {p,t,b,slots:p+t+b,n,seed,attempts,first,second,meanLockReach:(first+second)/(2*n),starterP,noT};
}
if(require.main===module){
 const rows=[];for(let p=2;p<=4;p++)for(let t=2;t<=3;t++)for(let b=0;b<=4;b++)if(p+t+b<=9)rows.push(experiment({p,t,b}));
 console.log(JSON.stringify({model:'opening-opportunity-envelope-v1',rows},null,2));
}
module.exports={K,I,shape,vec,grab,sequence,plans,evaluate,experiment};
