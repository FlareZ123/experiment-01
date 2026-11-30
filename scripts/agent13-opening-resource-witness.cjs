// Agent 13: bounded going-second opening resource witness, not a game simulator.
// Node CLI: node script.cjs manifest.json '[["Zorua","Zoroark"],["Oddish","Gloom"]]' '["Altaria","Machoke"]' 100000
const BASIC_NAMES=["Budew","Bunnelby","Exeggcute","Fan Rotom","Girafarig","Jirachi","Lunatone","Mr. Mime","Oddish","Pidgey","Solrock","Vulpix","Machop","Zorua","Dwebble"];
const COLORLESS_SMALL=["Bunnelby","Pidgey","Pidgeotto","Fan Rotom"];
const TM="Technical Machine: Evolution", GH="Guzma & Hala", TAG="Tag Call", ART="Artazon", CAP="Capture Energy", PROP="Exeggcute|PLF4";
function name(k){return k.split("|")[0]}

function key(c){return c.name==="Exeggcute"?c.name+"|"+c.printing.set+c.printing.number:c.name}

function prepare(manifest){
 const cards=manifest.cards.flatMap(c=>Array(c.count).fill(key(c)));
 if(cards.length!==60)throw Error("expected 60");
 const basics=new Set(cards.filter(k=>BASIC_NAMES.includes(name(k))));
 const energies=new Set(manifest.cards.filter(c=>c.category==="Energy").map(key));
 const specials=new Set(manifest.cards.filter(c=>c.category==="Energy"&&!c.name.startsWith("Basic ")).map(key));
 return {cards,basics,energies,specials,pokemon:new Set(manifest.cards.filter(c=>c.category==="Pokémon").map(key))};
}

function rng(seed){let x=seed>>>0||1;return n=>{const limit=4294967296-4294967296%n;do{x^=x<<13;x^=x>>>17;x^=x<<5;x>>>=0}while(x>=limit);return x%n}}

function shuffled(cards,rand){const a=cards.slice();for(let i=a.length-1;i>0;i--){const j=rand(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}

function remove(a,p){const i=a.findIndex(p);return i<0?null:a.splice(i,1)[0]}

function trial(order,meta,pairs,payloads){
 const opening=order.slice(0,7), hand=opening.concat(order[13]), deck=order.slice(14), bench=[], discard=[];
 const isBasic=k=>meta.basics.has(k), has=n=>hand.some(k=>name(k)===n), count=(a,n)=>a.filter(k=>name(k)===n).length;
 const required=Object.create(null);for(const [b] of pairs)required[b]=(required[b]||0)+1;
 const need=()=>Object.entries(required).flatMap(([n,c])=>Array(Math.max(0,c-count(bench,n))).fill(n));
 const missingPayload=()=>payloads.filter(p=>!discard.some(k=>name(k)===p));
 const start=opening.filter(isBasic);if(!start.length)return {valid:false,reason:"mulligan"};
 // Setup chooses using only the seven-card hand, not the natural draw or Prizes.
 start.sort((a,b)=>Number(required[name(a)]>0)-Number(required[name(b)]>0)||Number(name(b)==="Budew")-Number(name(a)==="Budew")||(count(opening,name(b))-(required[name(b)]||0))-(count(opening,name(a))-(required[name(a)]||0)));
 const active=start[0];remove(hand,k=>k===active);
 const take=(p)=>remove(deck,p), add=(k)=>{if(k!==null)hand.push(k);return k};
 const benchHand=()=>{for(const n of need()){const k=remove(hand,k=>name(k)===n);if(k!==null)bench.push(k)}};
 const benchSearch=(nmax)=>{let n=0;for(const b of need()){if(n>=nmax)break;const k=take(k=>name(k)===b&&isBasic(k));if(k!==null){bench.push(k);n++}}return n};
 let attached=false, artUsed=false, supporter=false;
 function pay(n,protectEnergy=true,protectTool=true){
  const keep=new Set(), reserve=(p)=>{const i=hand.findIndex((k,i)=>!keep.has(i)&&p(k));if(i>=0)keep.add(i)};
  if(protectTool)reserve(k=>name(k)===TM);
  if(protectEnergy&&!attached){if(need().length&&has(CAP))reserve(k=>name(k)===CAP);else if(hand.some(k=>meta.energies.has(k)&&name(k)!=="Aurora Energy"))reserve(k=>meta.energies.has(k)&&name(k)!=="Aurora Energy");else reserve(k=>meta.energies.has(k))}
  if(need().length&&!artUsed)reserve(k=>name(k)===ART);
  for(const e of new Set(pairs.map(p=>p[1])))reserve(k=>name(k)===e);
  const mp=new Set(missingPayload()), cand=hand.map((k,i)=>({i,k,score:(mp.has(name(k))?-100:0)+(k===PROP?-15:0)+(count(hand,name(k))>1?-10:0)+(meta.energies.has(k)?5:0)+(meta.pokemon.has(k)?3:0)})).filter(v=>!keep.has(v.i)).sort((a,b)=>a.score-b.score||a.i-b.i);
  if(cand.length<n)return false;
  for(const v of cand.slice(0,n).sort((a,b)=>b.i-a.i))discard.push(hand.splice(v.i,1)[0]);return true;
 }
 function art(){if(!artUsed&&need().length&&has(ART)){discard.push(remove(hand,k=>name(k)===ART));artUsed=true;benchSearch(1)}}
 benchHand();
 // Fan Call is used only on first turn, with an actual Fan Rotom in play.
 if(name(active)==="Fan Rotom"||has("Fan Rotom")){
  if(name(active)!=="Fan Rotom")bench.push(remove(hand,k=>name(k)==="Fan Rotom"));
  for(let i=0;i<3;i++){const k=take(k=>COLORLESS_SMALL.includes(name(k))&&!pairs.some(p=>p[1]===name(k)));if(k===null)break;hand.push(k)}
  benchHand();
 }
 while(need().length&&has("Buddy-Buddy Poffin")){discard.push(remove(hand,k=>name(k)==="Buddy-Buddy Poffin"));benchSearch(2)}
 // Compressor is used before any own Item lock. No hidden Prize positions are read.
 if(has("Battle Compressor Team Flare Gear")||has("Battle Compressor")){
  const comp=remove(hand,k=>name(k).startsWith("Battle Compressor"));discard.push(comp);
  let n=0;for(const p of missingPayload()){if(n===3)break;const k=take(k=>name(k)===p);if(k!==null){discard.push(k);n++}}
  if(n<3){const k=take(k=>k===PROP);if(k!==null)discard.push(k)}
 }
 const prop=remove(discard,k=>k===PROP);if(prop!==null)hand.push(prop);
 benchHand();art();
 const needGH=()=>!has(TM)||!hand.some(k=>meta.energies.has(k))||need().length>0||missingPayload().some(p=>has(p));
 if(needGH()&&has(TAG)){discard.push(remove(hand,k=>name(k)===TAG));for(let i=0;i<2;i++){const k=take(k=>name(k)===GH);if(k===null)break;hand.push(k)}}
 if(needGH()&&has(GH)){
  const gh=remove(hand,k=>name(k)===GH), paid=pay(2);discard.push(gh);supporter=true;
  const st=(need().length&&!artUsed?take(k=>name(k)===ART):null)||take(k=>[ART,"Grand Tree","Silent Lab","Wondrous Labyrinth ◇"].includes(name(k)));add(st);
  if(paid){
   if(!has(TM))add(take(k=>name(k)===TM));
   if(need().length&&!has(CAP)){const c=take(k=>name(k)===CAP);if(c!==null)add(c);else add(take(k=>meta.specials.has(k)&&name(k)!=="Aurora Energy")||take(k=>meta.specials.has(k)))}
   else if(!hand.some(k=>meta.energies.has(k)))add(take(k=>meta.specials.has(k)&&name(k)!=="Aurora Energy")||take(k=>meta.specials.has(k)));
  }
 }
 benchHand();art();
 // Capture Energy's attachment can search an actual Basic and fund the attack.
 let en=null;
 if(need().length&&has(CAP))en=remove(hand,k=>name(k)===CAP);
 else en=remove(hand,k=>meta.energies.has(k)&&name(k)!=="Aurora Energy");
 if(en===null&&has("Aurora Energy")){const a=remove(hand,k=>name(k)==="Aurora Energy");if(pay(1,false,true))en=a;else hand.push(a)}
 if(en!==null){attached=true;if(name(en)===CAP)benchSearch(1)}
 while(has("Ultra Ball")&&(need().length||missingPayload().some(p=>has(p)))){
  const ub=remove(hand,k=>name(k)==="Ultra Ball");if(!pay(2,!attached,true)){hand.push(ub);break}
  discard.push(ub);
  let target=null;for(const n of need()){target=take(k=>name(k)===n&&isBasic(k));if(target!==null)break}
  if(target!==null)bench.push(target);else add(take(k=>meta.pokemon.has(k)&&!pairs.some(p=>p[1]===name(k))));
 }
 if(!has(TM))return {valid:true,reason:"no_tm",supporter};
 if(!attached)return {valid:true,reason:"no_energy",supporter};
 if(need().length)return {valid:true,reason:"no_bench_pair",supporter};
 for(const [,e] of pairs)if(take(k=>name(k)===e)===null)return {valid:true,reason:"stage1_not_in_deck",supporter};
 return {valid:true,reason:"witness",payload:missingPayload().length===0,supporter};
}

function analyze(manifest,pairs,payloads,n=50000,seed=0x13c0ffee){
 const meta=prepare(manifest), rand=rng(seed), out={attempts:n,valid:0,witness:0,witnessPayload:0,reasons:{},supporterWitness:0};
 for(let i=0;i<n;i++){const x=trial(shuffled(meta.cards,rand),meta,pairs,payloads);if(x.valid)out.valid++;out.reasons[x.reason]=(out.reasons[x.reason]||0)+1;if(x.reason==="witness"){out.witness++;if(x.payload)out.witnessPayload++;if(x.supporter)out.supporterWitness++}}
 return {...out,validPct:100*out.valid/n,witnessGivenValid:100*out.witness/out.valid,payloadGivenValid:100*out.witnessPayload/out.valid};
}
module.exports={prepare,trial,analyze};
if(require.main===module){const fs=require('node:fs');const [p,pair,payload,n]=process.argv.slice(2);console.log(JSON.stringify(analyze(JSON.parse(fs.readFileSync(p,'utf8')),JSON.parse(pair),JSON.parse(payload||'[]'),Number(n||50000)),null,2));}
