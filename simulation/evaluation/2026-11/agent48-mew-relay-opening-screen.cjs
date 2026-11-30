'use strict';
const fs=require('node:fs');
function makeCandidate(base,relay){
 const c=JSON.parse(JSON.stringify(base));
 function remove(name){const card=c.cards.find(x=>x.name===name);if(!card||card.count<1)throw Error(name);if(--card.count===0)c.cards=c.cards.filter(x=>x!==card)}
 function add(name,set,number,category){c.cards.push({name,count:1,category,printing:{set,number,language:"en"}})}
 remove("VS Seeker");remove("Quick Ball");add("Gengar & Mimikyu-GX","TEU","53","Pokémon");add("Tag Call","CEC","206","Trainer");
 if(relay){remove("Shadow Rider Calyrex V");add("Mew","FCO","29","Pokémon")}
 const e=c.cards.find(x=>x.name==="Psychic Energy");e.name="Basic Psychic Energy";e.printing={set:"CRE",number:"232",language:"en"};
 c.category_counts=Object.fromEntries(["Pokémon","Trainer","Energy"].map(k=>[k,c.cards.filter(x=>x.category===k).reduce((a,x)=>a+x.count,0)]));
 c.label=relay?"agent48-mew-relay-lockbridge-v1":"agent48-direct-horror-lockbridge-control-v1";
 c.player="Agent 48 development candidate";c.archetype=relay?"Shadow Rider / Memories of Dawn / Horror House":"Shadow Rider / Horror House control";
 c.parents=["results/aichi-2026/2026-11/agent31-lockbridge-shadow-rider-v1.json"];c.deltasFromLockbridge=relay?["-1 Shadow Rider Calyrex V","+1 Mew FCO 29","-1 VS Seeker","+1 Gengar & Mimikyu-GX TEU 53","-1 Quick Ball","+1 Tag Call CEC 206"]:["-1 VS Seeker","+1 Gengar & Mimikyu-GX TEU 53","-1 Quick Ball","+1 Tag Call CEC 206"];
 delete c.deltasFromHood;
 c.researchStatus="Experimental fixed 60; first-turn line screen only, not a nomination or game-win result.";
 if(c.cards.reduce((s,x)=>s+x.count,0)!==60)throw Error("total");
 return c;
}
function screen(decks, trials=10000, seed=48301126) {
 // Reduced, optimistic existence search; no draw Supporters, FSS, disruption or opponent mulligan cards.
 // Active is chosen from the opening seven before knowing the turn draw or prizes.
 const K={M:0,G:1,V:2,L:3,T:4,B:5,E:6,F:7,S:8,Q:9,C:10,H:11,R:12,O:13};
 const N=14, {M,G,V,L,T,B,E,F,S,Q,C,H,R,O}=K, basic=[M,G,V,L,T,B];
 const names={"Mew":M,"Gengar & Mimikyu-GX":G,"Shadow Rider Calyrex V":V,"Latias ex":L,"Trevenant & Dusknoir-GX":T,"Psychic Energy":E,"Basic Psychic Energy":E,"Fog Crystal":F,"Mysterious Treasure":S,"Quick Ball":Q,"Tag Call":C,"Hisuian Heavy Ball":H,"Float Stone":R};
 const toSlots=deck=>deck.cards.flatMap(c=>Array(c.count).fill(names[c.name]??(c.category==="Pokémon"&&!c.name.includes("VMAX")?B:O)));
 const zeros=()=>Array(N).fill(0);
 function counts(slots){const a=zeros();for(const x of slots)a[x]++;return a}
 function rng(seed){let s=seed>>>0;return ()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296}}
 function shuffle(a,rand){a=a.slice();for(let i=a.length-1;i>0;i--){let j=Math.floor(rand()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
 function reach(hand,deck,prize,active,source,copy,latiasLive){
  const target=copy?M:source, seen=new Set();
  function dfs(h,d,p){
   const have=x=>active===x||h[x]>0;
   const pivot=active===target||active===M||h[R]>0||(latiasLive&&have(L));
   if(h[E]>0&&have(target)&&(!copy||have(source))&&pivot)return true;
   // Only acquire missing material requirements. No pointless searches to discard as fodder.
   const missing=[];
   if(!h[E])missing.push(E);
   if(!have(target))missing.push(target);
   if(copy&&!have(source)&&!missing.includes(source))missing.push(source);
   if(!pivot&&latiasLive&&!have(L))missing.push(L);
   if(!missing.length)return false;
   // If a missing condition has no possible supplier, no other search can create one in this model.
   if(!pivot&&!latiasLive)return false; // no Float Stone search in the modeled subset
   for(const x of missing) if(!d[x]&&!p[x])return false;
   const key=h.join(",")+"|"+d.join(",")+"|"+p.join(",");
   if(seen.has(key))return false;seen.add(key);
   for(const x of missing){
    if(x===E&&d[x]&&h[F]){let nh=h.slice(),nd=d.slice();nh[F]--;nh[x]++;nd[x]--;if(dfs(nh,nd,p))return true}
    if(x===E)continue;
    if(d[x]&&h[F]){let nh=h.slice(),nd=d.slice();nh[F]--;nh[x]++;nd[x]--;if(dfs(nh,nd,p))return true}
    if(p[x]&&h[H]){let nh=h.slice(),np=p.slice();nh[H]--;nh[x]++;np[x]--;np[H]++;if(dfs(nh,d,np))return true}
    if(x===G&&d[G]&&h[C]){let nh=h.slice(),nd=d.slice();nh[C]--;nh[G]++;nd[G]--;if(nd[T]){nh[T]++;nd[T]--}if(dfs(nh,nd,p))return true}
    for(const search of [S,Q]) if(h[search]&&d[x]){
     let nh0=h.slice();nh0[search]--;let nd=d.slice();nd[x]--;
     // Irrelevant cards can always be discarded before any relevant resource.
     let choices=(nh0[O]?[O]:nh0[B]?[B]:nh0[T]?[T]:Array.from({length:N},(_,i)=>i).filter(i=>nh0[i]>0));
     for(const discard of choices){let nh=nh0.slice();nh[discard]--;nh[x]++;if(dfs(nh,nd,p))return true}
    }
   }
   return false;
  }
  return dfs(hand,deck,prize);
 }
 // Test the core search on constructed, physically meaningful hands.
 function check(condition,label){if(!condition)throw Error("fixture: "+label)}
 const fixture=(h,d,p,active,source,copy,live)=>reach(counts(h),counts(d),counts(p),active,source,copy,live);
 check(fixture([E,G],[],[],M,G,true,false),"Mew active + Gengar + Psychic under Thorns");
 check(!fixture([E,G],[],[],V,G,false,false),"paid retreat cannot also fund attack");
 check(fixture([E,G,R],[],[],V,G,false,false),"Float Stone pivot under Thorns");
 check(fixture([E,G,L],[],[],V,G,false,true),"Latias pivot");
 check(!fixture([E,G,L],[],[],V,G,false,false),"Latias suppressed by Thorns");
 check(fixture([C,F], [G,T,E],[],M,G,true,false),"Tag Call plus Fog");
 check(fixture([S,O,F],[G,E],[],M,G,true,false),"Treasure discard plus Fog");
 check(!fixture([S],[G,E],[],M,G,true,false),"not enough discard/energy");
 check(fixture([E,H],[],[G],M,G,true,false),"Heavy Ball recovers prized Gengar");
 check(!fixture([E,C],[],[G],M,G,true,false),"Tag Call cannot search prizes");
 check(fixture([E,V],[],[],M,V,true,false),"Mew Shadow Mist");
 check(!fixture([E],[],[],M,V,true,false),"Mew needs a source");
 const results={seed,trials,fixtureCount:12,setupPriority:["Mew","Shadow Rider V","Gengar & Mimikyu-GX","Latias ex","Trevenant & Dusknoir-GX","other Basic"],scope:"Optimistic restricted T1 going-second attack existence with deck/prize oracle for search choices; no supporter, FSS, opposing disruption, extra mulligan cards, or game outcomes.",decks:{}};
 for(const [label,deck] of Object.entries(decks)){
  const slots=toSlots(deck);if(slots.length!==60)throw Error(label+" not 60");
  const rand=rng(seed);
  const rec={mulligans:0,naturalV:0,activeMew:0,activeGengar:0,activeV:0,unlocked:{},thorns:{},basicCount:slots.filter(x=>basic.includes(x)).length};
  for(const key of ["unlocked","thorns"])for(const metric of ["horrorDirect","horrorCopy","horrorEither","horrorCopyOnly","mistDirect","mistCopy","mistEither","mistCopyOnly","eitherAttack","singlePrizeAttack"])rec[key][metric]=0;
  for(let i=0;i<trials;i++){
   let sh,opening;
   do{sh=shuffle(slots,rand);opening=counts(sh.slice(0,7));if(!basic.some(x=>opening[x]))rec.mulligans++}while(!basic.some(x=>opening[x]));
   const active=basic.find(x=>opening[x]>0);
   if(opening[V])rec.naturalV++;
   if(active===M)rec.activeMew++;
   if(active===G)rec.activeGengar++;
   if(active===V)rec.activeV++;
   const h=opening.slice();h[active]--;h[sh[13]]++;
   const p=counts(sh.slice(7,13)),d=counts(sh.slice(14));
   for(const [key,live] of [["unlocked",true],["thorns",false]]){
    const hd=reach(h,d,p,active,G,false,live),hc=reach(h,d,p,active,G,true,live);
    const sd=reach(h,d,p,active,V,false,live),sc=reach(h,d,p,active,V,true,live);
    const flags={horrorDirect:hd,horrorCopy:hc,horrorEither:hd||hc,horrorCopyOnly:hc&&!hd,mistDirect:sd,mistCopy:sc,mistEither:sd||sc,mistCopyOnly:sc&&!sd,eitherAttack:hd||hc||sd||sc,singlePrizeAttack:hc||sc};
    for(const [m,v] of Object.entries(flags))if(v)rec[key][m]++;
   }
  }
  results.decks[label]=rec;
 }
 return results;
}
const parent='results/aichi-2026/2026-11/agent31-lockbridge-shadow-rider-v1.json';
const base=JSON.parse(fs.readFileSync(parent,'utf8'));
console.log(JSON.stringify(screen({lockbridge:base,direct:makeCandidate(base,false),relay:makeCandidate(base,true)},Number(process.argv[2]||10000)),null,2));
