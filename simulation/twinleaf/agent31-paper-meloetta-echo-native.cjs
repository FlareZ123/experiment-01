'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {initializeCards}=require('./headless.cjs');
const {withPaperMeloettaEcho}=require('./agent31-paper-meloetta-echo-hook.cjs');
const base=path.resolve(__dirname,'../../vendor/twinleaf/ptcg-server/output');
const native=x=>require(path.join(base,x));
const F='Fusion Strike Energy FST',D='Double Colorless Energy SUM',P='Psychic Energy SVE';
const scenarios=[
 {id:'active-two',active:'Meloetta FST',activeEnergy:[F,F],bench:[],expected:140},
 {id:'active-two-bench-one',active:'Meloetta FST',activeEnergy:[F,F],bench:[['Genesect V FST',[F]]],expected:210},
 {id:'active-one-bench-three',active:'Meloetta FST',activeEnergy:[F,D],bench:[['Genesect V FST',[F,F]],['Mew V FST',[F]]],expected:280},
 {id:'active-zero-bench-three',active:'Meloetta FST',activeEnergy:[P,D],bench:[['Genesect V FST',[F,F]],['Mew V FST',[F]]],expected:210},
 {id:'copy-active-zero-bench-three',active:'Mew VMAX FST',activeEnergy:[D],bench:[['Meloetta FST',[F,F]],['Genesect V FST',[F]]],expected:210},
 {id:'copy-active-one-bench-two',active:'Mew VMAX FST',activeEnergy:[F,D],bench:[['Meloetta FST',[F,F]]],expected:210},
 {id:'temple-physical-count',active:'Meloetta FST',activeEnergy:[P,D],bench:[['Genesect V FST',[F,F]]],stadium:'Temple of Sinnoh ASR',expected:140},
 {id:'fairy-zone-prize-line',active:'Meloetta FST',activeEnergy:[F,D],bench:[['Genesect V FST',[F]],["Lillie's Clefairy ex JTG",[]]],defender:'Regidrago VSTAR SIT',expected:280,ko:true}
];
function trial(seat,c){
 const manager=initializeCards();let nextId=700;
 const make=n=>{const c=manager.getCardByName(n);assert.ok(c,'Missing '+n);c.id=++nextId;return c;};
 const {State,GamePhase}=native('game/store/state/state'),{Player}=native('game/store/state/player'),{PokemonCardList}=native('game/store/state/pokemon-card-list'),{CardList}=native('game/store/state/card-list');
 const {GameSettings}=native('game/core/game-settings'),{Store}=native('game/store/store'),{AttackAction}=native('game/store/actions/game-actions'),{ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const a=new Player(),b=new Player();a.id=101;b.id=202;a.name='physical echo';b.name='physical target';
 function stage(slot,name,energies){
  if(name==='Mew VMAX FST')slot.cards.push(make('Mew V FST'));
  if(name==='Shadow Rider Calyrex VMAX CRE')slot.cards.push(make('Shadow Rider Calyrex V CRE'));
  if(name==='Regidrago VSTAR SIT')slot.cards.push(make('Regidrago V SIT'));
  slot.cards.push(make(name));slot.pokemonPlayedTurn=1;
  for(const n of energies){const e=make(n);slot.cards.push(e);slot.energies.cards.push(e);}
  return slot.getPokemonCard();
 }
 stage(a.active,c.active,c.activeEnergy);
 for(const [name,energies] of c.bench){const slot=new PokemonCardList();stage(slot,name,energies);a.bench.push(slot);}
 const target=stage(b.active,c.defender??'Shadow Rider Calyrex VMAX CRE',[]);
 const fallback=new PokemonCardList();stage(fallback,'Mimikyu PAL',[]);b.bench.push(fallback);
 if(c.stadium)b.stadium.cards.push(make(c.stadium));
 for(const p of [a,b]){for(let i=0;i<6;i++){const prize=new CardList();prize.cards.push(make(P));p.prizes.push(prize);}
  for(let i=0;i<8;i++)p.deck.cards.push(make(P));}
 const state=new State(),settings=new GameSettings();
 state.players=seat===0?[a,b]:[b,a];state.activePlayer=seat;state.turn=5;state.phase=GamePhase.PLAYER_TURN;state.gameSettings=settings;state.rules=settings.rules;
 const store=new Store({onStateChange(){}});store.state=state;
 const copied=c.active==='Mew VMAX FST';
 const attack=copied?'Cross Fusion Strike':a.active.getPokemonCard().attacks[0].name;
 store.dispatch(new AttackAction(a.id,attack));
 const prompts=[];let copy=false;
 for(let i=0;i<32;i++){
  const q=store.state.prompts.find(p=>p.result===undefined);if(!q)break;
  const kind=q.constructor.name,owner=store.state.players.find(p=>p.id===q.getPerspectivePlayerId());
  let value;
  if(kind==='ChooseAttackPrompt'){
   const donor=q.cards.find(x=>x.fullName==='Meloetta FST');assert.ok(donor);
   value=donor.attacks[0];assert.equal(q.validate(value),true);copy=true;
  }else if(kind==='ChoosePrizePrompt')value=owner.prizes.filter(p=>p.cards.length).slice(0,q.options.count);
  else if(kind==='ChoosePokemonPrompt')value=[fallback];
  else if(kind==='WaitPrompt')value=null;
  else throw Error('Unhandled native prompt '+kind);
  store.dispatch(new ResolvePromptAction(q.id,value));prompts.push(kind);
 }
 assert.equal(store.state.prompts.filter(x=>x.result===undefined).length,0);
 assert.equal(copy,copied);
 const ko=b.discard.cards.includes(target),prizes=6-a.prizes.filter(p=>p.cards.length).length;
 return {scenario:c.id,seat,copied,ko,prizes,damage:ko?null:b.active.damage,expected:c.expected,prompts};
}
function run(){
 const cases=[],corrected=[];
 for(const seat of [0,1])for(const c of scenarios){
  const n=trial(seat,c);cases.push(n);
  const x=withPaperMeloettaEcho(()=>trial(seat,c)),z=x.result;
  assert.equal(z.ko,!!c.ko,c.id);
  if(c.ko)assert.equal(z.prizes,2,c.id);
  else assert.equal(z.damage,c.expected,c.id);
  assert.ok(x.audit.correctedEffects>0,c.id+' hook must run on actual native action');
  assert.ok(x.audit.observations.every(o=>o.count===c.activeEnergy.filter(e=>e===F).length+c.bench.reduce((a,[,e])=>a+e.filter(x=>x===F).length,0)),c.id);
  corrected.push({...z,audit:x.audit});
 }
 assert.ok(cases.some(x=>x.ko?x.expected<280:x.damage!==x.expected),'Pinned native must exhibit a mismatch');
 return {schema:'agent31-paper-echo-native-count-v1',enginePin:'a9905a76a6c4103ba4b6cb9a49e86bad795c5c05',preparedBoards:16,actualSourceDealtGames:0,competitiveQualifiedGames:0,native:cases,corrected};
}
if(require.main===module)process.stdout.write(JSON.stringify(run(),null,2)+'\n');
module.exports={scenarios,trial,run};
