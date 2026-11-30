// Agent 13: bounded going-second opening resource witness, not a game simulator.
// Node CLI: node script.cjs manifest.json '[["Zorua","Zoroark"],["Oddish","Gloom"]]' '["Altaria","Machoke"]' 100000
const BASIC_NAMES=["Budew","Bunnelby","Exeggcute","Fan Rotom","Girafarig","Jirachi","Lunatone","Mr. Mime","Oddish","Pidgey","Solrock","Vulpix","Machop","Zorua","Dwebble","Mimikyu","Poochyena","Swablu"];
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

function trial(order,meta,pairs,payloads,extraBasics=[],future=[],keepState=false,preferredActive=null){
 const opening=order.slice(0,7), hand=opening.concat(order[13]), deck=order.slice(14), bench=[], discard=[];
 const isBasic=k=>meta.basics.has(k), has=n=>hand.some(k=>name(k)===n), count=(a,n)=>a.filter(k=>name(k)===n).length;
 const required=Object.create(null);for(const b of [...pairs.map(p=>p[0]),...extraBasics])required[b]=(required[b]||0)+1;
 const need=()=>Object.entries(required).flatMap(([n,c])=>Array(Math.max(0,c-count(bench,n))).fill(n));
 const missingPayload=()=>payloads.filter(p=>!discard.some(k=>name(k)===p));
 const start=opening.filter(isBasic);if(!start.length)return {valid:false,reason:"mulligan"};
 // Setup chooses using only the seven-card hand, not the natural draw or Prizes.
 start.sort((a,b)=>Number(name(b)===preferredActive)-Number(name(a)===preferredActive)||Number(required[name(a)]>0)-Number(required[name(b)]>0)||Number(name(b)==="Budew")-Number(name(a)==="Budew")||(count(opening,name(b))-(required[name(b)]||0))-(count(opening,name(a))-(required[name(a)]||0)));
 const active=start[0];remove(hand,k=>k===active);if(preferredActive&&name(active)===preferredActive&&extraBasics.includes(preferredActive))required[preferredActive]--;
 const take=(p)=>remove(deck,p), add=(k)=>{if(k!==null)hand.push(k);return k};
 const benchHand=()=>{for(const n of need()){const k=remove(hand,k=>name(k)===n);if(k!==null)bench.push(k)}};
 const benchSearch=(nmax)=>{let n=0;for(const b of need()){if(n>=nmax)break;const k=take(k=>name(k)===b&&isBasic(k));if(k!==null){bench.push(k);n++}}return n};
 let attached=false, artUsed=false, supporter=false, stadium=null;
 const typed=k=>['Basic Psychic Energy','Blend Energy GrassFirePsychicDarkness'].includes(name(k));
 const chooseSpecial=()=>name(active)==='Mimikyu'?(take(k=>name(k)==='Blend Energy GrassFirePsychicDarkness')||take(k=>meta.specials.has(k)&&name(k)!=='Aurora Energy')||take(k=>meta.specials.has(k))):(take(k=>meta.specials.has(k)&&name(k)!=='Aurora Energy')||take(k=>meta.specials.has(k)));
 function pay(n,protectEnergy=true,protectTool=true){
  const keep=new Set(), reserve=(p)=>{const i=hand.findIndex((k,i)=>!keep.has(i)&&p(k));if(i>=0)keep.add(i)};
  if(protectTool&&pairs.length)reserve(k=>name(k)===TM);
  if(protectEnergy&&!attached){if(need().length&&has(CAP))reserve(k=>name(k)===CAP);else if(name(active)==='Mimikyu'&&hand.some(typed))reserve(typed);else if(hand.some(k=>meta.energies.has(k)&&name(k)!=="Aurora Energy"))reserve(k=>meta.energies.has(k)&&name(k)!=="Aurora Energy");else reserve(k=>meta.energies.has(k))}
  if(need().length&&!artUsed)reserve(k=>name(k)===ART);
  for(const e of new Set([...pairs.map(p=>p[1]),...future]))reserve(k=>name(k)===e);
  const mp=new Set(missingPayload()), cand=hand.map((k,i)=>({i,k,score:(mp.has(name(k))?-100:0)+(k===PROP?-15:0)+(count(hand,name(k))>1?-10:0)+(meta.energies.has(k)?5:0)+(meta.pokemon.has(k)?3:0)})).filter(v=>!keep.has(v.i)).sort((a,b)=>a.score-b.score||a.i-b.i);
  if(cand.length<n)return false;
  for(const v of cand.slice(0,n).sort((a,b)=>b.i-a.i))discard.push(hand.splice(v.i,1)[0]);return true;
 }
 function art(){if(!artUsed&&need().length&&has(ART)){remove(hand,k=>name(k)===ART);artUsed=true;stadium=ART;benchSearch(1)}}
 benchHand();
 // Secret Box is a separate ACE SPEC challenger, never combined with Grand Tree.
 if(has('Secret Box')){
  const box=remove(hand,k=>name(k)==='Secret Box');
  if(pay(3)){discard.push(box);
   let it=null;
   if(missingPayload().length&&!hand.some(k=>name(k).startsWith('Battle Compressor')))it=take(k=>name(k).startsWith('Battle Compressor'));
   if(it===null&&need().length&&!has('Buddy-Buddy Poffin'))it=take(k=>name(k)==='Buddy-Buddy Poffin');
   if(it===null)it=take(k=>['Ultra Ball',TAG,'Buddy-Buddy Poffin'].includes(name(k))||name(k).startsWith('Battle Compressor'));
   add(it);add(take(k=>name(k)===TM)||take(k=>name(k)==='Stealthy Hood'));add(take(k=>name(k)===GH));
   add((need().length?take(k=>name(k)===ART):null)||take(k=>[ART,'Grand Tree','Silent Lab'].includes(name(k))));
  }else hand.push(box);
 }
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
 const needGH=()=>(pairs.length>0&&!has(TM))||!hand.some(k=>meta.energies.has(k))||need().length>0||missingPayload().some(p=>has(p))||(!pairs.length&&future.includes("Grand Tree")&&!has("Grand Tree"));
 if(needGH()&&has(TAG)){discard.push(remove(hand,k=>name(k)===TAG));for(let i=0;i<2;i++){const k=take(k=>name(k)===GH);if(k===null)break;hand.push(k)}}
 if(needGH()&&has(GH)){
  const gh=remove(hand,k=>name(k)===GH), paid=pay(2);discard.push(gh);supporter=true;
  const st=(need().length&&!artUsed?take(k=>name(k)===ART):null)||(keepState&&future.includes('Grand Tree')?take(k=>name(k)==='Grand Tree'):null)||(name(active)==='Mimikyu'?take(k=>name(k)==='Dimension Valley'):null)||take(k=>[ART,"Grand Tree","Silent Lab","Wondrous Labyrinth ◇","Dimension Valley","Temple of Sinnoh"].includes(name(k)));add(st);
  if(paid){
   if(!has(TM))add(take(k=>name(k)===TM));
   if(need().length&&!has(CAP)){const c=take(k=>name(k)===CAP);if(c!==null)add(c);else add(chooseSpecial())}
   else if(!hand.some(k=>meta.energies.has(k))||(name(active)==='Mimikyu'&&!hand.some(typed)))add(chooseSpecial());
  }
 }
 benchHand();art();
 if(!stadium&&name(active)==='Mimikyu'&&has('Dimension Valley')){remove(hand,k=>name(k)==='Dimension Valley');stadium='Dimension Valley';}
 // Capture Energy's attachment can search an actual Basic and fund the attack.
 let en=null;
 if(need().length&&has(CAP))en=remove(hand,k=>name(k)===CAP);
 else if(name(active)==='Mimikyu'&&hand.some(typed))en=remove(hand,typed);
 else en=remove(hand,k=>meta.energies.has(k)&&name(k)!=="Aurora Energy");
 if(en===null&&has("Aurora Energy")){const a=remove(hand,k=>name(k)==="Aurora Energy");if(pay(1,false,true))en=a;else hand.push(a)}
 if(en!==null){attached=true;if(name(en)===CAP)benchSearch(1)}
 while(has("Ultra Ball")&&(need().length||missingPayload().some(p=>has(p)))){
  const ub=remove(hand,k=>name(k)==="Ultra Ball");if(!pay(2,!attached,true)){hand.push(ub);break}
  discard.push(ub);
  let target=null;for(const n of need()){target=take(k=>name(k)===n&&isBasic(k));if(target!==null)break}
  if(target!==null)bench.push(target);else add(take(k=>meta.pokemon.has(k)&&!pairs.some(p=>p[1]===name(k))));
 }
 if(pairs.length&&!has(TM))return {valid:true,reason:"no_tm",supporter};
 if(pairs.length&&!attached&&!(stadium==='Dimension Valley'&&name(active)==='Mimikyu'))return {valid:true,reason:"no_energy",supporter};
 if(need().length)return {valid:true,reason:"no_bench_pair",supporter};
 for(const [b,e] of pairs){const evolved=take(k=>name(k)===e);if(evolved===null)return {valid:true,reason:'stage1_not_in_deck',supporter};const i=bench.findIndex(k=>name(k)===b);if(i<0)throw Error('missing target Basic');bench[i]=evolved;}
 const result={valid:true,reason:'witness',payload:missingPayload().length===0,supporter};
 if(keepState){if(pairs.length)discard.push(remove(hand,k=>name(k)===TM));result.state={hand,deck,bench,discard,active,en,artUsed,stadium};}
 return result;
}

function analyze(manifest,pairs,payloads,n=50000,seed=0x13c0ffee){
 const meta=prepare(manifest), rand=rng(seed), out={attempts:n,valid:0,witness:0,witnessPayload:0,reasons:{},supporterWitness:0};
 for(let i=0;i<n;i++){const x=trial(shuffled(meta.cards,rand),meta,pairs,payloads);if(x.valid)out.valid++;out.reasons[x.reason]=(out.reasons[x.reason]||0)+1;if(x.reason==="witness"){out.witness++;if(x.payload)out.witnessPayload++;if(x.supporter)out.supporterWitness++}}
 return {...out,validPct:100*out.valid/n,witnessGivenValid:100*out.witness/out.valid,payloadGivenValid:100*out.witnessPayload/out.valid};
}

function turn2(state,meta,route,payloads,rand){
 const {hand,deck,bench,discard}=state;
 if(!deck.length)return {ok:false,reason:'empty_deck'};
 hand.push(deck.splice(rand(deck.length),1)[0]); // uniform next draw after all searches/shuffles
 const has=n=>hand.some(k=>name(k)===n),take=p=>remove(deck,p),add=k=>{if(k!==null)hand.push(k);return k};
 const needPayload=()=>payloads.filter(p=>!discard.some(k=>name(k)===p));
 const needEvo=()=>route==='ZO'?['Zoroark','Vileplume'].filter(n=>!has(n)):[];
 let usedSupporter=false, tree=false, secondAttachmentUsed=false;
 function pay(n){
  const keep=new Set(),reserve=p=>{const i=hand.findIndex((k,i)=>!keep.has(i)&&p(k));if(i>=0)keep.add(i)};
  if(route==='ZO'){reserve(k=>name(k)==='Zoroark');reserve(k=>name(k)==='Vileplume')}
  reserve(k=>name(k)==='Grand Tree');
  const mp=new Set(needPayload());
  const c=hand.map((k,i)=>({k,i,s:(mp.has(name(k))?-100:0)+(hand.filter(j=>name(j)===name(k)).length>1?-10:0)+(meta.energies.has(k)?2:0)})).filter(x=>!keep.has(x.i)).sort((a,b)=>a.s-b.s||a.i-b.i);
  if(c.length<n)return false;for(const x of c.slice(0,n).sort((a,b)=>b.i-a.i))discard.push(hand.splice(x.i,1)[0]);return true;
 }
 function compressor(){
  if(!needPayload().length)return;
  const c=remove(hand,k=>name(k).startsWith('Battle Compressor'));if(c===null)return;discard.push(c);
  let n=0;for(const p of needPayload()){if(n===3)break;const k=take(k=>name(k)===p);if(k!==null){discard.push(k);n++}}
  if(n<3){const k=take(k=>k===PROP);if(k!==null)discard.push(k)}
 }
 function propagation(){const k=remove(discard,k=>k===PROP);if(k!==null)hand.push(k)}
 // Items before Vileplume. No Grand Tree evolution into Vileplume until all Item actions are complete.
 if(has('Secret Box')&&(needEvo().length||needPayload().length)){
  const box=remove(hand,k=>name(k)==='Secret Box');
  if(pay(3)){discard.push(box);
   let it=null;if(needPayload().length&&!hand.some(k=>name(k).startsWith('Battle Compressor')))it=take(k=>name(k).startsWith('Battle Compressor'));
   if(it===null)it=take(k=>name(k)==='Ultra Ball'||name(k).startsWith('Battle Compressor'));
   add(it);add(take(k=>name(k)==='Stealthy Hood'||name(k)===TM));add(take(k=>name(k)===GH));add(take(k=>[ART,'Silent Lab'].includes(name(k))));
  }else hand.push(box);
 }
 compressor();propagation();
 const needsGH=()=>!has('Grand Tree')&&(route==='ZZ'||!has('Zoroark'))||needPayload().some(p=>has(p));
 if(needsGH()&&has(TAG)){discard.push(remove(hand,k=>name(k)===TAG));for(let i=0;i<2;i++){const k=take(k=>name(k)===GH);if(k===null)break;hand.push(k)}}
 if(needsGH()&&has(GH)){
  const gh=remove(hand,k=>name(k)===GH);const paid=needPayload().some(p=>has(p))?pay(2):false;discard.push(gh);usedSupporter=true;
  add(take(k=>name(k)==='Grand Tree')||take(k=>[ART,'Silent Lab'].includes(name(k))));
  if(paid){add(take(k=>name(k)==='Stealthy Hood'||name(k)===TM));add(take(k=>meta.specials.has(k)))}
 }
 // Route ZO can use Grand Tree for the second Zorua, but never for the already evolved Gloom.
 while(has('Ultra Ball')&&(needEvo().some(n=>n!=='Zoroark'||!has('Grand Tree'))||needPayload().some(p=>has(p)))){
  const ub=remove(hand,k=>name(k)==='Ultra Ball');if(!pay(2)){hand.push(ub);break}discard.push(ub);
  let k=null;for(const n of needEvo().filter(n=>n!=='Zoroark'||!has('Grand Tree'))){k=take(x=>name(x)===n);if(k!==null)break}if(k===null)k=take(x=>meta.pokemon.has(x)&&!payloads.includes(name(x)));add(k);
 }
 // Optional Aurora discard: one attachment after turn start, no reliance on it for retreat.
 if(needPayload().some(p=>has(p))&&has('Aurora Energy')){const a=remove(hand,k=>name(k)==='Aurora Energy'),p=remove(hand,k=>needPayload().includes(name(k)));if(p!==null){discard.push(p);secondAttachmentUsed=true;}else hand.push(a)}
 if(needPayload().length)return {ok:false,reason:'payloads_not_discarded'};
 if(route==='ZZ'){
  if(!has('Grand Tree'))return {ok:false,reason:'no_grand_tree'};
  const i=bench.findIndex(k=>name(k)==='Oddish');if(i<0)return {ok:false,reason:'no_oddish'};
  const g=take(k=>name(k)==='Gloom'),v=take(k=>name(k)==='Vileplume');
  if(g===null||v===null)return {ok:false,reason:'grand_tree_stage_missing'};
  bench[i]=v;tree=true;
 }else{
  const zi=bench.findIndex(k=>name(k)==='Zorua'),gi=bench.findIndex(k=>name(k)==='Gloom');
  if(zi<0||gi<0)return {ok:false,reason:'missing_eligible_base'};
  let z=remove(hand,k=>name(k)==='Zoroark');
  if(z===null&&has('Grand Tree')){z=take(k=>name(k)==='Zoroark');if(z!==null)tree=true;}
  if(z===null)return {ok:false,reason:'no_second_zoroark'};
  const v=remove(hand,k=>name(k)==='Vileplume');if(v===null)return {ok:false,reason:'no_vileplume'};
  bench[zi]=z;bench[gi]=v;
 }
 if(bench.filter(k=>name(k)==='Zoroark').length<2)return {ok:false,reason:'two_hosts_missing'};
 // Dwebble and PRC121 Bunnelby have retreat 2. Account for actual attached units and one legal turn-two attachment.
 if(!canPromote(state,meta,'Altaria',secondAttachmentUsed))return {ok:false,reason:'no_retreat_energy'};
 return {ok:true,reason:'wall_vileplume',tree,usedSupporter};
}
function twoTurn(manifest,route,n=50000,seed=0x13c0ffee){
 const meta=prepare(manifest),rand=rng(seed),pairs=route==='ZZ'?[['Zorua','Zoroark'],['Zorua','Zoroark']]:[['Zorua','Zoroark'],['Oddish','Gloom']],
 extras=route==='ZZ'?['Oddish']:['Zorua'],future=route==='ZZ'?['Grand Tree']:['Zoroark','Vileplume','Grand Tree'],payloads=['Altaria','Machoke'];
 const out={attempts:n,valid:0,firstWitness:0,firstPayload:0,secondWitness:0,reasons:{},secondReasons:{}};
 for(let i=0;i<n;i++){
  const x=trial(shuffled(meta.cards,rand),meta,pairs,payloads,extras,future,true);if(x.valid)out.valid++;out.reasons[x.reason]=(out.reasons[x.reason]||0)+1;
  if(x.reason!=='witness')continue;out.firstWitness++;if(x.payload)out.firstPayload++;
  const y=turn2(x.state,meta,route,payloads,rand);out.secondReasons[y.reason]=(out.secondReasons[y.reason]||0)+1;if(y.ok)out.secondWitness++;
 }
 return {...out,validPct:100*out.valid/n,firstGivenValid:100*out.firstWitness/out.valid,firstPayloadGivenValid:100*out.firstPayload/out.valid,secondGivenValid:100*out.secondWitness/out.valid};
}


function canPromote(state,meta,target,secondUsed=false){
 const a=name(state.active);
 if(a===target)return true;
 const cost=({Budew:0,Dwebble:2,Bunnelby:2,Machop:2})[a]??1;
 const units=state.en?(name(state.en)==='Double Colorless Energy'?2:1):0;
 if(units>=cost)return true;
 if(secondUsed)return false;
 if(state.hand.some(k=>name(k)==='Jet Energy'))return true;
 // Aurora requires discarding another card; a second Energy may pay retreat on original Active.
 return state.hand.some(k=>meta.energies.has(k)&&(name(k)!=='Aurora Energy'||state.hand.length>=2)&&units+(name(k)==='Double Colorless Energy'?2:1)>=cost);
}
function directSecond(state,meta,route,rand){
 const {hand,deck,bench,discard}=state;
 if(!deck.length)return {ok:false,reason:'empty_deck'};
 hand.push(deck.splice(rand(deck.length),1)[0]);
 const has=n=>hand.some(k=>name(k)===n), take=p=>remove(deck,p);
 const wantTree=route==='TM_TREE'||route==='MANUAL_TREE';let usedSupporter2=false;
 const manual=route==='TM_MANUAL'?['Vileplume']:route==='MANUAL_TREE'?['Machoke']:[];
 // Search the exact manual evolution before Item lock; preserve existing necessary pieces.
 for(const evo of manual){
   if(has(evo))continue;
   const ub=remove(hand,k=>name(k)==='Ultra Ball');if(ub===null)return {ok:false,reason:'no_manual_search'};
   const reserve=new Set([...manual,'Grand Tree','Tag Call','Guzma & Hala','Jet Energy']);
   const eligible=hand.map((k,i)=>({k,i})).filter(o=>!reserve.has(name(o.k)));
   if(eligible.length<2){hand.push(ub);return {ok:false,reason:'no_manual_payment'};}
   for(const o of eligible.slice(0,2).reverse())discard.push(hand.splice(o.i,1)[0]);discard.push(ub);
   const k=take(k=>name(k)===evo);if(k===null)return {ok:false,reason:'manual_evolution_not_in_deck'};hand.push(k);
 }
 if(wantTree&&!has('Grand Tree')){
   if(!has('Guzma & Hala')&&has('Tag Call')){
     discard.push(remove(hand,k=>name(k)==='Tag Call'));
     const gh=take(k=>name(k)==='Guzma & Hala');if(gh!==null)hand.push(gh);
   }
   if(has('Guzma & Hala')){
      discard.push(remove(hand,k=>name(k)==='Guzma & Hala'));usedSupporter2=true;
      const t=take(k=>name(k)==='Grand Tree');if(t!==null)hand.push(t);
   }
 }
 if(!canPromote(state,meta,'Mimikyu'))return {ok:false,reason:'no_retreat_energy'};
 for(const evo of manual){
   const from=evo==='Vileplume'?'Gloom':'Machop';
   const i=bench.findIndex(k=>name(k)===from), k=remove(hand,k=>name(k)===evo);
   if(i<0||k===null)return {ok:false,reason:'missing_manual_line'};
   bench[i]=k;
 }
 if(wantTree){
   if(!has('Grand Tree'))return {ok:false,reason:'no_grand_tree'};
   const i=bench.findIndex(k=>name(k)==='Oddish');
   const g=take(k=>name(k)==='Gloom'), v=take(k=>name(k)==='Vileplume');
   if(i<0||g===null||v===null)return {ok:false,reason:'grand_tree_stage_missing'};
   bench[i]=v;
 }
 if(!bench.some(k=>name(k)==='Machoke'))return {ok:false,reason:'no_machoke'};
 if(route!=='PAIR_ONLY'&&!bench.some(k=>name(k)==='Vileplume'))return {ok:false,reason:'no_vileplume'};
 if(name(state.active)!=='Mimikyu'&&!bench.some(k=>name(k)==='Mimikyu'))return {ok:false,reason:'no_mimikyu'};
 state.usedSupporter2=usedSupporter2;if(wantTree)state.stadium='Grand Tree';return {ok:true,reason:'direct_witness',state};
}


function attackReadiness(state,meta,route){
 // Quantifies attack readiness separately from the defensive setup.
 // Choose existing-energy retreat before spending the next attachment.
 const a=name(state.active),units=state.en?(name(state.en)==='Double Colorless Energy'?2:1):0,cost=({Budew:0,Dwebble:2,Bunnelby:2,Machop:2})[a]??1;
 const stayed=a==='Mimikyu',freePivot=stayed||units>=cost;
 const existing=stayed?state.en:null;
 const typed=k=>['Basic Psychic Energy','Blend Energy GrassFirePsychicDarkness'].includes(name(k||''));
 const p0=typed(existing),ce0=name(existing||'')==='Counter Energy';
 const locked=route!=='PAIR_ONLY',tree=route==='TM_TREE'||route==='MANUAL_TREE';
 const valley=state.stadium==='Dimension Valley'||(!tree&&state.hand.some(k=>name(k)==='Dimension Valley'));
 const available=state.hand.filter(k=>meta.energies.has(k));
 function ready(haveValley,energy,behind){
   if(behind&&(ce0||name(energy||'')==='Counter Energy'))return true;
   return haveValley?(p0||typed(energy)):(p0&&energy!==null||existing!==null&&typed(energy));
 }
 let ghost=freePivot&&([null,...available].some(e=>ready(valley,e,false)));
 let behind=freePivot&&([null,...available].some(e=>ready(valley,e,true)));
 // A turn-two G&H may search a typed Special Energy and/or Valley. Tag Call only before Item lock.
 // Evaluate actual remaining hand and deck. Reserve the energy and Stadium that are needed for the attack.
 if(freePivot&&!state.usedSupporter2&&(!ghost||!behind)){
   const ghIndex=state.hand.findIndex(k=>name(k)==='Guzma & Hala');
   const tagIndex=locked?-1:state.hand.findIndex(k=>name(k)==='Tag Call');
   const gh=ghIndex>=0||tagIndex>=0&&state.deck.some(k=>name(k)==='Guzma & Hala');
   if(gh){
     const h=state.hand.filter((k,i)=>i!==(ghIndex>=0?ghIndex:tagIndex));
     // Conservative: no extra Tag Call second search counted; two other cards for optional cost.
     const sv=valley||!tree&&state.deck.some(k=>name(k)==='Dimension Valley');
     for(const e of [null,...available]){
       if(e!==null&&!h.includes(e))continue;
       if(ready(sv,e,false))ghost=true;if(ready(sv,e,true))behind=true;
     }
     const reserveValley=state.stadium!=='Dimension Valley'&&h.some(k=>name(k)==='Dimension Valley')&&sv&&!state.deck.some(k=>name(k)==='Dimension Valley')?1:0;
     if(h.length-reserveValley>=2){
       for(const e of state.deck.filter(k=>meta.specials.has(k))){
         if(ready(sv,e,false))ghost=true;if(ready(sv,e,true))behind=true;
       }
     }
   }
 }
 return {ghost,behind,wallMist:stayed&&name(existing||'')==='Mist Energy',charmInHand:state.hand.some(k=>name(k)==='Bravery Charm'),girafarigInHand:state.hand.some(k=>name(k)==='Girafarig'),recoveryInHand:state.hand.some(k=>name(k)==='Mallow & Lana')};
}

function direct(manifest,route,n=50000,seed=0x13c0ffee){
 const meta=prepare(manifest),rand=rng(seed);
 const pairs=route==='MANUAL_TREE'?[]:route==='TM_MANUAL'?[['Machop','Machoke'],['Oddish','Gloom']]:[['Machop','Machoke']];
 const extras=route==='PAIR_ONLY'||route==='TM_MANUAL'?['Mimikyu']:route==='MANUAL_TREE'?['Machop','Oddish','Mimikyu']:['Oddish','Mimikyu'];
 const future=route==='TM_MANUAL'?['Vileplume']:route==='MANUAL_TREE'?['Grand Tree','Machoke']:route==='TM_TREE'?['Grand Tree']:[];
 const out={attempts:n,valid:0,first:0,second:0,firstReasons:{},secondReasons:{},readiness:{ghost:0,behind:0,wallMist:0,charmInHand:0,girafarigInHand:0,recoveryInHand:0}};
 for(let i=0;i<n;i++){
   const x=trial(shuffled(meta.cards,rand),meta,pairs,[],extras,future,true,'Mimikyu');
   if(x.valid)out.valid++;out.firstReasons[x.reason]=(out.firstReasons[x.reason]||0)+1;
   if(x.reason!=='witness')continue;out.first++;
   const y=directSecond(x.state,meta,route,rand);out.secondReasons[y.reason]=(out.secondReasons[y.reason]||0)+1;if(y.ok){out.second++;const r=attackReadiness(y.state,meta,route);for(const k in r)if(r[k])out.readiness[k]++;}
 }
 return {...out,firstGivenValid:100*out.first/out.valid,secondGivenValid:100*out.second/out.valid};
}

module.exports={prepare,trial,analyze,turn2,twoTurn,direct,canPromote};
if(require.main===module){const fs=require('node:fs');const [p,route,n]=process.argv.slice(2);const m=JSON.parse(fs.readFileSync(p,'utf8'));console.log(JSON.stringify(['ZZ','ZO'].includes(route)?twoTurn(m,route,Number(n||50000)):direct(m,route||'TM_TREE',Number(n||50000)),null,2));}
