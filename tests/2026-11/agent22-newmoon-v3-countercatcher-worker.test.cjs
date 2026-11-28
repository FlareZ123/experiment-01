'use strict';
const assert=require('node:assert/strict');
const {createPolicy,POLICY_VERSION,DECK_PATH,supportedDirectTerminal}=
 require('../../simulation/evaluation/2026-11/agent22-newmoon-v3-countercatcher-worker.cjs');
const {DIRECT_GUST_TARGETS}=
 require('../../simulation/evaluation/2026-11/agent22-newmoon-countercatcher-actor-sequence.cjs');
let assertions=0;
const check=(a,b)=>{assert.equal(a,b);assertions++;};
const clone=x=>JSON.parse(JSON.stringify(x));
const base=()=>({
 role:'candidate',seat:0,prompt:null,
 observation:{decisionKind:'owner-root',globalTurn:7,actorSeat:0,
  ownHand:['Counter Catcher PAR160'],
  ownPublic:{prizeCount:3,active:{printing:'Mewtwo & Mew-GX UNM071',
    specialConditions:[]},bench:[{printing:'Dusknoir SFA020',
     abilities:['Cursed Blast'],abilitySuppressions:[
      {abilityName:'Cursed Blast',suppressed:false}]}],
   publicTurnRestrictions:{gxUsed:false}},
  opponentPublic:{prizeCount:3,active:{printing:'Rattata',hp:40,
   damage:0,tools:[]},
   bench:[{printing:'Mega Lopunny ex ME2084',hp:330,
    damage:0,tools:[]}]}
 },actionFrontier:{items:[
  {kind:'use-ability',token:'blast',actorPrinting:'Dusknoir SFA020',
   publicMetadata:{abilityName:'Cursed Blast',sourceZone:'bench',
    sourceIndex:0}},
  {kind:'attack',token:'duo',actorPrinting:'Mewtwo & Mew-GX UNM071',
   attackName:'Miraculous Duo-GX',publicMetadata:{
    attackCostPayable:true,damageAfterResistance:200,
    attackSource:{sourceKind:'active-pokemon',sourceSlot:'ACTIVE',
     sourceIndex:0,sourceCardFullName:'Mewtwo & Mew-GX UNM071',
     attackName:'Miraculous Duo-GX'}}}]}
});
function benchPrompt(req,card,effect){
 const x=clone(req);x.observation.decisionKind='owner-prompt';
 x.actionFrontier=null;x.prompt={
  actingSeat:0,promptType:'ChoosePokemonPrompt',
  source:{classification:'actor-choice',sourceKind:'card-effect',
   sourcePrinting:card,effectName:effect},
  publicMetadata:{selectionType:'pokemon',minimumCount:1,maximumCount:1},
  choices:[{kind:'pokemon',token:'target-0',
   printing:'Mega Lopunny ex ME2084',
   publicMetadata:{ownerSeat:'opponent',isOwnerVisible:true,
    targetZone:'bench',benchIndex:0}}]
 };return x;
}
const p=createPolicy({role:'candidate',seat:0,policyVersion:POLICY_VERSION,config:{}});
const req=base();
let r=p.decideWithAudit(req);
check(r.decision.token,'blast');check(r.policyAudit.policyVersion,POLICY_VERSION);
check(r.policyAudit.selectedTokens[0],'blast');
r=p.decideWithAudit(benchPrompt(req,'Dusknoir SFA020','Cursed Blast'));
check(r.decision.tokens[0],'target-0');
const post=clone(req);
post.observation.opponentPublic.prizeCount=2;
post.observation.opponentPublic.bench[0].damage=130;
post.actionFrontier.items=[{kind:'play-card',token:'catch',
 actorPrinting:'Counter Catcher PAR160',
 publicMetadata:{cardType:'trainer',handIndex:0}}];
r=p.decideWithAudit(post);check(r.decision.token,'catch');
r=p.decideWithAudit(benchPrompt(post,'Counter Catcher PAR160','Counter Catcher'));
check(r.decision.tokens[0],'target-0');
const finish=clone(post);
finish.observation.opponentPublic.active=clone(post.observation.opponentPublic.bench[0]);
finish.observation.opponentPublic.bench=[post.observation.opponentPublic.active];
finish.actionFrontier.items=[req.actionFrontier.items[1]];
r=p.decideWithAudit(finish);check(r.decision.token,'duo');
check(r.policyAudit.selectionRuleCode,
 'A22_MIRACULOUS_GX_NATIVE_ANNOTATED_TERMINAL');
// Fail-closed invalid action sequence rather than delegate unrecognized
// prompt (e.g. source attribution unexpectedly changes mid-chain).
const broken=createPolicy({role:'candidate',seat:0,policyVersion:POLICY_VERSION,config:{}});
broken.decideWithAudit(req);
const wrong=benchPrompt(req,'Some Other Card','Cursed Blast');
r=broken.decideWithAudit(wrong);
check(r.decision.kind,'abstain');
check(r.decision.reasonCode,'UNTRUSTED_PROMPT');
// A direct paid legal game-winner is not sacrificed to the alternate gust.
// This is checked against the actual source-bound active attack frontier.
const direct=base();
direct.observation.opponentPublic.active={
 printing:'Mega Lopunny ex ME2084',hp:330,damage:130,tools:[]};
direct.observation.opponentPublic.bench=[{printing:'Pikachu',hp:60,damage:0,tools:[]}];
check(supportedDirectTerminal(direct.observation,direct.actionFrontier.items),true);
const prio=createPolicy({role:'candidate',seat:0,policyVersion:POLICY_VERSION,config:{}});
r=prio.decideWithAudit(direct);
check(r.decision.token,'duo');
check(r.policyAudit.selectionRuleCode,'A22_NATIVE_ANNOTATED_DIRECT_TERMINAL');
check(DECK_PATH,'results/als/new-moon-dusknoir-shadow-bind-v3-60.json');
// Actual native action-frontier has no damageAfterResistance, so source-
// printed Mewtwo 200 damage must be assessed from unmodified actor-visible
// card/target printings. Never accept absent print data or unseen Stadium.
const natural=base();
natural.observation.ownPublic.active.attacks=[{name:'Miraculous Duo-GX',damage:200}];
natural.observation.ownPublic.active.tools=[];
natural.observation.ownPublic.stadium=[];
natural.observation.opponentPublic.stadium=[];
natural.observation.opponentPublic.active={printing:'Mega Absol ex ME1086',
 hp:280,damage:100,tools:[],printed:{resistance:[]}};
natural.observation.opponentPublic.bench=[{printing:'Pikachu'}];
delete natural.actionFrontier.items[1].publicMetadata.damageAfterResistance;
check(supportedDirectTerminal(natural.observation,natural.actionFrontier.items),true);
const sourceOnly=createPolicy({role:'candidate',seat:0,
 policyVersion:POLICY_VERSION,config:{}});
r=sourceOnly.decideWithAudit(natural);
check(r.decision.token,'duo');
check(r.policyAudit.selectionRuleCode,
 'A22_PRINTED_DIRECT_BASE_DAMAGE_TERMINAL_PROJECTION');
const unknown=clone(natural);unknown.observation.opponentPublic.stadium=['Temple of Sinnoh ASR'];
check(supportedDirectTerminal(unknown.observation,unknown.actionFrontier.items),false);
const resistance=clone(natural);
resistance.observation.opponentPublic.active.printed.resistance=[{type:'Psychic',value:-20}];
check(supportedDirectTerminal(resistance.observation,resistance.actionFrontier.items),false);

// Every exact published Aichi target family is a valid direct terminal when
// a paid printed 200-GX attack takes the opponent's final two Prizes while we
// still have five. The opponent has a Bench Pokemon, so this tests Prize-value
// mapping, not the separate "last Pokemon" terminal condition.
for(const [name,hp,prizes] of DIRECT_GUST_TARGETS){
 const q=base();
 q.observation.ownPublic.prizeCount=5;
 q.observation.opponentPublic.prizeCount=2;
 q.observation.ownPublic.active.attacks=[{
  name:'Miraculous Duo-GX',damage:200}];
 q.observation.ownPublic.active.tools=[];
 q.observation.ownPublic.stadium=[];
 q.observation.opponentPublic.stadium=[];
 q.observation.opponentPublic.active={
  printing:name+' source',hp,damage:Math.max(0,hp-200),tools:[],
  printed:{resistance:[],types:name==='Mega Dragonite ex'?['Dragon']:[]}};
 q.observation.opponentPublic.bench=[{
  printing:'Pikachu',hp:60,damage:0,tools:[]}];
 delete q.actionFrontier.items[1].publicMetadata.damageAfterResistance;
 check(supportedDirectTerminal(q.observation,q.actionFrontier.items),true);
}
// Do not assign a Prize count to an unknown active Rule-box card, and do not
// call a two-Prize target terminal when three own Prizes remain.
{
 const q=base();
 q.observation.ownPublic.prizeCount=5;
 q.observation.opponentPublic.prizeCount=2;
 q.observation.ownPublic.active.attacks=[{
  name:'Miraculous Duo-GX',damage:200}];
 q.observation.ownPublic.active.tools=[];
 q.observation.ownPublic.stadium=[];
 q.observation.opponentPublic.stadium=[];
 q.observation.opponentPublic.active={
  printing:'Unregistered ex',hp:160,damage:0,tools:[],
  printed:{resistance:[]}};
 q.observation.opponentPublic.bench=[{printing:'Pikachu',hp:60,damage:0,tools:[]}];
 delete q.actionFrontier.items[1].publicMetadata.damageAfterResistance;
 check(supportedDirectTerminal(q.observation,q.actionFrontier.items),false);
 const twoPrize=clone(q);
 twoPrize.observation.ownPublic.prizeCount=2;
 twoPrize.observation.opponentPublic.prizeCount=3;
 twoPrize.observation.opponentPublic.active={
  printing:'Dedenne-GX source',hp:160,damage:0,tools:[],
  printed:{resistance:[]}};
 check(supportedDirectTerminal(twoPrize.observation,twoPrize.actionFrontier.items),false);
}
// Iron Thorns' Active Ability can make the old selector sacrifice Dusknoir
// even though a paid printed Mewtwo GX takes the final two Prizes now.
{
 const q=base();
 q.observation.ownPublic.prizeCount=2;
 q.observation.opponentPublic.prizeCount=2;
 q.observation.ownPublic.active.attacks=[{
  name:'Miraculous Duo-GX',damage:200}];
 q.observation.ownPublic.active.tools=[];
 q.observation.ownPublic.stadium=[];
 q.observation.opponentPublic.stadium=[];
 q.observation.opponentPublic.active={
  printing:'Iron Thorns ex TWM077',hp:230,damage:30,tools:[],
  printed:{resistance:[]}};
 q.observation.opponentPublic.bench=[{printing:'Pikachu',hp:60,damage:0,tools:[]}];
 delete q.actionFrontier.items[1].publicMetadata.damageAfterResistance;
 const directPolicy=createPolicy({role:'candidate',seat:0,
  policyVersion:POLICY_VERSION,config:{}});
 r=directPolicy.decideWithAudit(q);
 check(r.decision.token,'duo');
 check(r.policyAudit.selectionRuleCode,
  'A22_PRINTED_DIRECT_BASE_DAMAGE_TERMINAL_PROJECTION');
}
// Already-behind Prize clock (3>2) makes Counter Catcher legal *now*.
// Gust a previously damaged Mega, take the final 3 Prizes WITHOUT Dusk KO.
const behind=base();
behind.observation.opponentPublic.prizeCount=2;
behind.observation.opponentPublic.bench=[{
 printing:'Mega Absol ex ME1',hp:280,damage:80,tools:[],
 printed:{resistance:[]}}];
behind.observation.ownPublic.active.tools=[];
behind.observation.ownPublic.active.attacks=[{
 name:'Miraculous Duo-GX',damage:200}];
behind.observation.ownPublic.stadium=[];
behind.observation.opponentPublic.stadium=[];
delete behind.actionFrontier.items[1].publicMetadata.damageAfterResistance;
behind.actionFrontier.items.unshift({kind:'play-card',token:'catchDirect',
 actorPrinting:'Counter Catcher PAR',
 publicMetadata:{cardType:'trainer',handIndex:0}});
const directGust=createPolicy({role:'candidate',seat:0,
 policyVersion:POLICY_VERSION,config:{}});
r=directGust.decideWithAudit(behind);
check(r.decision.token,'catchDirect');
check(r.policyAudit.selectionRuleCode,
 'A22_DIRECT_CC_GUST_NO_DUSK_SELF_KO_TERMINAL');
const directPrompt=benchPrompt(behind,'Counter Catcher PAR','Counter Catcher');
directPrompt.prompt.choices[0].printing='Mega Absol ex ME1';
r=directGust.decideWithAudit(directPrompt);
check(r.decision.tokens[0],'target-0');
const newActive=clone(behind);
newActive.observation.opponentPublic.active=clone(behind.observation.opponentPublic.bench[0]);
newActive.observation.opponentPublic.bench=[behind.observation.opponentPublic.active];
newActive.actionFrontier.items=[clone(behind.actionFrontier.items[2])];
r=directGust.decideWithAudit(newActive);
check(r.decision.token,'duo');
check(r.policyAudit.selectionRuleCode,
 'A22_DIRECT_CC_PRINTED_GX_CONDITIONAL_TERMINAL');
// Once the Item is played, a malformed reply cannot be handed to the
// parent v3 policy or silently interpreted as a new self-KO route.
const aborted=createPolicy({role:'candidate',seat:0,
 policyVersion:POLICY_VERSION,config:{}});
aborted.decideWithAudit(behind);
const badReply=clone(directPrompt);badReply.prompt.source.effectName='Unknown';
r=aborted.decideWithAudit(badReply);
check(r.decision.kind,'abstain');
check(r.policyAudit.selectionRuleCode,'A22_DIRECT_GUST_SEQUENCE_ABORTED');
// If the same 3-2 Item is legal but no direct 200-damage KO exists,
// require the Cursed Blast130 damage first, then post-selfKO Item gust.
// In this state the Item is NOT newly enabled: its legitimate value is
// its ability to gust the just-damaged 3-Prize Mega.
const full=base();
full.observation.opponentPublic.prizeCount=2;
full.actionFrontier.items.unshift({kind:'play-card',token:'alreadyLegalItem',
 actorPrinting:'Counter Catcher PAR',
 publicMetadata:{cardType:'trainer',handIndex:0}});
const bridge=createPolicy({role:'candidate',seat:0,
 policyVersion:POLICY_VERSION,config:{}});
r=bridge.decideWithAudit(full);
check(r.decision.token,'blast');
check(r.policyAudit.selectionRuleCode,
 'A22_BEGIN_BLAST_TO_DAMAGE_FOR_ALREADY_LEGAL_COUNTERCATCHER');
// Rank7 single-Prize stall has no certified two-/three-Prize Item target.
// When Cursed Blast can KO opponent's ONLY Active and selfKO will not give
// opponent their final Prize, end by no opponent Pokemon in play even with
// own five Prizes left. Actual effect resolution remains conditional.
const finalSolo=base();
finalSolo.observation.ownPublic.prizeCount=5;
finalSolo.observation.opponentPublic.prizeCount=2;
finalSolo.observation.opponentPublic.active={
 printing:'Mimikyu PAL',hp:70,damage:0,tools:[]};
finalSolo.observation.opponentPublic.bench=[];
// No currently offered paid Mewtwo attack: if it were payable, a direct
// knockout of the last Pokemon would be strictly better than Dusk selfKO.
finalSolo.actionFrontier.items=[finalSolo.actionFrontier.items[0]];
const aSolo=createPolicy({role:'candidate',seat:0,
 policyVersion:POLICY_VERSION,config:{}});
r=aSolo.decideWithAudit(finalSolo);
check(r.decision.token,'blast');
check(r.policyAudit.selectionRuleCode,'A22_BLAST_LAST_OPPONENT_POKEMON_WIN');
const soloPrompt=benchPrompt(finalSolo,'Dusknoir SFA020','Cursed Blast');
soloPrompt.prompt.choices[0].printing='Mimikyu PAL';
soloPrompt.prompt.choices[0].publicMetadata.targetZone='active';
r=aSolo.decideWithAudit(soloPrompt);
check(r.decision.tokens[0],'target-0');
check(r.policyAudit.selectionRuleCode,
 'A22_BLAST_LAST_OPPONENT_POKEMON_WIN_PROMPT');
const avoidTie=clone(finalSolo);
avoidTie.observation.opponentPublic.prizeCount=1;
const noDusk=createPolicy({role:'candidate',seat:0,
 policyVersion:POLICY_VERSION,config:{}});
r=noDusk.decideWithAudit(avoidTie);
check(r.policyAudit.selectionRuleCode==='A22_BLAST_LAST_OPPONENT_POKEMON_WIN',false);
// With other opposing Pokemon, the Ability can still take our final three
// Prizes from a 3Prize Mega if no certified payable direct attack exists.
const allPrize=base();
allPrize.observation.ownPublic.prizeCount=3;
allPrize.observation.opponentPublic.prizeCount=2;
allPrize.observation.opponentPublic.active={
 printing:'Mega Absol ex MEG',hp:280,damage:150,tools:[]};
allPrize.actionFrontier.items=[allPrize.actionFrontier.items[0]];
const aPrize=createPolicy({role:'candidate',seat:0,
 policyVersion:POLICY_VERSION,config:{}});
r=aPrize.decideWithAudit(allPrize);
check(r.decision.token,'blast');
check(r.policyAudit.selectionRuleCode,'A22_BLAST_FINAL_PRIZE_WIN');
assert.equal(assertions,53);
console.log('Agent22 v3 Counter Catcher worker overlay: '+assertions+' checked decisions passed');
