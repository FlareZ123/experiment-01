'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),path=require('node:path');
const {initializeCards}=require('../simulation/twinleaf/headless.cjs');
const native=n=>require(path.resolve(__dirname,'../vendor/twinleaf/ptcg-server/output',n));
const {Store}=native('game/store/store'),{Player}=native('game/store/state/player'),{PokemonCardList}=native('game/store/state/pokemon-card-list'),{CardList}=native('game/store/state/card-list');
const {GamePhase}=native('game/store/state/state'),{Format,CardType}=native('game/store/card/card-types');
const {AttackAction}=native('game/store/actions/game-actions'),{ResolvePromptAction}=native('game/store/actions/resolve-prompt-action'),{PlayerType,SlotType}=native('game/store/actions/play-card-action');
const {CheckAttackCostEffect}=native('game/store/effects/check-effects');
function fixture(seat,active,opp='Regidrago V SIT'){
 const manager=initializeCards();let serial=93000;
 const card=n=>{const c=manager.getCardByName(n);assert.ok(c,n);c.id=serial++;return c;};
 const store=new Store({onStateChange(){}}),p=new Player(),o=new Player();p.id=101;o.id=202;
 const state=store.state;state.players=seat===0?[p,o]:[o,p];state.activePlayer=seat;state.turn=4;state.phase=GamePhase.PLAYER_TURN;state.gameSettings.format=Format.EXPANDED;
 for(const x of [p,o]){
  for(let i=0;i<5;i++)x.bench.push(new PokemonCardList());
  for(let i=0;i<5;i++)x.deck.cards.push(card('Psychic Energy SVE'));
  for(let i=0;i<6;i++){const prize=new CardList();prize.cards.push(card('Psychic Energy SVE'));x.prizes.push(prize);}
 }
 p.active.cards.push(card(active));o.active.cards.push(card(opp));
 const attach=(slot,n)=>{const e=card(n);slot.cards.push(e);slot.energies.cards.push(e);return e;};
 return {store,state,p,o,card,attach};
}
function resolveAttack(x,attack,choose){
 x.store.dispatch(new AttackAction(x.p.id,attack));
 let q,n=0;
 while((q=x.state.prompts.find(p=>p.result===undefined))){
  assert.ok(++n<20,'prompt loop');const value=choose(q);
  assert.equal(q.validate(value,x.state),true,'invalid '+q.constructor.name);
  x.store.dispatch(new ResolvePromptAction(q.id,value));
 }
}
const {chooseSameTarget,chooseWarning}=require('../simulation/twinleaf/2026-12/agent37-opening-attack-pilot.cjs');
function common(x,q){if(q.constructor.name==='ShuffleDeckPrompt'){const player=x.state.players.find(p=>p.id===q.playerId);return player.deck.cards.map((c,i)=>i);}if(q.constructor.name==='WaitPrompt')return null;throw Error('unexpected '+q.constructor.name);}
test('Smoochum free attack sends two Basic Psychic Energy to ONE benched target in both seats',()=>{for(const seat of [0,1]){const x=fixture(seat,'Smoochum SSP');x.p.bench[0].cards.push(x.card('Shadow Rider Calyrex V CRE'));x.p.bench[1].cards.push(x.card("Lillie's Clefairy ex JTG"));resolveAttack(x,'Happy Kiss',q=>q.constructor.name==='AttachEnergyPrompt'?chooseSameTarget(q,x.state,x.p):common(x,q));assert.deepEqual(x.p.bench.slice(0,2).map(y=>y.energies.cards.length).sort(),[0,2]);}});
test('Sigilyph Warning fills core and attacker bench slots against opposing Pokémon V',()=>{for(const seat of [0,1]){const x=fixture(seat,'Sigilyph SIT 75');x.attach(x.p.active,'Psychic Energy SVE');x.p.deck.cards.push(x.card('Shadow Rider Calyrex V CRE'),x.card('Shadow Rider Calyrex V CRE'),x.card("Lillie's Clefairy ex JTG"),x.card('Latias ex SSP'));resolveAttack(x,'Warning',q=>q.constructor.name==='ChooseCardsPrompt'?chooseWarning(q,x.state,x.p,x.o):common(x,q));assert.equal(x.p.bench.filter(y=>y.getPokemonCard()?.fullName==='Shadow Rider Calyrex V CRE').length,2);assert.equal(x.p.bench.filter(y=>y.getPokemonCard()).length,4);}});
