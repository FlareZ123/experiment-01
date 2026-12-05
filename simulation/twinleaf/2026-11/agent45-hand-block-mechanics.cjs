'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {initializeCards}=require('../headless.cjs');
const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
const {Store}=native('game/store/store'),{Player}=native('game/store/state/player');
const {PokemonCardList}=native('game/store/state/pokemon-card-list'),{CardList}=native('game/store/state/card-list');
const {GamePhase}=native('game/store/state/state'),{Format}=native('game/store/card/card-types');
const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
const {StateUtils}=native('game/store/state-utils');
const {IS_ABILITY_BLOCKED}=native('game/store/prefabs/prefabs');
const TARGET={player:PlayerType.BOTTOM_PLAYER,slot:SlotType.ACTIVE,index:0};
const manager=initializeCards();
function runArm(seat,stadiumOwner,special,suppress=false){
 let next=500000;
 const card=n=>{const c=manager.getCardByName(n);assert.ok(c,'Missing '+n);c.id=next++;return c;};
 const store=new Store({onStateChange(){}}),s=store.state;
 const owner=new Player(),source=new Player();owner.id=101;source.id=202;owner.name='Hand Block fixture';source.name='Regidrago fixture';
 s.players=seat===0?[owner,source]:[source,owner];s.activePlayer=1-seat;s.turn=4;s.phase=GamePhase.PLAYER_TURN;s.gameSettings.format=Format.EXPANDED;
 owner.active.cards.push(card('Shadow Rider Calyrex V CRE'));
 source.active.cards.push(card('Regidrago V SIT'));
 const bin=card('Binacle LOR'),barb=card('Barbaracle FCO'),bench=new PokemonCardList();
 bench.cards.push(bin,barb);bench.pokemonPlayedTurn=1;owner.bench.push(bench);
 if(stadiumOwner==='owner')owner.stadium.cards.push(card('Brooklet Hill GRI'));
 if(stadiumOwner==='source')source.stadium.cards.push(card('Brooklet Hill GRI'));
 if(suppress){const g=new PokemonCardList(),tr=card('Trubbish BKP'),ga=card('Garbodor BKP'),tool=card('Float Stone BKT');g.cards.push(tr,ga,tool);g.tools.push(tool);g.pokemonPlayedTurn=1;source.bench.push(g);}
 for(const p of [owner,source]){
  for(let i=0;i<6;i++){const prize=new CardList();prize.cards.push(card('Psychic Energy SVE'));p.prizes.push(prize);}
  for(let i=0;i<5;i++)p.deck.cards.push(card('Psychic Energy SVE'));
 }
 const e=card(special?'Double Dragon Energy ROS':'Grass Energy SVE');source.hand.cards.push(e);
 const before={stadium:StateUtils.getStadiumCard(s)?.fullName??null,ownerStadium:owner.stadium.cards.map(c=>c.fullName),abilityBlocked:IS_ABILITY_BLOCKED(store,s,owner,barb,barb.powers.find(q=>q.name==='Hand Block'))};
 let error=null;try{store.dispatch(new PlayCardAction(source.id,0,TARGET));}catch(e){error=String(e?.message??e);}
 const attached=source.active.energies.cards.includes(e)&&!source.hand.cards.includes(e);
 const retained=source.hand.cards.includes(e)&&!source.active.energies.cards.includes(e);
 const expected=!(stadiumOwner==='owner'&&special&&!suppress);
 return {seat,stadiumOwner,special,suppress,before,attached,retained,error,expected,pass:expected?attached:retained};
}
const fix=require('./agent45-hand-block-paper-hook.cjs').installHandBlockPaperHook();
const rows=[];
for(const seat of [0,1])for(const st of ['owner','source','none'])for(const special of [true,false]){
 try{rows.push(runArm(seat,st,special));}catch(e){rows.push({seat,stadiumOwner:st,special,pass:false,error:String(e?.stack??e)});}
}
for(const seat of [0,1]){try{rows.push(runArm(seat,'owner',true,true));}catch(e){rows.push({seat,suppress:true,pass:false,error:String(e?.stack??e)});}}
fix.restore();
const result={hookAudit:fix.audit,schema:'hand-block-manual-attachment-native-v1',scope:'constructed Store positions, not complete games',passed:rows.filter(r=>r.pass).length,attempted:rows.length,rows,gameActions:Object.keys(native('game/store/actions/game-actions')).filter(x=>/stadium|ability/i.test(x))};
process.stdout.write(JSON.stringify(result,null,2)+'\n');
if(result.passed!==rows.length)process.exitCode=1;
