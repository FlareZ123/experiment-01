'use strict';

const assert = require('node:assert/strict');
const {planElectroRainDamage} =
  require('../simulation/twinleaf/raichu-prize-allocation-resolver.cjs');

/** A pure public-board test double, without vendor engine or private zones. */
function caseState({sight=true, jamming=false, budget=16}={}) {
  const codes={attackPhase:3, opponentSide:1, activeSlot:1, benchSlot:2};
  const mkPokemon=(name,hp,tags)=>({fullName:name,hp,tags});
  const mkSlot=(pokemon)=>({
    hp:pokemon.hp,
    hpBonus:0,
    damage:0,
    tools:[],
    denyPrizesIfKnockedOutNextTurn:false,
    extraPrizesIfKnockedOutNextTurn:0,
    getPokemonCard:()=>pokemon
  });
  const own = {
    id:101,
    active: {
      tools:sight?[{fullName:'Telescopic Sight VIV'}]:[],
      getPokemonCard:()=>mkPokemon('Alolan Raichu UNM',110,[])
    },
    stadium:{cards:[]},
    getPrizeLeft:()=>6
  };
  const opp = {
    id:202,
    active:mkSlot(mkPokemon('Shadow Rider Calyrex V CRE',210,['V'])),
    bench:[
      mkSlot(mkPokemon('Shadow Rider Calyrex VMAX CRE',320,['VMAX'])),
      mkSlot(mkPokemon('Shadow Rider Calyrex V CRE',210,['V']))
    ],
    stadium:{cards:jamming?[{name:'Jamming Tower'}]:[]},
    forEachPokemon(_side,callback) {
      const all=[{list:this.active,slot:1,index:0},
        ...this.bench.map((list,index)=>({list,slot:2,index}))];
      for(const row of all) {
        callback(row.list,row.list.getPokemonCard(),
          {player:1,slot:row.slot,index:row.index});
      }
    }
  };
  const state={phase:3,players:[own,opp]};
  const totalDamage=budget*30;
  const targets=[
    {player:1,slot:1,index:0},
    {player:1,slot:2,index:0},
    {player:1,slot:2,index:1}
  ];
  const hp=[210,320,210];
  const prompt={
    playerId:101,playerType:1,damage:totalDamage,
    options:{damageMultiple:30,blocked:[]},
    slots:[1,2],
    maxAllowedDamage:targets.map((target,index)=>({
      target,damage:hp[index]+totalDamage
    })),
    validate(result){
      return result.every(row=>row.damage>0 && row.damage%30===0 &&
        targets.some(t=>t.player===row.target.player &&
        t.slot===row.target.slot && t.index===row.target.index)) &&
        result.reduce((sum,row)=>sum+row.damage,0)===totalDamage;
    }
  };
  return {state,own,prompt,codes};
}

function test() {
  const full=caseState();
  const plan=planElectroRainDamage(full.state,full.own,full.prompt,full.codes);
  assert.deepEqual(plan.map(({target,damage}) =>
    [target.slot,target.index,damage]), [[2,0,300],[2,1,180]]);

  const noSight=caseState({sight:false});
  const without=planElectroRainDamage(noSight.state,noSight.own,noSight.prompt,noSight.codes);
  assert.ok(without);
  assert.notDeepEqual(without,plan);
  assert.equal(without.reduce((sum,row)=>sum+row.damage,0),480);

  const jamming=caseState({jamming:true});
  const disabled=planElectroRainDamage(jamming.state,jamming.own,jamming.prompt,jamming.codes);
  assert.deepEqual(disabled,without);

  const activeJammer=caseState();
  activeJammer.state.players[1].active.tools.push({
    name:'Tool Jammer',fullName:'Tool Jammer BST'
  });
  const jammed=planElectroRainDamage(activeJammer.state,
    activeJammer.own,activeJammer.prompt,activeJammer.codes);
  assert.deepEqual(jammed,without,
    'Opponent Active Tool Jammer suppresses Sight bonus');

  const benchedJammer=caseState();
  benchedJammer.state.players[1].bench[0].tools.push({
    name:'Tool Jammer',fullName:'Tool Jammer BST'
  });
  assert.deepEqual(planElectroRainDamage(benchedJammer.state,
    benchedJammer.own,benchedJammer.prompt,benchedJammer.codes),plan,
    'Benched Tool Jammer is not active');

  const notRaichu=caseState();
  notRaichu.own.active.getPokemonCard=()=>
    ({fullName:'Crobat V DAA',hp:180,tags:['V']});
  assert.equal(planElectroRainDamage(notRaichu.state,notRaichu.own,
    notRaichu.prompt,notRaichu.codes),null);

  // Source-field threat: nine published Regidrago lists contain the
  // 280-HP VSTAR and 220-HP V. With Sight, 9+7 damage packets
  // can take both from the Bench if the Active remains too costly.
  const regidrago=caseState();
  const opposing=regidrago.state.players[1];
  const regCards=[
    {fullName:'Regidrago VSTAR SIT',hp:280,tags:['VSTAR']},
    {fullName:'Regidrago VSTAR SIT',hp:280,tags:['VSTAR']},
    {fullName:'Regidrago V SIT',hp:220,tags:['V']}
  ];
  [opposing.active,...opposing.bench].forEach((slot,index) => {
    slot.hp=regCards[index].hp;
    slot.getPokemonCard=()=>regCards[index];
    regidrago.prompt.maxAllowedDamage[index].damage=
      regCards[index].hp+regidrago.prompt.damage;
  });
  const regSplit=planElectroRainDamage(regidrago.state,regidrago.own,
    regidrago.prompt,regidrago.codes);
  assert.deepEqual(regSplit.map(({target,damage})=>
    [target.slot,target.index,damage]),[[2,0,270],[2,1,210]]);

  // A Regidrago that copied Hisuian Goodra VSTAR's Rolling Iron may
  // survive the apparent KO: 300 printed damage minus 80 is only 220.
  const rollingIron=caseState({budget:10});
  const rollingBoard=rollingIron.state.players[1];
  rollingBoard.bench=[];
  rollingBoard.active.hp=280;
  rollingBoard.active.getPokemonCard=()=>
    ({fullName:'Regidrago VSTAR SIT',hp:280,tags:['VSTAR']});
  rollingIron.prompt.maxAllowedDamage[0].damage=580;
  assert.ok(planElectroRainDamage(rollingIron.state,rollingIron.own,
    rollingIron.prompt,rollingIron.codes),
    'Unprotected VSTAR can be knocked out by 300');
  rollingBoard.active.damageReductionNextTurn=80;
  assert.equal(planElectroRainDamage(rollingIron.state,rollingIron.own,
    rollingIron.prompt,rollingIron.codes),null,
    'Rolling Iron 80 reduction prevents the 300-damage KO claim');

  const waveVeil=caseState();
  const manaphy={
    name:'Manaphy',fullName:'Manaphy BRS',hp:70,tags:[],
    powers:[{name:'Wave Veil'}]
  };
  waveVeil.state.players[1].bench.push({
    hp:70,hpBonus:0,damage:0,tools:[],
    getPokemonCard:()=>manaphy
  });
  const waveTarget=planElectroRainDamage(waveVeil.state,waveVeil.own,
    waveVeil.prompt,waveVeil.codes);
  assert.ok(waveTarget?.length);
  assert.ok(waveTarget.every(row=>row.target.slot===1),
    'Wave Veil must exclude all Benched targets, preserving Active only');
  waveVeil.prompt.options.blocked.push({player:1,slot:1,index:0});
  assert.equal(planElectroRainDamage(waveVeil.state,waveVeil.own,
    waveVeil.prompt,waveVeil.codes),null,
    'With protected Bench and unavailable Active, fall back safely');

  const mrMime={
    name:'Mr. Mime',fullName:'Mr. Mime PLF',hp:70,tags:[],
    powers:[{name:'Bench Barrier'}]
  };
  const mimeBench=caseState();
  mimeBench.state.players[1].bench.push({
    hp:70,hpBonus:0,damage:0,tools:[],
    getPokemonCard:()=>mrMime
  });
  const mimeBenchPlan=planElectroRainDamage(mimeBench.state,mimeBench.own,
    mimeBench.prompt,mimeBench.codes);
  assert.ok(mimeBenchPlan?.length);
  assert.ok(mimeBenchPlan.every(row=>row.target.slot===1),
    'Aichi rank-2 Mr. Mime prevents projected Bench damage only');

  const mimeActive=caseState();
  mimeActive.state.players[1].active.getPokemonCard=()=>mrMime;
  mimeActive.state.players[1].active.hp=70;
  mimeActive.prompt.maxAllowedDamage[0].damage=550;
  const mimeActivePlan=planElectroRainDamage(mimeActive.state,mimeActive.own,
    mimeActive.prompt,mimeActive.codes);
  assert.ok(mimeActivePlan?.length);
  assert.ok(mimeActivePlan.every(row=>row.target.slot===1),
    'An Active Bench Barrier Pokemon itself still takes attack damage');

  const pidgeotBehindMime=caseState({budget:10,sight:false});
  const barrierBoard=pidgeotBehindMime.state.players[1];
  barrierBoard.active.hp=280;
  barrierBoard.active.getPokemonCard=()=>({
    name:'Pidgeot ex',fullName:'Pidgeot ex OBF',hp:280,
    tags:['ex'],weakness:[{type:4}],resistance:[]
  });
  pidgeotBehindMime.prompt.maxAllowedDamage[0].damage=580;
  barrierBoard.bench.push({
    hp:70,hpBonus:0,damage:0,tools:[],getPokemonCard:()=>mrMime
  });
  const openActive=planElectroRainDamage(pidgeotBehindMime.state,
    pidgeotBehindMime.own,pidgeotBehindMime.prompt,
    pidgeotBehindMime.codes);
  assert.deepEqual(openActive.map(({target,damage})=>
    [target.slot,target.index,damage]),[[1,0,300]],
    'Ten printed packets KO Active Pidgeot without harming barrier-protected Bench');

  // Rank 2 carries Stoutland BCR122 (140 HP, Active Sentinel lock)
  // and Mr. Mime PLF47. A Benched Bench Barrier must not veto a
  // five-packet KO of an unprotected Active Stoutland.
  const stoutlandBehindMime=caseState({budget:5,sight:false});
  const lockBoard=stoutlandBehindMime.state.players[1];
  lockBoard.active.hp=140;
  lockBoard.active.getPokemonCard=()=>({
    name:'Stoutland',fullName:'Stoutland BCR',hp:140,
    tags:[],weakness:[{type:5}],resistance:[]
  });
  stoutlandBehindMime.prompt.maxAllowedDamage[0].damage=290;
  lockBoard.bench.push({
    hp:70,hpBonus:0,damage:0,tools:[],getPokemonCard:()=>mrMime
  });
  const exposedLock=planElectroRainDamage(stoutlandBehindMime.state,
    stoutlandBehindMime.own,stoutlandBehindMime.prompt,
    stoutlandBehindMime.codes);
  assert.deepEqual(exposedLock.map(({target,damage})=>
    [target.slot,target.index,damage]),[[1,0,150]],
    'Benched Mr. Mime must leave a five-packet Active Stoutland KO');

  // Alolan Raichu UNM: Electro Rain ignores Weakness and Resistance.
  // Pidgeot ex OBF has 280 HP and Lightning Weakness, but five packets
  // remain 150 attack damage and cannot KO it.
  const flying=caseState({budget:5,sight:false});
  flying.state.players[1].bench=[];
  flying.state.players[1].active.hp=280;
  flying.state.players[1].active.getPokemonCard=()=>({
    name:'Pidgeot ex',fullName:'Pidgeot ex OBF',hp:280,
    tags:['ex'],weakness:[{type:4}],resistance:[{type:4,value:-30}]
  });
  flying.prompt.maxAllowedDamage[0].damage=430;
  assert.equal(planElectroRainDamage(flying.state,
    flying.own,flying.prompt,flying.codes),null,
    'Five packets cannot exploit Pidgeot Lightning Weakness');

  const enough=caseState({budget:10,sight:false});
  enough.state.players[1].bench=[];
  enough.state.players[1].active.hp=280;
  enough.state.players[1].active.getPokemonCard=
    flying.state.players[1].active.getPokemonCard;
  enough.prompt.maxAllowedDamage[0].damage=580;
  const ten=planElectroRainDamage(enough.state,
    enough.own,enough.prompt,enough.codes);
  assert.deepEqual(ten.map(({target,damage})=>
    [target.slot,target.index,damage]),[[1,0,300]],
    'Ten printed packets are enough independent of Weakness or Resistance');
  const penguin=caseState({budget:4,sight:false});
  penguin.state.players[1].bench=[];
  penguin.state.players[1].active.hp=210;
  penguin.state.players[1].active.getPokemonCard=()=>({
    name:'Empoleon V',fullName:'Empoleon V BST',hp:210,
    tags:['V'],weakness:[{type:4}],resistance:[]
  });
  penguin.prompt.maxAllowedDamage[0].damage=330;
  assert.equal(planElectroRainDamage(penguin.state,
    penguin.own,penguin.prompt,penguin.codes),null,
    'Four packets cannot exploit Empoleon V Lightning Weakness');

  // A full damage budget can need several recipients when each
  // individual native target limit is smaller than the remainder.
  const capped=caseState({budget:9,sight:false});
  capped.state.players[1].active.hp=60;
  capped.state.players[1].active.getPokemonCard=()=>({
    name:'Shadow Rider Calyrex V',fullName:'Shadow Rider Calyrex V CRE',
    hp:60,tags:['V']
  });
  const caps=[60,120,120];
  capped.prompt.maxAllowedDamage.forEach((row,i)=>{
    row.damage=caps[i];
  });
  const validate=capped.prompt.validate;
  capped.prompt.validate=(rows,state)=>
    validate(rows,state)&&rows.every(({target,damage})=>{
      const i=target.slot===1?0:target.index+1;
      return damage<=capped.prompt.maxAllowedDamage[i].damage;
    });
  const split=planElectroRainDamage(capped.state,capped.own,
    capped.prompt,capped.codes);
  assert.deepEqual(split?.map(({target,damage})=>
    [target.slot,target.index,damage]),
    [[1,0,60],[2,0,120],[2,1,90]],
    'Remainder must fit multiple capped recipients');
  capped.prompt.maxAllowedDamage[2].damage=60;
  assert.equal(planElectroRainDamage(capped.state,capped.own,
    capped.prompt,capped.codes),null,
    'Aggregate capacity below the budget must fail closed');

  const insufficient=caseState({budget:1});
  assert.equal(planElectroRainDamage(insufficient.state,insufficient.own,
    insufficient.prompt,insufficient.codes),null);
  return {full,without,disabled};
}

const result=test();
console.log(JSON.stringify({
  passed:true,
  multiTargetResult:result.full.prompt.damage,
  noToolDamageRows:result.without,
  jammingTowerRows:result.disabled,
  warning:'Pure projected policy math, not a pinned attack or win-rate test'
},null,2));

// Native T4 rank17 diagnostic: twelve packets can take 3 Prizes either
// from Girafarig + Clefairy or from a Shadow Rider VMAX. Compare tie-breaks.
const engineCase=caseState({sight:false,budget:12});
const engineOpp=engineCase.state.players[1];
const targets=[{name:'Shadow Rider Calyrex VMAX',hp:320,tags:['VMAX']},{name:'Girafarig',hp:90,tags:[]},{name:"Lillie's Clefairy ex",hp:190,tags:['ex']}];
[engineOpp.active,...engineOpp.bench].forEach((slot,i)=>{const c=targets[i];slot.hp=c.hp;slot.getPokemonCard=()=>({...c,fullName:c.name});slot.energies={cards:i===0?[{}]:[]};engineCase.prompt.maxAllowedDamage[i].damage=c.hp+360;});
const stock=planElectroRainDamage(engineCase.state,engineCase.own,engineCase.prompt,engineCase.codes);
const enginePlan=planElectroRainDamage(engineCase.state,engineCase.own,engineCase.prompt,{...engineCase.codes,enginePriority:true});
assert.ok(stock.some(r=>r.target.slot===2&&r.target.index===0&&r.damage>=90));
assert.ok(enginePlan.some(r=>r.target.slot===1&&r.damage>=330));
assert.equal(enginePlan.reduce((s,r)=>s+r.damage,0),360);
console.log('Engine-removal tie break passed');
