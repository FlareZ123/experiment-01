'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {initializeCards}=require('../headless.cjs');
const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
const {Store}=native('game/store/store'),{Player}=native('game/store/state/player');
const {PokemonCardList}=native('game/store/state/pokemon-card-list'),{CardList}=native('game/store/state/card-list');
const {GamePhase}=native('game/store/state/state'),{Format}=native('game/store/card/card-types');
const {AttackAction}=native('game/store/actions/game-actions');
const {IS_ABILITY_BLOCKED}=native('game/store/prefabs/prefabs');
const manager=initializeCards();
function stage(seat,mode,taxes,units,suppress=false,basic=false,own=false){
 let next=600000;
 const card=n=>{const c=manager.getCardByName(n);assert.ok(c,'Missing '+n);c.id=next++;return c;};
 const store=new Store({onStateChange(){}}),s=store.state,source=new Player(),owner=new Player();source.id=101;owner.id=202;
 s.players=seat===0?[source,owner]:[owner,source];s.activePlayer=seat;s.turn=5;s.phase=GamePhase.PLAYER_TURN;s.gameSettings.format=Format.EXPANDED;
 source.active.cards.push(card('Regidrago V SIT'));if(!basic)source.active.cards.push(card('Regidrago VSTAR SIT'));
 source.active.pokemonPlayedTurn=1;
 owner.active.cards.push(card('Shadow Rider Calyrex V CRE'));
 const taxOwner=own?source:owner;
 for(let i=0;i<taxes;i++){
  const t=mode==='espathra'&&i===0?owner.active:new PokemonCardList();
  if(mode==='espathra'&&i===0)t.cards.length=0;
  t.cards.push(card(mode==='ariados'?'Spinarak SIT 3':'Flittle PAR'),card(mode==='ariados'?'Ariados SIT 4':'Espathra ex PAF'));t.pokemonPlayedTurn=1;
  if(t!==owner.active)taxOwner.bench.push(t);
 }
 if(suppress){const g=new PokemonCardList(),tr=card('Trubbish BKP'),ga=card('Garbodor BKP'),tool=card('Float Stone BKT');g.cards.push(tr,ga,tool);g.tools.push(tool);g.pokemonPlayedTurn=1;source.bench.push(g);}
 for(const e of (basic?Array.from({length:units},()=> 'Grass Energy SVE'):['Grass Energy SVE','Grass Energy SVE','Fire Energy SVE',...Array.from({length:Math.max(0,units-3)},()=> 'Grass Energy SVE')])){const c=card(e);source.active.cards.push(c);source.active.energies.cards.push(c);}
 source.discard.cards.push(card('Giratina VSTAR LOR'));
 for(const p of [owner,source]){for(let i=0;i<6;i++){const prize=new CardList();prize.cards.push(card('Psychic Energy SVE'));p.prizes.push(prize);}for(let i=0;i<8;i++)p.deck.cards.push(card('Psychic Energy SVE'));}
 const attack=basic?'Celestial Roar':'Apex Dragon';
 let error=null;try{store.dispatch(new AttackAction(source.id,attack));}catch(e){error=String(e?.message??e);}
 const expected=units>=(basic?1:3)+(taxes&&!suppress&&!own&&(mode==='espathra'||!basic)?1:0);
 const accepted=!error;
 return {seat,mode,taxes,units,suppress,basic,own,expected,accepted,error,pass:expected?accepted:error==='NOT_ENOUGH_ENERGY',pending:s.prompts.filter(p=>p.result===undefined).map(p=>p.constructor.name)};
}
const rows=[];
for(const seat of [0,1])for(const a of [
 ['ariados',0,3],['ariados',1,3],['ariados',1,4],['ariados',2,4],['ariados',1,3,true],['ariados',1,1,false,true],['ariados',1,3,false,false,true],
 ['espathra',0,3],['espathra',1,3],['espathra',1,4],['espathra',1,3,true],['espathra',1,1,false,true],['espathra',1,2,false,true]
]){try{rows.push(stage(seat,...a));}catch(e){rows.push({seat,case:a,pass:false,error:String(e?.stack??e)});}}
const result={schema:'agent45-tax-native-v1',scope:'constructed native attack dispatch, not match outcomes',passed:rows.filter(r=>r.pass).length,attempted:rows.length,rows};
console.log(JSON.stringify(result,null,2));if(result.passed!==rows.length)process.exitCode=1;
