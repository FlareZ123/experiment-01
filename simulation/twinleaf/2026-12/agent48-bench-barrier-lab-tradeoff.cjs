'use strict';
const fs=require('node:fs'),path=require('node:path');
const {runPanel}=require('../2026-11/agent48-mew-relay-native-panel.cjs');
const {classifyTerminal}=require('../2026-11/agent48-crossed-native-panel.cjs');
const ARMS=['leanGlasses','leanMimeStock','leanMimeLabStock'];
const blocks=[[3,3688601194,"diagnostic-stall"],[17,3726081495,"diagnostic-raichu"],[10,794815041,"diagnostic-drago"],[18,555464649,"diagnostic-drago"],[3,3121916631,"fresh-stall"],[7,2393461120,"fresh-stall"],[6,1326738075,"fresh-thorns"],[29,2644459980,"fresh-thorns"],[4,1515091141,"fresh-raichu"],[17,3948331161,"fresh-raichu"],[10,1925086189,"fresh-drago"],[20,2310653168,"fresh-drago"]];
const rank=Number(process.argv[2]),seed=Number(process.argv[3]),out=process.argv[4]||'artifacts/bench-barrier';
const block=blocks.find(b=>b[0]===rank&&b[1]===seed);
if(!block)throw Error('unregistered block');
const raichu=[4,17].includes(rank);
const src=raichu?{raichuPilot:'setup5',raichuDefense:'temple'}:[10,12,13,14,18,20,21,27,32].includes(rank)?{regidragoPilot:'v6'}:[6,24,29].includes(rank)?{thornsPilot:'v4'}:rank===1?{championPilot:'wall'}:rank===15?{rank15Pilot:'dual-lock-v2'}:rank===30?{rank30Tactics:'engine4copycat'}:rank===31?{rank31Pilot:'lock-bomb-v6'}:{};
const common={pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true,wallFirstV23:true,thinOpeningRescue:true,exitToolPriority:true,thinDenial:true,drawAccess:true,labPilot:true,wallResponse:true,rondoPassRescue:true,terminalGust:true,weaknessKit:'defended',strandedEngine:'combined',getLostPilot:'control',crossArchitecture:true,energyPromptRepair:true,maxActions:950,captureTrace:false,quiet:true};
fs.mkdirSync(out,{recursive:true});
const rows=[];
for(const seat of [0,1])for(const arm of ARMS){
 const dir=path.join(out,'seat-'+seat,arm);
 fs.mkdirSync(dir,{recursive:true});
 let row;
 try{
  const result=runPanel({rank,seed,seat,arms:[arm],outDir:dir,...common,...src,...(arm!=='leanGlasses'?{alignCandidateTo:'leanGlasses'}:{})});
  const r=result.outcomes[0],file=path.join(dir,r.label+'.game.json'),game=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):null;
  row={rank,seed,cohort:block[2],seat,arm,finished:r.finished,winner:r.winnerRaw,turns:r.turns,firstTurnSlot:r.firstTurnSlot,terminal:game?classifyTerminal(game):null,error:r.error??null,deckHashes:r.deckHashes,prizes:game?.prizesRemaining,candidateAttacks:r.candidateAttacks,sourceAttacks:r.opponentAttacks,barrierAudit:r.benchBarrierAudit,defenseAudit:r.raichuDefenseAudit,sourcePilot:r.raichuAudit,
    sourceElectroRain:game?.publicAttackTransitions?.filter(a=>a.triggerPlayerSlot===1-seat&&a.declarations?.some(d=>d.attackName==='Electro Rain')).map(a=>({turn:a.turnBefore,before:a.before,beforePrizes:a.beforePrizesRemaining,settled:a.settled?{after:a.settled.after,prizes:a.settled.prizesRemaining}:null})),finalPublicBoard:game?.finalPublicBoard,sourceAbilities:game?.abilityTrace?.filter(a=>a.seat===1-seat),sourcePolicy:src,engine:result.twinleafGitlink,research:result.researchSha};
 }catch(e){row={rank,seed,cohort:block[2],seat,arm,finished:false,error:String(e?.stack||e)};}
 rows.push(row);fs.writeFileSync(path.join(out,'rows.json'),JSON.stringify(rows,null,2)+'\n');
 console.log(JSON.stringify({rank,seed,seat,arm,finished:row.finished,winner:row.winner,error:row.error,barrierAudit:row.barrierAudit}));
}
if(rows.some(r=>!r.finished))process.exitCode=1;
