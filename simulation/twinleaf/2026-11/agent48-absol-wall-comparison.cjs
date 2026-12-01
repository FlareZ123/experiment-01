'use strict';
const fs=require('node:fs'),path=require('node:path');
const {runPanel}=require('./agent48-mew-relay-native-panel.cjs');
const {classifyTerminal}=require('./agent48-crossed-native-panel.cjs');
const ranks=process.argv[2].split(',').map(Number),seed=Number(process.argv[3]),out=process.argv[4]??'artifacts/agent48-tempo';
const policies=process.argv[5]?process.argv[5].split(','):['v7','v8','v9'],arm='wall2',rows=[];
if(!Number.isSafeInteger(seed)||seed<0||seed>0xffffffff||ranks.some(r=>![2,3,7,8,9,10,11,16,19,20,21,22,26,32].includes(r)))throw Error('Unregistered comparison rank or seed');
fs.mkdirSync(out,{recursive:true});
for(const rank of ranks)for(const seat of [0,1])for(const policy of policies){
  const block=path.join(out,'rank-'+rank+'-seat-'+seat+'-'+policy);
  const panel=runPanel({rank,seed,seat,arms:[arm],pressurePolicy:policy,thornsPilot:'v4',regidragoPilot:true,energyPromptRepair:true,maxActions:900,captureTrace:process.argv[6]==='trace',quiet:true,outDir:block});
  const g=panel.outcomes[0],file=path.join(block,g.label+'.game.json'),game=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):null;
  const row={rank,seed,seat,policy,arm,status:!g.finished?'unresolved':g.winnerRaw===seat?'win':g.winnerRaw===1-seat?'loss':'other-terminal',terminal:game?classifyTerminal(game):'unresolved',turns:g.turns??null,actions:g.actions??null,error:g.error??null,sourcePolicy:[10,20,21,32].includes(rank)?'Regidrago native v1':'generic development',sourceFile:g.sourceFile,researchSha:panel.researchSha,twinleafGitlink:panel.twinleafGitlink,deckHashes:g.deckHashes??null,prizes:game?.prizesRemaining??null,controlAudit:g.controlAudit??[],tempoAudit:g.tempoAudit??[],absolAudit:g.absolAudit??[],attacks:g.candidateAttacks?.map(a=>[a.turn,a.activePokemon,a.attack])??[],opponentAttacks:g.opponentAttacks?.map(a=>[a.turn,a.activePokemon,a.attack])??[]};
  rows.push(row);console.log(JSON.stringify({rank,seat,policy,status:row.status,terminal:row.terminal,turns:row.turns,error:row.error}));
  fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify({evidenceClass:'developmental native policy comparison, fixed Wall2',ranks,seed,policies,rows},null,2)+'\n');
}
