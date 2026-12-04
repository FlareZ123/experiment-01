'use strict';
const fs=require('node:fs'),path=require('node:path');
const {runPanel}=require('./agent48-mew-relay-native-panel.cjs');
const {classifyTerminal}=require('./agent48-crossed-native-panel.cjs');
const [rs,ss,out='artifacts/weakness-defended']=process.argv.slice(2),rank=Number(rs),seed=Number(ss);
if(![1,3,6,10,13,14,21,29,32].includes(rank)||!Number.isSafeInteger(seed)||seed<0||seed>0xffffffff)throw Error('invalid block');
const diagnostic=rank===32&&seed===1938417723,rows=[];
for(const seat of [0,1])for(const mode of diagnostic?['legacy','defended']:['off','defended']){
 const dir=path.join(out,'seat-'+seat,mode);
 const r=runPanel({rank,seed,seat,arms:diagnostic?['leanGlasses']:['labLean','leanGlasses','leanHoopa'],pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true,wallFirstV23:true,thinOpeningRescue:true,exitToolPriority:true,thinDenial:true,drawAccess:true,regidragoPilot:[10,13,14,21,32].includes(rank)?'v3':false,thornsPilot:[6,29].includes(rank)?'v4':false,championPilot:rank===1?'wall':false,stallOpponent:rank===3,energyPromptRepair:true,labPilot:true,wallResponse:true,rondoPassRescue:true,terminalGust:true,weaknessKit:mode==='off'?false:mode==='legacy'?true:'defended',alignCandidateTo:diagnostic?false:'labLean',maxActions:950,outDir:dir,captureTrace:false,quiet:true});
 for(const o of r.outcomes){
  const g=o.finished?JSON.parse(fs.readFileSync(path.join(dir,o.label+'.game.json'),'utf8')):null;
  const settlements=(g?.publicAttackTransitions??[]).filter(q=>q.triggerPlayerSlot===seat&&q.declarations?.some(x=>['Full Moon Rondo','Evil Admonition'].includes(x.attackName))).map(q=>({turn:q.turnBefore,attack:q.declarations[0].attackName,attacker:q.before[seat].active?.printing,tools:q.before[seat].active?.toolCards,defender:q.before[1-seat].active?.printing,defenderDamage:q.before[1-seat].active?.damage,beforePrizes:q.beforePrizesRemaining,afterPrizes:q.settled?.prizesRemaining??null,afterDefender:q.settled?.after?.[1-seat]?.active?.printing,afterDamage:q.settled?.after?.[1-seat]?.active?.damage}));
  const hand=g?.decisionTrace?.find(x=>x.playerSlot===seat&&x.decisionHandBefore?.ownHandPrintings)?.decisionHandBefore?.ownHandPrintings??null;
  rows.push({cohort:diagnostic?'diagnostic':'fresh',rank,seed,seat,mode,arm:o.arm,finished:o.finished,winner:o.winnerRaw,firstTurnSlot:o.firstTurnSlot,terminal:g?classifyTerminal(g):null,turns:o.turns,actions:o.actions,error:o.error??null,deckHashes:o.deckHashes,alignment:o.candidateSlotAlignment??null,researchSha:r.researchSha,twinleafGitlink:r.twinleafGitlink,prizes:g?.prizesRemaining,initialBoard:g?.initialBoardAtFirstTurn,initialDecisionHand:hand,weaknessKitAudit:o.weaknessKitAudit??[],settlements,candidateAttacks:o.candidateAttacks,opponentAttacks:o.opponentAttacks});
 }
 fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(rows,null,2)+'\n');
}
console.log(JSON.stringify(rows.map(r=>({rank:r.rank,seed:r.seed,seat:r.seat,mode:r.mode,arm:r.arm,finished:r.finished,winner:r.winner,turns:r.turns,error:r.error,alignment:r.alignment,audit:r.weaknessKitAudit}))));
