'use strict';
const fs=require('node:fs'),path=require('node:path');
const {ARMS,MODES,seeds,options}=require('./agent31-first-attack-v6-v2-design.cjs');
const {runPanel}=require('../2026-11/agent48-mew-relay-native-panel.cjs');
const {classifyTerminal}=require('../2026-11/agent48-crossed-native-panel.cjs');
const [cohort,out]=process.argv.slice(2);
if(!out||!seeds[cohort])throw Error('usage: diagnostic|development|validation output');
fs.mkdirSync(out,{recursive:true});
const rows=[];
for(const seed of seeds[cohort][10])for(const seat of [0,1])for(const arm of ARMS)for(const mode of MODES){
  const dir=path.join(out,String(seed),'seat-'+seat,arm,mode);
  const panel=runPanel(options(cohort,seed,seat,arm,mode,dir)),o=panel.outcomes[0];
  const file=path.join(dir,o.label+'.game.json');
  const game=o.finished&&fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):null;
  const status=!o.finished?'unresolved':o.winnerRaw===seat?'win':o.winnerRaw===1-seat?'loss':'other-terminal';
  rows.push({
    cohort,rank:10,seed,seat,arm,mode,source:'v6',status,
    winnerRaw:o.winnerRaw??null,terminal:game?classifyTerminal(game):'unresolved',
    turns:o.turns??null,actions:o.actions??null,error:o.error??null,
    firstTurnSlot:o.firstTurnSlot??null,researchSha:panel.researchSha,
    twinleafGitlink:panel.twinleafGitlink,deckHashes:o.deckHashes??null,
    policy:o.policy??null,traceComplete:o.traceComplete??false,
    traceErrors:o.traceErrors??[],firstAttackAudit:o.firstAttackAudit??[],
    denialAudit:o.resourceDenialAudit??[],sourceAudit:o.regidragoAudit??[],
    candidateAttacks:o.candidateAttacks??[],opponentAttacks:o.opponentAttacks??[],
    candidatePrizes:game?.prizesRemaining?.[seat]??null,
    opponentPrizes:game?.prizesRemaining?.[1-seat]??null
  });
  fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(rows,null,2)+'\n');
  console.log(cohort,10,seed,seat,arm,mode,status,'redirects',rows.at(-1).firstAttackAudit.length);
}
