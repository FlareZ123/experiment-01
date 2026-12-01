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
