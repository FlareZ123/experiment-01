'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const {PIN,installBunnelbyBarrageProvenance}=require('../../simulation/twinleaf/2026-12/agent21-bunnelby-barrage-provenance.cjs');
const policy=require('../../simulation/evaluation/2026-12/agent21-rank26-native-development-policy.cjs');
class UseAttackEffect {constructor(player,attack){this.player=player;this.source=player.active;this.attack=attack;}}
class WaitPrompt {constructor(id){this.playerId=id;}getPerspectivePlayerId(){return this.playerId;}}
class ConfirmPrompt extends WaitPrompt {constructor(id){super(id);this.message='WANT_TO_USE_ABILITY';}}
class ChooseAttackPrompt extends WaitPrompt {constructor(id,cards){super(id);this.message='CHOOSE_ATTACK_TO_COPY';this.cards=cards;this.options={allowCancel:false};}}
function fixture(seat=0){
 const card={fullName:'Bunnelby PRC',powers:[{name:'Barrage',barrage:true}],attacks:[{name:'Burrow'},{name:'Rototiller'}]};
 const player={id:10+seat,active:{getPokemonCard:()=>card,tools:[]}};
 const players=[{id:10},{id:11}];players[seat]=player;
 const state={players,activePlayer:seat,turn:9,phase:3};
 let pending=null,callback=null;
 const base={getPromptProvenance:()=>null,restore(){}};
 const store={reduceEffect(s,e){return this.prompt(s,new WaitPrompt(player.id),()=>{
    this.waitPrompt(s,()=>this.prompt(s,new ConfirmPrompt(player.id),yes=>{
     if(yes)this.prompt(s,new ChooseAttackPrompt(player.id,[card]),()=>{});
    }));
   });},prompt(s,p,cb){pending=p;callback=cb;return s;},waitPrompt(s,cb){callback=cb;return s;}};
 const original=store.prompt,hook=installBunnelbyBarrageProvenance(store,base,PIN);
 return {state,player,card,store,hook,original,pending:()=>pending,resume:x=>callback(x)};
}
for(const seat of [0,1])test('physical Barrage continuation, both seats '+seat,()=>{
 const f=fixture(seat);
 f.store.reduceEffect(f.state,new UseAttackEffect(f.player,f.card.attacks[0]));
 assert.equal(f.hook.getPromptProvenance(f.pending()),null);
 f.resume(null);f.resume(null);
 assert.equal(f.hook.getPromptProvenance(f.pending()).sourceCard,f.card);
 assert.equal(f.hook.getPromptProvenance(f.pending()).effectName,'Barrage');
 f.resume(true);
 assert.equal(f.hook.getPromptProvenance(f.pending()).effectName,'Barrage');
 f.hook.restore();assert.equal(f.store.prompt,f.original);
});
test('unrelated, synthetic, or wrong-player confirmations do not acquire provenance',()=>{
 const f=fixture();
 f.store.prompt(f.state,new ConfirmPrompt(f.player.id),()=>{});
 assert.equal(f.hook.getPromptProvenance(f.pending()),null);
 f.store.calculatingPlayability=true;
 f.store.reduceEffect(f.state,new UseAttackEffect(f.player,f.card.attacks[0]));
 f.store.calculatingPlayability=false;
 f.resume(null);f.resume(null);
 assert.equal(f.hook.getPromptProvenance(f.pending()),null);
 f.store.reduceEffect(f.state,new UseAttackEffect(f.player,f.card.attacks[0]));
 f.resume(null);f.state.turn++;f.resume(null);
 assert.equal(f.hook.getPromptProvenance(f.pending()),null);
 f.hook.restore();
});
function observation(deck=10,enemyDeck=6,energy=['Double Colorless Energy SUM'],tools=[],prizes=6){
 return {globalTurn:9,actorSeat:0,ownHand:[],ownPublic:{active:{printing:'Bunnelby PRC',energies:energy,tools,hp:60,damage:0},bench:[],deckCount:deck,discard:['Lightning Energy MEE'],prizeCount:6},opponentPublic:{active:{printing:'Shadow Rider Calyrex V CRE',hp:210,damage:0},bench:[],deckCount:enemyDeck,prizeCount:prizes}};
}
const source={sourceKind:'card-effect',sourcePrinting:'Bunnelby PRC',effectName:'Barrage'};
const choice=(token,sourceAttack,printing='Bunnelby PRC',ownerSeat='actor')=>({kind:'attack',token,printing,publicMetadata:{sourceAttack,ownerSeat,isOwnerVisible:true}});
const choices=[choice('mill','Burrow'),choice('recover','Rototiller'),choice('punch','Crisis Punch','Technical Machine: Crisis Punch PAF')];
const req=(observation,promptType='ChooseAttackPrompt',cs=choices)=>({observation,prompt:{source,description:promptType==='ChooseAttackPrompt'?'CHOOSE_ATTACK_TO_COPY':'WANT_TO_USE_ABILITY',promptType,choices:cs}});
test('second attack balances public deckout, recovery, and actual Crisis gate',()=>{
 assert.deepEqual(policy.prompt(req(observation(1,1))),{kind:'select-choice',token:'mill'});
 assert.deepEqual(policy.prompt(req(observation(1,5))),{kind:'select-choice',token:'recover'});
 assert.deepEqual(policy.prompt(req(observation(10,2))),{kind:'select-choice',token:'mill'});
 assert.deepEqual(policy.prompt(req(observation(10,5,['Double Colorless Energy SUM','Lightning Energy MEE'],['Technical Machine: Crisis Punch PAF'],1))),{kind:'select-choice',token:'punch'});
 assert.notEqual(policy.prompt(req(observation(10,5,['Double Colorless Energy SUM'],['Technical Machine: Crisis Punch PAF'],1))).token,'punch');
 assert.equal(policy.prompt(req(observation(), 'ChooseAttackPrompt',[choice('bad','Burrow','Bunnelby PRC','opponent')])).kind,'abstain');
});
test('confirm requires still-active paid Bunnelby and a target',()=>{
 const cs=[{kind:'confirm',token:'yes',label:'Yes'},{kind:'confirm',token:'no',label:'No'}];
 assert.equal(policy.prompt(req(observation(),'ConfirmPrompt',cs)).token,'yes');
 assert.equal(policy.prompt(req(observation(10,5,[]),'ConfirmPrompt',cs)).token,'no');
});
