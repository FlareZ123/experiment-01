'use strict';
const fs=require('node:fs'),path=require('node:path');
const {runPanel}=require('./agent48-mew-relay-native-panel.cjs');
const {classifyTerminal}=require('./agent48-crossed-native-panel.cjs');
const RANKS=[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,24,26,27,29,30,31,32];
const ARMS=['direct','wall2','wallloop'];
const SEED=2962672193;
function runBroad({ranks,seed=SEED,out='artifacts/agent48-broad',trace=false}){
  if(seed!==SEED||ranks.some(r=>!RANKS.includes(r)))throw Error('Unregistered source or seed');
  fs.mkdirSync(out,{recursive:true});
  const rows=[];
  for(const rank of ranks)for(const seat of [0,1]){
    const block=path.join(out,'rank-'+rank+'-seat-'+seat);
    const panel=runPanel({rank,seed,seat,maxActions:900,arms:ARMS,pressurePolicy:'v7',thornsPilot:'v4',regidragoPilot:true,captureTrace:trace,quiet:true,outDir:block});
    for(const g of panel.outcomes){
      const gamePath=path.join(block,g.label+'.game.json');
      const game=fs.existsSync(gamePath)?JSON.parse(fs.readFileSync(gamePath,'utf8')):null;
      const status=!g.finished?'unresolved':g.winnerRaw===seat?'win':g.winnerRaw===1-seat?'loss':'other-terminal';
      const row={rank,seed,seat,arm:g.arm,status,terminal:game?classifyTerminal(game):'unresolved',winnerRaw:g.winnerRaw??null,
        endReason:g.endReason,turns:g.turns??null,actions:g.actions??null,firstTurnSlot:g.firstTurnSlot??null,
        sourcePolicy:[6,24,29].includes(rank)?'Thorns v4':[10,12,13,14,18,20,21,27,32].includes(rank)?'Regidrago native v1':'generic development',
        pressurePolicy:panel.pressurePolicy,researchSha:panel.researchSha,twinleafGitlink:panel.twinleafGitlink,sourceFile:g.sourceFile,
        deckHashes:g.deckHashes??null,traceComplete:g.traceComplete??false,error:g.error??null,
        candidatePrizes:game?.prizesRemaining?.[seat]??null,opponentPrizes:game?.prizesRemaining?.[1-seat]??null,
        candidateAttacks:g.candidateAttacks?.map(a=>[a.turn,a.activePokemon,a.attack])??[],
        opponentAttacks:g.opponentAttacks?.map(a=>[a.turn,a.activePokemon,a.attack])??[],
        regidragoAudit:g.regidragoAudit??[],closureAudit:g.closureAudit??[]};
      rows.push(row);
      console.log(JSON.stringify({rank,seat,arm:row.arm,status,terminal:row.terminal,turns:row.turns,error:row.error,sourcePolicy:row.sourcePolicy}));
      fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify({
        evidenceClass:'developmental native source games; no tournament-strength inference',
        registeredRanks:RANKS,registeredArms:ARMS,seed,ranks,rows
      },null,2)+'\n');
    }
  }
  return rows;
}
if(require.main===module)runBroad({ranks:process.argv[2].split(',').map(Number),out:process.argv[3],trace:process.argv[4]==='true'});
module.exports={runBroad,RANKS,ARMS,SEED};
