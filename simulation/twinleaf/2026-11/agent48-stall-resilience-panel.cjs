'use strict';
const fs=require('node:fs'),path=require('node:path');
const {runPanel}=require('./agent48-mew-relay-native-panel.cjs');
const {classifyTerminal}=require('./agent48-crossed-native-panel.cjs');
const ranks=process.argv[2].split(',').map(Number),seed=Number(process.argv[3]),out=process.argv[4]??'artifacts/agent48-stall';
if(![2962672193,1391465225,651506952].includes(seed)||ranks.some(r=>![2,3,7,6,10].includes(r)))throw Error('Unregistered block');
fs.mkdirSync(out,{recursive:true});
const rows=[],policies=process.argv[5]?process.argv[5].split(','):['v10','v12'];
if(policies.some(x=>!['v10','v12','v13','v14'].includes(x)))throw Error('Unknown pilot version');
for(const rank of ranks)for(const seat of [0,1])for(const policy of policies){
 const block=path.join(out,'rank-'+rank+'-seat-'+seat+'-'+policy);
 const panel=runPanel({rank,seed,seat,arms:['wall2'],pressurePolicy:policy,thornsPilot:'v4',regidragoPilot:true,energyPromptRepair:true,maxActions:900,captureTrace:[3,7].includes(rank)&&seed===2962672193,quiet:true,outDir:block});
 const g=panel.outcomes[0],file=path.join(block,g.label+'.game.json'),game=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):null;
 const row={rank,seed,seat,policy,arm:'wall2',status:!g.finished?'unresolved':g.winnerRaw===seat?'win':g.winnerRaw===1-seat?'loss':'other-terminal',terminal:game?classifyTerminal(game):'unresolved',turns:g.turns??null,actions:g.actions??null,error:g.error??null,firstTurnSlot:g.firstTurnSlot??null,researchSha:panel.researchSha,twinleafGitlink:panel.twinleafGitlink,deckHashes:g.deckHashes??null,prizes:game?.prizesRemaining??null,traceComplete:g.traceComplete??false,stallAudit:g.stallAudit??[],mobilityAudit:g.mobilityAudit??[],candidateAttacks:g.candidateAttacks?.length??0,opponentAttacks:g.opponentAttacks?.length??0};
 rows.push(row);
 console.log('STALL_ROW '+JSON.stringify({...row,stallAudit:row.stallAudit.length,mobilityAudit:row.mobilityAudit.length}));
 fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify({evidenceClass:'developmental native policy comparison, unchanged fixed Wall2, paired seats and seeds',ranks,seed,rows},null,2)+'\n');
}
