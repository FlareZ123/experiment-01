'use strict';
const fs=require('node:fs'),path=require('node:path');
const {ARMS,VERSIONS,seeds,options}=require('./agent31-source-portfolio-design.cjs');
const {runPanel}=require('./agent48-mew-relay-native-panel.cjs');
const {classifyTerminal}=require('./agent48-crossed-native-panel.cjs');
const [cohort,rs,out]=process.argv.slice(2),rank=Number(rs);
if(!out||!seeds[cohort]?.[rank])throw Error('usage: cohort rank output');
fs.mkdirSync(out,{recursive:true});
const rows=[];
for(const seed of seeds[cohort][rank])for(const seat of [0,1])for(const arm of ARMS)for(const source of cohort==='control'?['thorns-v4']:VERSIONS){
 const dir=path.join(out,String(seed),'seat-'+seat,arm,source),opts=options(cohort,rank,seed,seat,arm,source,dir);
 const panel=runPanel(opts),o=panel.outcomes[0],file=path.join(dir,o.label+'.game.json');
 const game=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):null;
 const status=!o.finished?'unresolved':o.winnerRaw===seat?'win':o.winnerRaw===1-seat?'loss':'other-terminal';
 rows.push({cohort,rank,seed,seat,arm,source,status,winnerRaw:o.winnerRaw??null,terminal:game?classifyTerminal(game):'unresolved',turns:o.turns??null,actions:o.actions??null,error:o.error??null,firstTurnSlot:o.firstTurnSlot??null,researchSha:panel.researchSha,twinleafGitlink:panel.twinleafGitlink,deckHashes:o.deckHashes??null,policy:o.policy??null,traceComplete:o.traceComplete??false,traceErrors:o.traceErrors??[],candidateAttacks:o.candidateAttacks??[],opponentAttacks:o.opponentAttacks??[],sourceAudit:o.regidragoAudit?.length?o.regidragoAudit:o.thornsAudit??[],denialAudit:o.resourceDenialAudit??[],candidatePrizes:game?.prizesRemaining?.[seat]??null,opponentPrizes:game?.prizesRemaining?.[1-seat]??null});
 fs.writeFileSync(path.join(out,'portfolio-summary.json'),JSON.stringify(rows,null,2)+'\n');
 console.log(cohort,rank,seed,seat,arm,source,status);
}
