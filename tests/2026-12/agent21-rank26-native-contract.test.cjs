'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const policy=require('../../simulation/evaluation/2026-12/agent21-rank26-native-development-policy.cjs');
const protocol=require('../../simulation/evaluation/2026-11/agent49-policy-protocol.cjs');
const {POLICY_VERSION,createPolicy,kind}=policy;
const mkCard=(token,printing,visible=true)=>({kind:'card',token,printing,publicMetadata:{ownerSeat:'actor',sourceZone:'hand',isOwnerVisible:visible,selectionIndex:0}});
const slot=(printing,hp,energies=[],tools=[])=>({printing,hp,damage:0,energies,tools});
const melo=()=>slot('Meloetta ex BLK',200,['Double Colorless Energy SUM','Lightning Energy MEE'],['Technical Machine: Crisis Punch PAF']);
const unown=()=>slot('Unown AOR',60);
function request(seat,observation,prompt,items=[]){
  return {role:'opponent',seat,observation:{actorSeat:seat,decisionKind:prompt?'prompt':'root',phase:1,globalTurn:3,
    ownHand:[],ownPublic:{active:null,bench:[null,null,null,null,null],prizeCount:6},opponentPublic:{active:null,bench:[],prizeCount:6},...observation},
    ...(prompt?{prompt:{actingSeat:seat,source:{sourceKind:'engine'},...prompt}}:{}),
    actionFrontier:{items}};
}
function run(worker,req,expected){
  const out=worker.decideWithAudit(req);
  assert.deepEqual(out.decision,expected);
  assert.deepEqual(protocol.validateDecision(out.decision,req.prompt??null,new Set(req.actionFrontier.items.map(x=>x.token))),expected);
  assert.equal(protocol.validatePolicyAudit(out.policyAudit,req,out.decision,POLICY_VERSION),out.policyAudit);
  return out.policyAudit;
}
test('native Dedenne alias and printed source both enter the exact rank26 roster',()=>{
  assert.equal(kind('Dedenne GX UNB'),'D');
  assert.equal(kind('Dedenne-GX UNB'),'D');
  assert.equal(kind('Dedenne ex PAL'),'');
});
for(const seat of [0,1]){
  const fresh=()=>createPolicy({role:'opponent',seat,policyVersion:POLICY_VERSION,config:{}});
  test('seat '+seat+' setup preserves entry triggers and ignores hidden choices',()=>{
    const req=request(seat,{},{
      promptType:'ChooseCardsPrompt',description:'CHOOSE_STARTING_POKEMONS',
      publicMetadata:{selectionType:'card-combination',minimumCount:1,maximumCount:6,allowCancel:false},
      choices:[mkCard('card:0','Dedenne GX UNB'),mkCard('card:1','Unown AOR'),mkCard('card:2','Meloetta ex BLK'),mkCard('card:3','Unown AOR',false)]});
    run(fresh(),req,{kind:'select-choices',tokens:['card:1','card:2']});
  });
  test('seat '+seat+' only Dedenne GX starter is selectable',()=>{
    const req=request(seat,{},{
      promptType:'ChooseCardsPrompt',description:'CHOOSE_STARTING_POKEMONS',
      publicMetadata:{selectionType:'card-combination',minimumCount:1,maximumCount:1,allowCancel:false},
      choices:[mkCard('card:0','Dedenne GX UNB')]});
    run(fresh(),req,{kind:'select-choices',tokens:['card:0']});
  });
  test('seat '+seat+' engine Prize selection uses opaque legal prize tokens, no identities',()=>{
    const req=request(seat,{},{
      promptType:'ChoosePrizePrompt',publicMetadata:{selectionType:'prize-slots',ownerSeat:'actor',requiredCount:2,allowCancel:false},
      choices:[0,1,2].map(i=>({kind:'prize',token:'prize:'+i,publicMetadata:{ownerSeat:'actor',isOwnerVisible:false}}))});
    run(fresh(),req,{kind:'select-choices',tokens:['prize:0','prize:1']});
  });
  test('seat '+seat+' promote funded Meloetta instead of Unown',()=>{
    const req=request(seat,{ownPublic:{active:null,bench:[unown(),melo()]},opponentPublic:{prizeCount:1,bench:[]}},
      {promptType:'ChoosePokemonPrompt',publicMetadata:{selectionType:'pokemon',minimumCount:1,maximumCount:1,allowCancel:false},
       choices:[['Unown AOR',0],['Meloetta ex BLK',1]].map(([printing,i])=>({kind:'pokemon',token:'pokemon:'+i,printing,publicMetadata:{ownerSeat:'actor',targetZone:'bench',benchIndex:i,isOwnerVisible:true}}))});
    const audit=run(fresh(),req,{kind:'select-choices',tokens:['pokemon:1']});
    assert.ok(audit.evaluations[1].score>audit.evaluations[0].score);
  });
  test('seat '+seat+' promotion refuses a mislabeled or hidden target',()=>{
    const req=request(seat,{ownPublic:{active:null,bench:[unown(),melo()]},opponentPublic:{prizeCount:1,bench:[]}},
      {promptType:'ChoosePokemonPrompt',publicMetadata:{selectionType:'pokemon',minimumCount:1,maximumCount:1,allowCancel:false},
       choices:[{kind:'pokemon',token:'bad:0',printing:'Meloetta ex BLK',publicMetadata:{ownerSeat:'actor',targetZone:'bench',benchIndex:0,isOwnerVisible:true}},
        {kind:'pokemon',token:'bad:1',printing:'Meloetta ex BLK',publicMetadata:{ownerSeat:'actor',targetZone:'bench',benchIndex:1,isOwnerVisible:false}}]});
    run(fresh(),req,{kind:'abstain',reasonCode:'NO_LEGAL_CARD_SET'});
  });
  test('seat '+seat+' actual root Crisis Punch outranks pass when native offers it',()=>{
    const req=request(seat,{phase:2,ownPublic:{active:melo(),bench:[],prizeCount:6},
      opponentPublic:{prizeCount:1,active:slot('Shadow Rider Calyrex V CRE',210),bench:[]}},null,
      [{kind:'pass',token:'action:0'},{kind:'attack',token:'action:1',attackName:'Crisis Punch',
        publicMetadata:{attackCostPayable:true,attackSource:{sourceKind:'active-tool',sourceCardFullName:'Technical Machine: Crisis Punch PAF'}}}]);
    run(fresh(),req,{kind:'select-action',token:'action:1'});
  });
  test('seat '+seat+' wrong actor seat never emits an action',()=>{
    const req=request(seat,{actorSeat:1-seat},null,[{kind:'pass',token:'action:0'}]);
    run(fresh(),req,{kind:'abstain',reasonCode:'ROLE_SEAT_BINDING_MISMATCH'});
  });
}

for(const seat of [0,1]){
  const fresh=()=>createPolicy({role:'opponent',seat,policyVersion:POLICY_VERSION,config:{}});
  const bunnel=slot('Bunnelby PRC',60);
  const energyAction=(printing,zone='active',index=0)=>({kind:'play-card',token:'energy:'+zone,actorPrinting:printing,
    publicMetadata:{targetSeat:'actor',targetZone:zone,targetIndex:index,isOwnerVisible:true}});
  const pass={kind:'pass',token:'pass:0'};
  const board={active:bunnel,bench:[slot('Meloetta ex BLK',200)],discard:['Lightning Energy MEE'],prizeCount:6};
  test('seat '+seat+' Bunnelby fallback uses one Lightning while the other is reserved in discard',()=>{
    const req=request(seat,{phase:2,globalTurn:2,ownHand:['Lightning Energy MEE'],ownPublic:board,
      opponentPublic:{prizeCount:6,active:slot('Shadow Rider Calyrex V CRE',210),bench:[unown()]}},null,[pass,energyAction('Lightning Energy MEE')]);
    run(fresh(),req,{kind:'select-action',token:'energy:active'});
  });
  test('seat '+seat+' Bunnelby does not consume sole remaining Lightning before Meloetta is funded',()=>{
    const req=request(seat,{phase:2,globalTurn:2,ownHand:['Lightning Energy MEE'],ownPublic:{...board,discard:[]},
      opponentPublic:{prizeCount:6,active:slot('Shadow Rider Calyrex V CRE',210),bench:[unown()]}},null,[pass,energyAction('Lightning Energy MEE')]);
    run(fresh(),req,{kind:'select-action',token:'pass:0'});
  });
  test('seat '+seat+' preserve DCE for Meloetta rather than stranding it on Bunnelby',()=>{
    const req=request(seat,{phase:2,globalTurn:2,ownHand:['Double Colorless Energy SUM'],ownPublic:board,
      opponentPublic:{prizeCount:6,active:slot('Shadow Rider Calyrex V CRE',210),bench:[unown()]}},null,[pass,energyAction('Double Colorless Energy SUM'),energyAction('Double Colorless Energy SUM','bench',0)]);
    run(fresh(),req,{kind:'select-action',token:'energy:bench'});
  });
}

test('native actor-26 root inventory counts each physical Basic once',()=>{
  // Actual owner-visible shape from candidate-seat-0 root 19 of run
  // 46626923374. No hidden deck identities or ordering are used.
  const view={globalTurn:1,actorSeat:1,turnSeat:1,
    ownHand:['Rescue Carrier EVS','Damage Pump LOR',"Trainers' Mail ROS",'Hisuian Heavy Ball ASR'],
    ownPublic:{active:{printing:'Bunnelby PRC',evolutionPrintings:['Bunnelby PRC']},
      bench:['Tapu Koko Prism Star TEU','Exeggcute PLF','Exeggcute PLF','Unown AOR'].map(printing=>({printing,evolutionPrintings:[printing]})),
      discard:['Battle VIP Pass FST','Battle VIP Pass FST','Lightning Energy MEE','Battle Compressor PHF'],
      deckCount:41,prizeCount:6}};
  const inv=policy.acquisitionInventory(view);
  assert.equal(inv.status,'K0');assert.equal(inv.size,47);
  assert.equal(inv.pool.M,1);assert.equal(inv.pool.K,0);assert.equal(inv.pool.E,0);assert.equal(inv.pool.U,3);
  assert.equal(policy.acquisitionInventory({...view,ownPublic:{...view.ownPublic,deckCount:40}}),null);
  assert.equal(policy.acquisitionInventory({...view,ownPublic:{...view.ownPublic,
    active:{...view.ownPublic.active,evolutionPrintings:['Bunnelby PRC','Bunnelby PRC']}}}),null);
});
const withAbilities=(printing,hp,abilities=[],energies=[],tools=[])=>({
  ...slot(printing,hp,energies,tools),abilities,
  abilitySuppressions:abilities.map(abilityName=>({abilityName,suppressed:null}))});
test('native Live Debut spelling and null suppression no longer disable a known singleton power line',()=>{
  const view={globalTurn:1,ownHand:['Double Colorless Energy SUM','Technical Machine: Crisis Punch PAF','Float Stone BKT','Tapu Koko Prism Star TEU'],
    ownTurnResources:{energyPlayedTurn:0,retreatedTurn:0},
    ownPublic:{active:withAbilities('Unown AOR',60,['Farewell Letter']),
      bench:[withAbilities('Meloetta ex SV11B',200,['Live Debut'])],discard:['Lightning Energy MEE'],
      stadium:['Risky Ruins MEG'],prizeCount:6,deckCount:40},
    opponentPublic:{active:withAbilities("Lillie's Clefairy ex JTG",190,['Fairy Zone']),bench:[],prizeCount:6}};
  const pw=policy.powerPlan(view);assert.ok(pw);
  assert.ok(pw.result.actions.some(a=>a.kind==='dance'));
  assert.ok(pw.result.actions.some(a=>a.kind==='retreat'));
  assert.equal(policy.powerPlan({...view,opponentPublic:{...view.opponentPublic,
    active:withAbilities('Iron Thorns ex TWM',230,['Initialization'])}}),null);
  assert.equal(policy.powerPlan({...view,ownPublic:{...view.ownPublic,bench:[{
    ...view.ownPublic.bench[0],abilitySuppressions:[{abilityName:'Live Debut',suppressed:true}]}]}}),null);
});
for(const seat of [0,1]){
  const fresh=()=>createPolicy({role:'opponent',seat,policyVersion:POLICY_VERSION,config:{}});
  test('seat '+seat+' known first player starts Squawk and reserves donor entry triggers',()=>{
    const req=request(seat,{turnSeat:seat},{
      promptType:'ChooseCardsPrompt',description:'CHOOSE_STARTING_POKEMONS',
      publicMetadata:{selectionType:'card-combination',minimumCount:1,maximumCount:6,allowCancel:false},
      choices:[mkCard('card:0','Squawkabilly ex PAL'),mkCard('card:1','Unown AOR'),mkCard('card:2','Meloetta ex BLK')]});
    run(fresh(),req,{kind:'select-choices',tokens:['card:0']});
  });
  test('seat '+seat+' deck-direct VIP preserves Egg entry unless Ruins already active',()=>{
    const prompt={source:{sourceKind:'card-effect',sourcePrinting:'Battle VIP Pass FST',effectName:'Battle VIP Pass'},
      promptType:'ChooseCardsPrompt',description:'CHOOSE_POKEMON_TO_BENCH',
      publicMetadata:{selectionType:'card-combination',sourceZone:'deck',ownerSeat:'actor',isOwnerVisible:true,minimumCount:0,maximumCount:2,allowCancel:false},
      choices:[{kind:'card',token:'egg',printing:'Exeggcute PLF',publicMetadata:{sourceZone:'deck',ownerSeat:'actor',isOwnerVisible:true,selectionIndex:0}},
        {kind:'card',token:'koko',printing:'Tapu Koko Prism Star TEU',publicMetadata:{sourceZone:'deck',ownerSeat:'actor',isOwnerVisible:true,selectionIndex:1}},
        {kind:'empty-selection',token:'empty'}]};
    const req=request(seat,{globalTurn:1,ownPublic:{active:unown(),bench:[null,null,null,null,null],prizeCount:6}},prompt);
    run(fresh(),req,{kind:'select-choices',tokens:['koko']});
    const ruins=request(seat,{globalTurn:1,ownPublic:{...req.observation.ownPublic,stadium:['Risky Ruins MEG']}},prompt);
    run(fresh(),ruins,{kind:'select-choices',tokens:['koko','egg']});
  });
}

for(const seat of [0,1]){
  const fresh=()=>createPolicy({role:'opponent',seat,policyVersion:POLICY_VERSION,config:{}});
  const pass={kind:'pass',token:'pass:0'};
  const play=(token,actorPrinting,publicMetadata={})=>({kind:'play-card',token,actorPrinting,publicMetadata});
  const sourceBoard={active:slot('Bunnelby PRC',60),bench:[slot('Tapu Koko Prism Star TEU',130),slot('Exeggcute PLF',30),slot('Exeggcute PLF',30),slot('Meloetta ex BLK',200),null],discard:['Lightning Energy MEE'],stadium:['Risky Ruins MEG'],deckCount:40,prizeCount:6};
  const foe={prizeCount:6,active:slot('Shadow Rider Calyrex V CRE',210),bench:[unown()]};
  test('seat '+seat+' actual stranded root uses final bench slot for Crobat access',()=>{
    const req=request(seat,{phase:2,globalTurn:1,ownHand:['Rescue Carrier EVS','Damage Pump LOR','Quick Ball FST','Battle VIP Pass FST','Battle Compressor PHF'],ownPublic:sourceBoard,opponentPublic:foe},null,[pass,play('ball','Quick Ball FST')]);
    run(fresh(),req,{kind:'select-action',token:'ball'});
  });
  test('seat '+seat+' later Iono recycles stranded combo without wasting DCE',()=>{
    const req=request(seat,{phase:2,globalTurn:9,ownHand:['Iono PAL','Damage Pump LOR','Quick Ball FST','Battle VIP Pass FST','Battle Compressor PHF'],ownPublic:sourceBoard,opponentPublic:foe},null,[pass,play('reset','Iono PAL')]);
    run(fresh(),req,{kind:'select-action',token:'reset'});
  });
  test('seat '+seat+' no premature Crisis Punch Tool after first-turn win is unavailable',()=>{
    const ownPublic={...sourceBoard,active:slot('Bunnelby PRC',60,['Double Colorless Energy SUM'])};
    const req=request(seat,{phase:2,globalTurn:5,ownHand:['Technical Machine: Crisis Punch PAF'],ownPublic,opponentPublic:foe},null,[pass,play('tm','Technical Machine: Crisis Punch PAF',{targetSeat:'actor',targetZone:'active',targetIndex:0})]);
    run(fresh(),req,{kind:'select-action',token:'pass:0'});
  });
}


// Agent16 native four-Pump Egg-start witness (run 46717954013). These are
// actor-visible decision regressions, not natural-deal or native game results.
function eggStartView(){
  const damage=(p,damage)=>({...p,damage});
  return {globalTurn:1,phase:2,ownHand:Array(4).fill('Damage Pump LOR'),
    ownTurnResources:{energyPlayedTurn:1,retreatedTurn:0},
    ownPublic:{active:slot('Exeggcute PLF',30),bench:[
      damage(withAbilities('Meloetta ex SV11B',200,['Live Debut'],
        ['Double Colorless Energy SUM','Lightning Energy MEE'],['Technical Machine: Crisis Punch PAF']),20),
      null,damage(slot('Squawkabilly ex PAL',160),20),damage(slot('Exeggcute PLF',30),20),
      damage(slot('Bunnelby PRC',60),20)],discard:[],stadium:['Risky Ruins MEG'],prizeCount:6,deckCount:40},
    opponentPublic:{active:slot('Shadow Rider Calyrex V CRE',210),bench:[],prizeCount:6}};
}
const pumpRoot={kind:'play-card',token:'pump',actorPrinting:'Damage Pump LOR'};
const pumpPass={kind:'pass',token:'pass'};
for(const seat of [0,1]){
  const fresh=()=>createPolicy({role:'opponent',seat,policyVersion:POLICY_VERSION,config:{}});
  test('seat '+seat+' funded bench Meloetta with Active Egg has a certified four-Pump donation route',()=>{
    const view=eggStartView();
    const line=policy.jointPlan(view);
    assert.ok(line);assert.equal(line.power.requiresPromotion,true);
    assert.equal(line.power.actions.length,0);assert.equal(line.donation.pumpsUsed,4);
    assert.equal(line.donation.donated,5);
    assert.ok(line.donation.actions.some(a=>a.promoted==='bench:0'&&a.knocked.includes('active:0')));
    const worker=fresh();
    run(worker,request(seat,view,null,[pumpPass,pumpRoot]),{kind:'select-action',token:'pump'});
    const step=line.donation.actions[0];
    const coord=id=>{const [z,i]=id.split(':');return [z,Number(i)];};
    const [sourceZone,sourceIndex]=coord(step.from);
    const targets=step.moves.flatMap(m=>Array(m.counters).fill(coord(m.id)));
    assert.equal(targets.length,2);
    const correct={kind:'damage',token:'right',publicMetadata:{sourceZone,sourceIndex,amount:2,selectedCount:2,
      targetZone:targets[0][0],targetIndex:targets[0][1],secondTargetZone:targets[1][0],secondTargetIndex:targets[1][1],
      ownerSeat:'actor',isOwnerVisible:true}};
    const wrong={...correct,token:'wrong',publicMetadata:{...correct.publicMetadata,targetZone:'bench',targetIndex:3,secondTargetZone:'bench',secondTargetIndex:3}};
    const prompt={promptType:'MoveDamagePrompt',description:'MOVE_DAMAGE',
      source:{sourceKind:'card-effect',sourcePrinting:'Damage Pump LOR',effectName:'Damage Pump'},
      publicMetadata:{selectionType:'damage-move',ownerSeat:'actor',allowCancel:false},choices:[wrong,correct]};
    run(worker,request(seat,{...view,ownHand:view.ownHand.slice(1)},prompt),{kind:'select-choice',token:'right'});
  });
  test('seat '+seat+' replan after first Pump and promote funded Meloetta before all donations finish',()=>{
    const view=eggStartView(), first=policy.jointPlan(view).donation.actions[0];
    const [zone,index]=first.from.split(':');assert.equal(zone,'bench');
    view.ownPublic.bench[Number(index)].damage-=20;
    view.ownPublic.active.damage=20;
    view.ownHand.pop();view.ownPublic.discard.push('Damage Pump LOR');
    const line=policy.jointPlan(view);assert.ok(line);
    assert.equal(line.donation.pumpsUsed,3);
    const worker=fresh();run(worker,request(seat,view,null,[pumpPass,pumpRoot]),{kind:'select-action',token:'pump'});
    const funded=view.ownPublic.bench[0];
    const after={...view,ownPublic:{...view.ownPublic,active:null,bench:[funded,null,view.ownPublic.bench[2],null,view.ownPublic.bench[4]]},
      opponentPublic:{...view.opponentPublic,prizeCount:4}};
    const promotion={promptType:'ChoosePokemonPrompt',publicMetadata:{selectionType:'pokemon',minimumCount:1,maximumCount:1,allowCancel:false},
      choices:[0,2,4].map(i=>({kind:'pokemon',token:'pokemon:'+i,printing:after.ownPublic.bench[i].printing,
        publicMetadata:{ownerSeat:'actor',targetZone:'bench',benchIndex:i,isOwnerVisible:true}}))};
    run(worker,request(seat,after,promotion),{kind:'select-choices',tokens:['pokemon:0']});
  });
}
test('starting Egg branch refuses missing Pump, absent Ruins, multi-Pokemon opposition and explicit Debut suppression',()=>{
  let v=eggStartView();v.ownHand.pop();assert.equal(policy.jointPlan(v),null);
  v=eggStartView();v.ownPublic.stadium=[];assert.equal(policy.jointPlan(v),null);
  v=eggStartView();v.opponentPublic.bench=[unown()];assert.equal(policy.jointPlan(v),null);
  v=eggStartView();v.ownPublic.bench[0].abilitySuppressions=[{abilityName:'Live Debut',suppressed:true}];assert.equal(policy.jointPlan(v),null);
});
