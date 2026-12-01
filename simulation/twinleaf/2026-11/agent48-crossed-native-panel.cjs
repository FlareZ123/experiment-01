'use strict';
/* Cross each predeclared seed with both physical seats, with the same
 * block used for each fixed candidate. Keep full native traces, and never
 * count unresolved/exception outcomes as either wins or losses. */
const fs=require('node:fs'),path=require('node:path');
const {runPanel}=require('./agent48-mew-relay-native-panel.cjs');
const RANKS=[6,24,29],SEEDS=[326370698,1692882606];
const ARMS=['direct','hybrid','wall2','cleanup'];
function classifyTerminal(g) {
  if(!g.finished)return 'unresolved';
  const w=g.winner;
  if(![0,1].includes(w))return 'other-terminal';
  const a=g.terminalTransition?.after,b=g.terminalTransition?.before;
  if(!a?.players?.[w]||!a?.players?.[1-w])return 'unclassified';
  const win=a.players[w],lose=a.players[1-w];
  if(win.prizesRemaining===0&&lose.inPlayPokemon===0)return 'prizes-and-board-out';
  if(win.prizesRemaining===0)return 'prizes';
  if(lose.inPlayPokemon===0)return 'board-out';
  if(lose.deckRemaining===0&&a.activePlayer===1-w&&b?.turn!==a.turn)return 'deck-out';
  return 'unclassified';
}
function runCrossed({rank,seed,out='artifacts/agent48-crossed'}){
  if(!RANKS.includes(rank)||!SEEDS.includes(seed))throw new Error('Unregistered rank or seed');
  fs.mkdirSync(out,{recursive:true});
  const rows=[];
  for(const seat of [0,1]){
    const block=path.join(out,'rank-'+rank+'-seed-'+seed+'-seat-'+seat);
    const panel=runPanel({rank,seed,seat,maxActions:900,arms:ARMS,pressurePolicy:'v6',
      thornsPilot:'v4',captureTrace:true,quiet:true,outDir:block});
    for(const g of panel.outcomes){
      const gamePath=path.join(block,g.label+'.game.json');
      const game=fs.existsSync(gamePath)?JSON.parse(fs.readFileSync(gamePath,'utf8')):null;
      const status=!g.finished?'unresolved':g.winnerRaw===seat?'win':g.winnerRaw===1-seat?'loss':'other-terminal';
      const row={rank,seed,seat,arm:g.arm,status,winnerRaw:g.winnerRaw??null,endReason:g.endReason,
        terminal:game?classifyTerminal(game):'unresolved',turns:g.turns??null,actions:g.actions??null,
        firstTurnSlot:g.firstTurnSlot??null,researchSha:panel.researchSha,twinleafGitlink:panel.twinleafGitlink,
        pressurePolicy:panel.pressurePolicy,thornsPilot:panel.thornsPilot,sourceFile:g.sourceFile,
        deckHashes:g.deckHashes??null,traceComplete:g.traceComplete??false,traceSteps:g.traceSteps??null,
        traceErrors:g.traceErrors??[],error:g.error??null,tracePath:path.relative(out,path.join(block,g.label+'.trace.txt')),
        candidateAttacks:g.candidateAttacks?.map(a=>[a.turn,a.activePokemon,a.attack])??[],
        opponentAttacks:g.opponentAttacks?.map(a=>[a.turn,a.activePokemon,a.attack])??[],
        candidatePrizes:game?.prizesRemaining?.[seat]??null,opponentPrizes:game?.prizesRemaining?.[1-seat]??null,
        closure:g.closureAudit??[],counterplay:g.thornsAudit?.filter(a=>a.why.startsWith('v4-'))??[]};
      rows.push(row);
      console.log(JSON.stringify({rank,seed,seat,arm:row.arm,status,terminal:row.terminal,turns:row.turns,error:row.error,traceComplete:row.traceComplete}));
      fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify({
        evidenceClass:'developmental paired native games; no tournament-strength inference',
        registeredRanks:RANKS,registeredSeeds:SEEDS,registeredArms:ARMS,rank,seed,rows
      },null,2)+'\n');
    }
  }
  return rows;
}
if(require.main===module)runCrossed({rank:Number(process.argv[2]),seed:Number(process.argv[3]),out:process.argv[4]});
module.exports={classifyTerminal,runCrossed,RANKS,SEEDS,ARMS};
