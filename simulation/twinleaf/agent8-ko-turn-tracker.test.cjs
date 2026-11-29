'use strict';

const test=require('node:test');
const assert=require('node:assert/strict');
const {
  createKnockoutTurnTracker,installStoreKnockoutTurnTracker
}=require('./agent8-ko-turn-tracker.cjs');
const {previousTurnResponseOptions}=
  require('./agent8-ko-supporter-options.cjs');

const GamePhase={PLAYER_TURN:1,ATTACK:2};
class KnockOutEffect{
  constructor(player){
    this.player=player;
    this.target={getPokemonCard:()=>({})};
    this.preventDefault=false;
  }
}
class EndTurnEffect{
  constructor(player){this.player=player;}
}
function player(id){
  return {
    id,DAMAGE_DEALT_MARKER:'DAMAGE_DEALT',
    pokemonKnockedOutLastTurnEntries:[],
    marker:{hasMarker:name=>name==='DAMAGE_DEALT'}
  };
}
function storeAt(turn=0){
  const a=player('A'),b=player('B');
  const state={turn,activePlayer:0,phase:GamePhase.PLAYER_TURN,players:[a,b]};
  const store={
    state,
    reduceEffect(stateArg,effect){
      if(effect instanceof KnockOutEffect&&effect.preventDefault!==true){
        const victim=effect.player;
        const actor=stateArg.players[stateArg.activePlayer];
        if(actor!==victim&&
           [GamePhase.PLAYER_TURN,GamePhase.ATTACK].includes(stateArg.phase)&&
           effect.target.getPokemonCard()){
          victim.pokemonKnockedOutLastTurnEntries.push([]);
          victim.pokemonKnockedOutDuringOpponentsLastTurn=true;
          if(stateArg.phase===GamePhase.ATTACK&&
             victim.marker.hasMarker(victim.DAMAGE_DEALT_MARKER))
            victim.pokemonKnockedOutByAttackDuringOpponentsLastTurn=true;
        }
      }
      if(effect instanceof EndTurnEffect)stateArg.turn++;
      return stateArg;
    }
  };
  return {store,a,b};
}

test('tracker separates a turn-2 KO from the no-KO extra turn 3',()=>{
  const tracker=createKnockoutTurnTracker(0);
  tracker.record({turn:2,victimPlayerId:'B',attackerPlayerId:'A',byAttack:true});
  tracker.completeTurn(2,'A');
  tracker.completeTurn(3,'A');
  assert.deepEqual(tracker.snapshot('B','A',3),[
    {turn:2,victimPlayerId:'B',attackerPlayerId:'A',byAttack:true}
  ]);
  assert.deepEqual(tracker.snapshot('B','A',4),[]);
});

test('mid-turn installation and incomplete or uncertain turns fail closed',()=>{
  const tracker=createKnockoutTurnTracker(2);
  tracker.completeTurn(2,'A');
  assert.equal(tracker.snapshot('B','A',3),null);
  tracker.completeTurn(3,'A');
  assert.deepEqual(tracker.snapshot('B','A',4),[]);
  tracker.markUncertain(4);
  tracker.completeTurn(4,'A');
  assert.equal(tracker.snapshot('B','A',5),null);
});

test('instance Store hook stamps the actual KO turn and restores the reducer',()=>{
  const {store,a,b}=storeAt(0);
  const original=store.reduceEffect;
  const {tracker,uninstall}=installStoreKnockoutTurnTracker(store,{
    KnockOutEffect,EndTurnEffect,GamePhase
  });
  store.state.turn=2;
  store.state.phase=GamePhase.ATTACK;
  store.reduceEffect(store.state,new KnockOutEffect(b));
  store.reduceEffect(store.state,new EndTurnEffect(a));
  store.state.phase=GamePhase.PLAYER_TURN;
  store.reduceEffect(store.state,new EndTurnEffect(a));
  assert.deepEqual(tracker.snapshot('B','A',3),[
    {turn:2,victimPlayerId:'B',attackerPlayerId:'A',byAttack:true}
  ]);
  assert.deepEqual(tracker.snapshot('B','A',4),[]);
  uninstall();
  assert.strictEqual(store.reduceEffect,original);
});

test('a prevented KO effect makes its turn unknown rather than known-empty',()=>{
  const {store,a,b}=storeAt(0);
  const {tracker,uninstall}=installStoreKnockoutTurnTracker(store,{
    KnockOutEffect,EndTurnEffect,GamePhase
  });
  store.state.turn=2;
  store.state.phase=GamePhase.ATTACK;
  const prevented=new KnockOutEffect(b);
  prevented.preventDefault=true;
  store.reduceEffect(store.state,prevented);
  store.reduceEffect(store.state,new EndTurnEffect(a));
  assert.equal(tracker.snapshot('B','A',3),null);
  uninstall();
});

test('non-attack opponent-turn KO is recorded as any but not byAttack',()=>{
  const {store,a,b}=storeAt(0);
  const {tracker,uninstall}=installStoreKnockoutTurnTracker(store,{
    KnockOutEffect,EndTurnEffect,GamePhase
  });
  store.state.turn=3;
  store.state.phase=GamePhase.PLAYER_TURN;
  store.reduceEffect(store.state,new KnockOutEffect(b));
  store.reduceEffect(store.state,new EndTurnEffect(a));
  assert.deepEqual(tracker.snapshot('B','A',4),[
    {turn:3,victimPlayerId:'B',attackerPlayerId:'A',byAttack:false}
  ]);
  uninstall();
});

test('a KO during the opponent extra turn is fresh on the next owner turn',()=>{
  const {store,a,b}=storeAt(0);
  const {tracker,uninstall}=installStoreKnockoutTurnTracker(store,{
    KnockOutEffect,EndTurnEffect,GamePhase
  });
  store.state.turn=3;
  store.state.phase=GamePhase.ATTACK;
  store.reduceEffect(store.state,new KnockOutEffect(b));
  store.reduceEffect(store.state,new EndTurnEffect(a));
  assert.deepEqual(tracker.snapshot('B','A',4),[
    {turn:3,victimPlayerId:'B',attackerPlayerId:'A',byAttack:true}
  ]);
  uninstall();
});

test('KO Supporter alternatives require the exact preceding-turn stamp',()=>{
  const view={
    actorSeat:0,globalTurn:4,decisionKind:'owner-root',
    ownTurnResources:{supporterPlayedTurn:0},
    ownPublic:{deckCount:20,discard:['Basic Psychic Energy']},
    ownHand:['Teammates PRC 141','Raihan EVS 152']
  };
  const receipt={
    actorSeat:0,turn:4,opponentLastTurnTurn:3,
    opponentLastTurnOwnerCertified:true,
    priorOpponentTurnKO:{turn:3,any:true,byAttack:false}
  };
  const basic=()=>true;
  assert.equal(previousTurnResponseOptions(view,receipt,basic).length,2);
  receipt.priorOpponentTurnKO.turn=2;
  assert.deepEqual(previousTurnResponseOptions(view,receipt,basic),[]);
  receipt.priorOpponentTurnKO={any:true,byAttack:true};
  assert.deepEqual(previousTurnResponseOptions(view,receipt,basic),[]);
  receipt.priorOpponentTurnKO={turn:3,any:null,byAttack:null};
  assert.deepEqual(previousTurnResponseOptions(view,receipt,basic),[]);
});


test('opponent extra turn supersedes an earlier KO without carrying stale true',()=>{
  const tracker=createKnockoutTurnTracker(0);
  tracker.record({turn:2,victimPlayerId:'B',attackerPlayerId:'A',byAttack:true});
  tracker.completeTurn(1,'B'); // pre-hook: deliberately outside coverage
  tracker.completeTurn(2,'A'); // opponent KO and Timeless-GX
  tracker.completeTurn(3,'A'); // same opponent extra turn, no KO
  assert.equal(tracker.lastCompletedOpponentTurn('B','A',4),3);
  assert.deepEqual(tracker.snapshotWithTurn('B','A',4),{turn:3,events:[]});
});

test('actor extra turn preserves the last opponent KO, even if not globalTurn-1',()=>{
  const tracker=createKnockoutTurnTracker(0);
  tracker.record({turn:2,victimPlayerId:'A',attackerPlayerId:'B',byAttack:true});
  tracker.completeTurn(2,'B'); // B knocked out A's Pokémon
  tracker.completeTurn(3,'A'); // A took Timeless-GX and an extra turn
  assert.equal(tracker.lastCompletedOpponentTurn('A','B',4),2);
  assert.deepEqual(tracker.snapshotWithTurn('A','B',4),{
    turn:2,events:[{turn:2,victimPlayerId:'A',attackerPlayerId:'B',byAttack:true}]
  });
});

test('missing intermediate owner receipt and mismatched owner fail closed',()=>{
  const tracker=createKnockoutTurnTracker(0);
  tracker.record({turn:2,victimPlayerId:'B',attackerPlayerId:'A',byAttack:true});
  tracker.completeTurn(2,'A');
  assert.equal(tracker.snapshotWithTurn('B','A',4),null); // turn 3 missing
  tracker.completeTurn(3,'A');
  assert.deepEqual(tracker.snapshotWithTurn('B','A',4),{turn:3,events:[]});
  tracker.completeTurn(3,'B'); // conflicting native owner reports
  assert.equal(tracker.snapshotWithTurn('B','A',4),null);
});

test('response options admit a certified older opponent turn on actor extra turn',()=>{
  const view={actorSeat:0,globalTurn:4,decisionKind:'owner-root',
    ownTurnResources:{supporterPlayedTurn:0},
    ownPublic:{deckCount:20,discard:['Basic Psychic Energy']},
    ownHand:['Teammates PRC 141','Raihan EVS 152']};
  const receipt={actorSeat:0,turn:4,opponentLastTurnTurn:2,
    opponentLastTurnOwnerCertified:true,
    priorOpponentTurnKO:{turn:2,any:true,byAttack:true}};
  assert.equal(previousTurnResponseOptions(view,receipt,()=>true).length,2);
  receipt.opponentLastTurnOwnerCertified=false;
  assert.deepEqual(previousTurnResponseOptions(view,receipt,()=>true),[]);
});


test('owner-turn KO uncertainty preserves the last opponent KO, while opponent-turn uncertainty fails closed in both seats',()=>{
  for(const [ownerId,opponentId] of [['A','B'],['B','A']]){
    const tracker=createKnockoutTurnTracker(0);
    tracker.record({turn:2,victimPlayerId:ownerId,attackerPlayerId:opponentId,byAttack:true});
    tracker.completeTurn(2,opponentId);
    // The owner takes an extra turn. A prevented/unrecorded KO attempt by
    // that owner can only concern the opponent's Pokémon.
    tracker.markUncertain(3);
    tracker.completeTurn(3,ownerId);
    assert.deepEqual(tracker.snapshotWithTurn(ownerId,opponentId,4),{
      turn:2,events:[{turn:2,victimPlayerId:ownerId,attackerPlayerId:opponentId,byAttack:true}]
    });
    assert.deepEqual(tracker.audit().uncertainTurns,[3]);
    assert.deepEqual(tracker.audit().uncertainOwnerTurns,[]);
  }
  for(const [ownerId,opponentId] of [['A','B'],['B','A']]){
    const tracker=createKnockoutTurnTracker(0);
    tracker.record({turn:2,victimPlayerId:ownerId,attackerPlayerId:opponentId,byAttack:true});
    tracker.completeTurn(2,opponentId);
    // The same uncertainty on the opponent-owned turn may hide a KO of owner.
    tracker.markUncertain(3);
    tracker.completeTurn(3,opponentId);
    assert.equal(tracker.snapshotWithTurn(ownerId,opponentId,4),null);
  }
});

test('conflicting completed-turn owners remain fail-closed after KO uncertainty is owner-scoped',()=>{
  const tracker=createKnockoutTurnTracker(0);
  tracker.completeTurn(3,'A');
  tracker.completeTurn(3,'B');
  assert.equal(tracker.snapshotWithTurn('B','A',4),null);
  assert.deepEqual(tracker.audit().uncertainTurns,[]);
  assert.deepEqual(tracker.audit().uncertainOwnerTurns,[3]);
});


test('owner-completion uncertainty is distinct from KO uncertainty and always fails closed in both seats',()=>{
  for(const [ownerId,opponentId] of [['A','B'],['B','A']]){
    const tracker=createKnockoutTurnTracker(0);
    tracker.markOwnerUncertain(3);
    tracker.completeTurn(3,ownerId);
    assert.equal(tracker.snapshotWithTurn(ownerId,opponentId,4),null);
    assert.deepEqual(tracker.audit().uncertainTurns,[]);
    assert.deepEqual(tracker.audit().uncertainOwnerTurns,[3]);
  }
});

test('mismatched native EndTurnEffect owner is recorded as owner uncertainty, not KO uncertainty',()=>{
  const {store,a,b}=storeAt(0);
  const {tracker,uninstall}=installStoreKnockoutTurnTracker(store,{
    KnockOutEffect,EndTurnEffect,GamePhase
  });
  store.state.turn=2;
  store.reduceEffect(store.state,new EndTurnEffect(b)); // active actor A, claimed owner B
  tracker.completeTurn(2,a.id); // a later owner receipt must not erase the mismatch
  assert.equal(tracker.snapshotWithTurn(a.id,b.id,3),null);
  assert.deepEqual(tracker.audit().uncertainTurns,[]);
  assert.deepEqual(tracker.audit().uncertainOwnerTurns,[2]);
  uninstall();
});


test('fresh pinned Store turn zero covers the first actual player turn one',()=>{
  const tracker=createKnockoutTurnTracker(0);
  assert.equal(tracker.coveredFromTurn,1);
  tracker.record({turn:1,victimPlayerId:'A',attackerPlayerId:'B',byAttack:true});
  tracker.completeTurn(1,'B');
  assert.deepEqual(tracker.snapshotWithTurn('A','B',2),{
    turn:1,events:[{turn:1,victimPlayerId:'A',attackerPlayerId:'B',byAttack:true}]
  });
});
