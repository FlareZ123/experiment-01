'use strict';
const fs=require('node:fs'),path=require('node:path');
const {runPanel}=require('./agent48-mew-relay-native-panel.cjs');
const {classifyTerminal}=require('./agent48-crossed-native-panel.cjs');
const {options:portfolioOptions,seeds:portfolioSeeds}=require('./agent31-source-portfolio-design.cjs');
const BLOCKS={diagnostic:{10:[2850703325]},fresh:{10:[2165730851,3316749120],32:[1458107632,395181024],14:[2263492078],20:[1220396757]},control:{24:[3491260872],29:[2714952879]}};
const ARMS=['labLean','fabaLoop'];
const [cohort,rs,out]=process.argv.slice(2),rank=Number(rs);
if(!out||!BLOCKS[cohort]?.[rank])throw Error('unregistered block');
fs.mkdirSync(out,{recursive:true});
const rows=[];
for(const seed of BLOCKS[cohort][rank])for(const seat of [0,1])for(const arm of ARMS)for(const mode of ['off','forecast']){
 const dir=path.join(out,String(seed),'seat-'+seat,arm,mode);
 // Use the identical baseline option bundle from the portfolio experiment;
 // only the registered physical seed, rank, source and treatment change.
 const template=portfolioOptions('development',10,portfolioSeeds.development[10][0],seat,arm,'v5',dir);
 const opts={...template,rank,seed,outDir:dir,regidragoPilot:cohort==='control'?false:'v5',thornsPilot:cohort==='control'?'v4':false,forecastTemple:mode==='forecast'};
 const p=runPanel(opts),o=p.outcomes[0],file=path.join(dir,o.label+'.game.json');
 const g=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):null;
 rows.push({cohort,rank,seed,seat,arm,mode,status:!o.finished?'unresolved':o.winnerRaw===seat?'win':o.winnerRaw===1-seat?'loss':'other-terminal',winner:o.winnerRaw??null,turns:o.turns??null,firstTurnSlot:o.firstTurnSlot??null,researchSha:p.researchSha,twinleafGitlink:p.twinleafGitlink,deckHashes:o.deckHashes??null,terminal:g?classifyTerminal(g):null,error:o.error??null,traceComplete:o.traceComplete??false,forecastAudit:o.forecastTempleAudit??[],sourceAttacks:o.opponentAttacks??[],candidateAttacks:o.candidateAttacks??[],candidatePrizes:g?.prizesRemaining?.[seat]??null,opponentPrizes:g?.prizesRemaining?.[1-seat]??null,stadiumPlays:g?.cardsPlayedBySeat?.[seat]?.['Temple of Sinnoh']??null});
 fs.writeFileSync(path.join(out,'forecast-summary.json'),JSON.stringify(rows,null,2)+'\n');
 console.log(cohort,rank,seed,seat,arm,mode,rows.at(-1).status);
}
