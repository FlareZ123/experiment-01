'use strict';
const fs=require('node:fs'),path=require('node:path');
const {ARMS,seeds,options}=require('./agent31-source-portfolio-v6-design.cjs');
const {runPanel}=require('../2026-11/agent48-mew-relay-native-panel.cjs');
const {classifyTerminal}=require('../2026-11/agent48-crossed-native-panel.cjs');
const [cohort,rs,out]=process.argv.slice(2),rank=Number(rs);
if(!out||!seeds[cohort]?.[rank])throw Error('usage: development|validation rank output');
fs.mkdirSync(out,{recursive:true});
const rows=[];
for(const seed of seeds[cohort][rank])for(const seat of [0,1])for(const arm of ARMS){
  const dir=path.join(out,String(seed),'seat-'+seat,arm);
  const panel=runPanel(options(cohort,rank,seed,seat,arm,dir)),o=panel.outcomes[0];
  const file=path.join(dir,o.label+'.game.json');
  const game=o.finished&&fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):null;
  const status=!o.finished?'unresolved':o.winnerRaw===seat?'win':o.winnerRaw===1-seat?'loss':'other-terminal';
  rows.push({
    cohort,rank,seed,seat,arm,source:'v6',status,
    winnerRaw:o.winnerRaw??null,terminal:game?classifyTerminal(game):'unresolved',
    turns:o.turns??null,actions:o.actions??null,error:o.error??null,
    firstTurnSlot:o.firstTurnSlot??null,researchSha:panel.researchSha,
    twinleafGitlink:panel.twinleafGitlink,deckHashes:o.deckHashes??null,
    policy:o.policy??null,traceComplete:o.traceComplete??false,
    traceErrors:o.traceErrors??[],sourceAudit:o.regidragoAudit??[],
    candidateAttacks:o.candidateAttacks??[],opponentAttacks:o.opponentAttacks??[],
    candidatePrizes:game?.prizesRemaining?.[seat]??null,
    opponentPrizes:game?.prizesRemaining?.[1-seat]??null
  });
  fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(rows,null,2)+'\n');
  console.log(cohort,rank,seed,seat,arm,status,'squawkAudit',rows.at(-1).sourceAudit.filter(a=>/squawk/i.test(JSON.stringify(a))).length);
}
