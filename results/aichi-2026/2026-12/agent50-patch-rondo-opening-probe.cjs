'use strict';
// Bounded deterministic opening route existence, not policy or match rate.
function openingModel(manifest,opts={}){
 const names=["Lillie's Clefairy ex","Latias ex","Shadow Rider Calyrex V","OTHER_BASIC","Tapu Lele-GX","Psychic Energy","Fog Crystal","Mysterious Treasure","Arven","Wondrous Patch","Battle Compressor","Energy Switch","Dimension Valley","Float Stone","Supereffective Glasses","Forest Seal Stone","Hisuian Heavy Ball","VS Seeker","OTHER"];
 const [C,L,V,O,T,E,F,U,A,P,B,S,D,X,H,Z,Q,I,K]=names.map((_,i)=>i),basic=[C,L,V,O,T],items=[F,U,P,B,S,Q,I],tool=[X,H,Z],all=names.map((_,i)=>i),deck=Array(names.length).fill(0);
 for(const c of manifest.cards){
  let j=names.indexOf(c.name);if(j<0)j=c.category==='Pokémon'&&!c.name.includes('VMAX')?O:K;deck[j]+=c.count;
 }
 const rng=seed=>()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};
 const sample=seed=>{
  const rand=rng(seed),list=deck.flatMap((n,i)=>Array(n).fill(i));let mull=0;
  while(true){let a=list.slice();for(let i=59;i>0;i--){let j=Math.floor(rand()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
   if(!a.slice(0,7).some(i=>basic.includes(i))){mull++;continue}
   const seven=a.slice(0,7),draw=a[13],prizes=a.slice(7,13),stock=a.slice(14);
   const count=xs=>{let v=Array(names.length).fill(0);for(const i of xs)v[i]++;return v};
   return {seven,draw,h:count([...seven,draw]),d:count(stock),pr:count(prizes),mull}
  }
 };
 // A reachable route must provide a Clefairy, a physical source of each
 // Energy, a pivot if not starting Clefairy, and enough actual Bench bodies.
 const terminal=(s,start)=>{
  let {h,d,e,placed,sealActive}=s;
  if(start!==C&&h[C]===0)return null;
  let avail=basic.reduce((n,i)=>n+h[i],0)+placed;
  if(start!==C&&!(start===L||h[L]||h[X]&&!sealActive))return null;
  let manual=Number(h[E]>0);
  let patches=Math.min(h[P],e+Math.min(d[E],3*h[B]));
  if(start===C)patches=avail>0?Math.min(patches,h[S]):0;
  let cost=h[D]?1:2;
  if(manual+patches<cost)return null;
  let bench=Math.min(5,avail),mult=h[H]?3:2;
  let threshold=Math.max(0,Math.ceil((220/mult-20)/20)-bench);
  return {threshold,bench,mult,manual,patches,cost};
 };
 const key=s=>[s.h.join(','),s.d.join(','),s.e,s.placed,+s.support,+s.seal,+s.sealActive,+s.heavy].join('/');
 function probe(seed,cap=1800){
  const deal=sample(seed),starts=[...new Set(deal.seven.filter(i=>basic.includes(i)))];let best=Infinity,raw=Infinity,nodes=0,limited=false,first=null;
  const initial=start=>{const h=deal.h.slice();h[start]--;return {h,d:deal.d,e:0,placed:0,support:false,seal:false,sealActive:false,heavy:false,depth:0}};
  for(const start of starts){const r=terminal(initial(start),start);if(r)raw=Math.min(raw,r.threshold)}
  for(const start of starts){
   const init=initial(start);
   const seen=new Set(),stack=[init];let local=0;
   while(stack.length){
    const s=stack.pop(),k=key(s);if(seen.has(k))continue;seen.add(k);nodes++;local++;
    const out=terminal(s,start);if(out&&out.threshold<best){best=out.threshold;first={start,...out,depth:s.depth}}
    if(best===0)return{best,raw,nodes,limited:false,first,mull:deal.mull};
    if(local>=cap){limited=true;break}
    if(s.depth>=7)continue;
    const {h,d}=s;
    const push=(consume,fetch=[],delta={},costDiscard=-1,fromPrize=-1)=>{
     let nh=h.slice(),nd=d.slice();
     for(const i of consume)if(--nh[i]<0)return;
     if(costDiscard>=0&&--nh[costDiscard]<0)return;
     for(const i of fetch){if(--nd[i]<0)return;nh[i]++}
     if(fromPrize>=0)nh[fromPrize]++;
     stack.push({...s,...delta,h:nh,d:nd,e:delta.e??s.e+Number(costDiscard===E),depth:s.depth+1});
    };
    // Weakly useful alternatives are pushed first, so high-value targeted
    // search (Clefairy, fuel, Valley, pivot, Glasses) is explored first.
    const wanted=[O,T,V,X,H,D,L,E,C];
    if(!s.seal&&h[Z]){
     if(h[V])for(const w of [...items,A,...wanted])if(d[w])push([Z,V],[w],{seal:true,placed:s.placed+1});
     if(start===V)for(const w of [...items,A,...wanted])if(d[w])push([Z],[w],{seal:true,sealActive:true});
    }
    if(!s.support&&h[A])for(const i of items)if(d[i])for(const t of tool)if(d[t])push([A],[i,t],{support:true});
    if(!s.support&&h[T]&&d[A]&&s.placed<5)push([T],[A],{placed:s.placed+1});
    // Battle Compressor can send Arven and up to two energy; VS Seeker
    // returns that exact supporter, without spending the manual attachment.
    if(!s.support&&h[B]&&h[I]&&d[A]){
     const nd=d.slice(),nh=h.slice(),n=Math.min(2,d[E]);nd[A]--;nd[E]-=n;nh[B]--;nh[I]--;nh[A]++;
     stack.push({...s,h:nh,d:nd,e:s.e+n,depth:s.depth+1});
    }
    if(h[U])for(const w of [O,T,V,L,C])if(d[w])for(const j of [K,O,V,T,C,L,E,X,Z,F,Q,I,D,H,P,B,S,A,U])if(h[j]>(j===U?1:0))push([U],[w],{},j);
    if(h[Q]&&!s.heavy)for(const w of basic)if(deal.pr[w])push([Q],[],{heavy:true},-1,w);
    if(h[F])for(const w of [O,T,V,L,E,C])if(d[w])push([F],[w]);
   }
  }
  return {best:Number.isFinite(best)?best:null,raw:Number.isFinite(raw)?raw:null,nodes,limited,first,mull:deal.mull};
 }
 return {probe,names,deck};
}
function report(manifest,{trials=1000,seed=2350561201,cap=1000}={}){
 let mod=openingModel(manifest),summary={trials,seed,cap,attack:0,directAttack:0,ko:[0,0,0,0,0,0],directKO:[0,0,0,0,0,0],limited:0,nodes:0,mull:0};
 for(let i=0;i<trials;i++){let r=mod.probe((seed+i*2654435761)>>>0,cap);summary.attack+=Number(r.best!==null);summary.directAttack+=Number(r.raw!==null);summary.limited+=Number(r.limited);summary.nodes+=r.nodes;summary.mull+=r.mull;for(let b=0;b<=5;b++){summary.ko[b]+=Number(r.best!==null&&r.best<=b);summary.directKO[b]+=Number(r.raw!==null&&r.raw<=b)}}
 return summary;
}
module.exports={openingModel,report};
