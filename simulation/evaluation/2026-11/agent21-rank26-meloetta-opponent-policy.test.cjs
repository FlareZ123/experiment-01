'use strict';
// Synthetic actor-view and prompt projection regression suite; no native fixture game.
const assert=require('node:assert/strict');
const test=require('node:test');
const A=require('./agent21-rank26-meloetta-opponent-policy.cjs');
const V=require('./agent49-policy-protocol.cjs');
const P=require('./agent36-prompt-projection.cjs');
const card=(printing,damage=0,hp=60,extra={})=>({printing,damage,hp,energies:[],tools:[],abilities:[],abilitySuppressions:[],printed:{resistance:[]},...extra});
function funded(){
 return {actorSeat:0,globalTurn:1,ownHand:["Damage Pump LOR","Damage Pump LOR","Damage Pump LOR"],ownPublic:{active:card("Meloetta ex BLK",0,200,{energies:["Double Colorless Energy SUM","Lightning Energy"],tools:["Technical Machine: Crisis Punch PAF"],abilitySuppressions:[{abilityName:"Debut Performance",suppressed:false}]}),bench:[card("Exeggcute PLF",20,30),card("Exeggcute PLF",20,30),card("Unown AOR",20),card("Dedenne-GX UNB",20,160)],stadium:["Risky Ruins MEG"],discard:[],deckCount:30,prizeCount:6,publicTurnRestrictions:{}},opponentPublic:{active:card("Shadow Rider Calyrex V CRE",0,210),bench:[],prizeCount:6,stadium:[]},ownTurnResources:{energyPlayedTurn:1,retreatedTurn:1}};
}
function policy(){return A.createPolicy({role:'opponent',seat:0,policyVersion:A.POLICY_VERSION,config:{}})}
const req=(o,rows,prompt)=>({role:'opponent',seat:0,observation:o,actionFrontier:{items:rows},...(prompt?{prompt}:{})});
const attack={kind:'attack',token:'finish',attackName:'Crisis Punch',publicMetadata:{attackCostPayable:true,attackSource:{sourceKind:'active-tool',sourceCardFullName:'Technical Machine: Crisis Punch PAF'}}};
const slots=o=>[{zone:'active',index:0,p:o.ownPublic.active},...o.ownPublic.bench.map((p,index)=>({zone:'bench',index,p}))].filter(x=>x.p);
const rootRows=o=>[...o.ownHand.map((actorPrinting,handIndex)=>({kind:'play-card',actorPrinting,token:'h'+handIndex,publicMetadata:{handIndex}})),...o.ownPublic.discard.map((actorPrinting,sourceIndex)=>({kind:'use-ability',actorPrinting,token:'d'+sourceIndex,publicMetadata:{sourceZone:'discard',sourceIndex,sourceSeat:'actor',abilityName:'Propagation'}})),{kind:'pass',token:'pass'},...(o.opponentPublic.prizeCount===1?[attack]:[])];
class EnergyCard{constructor(name){this.name=name;this.fullName=name;this.energyType=1;this.provides=[name==='Lightning Energy'?2:3];}}
const native={EnergyCard,EnergyType:{BASIC:1},SuperType:{ENERGY:2},CardType:{LIGHTNING:2,PSYCHIC:3},PlayerType:{BOTTOM_PLAYER:1,TOP_PLAYER:2},SlotType:{ACTIVE:1,BENCH:2}};
const c=fullName=>({fullName,name:fullName});
const mkSlot=(pokemon,damage=0)=>({cards:pokemon?[pokemon]:[],getPokemonCard(){return pokemon},damage,energies:{cards:[]},tools:[]});
function fixture(o=funded()){
 const pump=c('Damage Pump LOR'),koko=c('Tapu Koko Prism Star TEU');
 const owner={id:1,active:mkSlot(c(o.ownPublic.active.printing),o.ownPublic.active.damage),bench:o.ownPublic.bench.map(p=>p?mkSlot(c(p.printing),p.damage):mkSlot(null)),hand:{cards:[pump]},discard:{cards:[new EnergyCard('Lightning Energy')]},deck:{cards:[]},prizes:[]};
 const other={id:2,active:mkSlot(c('Shadow Rider Calyrex V CRE')),bench:[],hand:{cards:[]},deck:{cards:[]},discard:{cards:[]},prizes:[]};
 const state={phase:2,players:[owner,other]};
 return {pump,koko,owner,state};
}
class MoveDamagePrompt{constructor(){this.playerId=1;this.message='MOVE_DAMAGE';this.playerType=1;this.slots=[1,2];this.options={min:1,max:2,allowCancel:false,blockedFrom:[],blockedTo:[]};}getPerspectivePlayerId(){return 1}decode(x){return x}validate(){return true}}
class AttachEnergyPrompt{constructor(owner){this.playerId=1;this.message='ATTACH_ENERGY_TO_ACTIVE';this.playerType=1;this.slots=[2];this.filter={superType:2,energyType:1,name:'Lightning Energy'};this.options={min:1,max:2,allowCancel:false,differentTargets:true};this.cardList=owner.discard;}getPerspectivePlayerId(){return 1}decode(x){return x}validate(){return true}}
function proj(f,prompt,sourceCard,effectName){
 return P.projectPrompt({prompt,state:f.state,actorSeat:0,native,provenanceHook:{getPromptProvenance:()=>({sourceKind:'card-effect',sourceCard,effectName})}});
}
function kokofixture(){const f=fixture();f.owner.bench.push(mkSlot(f.koko));return f;}
test('Pump frontier: each whole allocation uses a single physical donor and one/two nonself destinations',()=>{
 const f=kokofixture(),q=proj(f,new MoveDamagePrompt(),f.pump,'Damage Pump');
 assert.equal(q.promptProjection.choices.length,80);
 for(const x of q.choiceByToken.values()){assert.ok(x.length>=1&&x.length<=2);assert.ok(x.every(y=>JSON.stringify(y.from)===JSON.stringify(x[0].from)&&JSON.stringify(y.to)!==JSON.stringify(y.from)));}
 V.validateDecision({kind:'select-choice',token:q.promptProjection.choices[0].token},q.promptProjection,new Set());
});
test('Pump frontier: one counter cannot move two',()=>{const f=kokofixture();f.owner.bench[2].damage=10;const q=proj(f,new MoveDamagePrompt(),f.pump,'Damage Pump');assert.equal(q.promptProjection.choices.filter(x=>x.publicMetadata.sourceIndex===2&&x.publicMetadata.sourceZone==='bench').length,5);});
test('Pump frontier: reject other source',()=>{const f=kokofixture();assert.throws(()=>proj(f,new MoveDamagePrompt(),f.koko,'Dance of the Ancients'));});
test('Koko one Lightning permits each of five benches including itself',()=>{const f=kokofixture(),q=proj(f,new AttachEnergyPrompt(f.owner),f.koko,'Dance of the Ancients');assert.equal(q.promptProjection.choices.length,5);assert.ok([...q.choiceByToken.values()].every(x=>x.length===1));});
test('Koko two Lightning uses distinct cards and targets',()=>{const f=kokofixture();f.owner.discard.cards.push(new EnergyCard('Lightning Energy'));const q=proj(f,new AttachEnergyPrompt(f.owner),f.koko,'Dance of the Ancients');assert.equal(q.promptProjection.choices.length,10);assert.ok([...q.choiceByToken.values()].every(x=>x.length===2&&x[0].index!==x[1].index&&x[0].to.index!==x[1].to.index));});
test('Koko rejects wrong zone',()=>{const f=kokofixture(),p=new AttachEnergyPrompt(f.owner);p.cardList=f.owner.hand;assert.throws(()=>proj(f,p,f.koko,'Dance of the Ancients'));});
test('Koko ignores non-Lightning and requires two benches',()=>{const f=kokofixture();f.owner.discard.cards.push(new EnergyCard('Psychic Energy'));const q=proj(f,new AttachEnergyPrompt(f.owner),f.koko,'Dance of the Ancients');assert.equal(q.promptProjection.choices.length,5);f.owner.bench=[mkSlot(f.koko)];assert.throws(()=>proj(f,new AttachEnergyPrompt(f.owner),f.koko,'Dance of the Ancients'));});
test('Donation refuses opposing bench, unknown Debut, unknown target, and insufficient pumps',()=>{
 for(const change of [o=>o.opponentPublic.bench.push(card('Unown AOR')),o=>o.ownPublic.active.abilitySuppressions=[],o=>o.opponentPublic.active=card('Unknown V',0,150),o=>o.ownHand.pop()]){const o=funded();change(o);assert.equal(A.donationPlan(o),null);}
});
test('Known-resource power search finds Koko + one Lightning + Float pivot',()=>{
 const o=funded();o.ownHand=['Double Colorless Energy SUM','Technical Machine: Crisis Punch PAF','Float Stone BKT','Meloetta ex BLK','Tapu Koko Prism Star TEU'];o.ownPublic.active=card('Unown AOR');o.ownPublic.bench=[];o.ownPublic.discard=['Lightning Energy'];o.ownTurnResources={energyPlayedTurn:0,retreatedTurn:0};
 const line=A.powerPlan(o);assert.ok(line);assert.ok(line.result.actions.some(x=>x.kind==='dance'&&x.lightning===1));assert.ok(line.result.actions.some(x=>x.kind==='retreat'));assert.equal(policy().decide(req(o,rootRows(o))).token,'h3');
});
test('Power search finds Escape Rope away from starting Meloetta then returns it funded',()=>{
 const o=funded();o.ownPublic.active.energies=[];o.ownPublic.active.tools=[];o.ownPublic.bench=[];o.ownPublic.discard=['Lightning Energy'];o.ownHand=['Double Colorless Energy SUM','Technical Machine: Crisis Punch PAF','Float Stone BKT','Tapu Koko Prism Star TEU','Escape Rope BST','Unown AOR'];o.ownTurnResources={energyPlayedTurn:0,retreatedTurn:0};const line=A.powerPlan(o);assert.ok(line);assert.ok(line.result.actions.some(x=>x.kind==='escape-rope'));assert.ok(line.result.actions.some(x=>x.kind==='dance'));assert.ok(line.result.actions.some(x=>x.kind==='retreat'));
});
test('Full actor-root / projected-prompt trace: three Pumps, four Propagations, final Crisis Punch',()=>{
 const o=funded(),worker=policy(),donations=[];let finish=false,propagations=0;
 for(let i=0;i<20;i++){
  const rows=rootRows(o),d=worker.decide(req(o,rows));assert.equal(d.kind,'select-action');if(d.token==='finish'){finish=true;break;}
  const x=rows.find(x=>x.token===d.token);assert.ok(x);
  if(x.kind==='use-ability'){o.ownHand.push(o.ownPublic.discard.splice(x.publicMetadata.sourceIndex,1)[0]);propagations++;continue;}
  if(x.actorPrinting==='Exeggcute PLF'){o.ownHand.splice(x.publicMetadata.handIndex,1);let idx=o.ownPublic.bench.findIndex(x=>!x);if(idx<0)idx=o.ownPublic.bench.length;o.ownPublic.bench[idx]=card('Exeggcute PLF',20,30);continue;}
  assert.equal(x.actorPrinting,'Damage Pump LOR');
  const f=fixture(o),q=proj(f,new MoveDamagePrompt(),f.pump,'Damage Pump');const d2=worker.decide(req(o,[],q.promptProjection));V.validateDecision(d2,q.promptProjection,new Set());
  const moves=q.choiceByToken.get(d2.token);assert.ok(moves);const slot=x=>x.slot===1?o.ownPublic.active:o.ownPublic.bench[x.index];
  for(const move of moves){slot(move.from).damage-=10;slot(move.to).damage+=10;}
  o.ownHand.splice(x.publicMetadata.handIndex,1);
  for(const sl of slots(o)){if(sl.p.damage>=sl.p.hp){assert.equal(sl.zone,'bench');o.ownPublic.discard.push(sl.p.printing);o.ownPublic.bench[sl.index]=null;o.opponentPublic.prizeCount--;}}
  donations.push(o.opponentPublic.prizeCount);
 }
 assert.equal(finish,true);assert.deepEqual(donations,[4,2,1]);assert.equal(propagations,4);
});
test('A pending Damage Pump choice cannot be used without matching root context',()=>{
 const o=funded(),f=fixture(o),q=proj(f,new MoveDamagePrompt(),f.pump,'Damage Pump');assert.equal(policy().decide(req(o,[],q.promptProjection)).kind,'abstain');
 const w=policy();w.decide(req(o,rootRows(o)));o.ownPublic.bench[2].damage=10;assert.equal(w.decide(req(o,[],q.promptProjection)).kind,'abstain');
});
test('Funded Crisis Punch beats more setup when opponent has one Prize',()=>{const o=funded();o.opponentPublic.prizeCount=1;assert.equal(policy().decide(req(o,rootRows(o))).token,'finish');});

test('Exact candidate singleton Trevenant survives Fighting resistance only, not Psychic Crisis Punch',()=>{
 const o=funded();o.opponentPublic.active=card('Trevenant & Dusknoir-GX SMP',0,270,{printed:{resistance:[{type:'FIGHTING',value:-20}]}});const proof=A.terminalReady(o);assert.ok(proof);assert.equal(proof.damage,280);assert.equal(proof.certificate.terminal,true);
});
test('Iron Thorns requires actual Debut restoration, not a discarded Cologne',()=>{
 const o=funded();o.opponentPublic.active=card('Iron Thorns ex TWM',0,230,{abilities:['Initialization']});o.ownPublic.active.abilitySuppressions=[{abilityName:'Debut Performance',suppressed:true}];o.ownPublic.discard=['Canceling Cologne ASR'];assert.equal(A.terminalReady(o),null);o.ownHand.push('Canceling Cologne ASR');const d=policy().decide(req(o,rootRows(o)));assert.equal(d.token,'h3');
});

test('Acquisition: exact actor-visible inventory and capped hypergeometric expectation',()=>{
 const o=funded();o.ownPublic.deckCount=42;
 const inv=A.acquisitionInventory(o);assert.ok(inv);assert.equal(inv.status,'K0');assert.equal(inv.size,48);assert.equal(inv.pool.DP,1);assert.equal(inv.pool.M,0);assert.equal(inv.pool.DCE,0);
 assert.ok(Math.abs(A.expectedUseful(4,2,2,1)-5/6)<1e-12);
 assert.ok(Math.abs(A.expectedUseful(4,2,2,2)-1)<1e-12);
 assert.equal(A.expectedUseful(4,2,0,1),0);
});
test('Acquisition: inconsistent physical count or unknown card fails closed',()=>{
 const o=funded();o.ownPublic.deckCount=42;assert.ok(A.acquisitionInventory(o));o.ownHand.push('Unknown');assert.equal(A.acquisitionInventory(o),null);
 const p=funded();p.ownPublic.deckCount=42;p.ownHand.push('Meloetta ex BLK');assert.equal(A.acquisitionInventory(p),null);
});
test('Acquisition: last DCE cannot be discarded for speculative draw',()=>{
 const o=funded();o.ownPublic.deckCount=42;o.ownPublic.active.energies=['Lightning Energy'];o.ownHand.push('Double Colorless Energy SUM');
 assert.equal(A.resetValue(o,o.ownHand,6),-Infinity);
});
test('Acquisition: incoherent exact-membership claim falls back to K0',()=>{
 const o=funded();o.ownPublic.deckCount=42;o.ownerK1={exactMembershipKnown:true,knownPrintings:[{printing:'Meloetta ex BLK',copies:1}]};
 assert.equal(A.acquisitionInventory(o).status,'K0');
});

test('Acquisition: physically consistent complete K1 membership excludes a prized singleton',()=>{
 const o=funded();o.ownPublic.deckCount=42;
 const inv=A.acquisitionInventory(o);
 const print={M:'Meloetta ex BLK',K:'Tapu Koko Prism Star TEU',U:'Unown AOR',E:'Exeggcute PLF',B:'Bunnelby PRC',S:'Squawkabilly ex PAL',C:'Crobat V DAA',D:'Dedenne-GX UNB',QB:'Quick Ball SSH',VIP:'Battle VIP Pass FST',BC:'Battle Compressor PHF',DP:'Damage Pump LOR',MAIL:"Trainers' Mail ROS",PAD:'Order Pad UPR',HB:'Hisuian Heavy Ball ASR',BI:'Bicycle PLS',RC:'Rescue Carrier EVS',TK:'Redeemable Ticket',COL:'Canceling Cologne ASR',NAV:'Stadium Nav UNM',ROPE:'Escape Rope BST',DM:'Dowsing Machine PLS',CC:'Counter Catcher PAR',RED:'Special Red Card',FSS:'Forest Seal Stone SIT',FLOAT:'Float Stone BKT',CAR:'Carmine TWM',IONO:'Iono PAL',TM:'Technical Machine: Crisis Punch PAF',R:'Risky Ruins MEG',L:'Lightning Energy',DCE:'Double Colorless Energy SUM'};
 const deck={...inv.pool,K:0,DP:0,QB:0};
 o.ownerK1={exactMembershipKnown:true,knownPrintings:Object.entries(deck).filter(([,copies])=>copies>0).map(([k,copies])=>({printing:print[k],copies}))};
 const k1=A.acquisitionInventory(o);assert.equal(k1.status,'K1');assert.equal(k1.size,42);assert.equal(k1.pool.K,0);assert.equal(k1.pool.DP,0);assert.equal(k1.pool.QB,0);
 o.ownerK1.knownPrintings[0].copies++;assert.equal(A.acquisitionInventory(o).status,'K0');
});

function oneEggDowsing(){
 const o=funded();o.ownPublic.active.damage=20;o.ownPublic.bench=[card('Exeggcute PLF',20,30),card('Dedenne-GX UNB',20,160),card('Squawkabilly ex PAL',20,160)];
 o.ownHand=[...Array(4).fill('Damage Pump LOR'),'Dowsing Machine PLS','Order Pad UPR','Bicycle PLS'];return o;
}
test('Single Egg: four real Pumps plus reserved Dowsing can begin five-Pump line',()=>{
 const o=oneEggDowsing();assert.equal(A.donationPlan(o),null);assert.equal(A.donationPlan(o,1).plan.pumpsUsed,5);
 assert.deepEqual(A.dowsingFodder(o),['Order Pad UPR','Bicycle PLS']);assert.equal(policy().decide(req(o,rootRows(o))).token,'h0');
 o.ownHand.pop();assert.equal(A.dowsingFodder(o),null);assert.ok(policy().decide(req(o,rootRows(o))).token!=='h0');
});
test('Dowsing: five-Pump resource proof binds exact payment and recovery prompts',()=>{
 const o=oneEggDowsing(),w=policy();o.ownHand.shift();o.ownPublic.discard=['Damage Pump LOR'];o.ownPublic.active.damage=10;o.ownPublic.bench[0]=null;o.ownPublic.discard.push('Exeggcute PLF');o.opponentPublic.prizeCount=5;
 assert.equal(w.decide(req(o,rootRows(o))).token,'h3');
 const mk=(z,min,max,printings)=>({actingSeat:0,promptType:'ChooseCardsPrompt',source:{sourceKind:'card-effect',sourcePrinting:'Dowsing Machine PLS'},publicMetadata:{ownerSeat:'actor',isOwnerVisible:true,sourceZone:z,minimumCount:min,maximumCount:max},choices:printings.map((printing,i)=>({kind:'card',token:z+i,printing,publicMetadata:{ownerSeat:'actor',isOwnerVisible:true,sourceZone:z,selectionIndex:i}}))});
 const pay=mk('hand',2,2,['Damage Pump LOR','Bicycle PLS','Order Pad UPR']);const d=w.decide(req(o,[],pay));assert.deepEqual(d.tokens,['hand1','hand2']);
 const recover=mk('discard',1,1,['Battle Compressor PHF','Damage Pump LOR']);assert.deepEqual(w.decide(req(o,[],recover)).tokens,['discard1']);
});

function jointScenario({float=false,twoEggs=false,carrier=false}={}){
 const o=funded();o.globalTurn=1;o.ownPublic.active=card('Meloetta ex BLK',20,200,{abilitySuppressions:[{abilityName:'Debut Performance',suppressed:false}]});
 o.ownPublic.bench=[];o.ownPublic.stadium=['Risky Ruins MEG'];o.ownPublic.discard=['Lightning Energy'];o.ownPublic.deckCount=30;o.ownPublic.prizeCount=6;
 o.opponentPublic.active=card('Shadow Rider Calyrex V CRE',0,210);o.opponentPublic.bench=[];o.opponentPublic.prizeCount=6;
 o.ownHand=['Tapu Koko Prism Star TEU','Squawkabilly ex PAL','Dedenne-GX UNB',...(twoEggs?['Exeggcute PLF','Exeggcute PLF']:['Exeggcute PLF']),
  'Double Colorless Energy SUM','Technical Machine: Crisis Punch PAF','Escape Rope BST',...Array(4).fill('Damage Pump LOR'),
  'Dowsing Machine PLS','Order Pad UPR','Bicycle PLS',...(float?['Float Stone BKT']:[]),...(carrier?['Rescue Carrier EVS']:[])];
 o.ownTurnResources={energyPlayedTurn:0,retreatedTurn:0};return o;
}
test('joint policy rejects a Rope line that spends its only Dowsing before the required fifth Pump',()=>assert.equal(A.jointPlan(jointScenario()),null));
test('joint policy preserves Dowsing for the fifth Pump when Float supplies the power pivot',()=>{
 const line=A.jointPlan(jointScenario({float:true}));assert.ok(line);assert.equal(line.power.dowsingUsed,false);assert.equal(line.donation.pumpsUsed,5);
 assert.ok(line.physical.tape.some(x=>x.kind==='dowsing'&&x.trainer==='pump'&&x.implicit===true));
});
test('joint policy accepts Dowsing-for-Rope when two Eggs plus Carrier reduce donation to three Pumps',()=>{
 const line=A.jointPlan(jointScenario({twoEggs:true,carrier:true}));assert.ok(line);assert.equal(line.power.dowsingUsed,true);assert.equal(line.donation.pumpsUsed,3);
 assert.ok(line.physical.tape.some(x=>x.kind==='dowsing'&&x.trainer==='rope'&&x.at<line.physical.powerActions));
});
test('power Dowsing root and prompt bind the recovered Trainer and exact two-card payment',()=>{
 const o=jointScenario();o.ownHand=o.ownHand.filter(x=>x!=='Escape Rope BST');o.ownPublic.discard.push('Escape Rope BST');
 const rows=[{kind:'play-card',actorPrinting:'Dowsing Machine PLS',token:'dm'}],action=A.powerAction(o,rows,{power:{actions:[{kind:'dowsing',trainer:'rope'}]},powerMap:new Map()});
 assert.ok(action);assert.equal(action.action.token,'dm');assert.equal(action.intent.type,'dowsing-power');
 const context={intent:action.intent},choice=(token,printing,zone)=>({kind:'card',token,printing,publicMetadata:{ownerSeat:'actor',isOwnerVisible:true,sourceZone:zone}});
 const pay={promptType:'ChooseCardsPrompt',source:{sourceKind:'card-effect',sourcePrinting:'Dowsing Machine PLS'},publicMetadata:{sourceZone:'hand',ownerSeat:'actor',isOwnerVisible:true,minimumCount:2,maximumCount:2},choices:[choice('pad','Order Pad UPR','hand'),choice('bike','Bicycle PLS','hand'),choice('pump','Damage Pump LOR','hand')]};
 assert.deepEqual(A.prompt({prompt:pay,observation:o},context).tokens,['pad','bike']);
 const recover={promptType:'ChooseCardsPrompt',source:{sourceKind:'card-effect',sourcePrinting:'Dowsing Machine PLS'},publicMetadata:{sourceZone:'discard',ownerSeat:'actor',isOwnerVisible:true,minimumCount:1,maximumCount:1},choices:[choice('rope','Escape Rope BST','discard'),choice('tm','Technical Machine: Crisis Punch PAF','discard')]};
 assert.deepEqual(A.prompt({prompt:recover,observation:o},context).tokens,['rope']);
});
test('Dowsing fodder excludes Rope, TM, Float and Cologne that a power route may consume',()=>{
 const o=jointScenario();o.ownHand=['Dowsing Machine PLS','Escape Rope BST','Technical Machine: Crisis Punch PAF','Float Stone BKT','Canceling Cologne ASR'];assert.equal(A.dowsingFodder(o),null);
});
