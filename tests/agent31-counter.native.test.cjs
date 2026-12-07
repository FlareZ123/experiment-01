'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),path=require('node:path');
const {initializeCards}=require('../simulation/twinleaf/headless.cjs');
const {installMaxGeistUnits,countPsychicUnits}=require('../simulation/twinleaf/2026-12/agent31-counter-paper.cjs');
const {eligibleRoute}=require('../simulation/twinleaf/2026-12/agent31-counter-pilot.cjs');
const native=n=>require(path.resolve(__dirname,'../vendor/twinleaf/ptcg-server/output',n));
const {Store}=native('game/store/store'),{Player}=native('game/store/state/player'),{PokemonCardList}=native('game/store/state/pokemon-card-list'),{CardList}=native('game/store/state/card-list');
const {GamePhase}=native('game/store/state/state'),{Format,CardType}=native('game/store/card/card-types');
const {AttackAction}=native('game/store/actions/game-actions'),{ResolvePromptAction}=native('game/store/actions/resolve-prompt-action'),{CheckProvidedEnergyEffect}=native('game/store/effects/check-effects');
function fixture(seat,behind,clef=false){
 const manager=initializeCards();let serial=93000;const card=n=>{const c=manager.getCardByName(n);assert.ok(c,n);c.id=serial++;return c;};
 const store=new Store({onStateChange(){}}),p=new Player(),o=new Player();p.id=101;o.id=202;
 const state=store.state;state.players=seat===0?[p,o]:[o,p];state.activePlayer=seat;state.turn=4;state.phase=GamePhase.PLAYER_TURN;state.gameSettings.format=Format.EXPANDED;
 for(const x of [p,o]){for(let i=0;i<5;i++)x.bench.push(new PokemonCardList());for(let i=0;i<5;i++)x.deck.cards.push(card('Psychic Energy SVE'));for(let i=0;i<(behind&&x===o?5:6);i++){const prize=new CardList();prize.cards.push(card('Psychic Energy SVE'));x.prizes.push(prize);}}
 p.active.cards.push(card(clef?"Lillie's Clefairy ex JTG":'Shadow Rider Calyrex VMAX CRE'));o.active.cards.push(card('Regidrago V SIT'));
 const energies=[card('Counter Energy CIN'),...(!clef?[card('Psychic Energy SVE'),card('Psychic Energy SVE')]:[])];p.active.cards.push(...energies);p.active.energies.cards.push(...energies);
 return {store,state,p,o,energies};
}
function settle(x){let q,k=0;while((q=x.state.prompts.find(p=>p.result===undefined))){assert.ok(++k<20);if(q.constructor.name==='WaitPrompt')x.store.dispatch(new ResolvePromptAction(q.id,null));else if(q.constructor.name==='ShuffleDeckPrompt'){const value=x.state.players.find(p=>p.id===q.playerId).deck.cards.map((c,i)=>i);x.store.dispatch(new ResolvePromptAction(q.id,value));}else throw Error('unexpected '+q.constructor.name);}}
test('Counter Energy modern ex and VMAX behind, Max Geist counts two units not one',()=>{
 const restore=installMaxGeistUnits();try{for(const seat of [0,1])for(const behind of [false,true]){
  const x=fixture(seat,behind);let check=new CheckProvidedEnergyEffect(x.p,x.p.active);x.store.reduceEffect(x.state,check);assert.equal(countPsychicUnits(check.energyMap,CardType.PSYCHIC,CardType.ANY),behind?4:2);
  x.store.dispatch(new AttackAction(x.p.id,'Max Geist'));settle(x);assert.equal(x.o.active.damage,behind?130:70);
  const y=fixture(seat,behind,true);check=new CheckProvidedEnergyEffect(y.p,y.p.active);y.store.reduceEffect(y.state,check);assert.equal(countPsychicUnits(check.energyMap,CardType.PSYCHIC,CardType.ANY),behind?2:0);
  if(behind){y.store.dispatch(new AttackAction(y.p.id,'Full Moon Rondo'));settle(y);assert.equal(y.o.active.damage,40);}
 }}finally{restore();}
});
test('recover a new attack only behind with two-unit advantage and payoff',()=>{
 const x={behind:true,turn:4,stadium:'',total:0,psychic:0,cost:2,requiresPsychic:true,damage:280,remaining:280};
 assert.equal(eligibleRoute(x),true);
 for(const d of [{behind:false},{turn:1},{stadium:'Temple of Sinnoh'},{total:1,psychic:1},{damage:279},{blocked:true}])assert.equal(eligibleRoute({...x,...d}),false);
});
