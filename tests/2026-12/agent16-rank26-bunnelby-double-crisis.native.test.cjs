'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),path=require('node:path');
const {stage}=require('../../simulation/twinleaf/agent47-rank26-zero-unown-one-lightning-native.cjs');
const {physical,prepareCard}=require('../../simulation/twinleaf/rank26-unown-full-crisis-native.cjs');
const {installDamagePumpSingleSourceHook}=require('../../simulation/twinleaf/damage-pump-single-source-hook.cjs');
const engine=name=>require(path.resolve(__dirname,'../../vendor/twinleaf/ptcg-server/output',name));
const {PlayCardAction,PlayerType,SlotType}=engine('game/store/actions/play-card-action');
const {UseAbilityAction,AttackAction}=engine('game/store/actions/game-actions');
const {ResolvePromptAction}=engine('game/store/actions/resolve-prompt-action');
const {GamePhase}=engine('game/store/state/state');
const {PokemonCardList}=engine('game/store/state/pokemon-card-list');
const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
const bench=index=>({player:PlayerType.BOTTOM_PLAYER,slot:SlotType.BENCH,index});
const discard=index=>({player:PlayerType.BOTTOM_PLAYER,slot:SlotType.DISCARD,index});
const ids=p=>physical(p).map(c=>c.id).sort((a,b)=>a-b);
function run(seat){
 const {f,sourceIds,opponentIds}=stage(seat),own=f.own,opp=f.opponent;
 const restore=installDamagePumpSingleSourceHook(),receipts=[];
 const next=()=>f.state.prompts.find(p=>p.result===undefined);
 const resolve=(q,value)=>{assert.ok(q);assert.ok(q.validate(value,f.state),q.constructor.name);f.store.dispatch(new ResolvePromptAction(q.id,value));};
 function settle(attack=false){
  for(let i=0;i<60;i++){
   const q=next();if(!q)return;
   const type=q.constructor.name;
   if(type==='WaitPrompt'){f.store.dispatch(new ResolvePromptAction(q.id,null));continue;}
   if(type==='ChoosePrizePrompt'){
    const owner=q.playerId===own.id?own:opp;
    const picks=owner.prizes.filter(x=>x.cards.length).slice(0,q.options.count);
    resolve(q,picks);receipts.push({type,owner:q.playerId,n:picks.length,sourceLeft:own.getPrizeLeft(),oppLeft:opp.getPrizeLeft()});continue;
   }
   if(type==='ChoosePokemonPrompt'){
    const owner=q.playerId===own.id?own:opp;
    const chosen=owner===own?owner.bench.find(x=>x.getPokemonCard()?.name==='Bunnelby'):owner.bench.find(x=>x.getPokemonCard()?.name==='Iron Thorns ex');
    assert.ok(chosen);resolve(q,[chosen]);receipts.push({type,owner:q.playerId,chosen:chosen.getPokemonCard()?.name});continue;
   }
   if(attack&&type==='ConfirmPrompt'){
    assert.equal(q.playerId,own.id);resolve(q,true);receipts.push({type,confirmed:true});continue;
   }
   if(attack&&type==='ChooseAttackPrompt'){
    assert.equal(q.playerId,own.id);const index=q.cards.findIndex(c=>c.attacks?.some(a=>a.name==='Crisis Punch'));
    assert.ok(index>=0,'TM must be offered as a legal second attack');const a=q.decode({index,attack:'Crisis Punch'},f.state);
    resolve(q,a);receipts.push({type,attack:a.name});continue;
   }
   throw Error('Unexpected '+type+' owner '+q.playerId);
  }
  throw Error('settlement limit');
 }
 const play=(name,target)=>{assert.equal(next(),undefined);const i=own.hand.cards.findIndex(c=>c.name===name);assert.ok(i>=0,'held '+name);const c=own.hand.cards[i];f.store.dispatch(new PlayCardAction(own.id,i,target));assert.ok(!own.hand.cards.includes(c));return c;};
 const pump=(donor,targets,left)=>{
  const c=play('Damage Pump',board),q=next();assert.equal(q?.constructor.name,'MoveDamagePrompt');assert.equal(q.options.singleSourceTarget,true);
  resolve(q,targets.map(to=>({from:bench(donor),to:bench(to)})));settle();assert.equal(opp.getPrizeLeft(),left);assert.ok(own.discard.cards.includes(c));receipts.push({type:'pump',donor,targets,left});
 };
 const revive=idx=>{const i=own.discard.cards.findIndex(c=>c.name==='Exeggcute');assert.ok(i>=0);f.store.dispatch(new UseAbilityAction(own.id,'Propagation',discard(i)));settle();play('Exeggcute',bench(idx));settle();assert.equal(own.bench[idx].damage,20);};
 try{
  // Conditional two-target field: both exact rank6 original Iron Thorns.
  // Source is second; all cards conserve original registered identities.
  f.state.turn=2;f.state.activePlayer=seat;
  const second=prepareCard(opp,'Iron Thorns ex',opp.deck);
  const slot=new PokemonCardList();opp.deck.moveCardTo(second,slot);opp.bench.push(slot);
  assert.deepEqual(ids(own),sourceIds);assert.deepEqual(ids(opp),opponentIds);
  for(const name of ['Bunnelby','Canceling Cologne','Double Colorless Energy','Technical Machine: Crisis Punch','Escape Rope'])prepareCard(own,name,own.hand);
  prepareCard(own,'Lightning Energy',own.discard);
  play('Canceling Cologne',board);settle();
  play('Bunnelby',bench(4));settle();assert.equal(own.bench[4].damage,20);
  // Preserve Koko until power attached; M and Bunnelby donate their counters.
  pump(0,[2,3],4);revive(2);revive(3);
  pump(4,[2,3],2);revive(2);revive(3);
  pump(2,[3],1);
  f.store.dispatch(new UseAbilityAction(own.id,'Dance of the Ancients',bench(1)));
  while(next()?.constructor.name==='WaitPrompt'){const q=next();f.store.dispatch(new ResolvePromptAction(q.id,null));}
  const energy=next();assert.equal(energy?.constructor.name,'AttachEnergyPrompt');
  const light=own.discard.cards.find(c=>c.name==='Lightning Energy');resolve(energy,[{card:light,to:bench(4)}]);settle();
  play('Double Colorless Energy',bench(4));settle();play('Technical Machine: Crisis Punch',bench(4));settle();
  play('Escape Rope',board);settle();
  assert.equal(own.active.getPokemonCard()?.name,'Bunnelby');assert.equal(opp.active.getPokemonCard()?.name,'Iron Thorns ex');assert.equal(opp.getPrizeLeft(),1);
  assert.equal(opp.bench.filter(x=>x.getPokemonCard()).length,1);
  assert.equal(f.state.turn,2);f.store.dispatch(new AttackAction(own.id,'Crisis Punch'));settle(true);
  assert.equal(f.state.phase,GamePhase.FINISHED);assert.equal(f.state.winner,seat);
  assert.equal(own.getPrizeLeft(),2,'two original ex KOs, boardout rather than six Prizes');
  assert.equal(opp.active.getPokemonCard(),undefined);assert.equal(opp.bench.filter(x=>x.getPokemonCard()).length,0);
  assert.deepEqual(ids(own),sourceIds);assert.deepEqual(ids(opp),opponentIds);
  assert.equal(receipts.filter(x=>x.type==='ChooseAttackPrompt'&&x.attack==='Crisis Punch').length,1);
  return {seat,winner:f.state.winner,sourceSecond:true,originalBoth60:true,secondCrisisNative:true,sourcePrizesTaken:4,receipts,staged:true,competitiveQualified:false};
 }finally{restore();}
}
for(const seat of [0,1])test('rank26 two-target second-turn Bunnelby native Crisis Punch seat '+seat,()=>console.log('AGENT16_BUNNELBY_DOUBLE',JSON.stringify(run(seat))));
