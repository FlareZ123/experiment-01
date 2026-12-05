'use strict';
// Bounded deterministic T1-going-second route solver on physical openings.
// Assumes an Active 220-HP Regidrago V, no locks/modifiers, no opponent
// mulligans. Omits draw Supporters and other tactical routes. Full deck
// composition and Prizes are an existential oracle, not pilot information.
const G=['E','A','C','L','V','Lele','OB','Fog','Treasure','Letter','Valley','Float','Seal','Heavy','Arven','Other'];
const I=Object.fromEntries(G.map((x,i)=>[x,i])),B=['A','C','L','V','Lele','OB'].map(x=>I[x]);
const FOG=['E','A','C','L','V','Lele'].map(x=>I[x]);
const TREASURE=['A','C','L','V','Lele'].map(x=>I[x]);
const ITEMS=['Fog','Treasure','Letter','Heavy'].map(x=>I[x]),TOOLS=['Float','Seal'].map(x=>I[x]);
const SEARCH=G.filter(x=>!['OB','Other'].includes(x)).map(x=>I[x]);
const blank=()=>Array(G.length).fill(0);
const {E,A,C,L,V,Lele,OB,Fog,Treasure,Letter,Valley,Float,Seal,Heavy,Arven,Other}=I;
const BASE=[12,2,2,1,4,1,5,4,2,1,2,2,1,1,1,19];
function checkCounts(counts){
 if(counts.length!==G.length||counts.some(n=>!Number.isInteger(n)||n<0)||counts.reduce((a,b)=>a+b,0)!==60)throw Error('not 60: '+JSON.stringify(counts));
}
function rng(seed){let x=seed>>>0||1;return()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return(x>>>0)/4294967296;};}
function deal(counts,random){
 checkCounts(counts);
 const deck=counts.flatMap((n,i)=>Array(n).fill(i));
 let opening,prizes,top,mulligans=0;
 while(true){
  const cards=deck.slice();
  for(let i=cards.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[cards[i],cards[j]]=[cards[j],cards[i]];}
  opening=cards.slice(0,7);
  if(!opening.some(x=>B.includes(x))){mulligans++;continue;}
  prizes=cards.slice(7,13);top=cards[13];
  const d=blank(),p=blank(),h=blank();
  cards.slice(14).forEach(i=>d[i]++);prizes.forEach(i=>p[i]++);opening.concat(top).forEach(i=>h[i]++);
  return {opening,h,d,p,mulligans};
 }
}
function goal(h,active,sealOnActive){
 const fairy=active===C||h[C]>0,pivot=active===L||h[L]>0||!sealOnActive&&h[Float]>0;
 return h[A]>0&&fairy&&pivot&&(h[E]>=3||h[E]>=2&&h[Valley]>0);
}
function solve(deal,{support=true,maxNodes=10000}={}){
 let nodes=0,limited=false;
 const actives=[L,C,V,OB,Lele,A].filter(a=>deal.opening.includes(a));
 for(const active of actives){
  const h0=deal.h.slice();h0[active]--;
  const seen=new Set();
  function dfs(h,d,p,flags){
   if(goal(h,active,!!(flags&4)))return true;
   if(++nodes>maxNodes){limited=true;return false;}
   const key=h.join(',')+'|'+d.join(',')+'|'+p.join(',')+'|'+flags;
   if(seen.has(key))return false;seen.add(key);
   const gettable=t=>h[t]+d[t]+Number(h[Heavy]+d[Heavy]>0)*p[t];
   if(gettable(A)===0||active!==C&&gettable(C)===0||h[E]+d[E]<2)return false;
   if(h[E]+d[E]===2&&!h[Valley]&&!d[Valley])return false;
   if(active!==L&&gettable(L)===0&&(flags&4||h[Float]+d[Float]===0))return false;
   const move=(consume,targets,discard=-1,fromPrize=false,next=flags)=>{
    const hh=h.slice(),dd=d.slice(),pp=p.slice();
    if(consume>=0){if(!hh[consume])return false;hh[consume]--;}
    if(discard>=0){if(!hh[discard])return false;hh[discard]--;}
    const source=fromPrize?pp:dd;
    for(const t of targets){if(!source[t])return false;source[t]--;hh[t]++;}
    if(fromPrize)pp[Heavy]++;
    return dfs(hh,dd,pp,next);
   };
   const needs=[A,C,L,E,Valley,Float,V,Lele,Arven,Fog,Letter,Treasure,Heavy,Seal].filter(t=>t!==C||active!==C).filter(t=>t!==L||active!==L);
   const priority=t=>{
    if(t===A&&!h[A])return 0;if(t===C&&!h[C]&&active!==C)return 0;
    if((t===L||t===Float)&&active!==L&&!h[L]&&(!h[Float]||flags&4))return 0;
    if(t===E&&h[E]<3)return 1;if(t===Valley&&!h[Valley]&&h[E]<3)return 1;
    return h[t]?4:2;
   };
   const order=xs=>needs.filter(x=>xs.includes(x)).sort((a,b)=>priority(a)-priority(b));
   if(h[Letter]&&d[E]&&move(Letter,Array(Math.min(2,d[E])).fill(E)))return true;
   if(h[Fog])for(const t of order(FOG)){if(d[t]&&move(Fog,[t]))return true;if(limited)return false;}
   if(h[Heavy])for(const t of order(B)){if(p[t]&&move(Heavy,[t],-1,true))return true;if(limited)return false;}
   if(h[Treasure])for(const t of order(TREASURE)){if(!d[t])continue;
    for(const drop of [Other,OB,Lele,V,Seal,Heavy,Arven,Float,Valley,C,L,A,E,Fog,Letter,Treasure]){
     if(h[drop]>(drop===Treasure?1:0)&&move(Treasure,[t],drop))return true;
     if(limited)return false;
    }
   }
   if(support&&!(flags&1)&&h[Arven]){
    const it=[...order(ITEMS).filter(t=>d[t]),-1],tool=[...order(TOOLS).filter(t=>d[t]),-1];
    for(const a of it)for(const b of tool){
     if(a===-1&&b===-1)continue;
     if(move(Arven,[a,b].filter(t=>t>=0),-1,false,flags|1))return true;
     if(limited)return false;
    }
   }
   if(support&&!(flags&1)&&!(flags&8)&&h[Lele]&&d[Arven]){
    if(move(Lele,[Arven],-1,false,flags|8))return true;
   }
   if(!(flags&2)&&h[Seal]){
    for(const t of order(SEARCH)){
     if(!d[t])continue;
     if(h[V]&&move(Seal,[t],V,false,flags|2))return true;
     if(active===V&&move(Seal,[t],-1,false,flags|2|4))return true;
     if(limited)return false;
    }
   }
   return false;
  }
  if(dfs(h0,deal.d,deal.p,0))return {reachable:true,limited:false,nodes};
  if(limited)break;
 }
 return {reachable:false,limited,nodes};
}
function run(counts,{trials=2000,seed=2355164093,support=true,maxNodes=10000}={}){
 const random=rng(seed);let reachable=0,limited=0,nodes=0,mulligans=0,raw=0;
 for(let i=0;i<trials;i++){
  const d=deal(counts,random),r=solve(d,{support,maxNodes});
  raw+=Number(B.some(a=>d.opening.includes(a)&&goal(d.h.map((x,i)=>x-Number(i===a)),a,false)));
  reachable+=Number(r.reachable);limited+=Number(r.limited);nodes+=r.nodes;mulligans+=d.mulligans;
 }
 return {trials,seed,support,maxNodes,raw,reachable,limited,lower:reachable/trials,upper:(reachable+limited)/trials,nodes,mulligans};
}
if(require.main===module){
 const trials=Number(process.argv[2]??2000),seed=Number(process.argv[3]??2355164093),maxNodes=Number(process.argv[4]??10000);
 console.log(JSON.stringify({groups:G,base:BASE,result:run(BASE,{trials,seed,maxNodes}),noSupport:run(BASE,{trials,seed,maxNodes,support:false})},null,2));
}
module.exports={G,I,BASE,deal,goal,solve,run};
