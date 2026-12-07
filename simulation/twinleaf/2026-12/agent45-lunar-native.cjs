'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {runPanel}=require('../2026-11/agent48-mew-relay-native-panel.cjs');
const ranks=[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,24,26,27,29,30,31,32],rank=Number(process.argv[2]),seed=Number(process.argv[3]),seat=Number(process.argv[4]),arm=process.argv[5];
if(!ranks.includes(rank)||![0,1].includes(seat)||!['lunarTrolley','lunarTrolleyGeneric','lunarPrime','lunarPrimeV2','lunarFlux','leanGlasses','espathraCompact','lunarPsystrikeGeneric','lunarPsystrike'].includes(arm))throw Error('invalid cell');
const tmp=fs.mkdtempSync(path.join(process.env.RUNNER_TEMP||os.tmpdir(),'lunar-'));
const baseline=['leanGlasses','espathraCompact'].includes(arm);
const source={regidragoPilot:'v7',thornsPilot:'v4',...(rank===30?{rank30Tactics:'engine2'}:{}),...(process.env.LUNAR_FIELD==='1'?{...([3,7].includes(rank)?{stallOpponent:true}:{}),...([4,17].includes(rank)?{raichuPilot:'setup2'}:{}),...(rank===2?{rank2Pilot:'native-lock-v2'}:{}),...(rank===15?{rank15Pilot:'dual-lock-v2'}:{}),...(rank===26?{rank26Pilot:true}:{}),...(rank===31?{rank31Pilot:'lock-bomb-v6'}:{})}: {})};
try{
 const z=runPanel({rank,seed,seat,arms:[arm],crossArchitecture:true,energyPromptRepair:true,maxActions:950,outDir:tmp,captureTrace:false,quiet:true,...source,...(baseline?{alignCandidateTo:'labLean',pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true,wallFirstV23:true,thinOpeningRescue:true,exitToolPriority:true,thinDenial:true,drawAccess:true,labPilot:true,wallResponse:true,rondoPassRescue:true,terminalGust:true,weaknessKit:'defended',strandedEngine:'combined'}:{})});
 const q=z.outcomes[0],attacks=xs=>(xs||[]).map(x=>[x.turn,x.activePokemon,x.attack]);
 const row={rank,seed,seat,arm,status:q.finished?(q.winnerRaw===seat?'win':q.winnerRaw===1-seat?'loss':'unknown'):'unresolved',turns:q.turns,actions:q.actions,firstTurnSlot:q.firstTurnSlot,candidateAttacks:attacks(q.candidateAttacks),opponentAttacks:attacks(q.opponentAttacks),lunarAudit:(q.lunarAudit||[]).reduce((a,x)=>(a[x.why]=(a[x.why]||0)+1,a),{}),researchSha:z.researchSha,twinleafGitlink:z.twinleafGitlink,error:q.error?String(q.error).slice(0,160):undefined};
 console.log('LUNAR_RESULT '+JSON.stringify(row));fs.mkdirSync('public-lunar',{recursive:true});fs.writeFileSync('public-lunar/'+rank+'-'+seed+'-'+seat+'-'+arm+'.json',JSON.stringify(row,null,2)+'\n');
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
