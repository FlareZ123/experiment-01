'use strict';
const fs=require('node:fs'),path=require('node:path');
const {runPanel}=require('../2026-11/agent48-mew-relay-native-panel.cjs');
const {classifyTerminal}=require('../2026-11/agent48-crossed-native-panel.cjs');
const ARMS=['leanGlasses','leanMimePilot'];
const blocks=[[1,2674696968,"independent-field"],[2,1034165433,"independent-field"],[3,3688601194,"independent-field"],[4,2048069659,"independent-field"],[5,407538124,"independent-field"],[6,3061973885,"independent-field"],[7,1421442350,"independent-field"],[8,4075878111,"independent-field"],[9,2435346576,"independent-field"],[10,794815041,"independent-field"],[11,3449250802,"independent-field"],[12,1808719267,"independent-field"],[13,168187732,"independent-field"],[14,2822623493,"independent-field"],[15,1182091958,"independent-field"],[16,3836527719,"independent-field"],[17,2195996184,"independent-field"],[18,555464649,"independent-field"],[19,3209900410,"independent-field"],[20,1569368875,"independent-field"],[21,4223804636,"independent-field"],[22,2583273101,"independent-field"],[24,3597177327,"independent-field"],[26,316114257,"independent-field"],[27,2970550018,"independent-field"],[29,3984454244,"independent-field"],[30,2343922709,"independent-field"],[31,703391174,"independent-field"],[32,3357826935,"independent-field"]];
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
