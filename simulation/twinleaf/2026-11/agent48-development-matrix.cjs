'use strict';
/* Exploratory, independent-seed paired native panel. Never pool fixtures,
 * same-seed tuning replays, exceptions, or censored games into W/L. */
const fs=require('node:fs'),path=require('node:path');
const {runPanel}=require('./agent48-mew-relay-native-panel.cjs');
const RANKS=[1,2,6,8,10,24,26,29];
const SEEDS=[580314927,1937752019]; // fixed before these runs
const ARMS=['lockbridge','direct','relay','wall1','wall2'];
const rank=Number(process.argv[2]),out=process.argv[3]||'artifacts/agent48-matrix';
if(!RANKS.includes(rank))throw new Error('Unsupported panel rank '+rank);
fs.mkdirSync(out,{recursive:true});
const rows=[];
for(let seat=0;seat<2;seat++){
  const seed=SEEDS[seat];
  const result=runPanel({rank,seed,seat,maxActions:650,arms:ARMS,pressurePolicy:'v3',
    thornsPilot:true,captureTrace:false,quiet:true,outDir:path.join(out,'rank-'+rank+'-seat-'+seat)});
  for(const g of result.outcomes){
    const status=!g.finished?'unresolved':g.winnerRaw===seat?'win':g.winnerRaw===1-seat?'loss':'other-terminal';
    const row={rank,seed,seat,arm:g.arm,status,winnerRaw:g.winnerRaw,endReason:g.endReason,
      turns:g.turns,actions:g.actions,firstTurnSlot:g.firstTurnSlot,error:g.error??null,
      researchSha:result.researchSha,twinleafGitlink:result.twinleafGitlink,pressurePolicy:result.pressurePolicy,
      explicitThornsOpponent:[6,24,29].includes(rank),
      candidateAttacks:g.candidateAttacks?.map(a=>[a.turn,a.activePokemon,a.attack])??[],
      opponentAttacks:g.opponentAttacks?.map(a=>[a.turn,a.activePokemon,a.attack])??[],
      candidateWallPromotions:g.pressureAudit?.filter(a=>a.reason==='promote-safeguard-after-knockout').length??0,
      opponentGusts:g.thornsAudit?.filter(a=>a.why==='gust-around-safeguard').length??0};
    rows.push(row);
    console.log(JSON.stringify(row));
  }
  fs.writeFileSync(path.join(out,'rank-'+rank+'-summary.json'),JSON.stringify({
    evidenceClass:'developmental native panel, not tournament-strength inference',rank,seeds:SEEDS,arms:ARMS,rows
  },null,2)+'\n');
}
