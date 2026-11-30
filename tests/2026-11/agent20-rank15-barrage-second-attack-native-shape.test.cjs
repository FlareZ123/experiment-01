'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const P=require('../../simulation/evaluation/2026-11/agent20-rank15-lopunny-vileplume-opponent-policy.cjs');
const C=printing=>({printing});
function fixture(seat){
 const act={printing:'Bunnelby PRC 121',energies:[C('Grass Energy BLW 105')],tools:[C('Technical Machine: Evolution PAR 178')]};
 return {role:'opponent',seat,observation:{actorSeat:seat,globalTurn:4,ownHand:[],
 ownPublic:{active:act,bench:[C('Gloom UNB 7')],discard:[C('Grass Energy BLW 105')],deckCount:10,stadium:[]},
 opponentPublic:{active:{printing:'Regidrago V SIT 135',tools:[]},deckCount:20,stadium:[]}},
 prompt:{promptType:'ChooseAttackPrompt',source:{sourceKind:'card-effect',sourcePrinting:act.printing,effectName:'Barrage'},
 publicMetadata:{selectionType:'attack'},choices:[['b','Burrow',act.printing],['r','Rototiller',act.printing],['e','Evolution',act.tools[0].printing]].map(([token,sourceAttack,printing],i)=>({token,kind:'attack',printing,publicMetadata:{choiceIndex:i===2?1:0,sourceAttack,sourceZone:'mixed',ownerSeat:'actor',isOwnerVisible:true}}))}};
}
for(const seat of [0,1]){
 const policy=P.createPolicy({role:'opponent',seat,policyVersion:P.POLICY_VERSION,config:{}});
 const run=(label,change,want)=>test('seat '+seat+' '+label,()=>{const q=fixture(seat);change(q);const a=policy.decide(q);assert.equal(a.token??a.reasonCode,want)});
 run('second TM evolves visible Gloom',()=>{},'e');
 run('immediate opposing deckout',q=>q.observation.opponentPublic.deckCount=1,'b');
 run('own imminent deckout recovery',q=>q.observation.ownPublic.deckCount=0,'r');
 run('no evolution target',q=>q.observation.ownPublic.bench=[],'b');
 run('no physical Tool',q=>q.observation.ownPublic.active.tools=[],'b');
 run('Jamming Tower suppresses TM',q=>q.observation.opponentPublic.stadium=[C('Jamming Tower TWM 153')],'b');
 run('opposing Active Tool Jammer',q=>q.observation.opponentPublic.active.tools=[C('Tool Jammer BST 136')],'b');
 run('foreign Tool choice',q=>q.prompt.choices[2].publicMetadata.ownerSeat='opponent','b');
 run('wrong provenance',q=>q.prompt.source.effectName='Copycat','UNSUPPORTED_PROMPT_TYPE');
 run('unoffered Evolution',q=>q.prompt.choices=q.prompt.choices.filter(c=>c.token!=='e'),'b');
 run('no meaningful offered choice',q=>{q.observation.opponentPublic.deckCount=0;q.observation.ownPublic.discard=[];q.observation.ownPublic.bench=[]},'NO_SUPPORTED_BARRAGE_ATTACK');
}
for(const [value,want] of [[null,140],[2,140],['×2',140],['+20',90],['bogus',null],[undefined,null]]){
 test('Weakness '+value,()=>assert.equal(P.applyColorlessWeaknessResistance(70,{printed:{weakness:[{type:'Colorless',value}],resistance:[]}}),want));
}
test('null Resistance remains unknown',()=>assert.equal(P.applyColorlessWeaknessResistance(70,{printed:{weakness:[],resistance:[{type:'Colorless',value:null}]}}),null));
