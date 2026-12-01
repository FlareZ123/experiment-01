'use strict';
// A retrospectively selected model-positive trace, NOT an autonomous native game.
// Replay prescribed legal shuffle permutations only through actual ShuffleDeckPrompt.
const assert=require('node:assert/strict'),test=require('node:test'),path=require('node:path');
const {fixture}=require('../../simulation/twinleaf/rank26-pump-source-conserved-fixture.cjs');
const {physical}=require('../../simulation/twinleaf/rank26-unown-full-crisis-native.cjs');
const {resolveManifest}=require('../../simulation/twinleaf/resolve-field.cjs');
const {initializeCards}=require('../../simulation/twinleaf/headless.cjs');
const {installDamagePumpSingleSourceHook}=require('../../simulation/twinleaf/damage-pump-single-source-hook.cjs');
const trace=require('../../results/aichi-2026/2026-11/agent16-rank26-donk/opening-screen-trial30-native-replay.json');
const wall=require('../../results/aichi-2026/2026-11/agent48-safeguard-2-lockbridge-v1.json');
const eng=n=>require(path.resolve(__dirname,'../../vendor/twinleaf/ptcg-server/output',n));
const {PlayCardAction,PlayerType,SlotType}=eng('game/store/actions/play-card-action');
const {UseAbilityAction,RetreatAction,AttackAction}=eng('game/store/actions/game-actions');
const {ResolvePromptAction}=eng('game/store/actions/resolve-prompt-action');
const {CardList}=eng('game/store/state/card-list');
const {PokemonCardList}=eng('game/store/state/pokemon-card-list');
const {GamePhase}=eng('game/store/state/state');
const norm=x=>String(x).toLowerCase().replace(/[^a-z0-9]/g,'');
const names={U:'Unown',E:'Exeggcute',M:'Meloetta ex',K:'Tapu Koko Prism Star',B:'Bunnelby',S:'Squawkabilly ex',C:'Crobat V',D:'Dedenne-GX',Carmine:'Carmine',Iono:'Iono',Q:'Quick Ball',P:'Damage Pump',Mail:"Trainers' Mail",BC:'Battle Compressor',VIP:'Battle VIP Pass',Order:'Order Pad',HB:'Hisuian Heavy Ball',Bike:'Bicycle',Carrier:'Rescue Carrier',Ticket:'Redeemable Ticket',Col:'Canceling Cologne',Nav:'Stadium Nav',Rope:'Escape Rope',Dow:'Dowsing Machine',CC:'Counter Catcher',Red:'Special Red Card',TM:'Technical Machine: Crisis Punch',FSS:'Forest Seal Stone',Float:'Float Stone',Ruins:'Risky Ruins',L:'Lightning Energy',DCE:'Double Colorless Energy'};
const reverse=Object.fromEntries(Object.entries(names).map(([k,v])=>[norm(v),k]));
const sourceTag=c=>{const t=reverse[norm(c?.name)];assert.ok(t,'unknown original source card '+c?.name+' '+c?.fullName);return t;};
const oppTag=c=>{if(c.name==='Mimikyu')return c.powers?.some(a=>a.name==='Safeguard')?'Safe':'Copycat';
 return ({shadowridercalyrexv:'V',lilliesclefairyex:'Clefairy',tapulelegx:'Lele'})[norm(c.name)]||({tapulelegx:'Lele',trevenantdusknoirgx:'TD',latiasex:'Latias',dialgagx:'Dialga',girafarig:'Gira',marshadow:'Marshadow',wobbuffet:'Wob'})[norm(c.name)]||'N';
};
const ids=p=>physical(p).map(c=>c.id).sort((a,b)=>a-b);
const sorted=x=>x.slice().sort();
function take(pool,t,tag){const i=pool.findIndex(c=>tag(c)===t);assert.ok(i>=0,'missing '+t);return pool.splice(i,1)[0];}
function stageSample(seat){
 const f=fixture(seat),own=f.own,opp=f.opponent,initial=trace.initial;
 const sourceIds=ids(own),source=physical(own).slice(),draw=xs=>xs.map(t=>take(source,t,sourceTag));
 own.active=new PokemonCardList();own.active.cards=draw([initial.active]);own.bench=Array.from({length:5},()=>new PokemonCardList());
 own.hand.cards=draw(initial.hand);own.deck.cards=draw(initial.deck);own.prizes=initial.prizes.map(t=>{const x=new CardList();x.cards=draw([t]);return x;});
 for(const z of ['discard','lostzone','stadium','supporter'])own[z].cards=[];
 assert.equal(source.length,0);
 const resolved=resolveManifest({source:'wall2 replay',decks:[wall]},{allowEquivalentBasicEnergies:true,allowJapanesePromoHooks:true}).decks[0];
 assert.ok(resolved.playableUnderEngine);assert.equal(resolved.cardIds.length,60);
 const manager=initializeCards();let nextId=300000;
 const pool=resolved.cardIds.map(n=>{const c=manager.getCardByName(n);assert.ok(c,n);c.id=nextId++;return c;});
 const oppIds=pool.map(c=>c.id).sort((a,b)=>a-b),ot=xs=>xs.map(t=>take(pool,t,oppTag));
 opp.active=new PokemonCardList();opp.active.cards=ot([initial.target]);opp.bench=Array.from({length:5},()=>new PokemonCardList());
 const h=initial.candidateHand.slice();h.splice(h.indexOf(initial.target),1);
 opp.hand.cards=ot(h);opp.deck.cards=ot(initial.candidateDeck);opp.prizes=initial.candidatePrizes.map(t=>{const x=new CardList();x.cards=ot([t]);return x;});
 for(const z of ['discard','lostzone','stadium','supporter'])opp[z].cards=[];
 assert.equal(pool.length,0);assert.deepEqual(ids(own),sourceIds);assert.deepEqual(ids(opp),oppIds);
 assert.equal(own.getPrizeLeft(),6);assert.equal(opp.getPrizeLeft(),6);
 return {f,sourceIds,oppIds};
}
const target=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
function run(seat){
 const {f,sourceIds,oppIds}=stageSample(seat),own=f.own,opp=f.opponent;
 const restore=installDamagePumpSingleSourceHook(),receipts=[];
 const next=()=>f.state.prompts.find(p=>p.result===undefined);
 const resolve=(q,result)=>{assert.ok(q);assert.ok(q.validate(result,f.state),'invalid '+q.constructor.name);f.store.dispatch(new ResolvePromptAction(q.id,result));};
 const rows=()=>[{x:own.active,t:target(SlotType.ACTIVE),active:true},...own.bench.map((x,i)=>({x,t:target(SlotType.BENCH,i),active:false}))].filter(r=>r.x.getPokemonCard());
 const rtag=r=>sourceTag(r.x.getPokemonCard());
 const row=(t,pred=()=>true)=>{const r=rows().find(x=>rtag(x)===t&&pred(x));assert.ok(r,'no board '+t);return r;};
 const open=()=>{const i=own.bench.findIndex(x=>!x.getPokemonCard());assert.ok(i>=0,'no open bench');return target(SlotType.BENCH,i);};
 const play=(t,to=board)=>{assert.equal(next(),undefined);const i=own.hand.cards.findIndex(c=>sourceTag(c)===t);assert.ok(i>=0,'not held '+t);f.store.dispatch(new PlayCardAction(own.id,i,to));};
 const ability=(name,r)=>f.store.dispatch(new UseAbilityAction(own.id,name,r.t));
 const choose=(q,wanted)=>{const cards=q.cards.cards.slice();return wanted.map(t=>take(cards,t,sourceTag));};
 function shuffle(q,e){
  assert.equal(q.playerId,own.id,'no opponent shuffle in frozen trace');
  const cards=own.deck.cards,remaining=cards.map((c,i)=>({t:sourceTag(c),i}));
  const order=e.deck.map(t=>{const k=remaining.findIndex(x=>x.t===t);assert.ok(k>=0,'shuffle multiset missing '+t);return remaining.splice(k,1)[0].i;});
  assert.equal(remaining.length,0,'shuffle must preserve full native deck inventory');
  // Legal randomization outcome prescribed retrospectively; not a player policy.
  assert.deepEqual(order.slice().sort((a,b)=>a-b),Array.from({length:cards.length},(_,i)=>i),'valid bijective shuffle');
  // Pinned ShuffleDeckPrompt.validate sorts indices lexicographically (10 before 2).
  // Test-only adapter replaces that broken check for this exact prompt, not any other action.
  const original=q.validate;
  q.validate=function(result){return Array.isArray(result)&&result.length===cards.length&&result.every(Number.isInteger)&&result.slice().sort((a,b)=>a-b).every((v,i)=>v===i);};
  try{resolve(q,order);}finally{q.validate=original;}
 }
 function settle(e,opts={}){
  let choices=0;
  for(let i=0;i<80;i++){
   const q=next();if(!q)return;
   const type=q.constructor.name;
   if(type==='WaitPrompt'){f.store.dispatch(new ResolvePromptAction(q.id,null));continue;}
   if(type==='ShowCardsPrompt'){resolve(q,true);continue;}
   if(type==='ShuffleDeckPrompt'){shuffle(q,e);continue;}
   if(type==='ConfirmPrompt'){resolve(q,opts.confirm===true);continue;}
   if(type==='ChooseCardsPrompt'){
    assert.equal(q.playerId,own.id);let wanted;
    if(e.action==='quick-ball')wanted=choices++===0?[e.cost]:e.picked;
    else if(e.action==='battle-compressor')wanted=e.discarded;
    else if(e.action==='trainers-mail')wanted=e.picked?[e.picked]:[];
    else if(['battle-vip-pass','star-alchemy','rescue-carrier'].includes(e.action))wanted=e.picked;
    else throw Error('unexpected choose cards '+e.action);
    resolve(q,choose(q,wanted));continue;
   }
   if(type==='AttachEnergyPrompt'&&e.action==='dance-of-ancients'){
    const light=own.discard.cards.filter(c=>sourceTag(c)==='L'),a=[{card:light[0],to:row('M').t}];
    if(e.energyToKAndDiscard)a.push({card:light[1],to:row('K').t});resolve(q,a);continue;
   }
   if(type==='MoveDamagePrompt'&&e.action==='damage-pump'){
    const eggs=rows().filter(r=>rtag(r)==='E');assert.equal(eggs.length,2);
    const donor=e.from==='E'?eggs[0]:row(e.from,r=>r.x.damage>=20);
    const recipients=e.from==='E'?[eggs[1]]:eggs;
    const transfers=e.allocation.flatMap((n,j)=>Array.from({length:n},()=>({from:donor.t,to:recipients[j].t})));
    resolve(q,transfers);continue;
   }
   if(type==='ChoosePrizePrompt'){
    const owner=q.playerId===own.id?own:opp;
    resolve(q,owner.prizes.filter(x=>x.cards.length).slice(0,q.options.count));continue;
   }
   if(type==='ChoosePokemonPrompt'&&e.action==='free-retreat'){resolve(q,[row('M').x]);continue;}
   throw Error('unexpected '+type+' at '+e.action);
  }
  throw Error('settlement limit');
 }
 const shape=()=>rows().map(r=>({tag:rtag(r),active:r.active,counters:r.x.damage/10,tool:r.x.tools.length?sourceTag(r.x.tools[0]):null,energy:r.x.energies.cards.map(sourceTag).sort()}));
 const canonical=rows=>rows.map(r=>JSON.stringify({...r,energy:r.energy.slice().sort()})).sort();
 function compare(e){
  const prefix='step '+e.step+' '+e.action;
  assert.deepEqual(sorted(own.hand.cards.map(sourceTag)),sorted(e.hand),prefix+' hand');
  assert.deepEqual(own.deck.cards.map(sourceTag),e.deck,prefix+' ordered deck');
  assert.deepEqual(sorted(own.discard.cards.map(sourceTag)),sorted(e.discard),prefix+' discard');
  assert.deepEqual(sorted(own.lostzone.cards.map(sourceTag)),sorted(e.lost),prefix+' Lost Zone');
  assert.deepEqual(sorted(own.prizes.flatMap(x=>x.cards.map(sourceTag))),sorted(e.prizes),prefix+' Prizes');
  assert.deepEqual(canonical(shape()),canonical(e.board),prefix+' board');
  assert.equal(opp.getPrizeLeft(),e.opponentPrizes,prefix+' opponent prizes');
  assert.deepEqual(ids(own),sourceIds,prefix+' source physical inventory');assert.deepEqual(ids(opp),oppIds,prefix+' candidate physical inventory');
 }
 try{
  for(const e of trace.events){
   try{
    switch(e.action){
     case 'stadium':play('Ruins');settle(e);break;
     case 'attach-tool':play(e.card,row(e.target,r=>r.x.tools.length===0).t);settle(e);break;
     case 'trainers-mail':play('Mail');settle(e);break;
     case 'battle-vip-pass':play('VIP');settle(e);break;
     case 'dark-asset':play('C',open());settle(e,{confirm:true});break;
     case 'battle-compressor':play('BC');settle(e);break;
     case 'dance-of-ancients':ability('Dance of the Ancients',row('K'));settle(e);break;
     case 'star-alchemy':ability('Star Alchemy',row('C'));settle(e);break;
     case 'attach-DCE':play('DCE',row('M').t);settle(e);break;
     case 'free-retreat':f.store.dispatch(new RetreatAction(own.id,row('M').t.index));settle(e);break;
     case 'propagate':{const i=own.discard.cards.findIndex(c=>sourceTag(c)==='E');assert.ok(i>=0);f.store.dispatch(new UseAbilityAction(own.id,'Propagation',target(SlotType.DISCARD,i)));settle(e);break;}
     case 'quick-ball':play('Q');settle(e);break;
     case 'squawk-and-seize':if(!rows().some(r=>rtag(r)==='S')){play('S',open());settle(e);}ability('Squawk and Seize',row('S'));settle(e);break;
     case 'bench-egg':play('E',open());settle(e);break;
     case 'damage-pump':play('P');settle(e);break;
     case 'rescue-carrier':play('Carrier');settle(e);break;
     case 'bench-unown':play('U',open());settle(e);break;
     case 'farewell-letter':ability('Farewell Letter',row('U',r=>!r.active&&r.x.tools.length===0));settle(e);break;
     case 'attack':assert.equal(opp.getPrizeLeft(),1);assert.equal(f.state.turn,1);f.store.dispatch(new AttackAction(own.id,'Crisis Punch'));settle(e);assert.equal(f.state.phase,GamePhase.FINISHED);assert.equal(f.state.winner,seat);assert.equal(opp.active.getPokemonCard(),undefined);assert.deepEqual(ids(own),sourceIds);assert.deepEqual(ids(opp),oppIds);break;
     default:throw Error('unsupported trace action '+e.action);
    }
    if(e.action!=='attack')compare(e);
    receipts.push({step:e.step,action:e.action});
   }catch(error){throw new Error('Divergence at step '+e.step+' '+e.action+': '+error.message,{cause:error});}
  }
  return {seat,winner:f.state.winner,steps:receipts.length,exactSampledInitialZones:true,nativeResolvedShufflePermutations:true,notAutonomous:true,qualified:false,receipts};
 }finally{restore();}
}
for(const seat of [0,1])test('replay sampled trial30 exact acquisition and terminal seat '+seat,()=>console.log('AGENT16_SAMPLED_REPLAY',JSON.stringify(run(seat))));
