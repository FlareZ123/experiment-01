'use strict';
const fs=require('node:fs'),path=require('node:path');
const {runPanel}=require('../2026-11/agent48-mew-relay-native-panel.cjs');
const {classifyTerminal}=require('../2026-11/agent48-crossed-native-panel.cjs');
const [rank0,seed0,seat0,mode,outDir,armSet='labLean,catchPenny',defense='off']=process.argv.slice(2);
const rank=Number(rank0),seed=Number(seed0),seat=Number(seat0);
if(![4,17].includes(rank)||![0,1].includes(seat)||!Number.isSafeInteger(seed)||!['rules','tactical','setup','setup2','setup3','setup4','setup5'].includes(mode))throw Error('invalid source panel block');
if(!['off','control','temple','cut','full','core','coreOnly'].includes(defense))throw Error('invalid defense');
const rows=[];
for(const arm of armSet.split(',')){
 if(!['labLean','catchPenny','espathraCompact','leanGlasses'].includes(arm))throw Error('invalid candidate arm');
 const dir=path.join(outDir,arm);
 fs.mkdirSync(dir,{recursive:true});
 const run=runPanel({rank,seed,seat,arms:[arm],pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true,
 ...(arm!=='catchPenny'?{wallFirstV23:true,thinOpeningRescue:true,exitToolPriority:true,thinDenial:true,drawAccess:true,labPilot:true,wallResponse:true,rondoPassRescue:true,terminalGust:true,weaknessKit:'defended',strandedEngine:'combined'}:{}),
 raichuPilot:mode,raichuDefense:['off','control'].includes(defense)?false:defense,getLostPilot:defense==='off'?false:'control',crossArchitecture:true,energyPromptRepair:true,maxActions:950,outDir:dir,captureTrace:false,quiet:true});
 for(const r of run.outcomes){
 const file=path.join(dir,r.label+'.game.json'),game=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):null;
 rows.push({rank,seed,seat,mode,arm,defense,defenseAudit:r.raichuDefenseAudit,finished:r.finished,winner:r.winnerRaw,turns:r.turns,actions:r.actions,firstTurnSlot:r.firstTurnSlot,terminal:game?classifyTerminal(game):null,error:r.error??null,deckHashes:r.deckHashes,prizes:game?.prizesRemaining,
 sourceAttacks:r.opponentAttacks?.map(a=>[a.turn,a.activePokemon,a.attack]),sourcePilot:r.raichuAudit,
 sourceElectroRain:game?.publicAttackTransitions?.filter(a=>a.triggerPlayerSlot===1-seat&&a.declarations?.some(d=>d.attackName==='Electro Rain')).map(a=>({turn:a.turnBefore,before:a.before,beforePrizes:a.beforePrizesRemaining,settled:a.settled?{after:a.settled.after,prizes:a.settled.prizesRemaining}:null})),
 sourceInitialBoard:game?.initialBoardAtFirstTurn,sourceCardsPlayed:game?.cardsPlayedBySeat?.[1-seat],finalPublicBoard:game?.finalPublicBoard,sourceAbilities:game?.abilityTrace?.filter(a=>a.seat===1-seat),candidateAttacks:r.candidateAttacks?.map(a=>[a.turn,a.activePokemon,a.attack]),engine:run.twinleafGitlink,research:run.researchSha});
 }
}
fs.writeFileSync(path.join(outDir,'rows.json'),JSON.stringify(rows,null,2)+'\n');
console.log(JSON.stringify(rows));
