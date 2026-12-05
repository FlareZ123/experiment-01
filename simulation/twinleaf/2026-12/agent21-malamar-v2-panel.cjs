'use strict';
const fs=require('node:fs'),path=require('node:path');
const BLOCKS=[{"rank":10,"seed":2371780459,"source":"v6"},{"rank":32,"seed":230733602,"source":"v2"},{"rank":14,"seed":4026826385,"source":"v3"},{"rank":6,"seed":362766564,"source":"none"},{"rank":29,"seed":714701299,"source":"none"},{"rank":1,"seed":1077830195,"source":"none"}];
function main(){
 const {runPanel}=require('../2026-11/agent48-mew-relay-native-panel.cjs');
 const [r,s,out='artifacts/agent21-malamar-v2']=process.argv.slice(2),rank=Number(r),seed=Number(s);
 const b=BLOCKS.find(x=>x.rank===rank&&x.seed===seed);if(!b)throw Error('unregistered block');
 const rows=[];
 for(const seat of [0,1])for(const arm of ['malamarRondo','malamarRondoV2']){
  const dir=path.join(out,'seat'+seat,arm);
  const common={rank,seed,seat,arms:[arm],outDir:dir,maxActions:950,regidragoPilot:b.source==='none'?false:b.source,thornsPilot:[6,24,29].includes(rank)?'v4':false,energyPromptRepair:true,captureTrace:false,quiet:true,crossArchitecture:true};
  const result=runPanel(arm!=='labLean'?common:{...common,pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true});
  for(const o of result.outcomes){const f=path.join(dir,o.label+'.game.json'),g=fs.existsSync(f)?JSON.parse(fs.readFileSync(f,'utf8')):null;rows.push({cohort:'fresh',rank,seed,seat,source:b.source,arm,finished:o.finished===true,winner:o.winnerRaw??null,turns:o.turns,actions:o.actions,error:o.error??null,prizes:g?.prizesRemaining,initialBoard:g?.initialBoardAtFirstTurn,malamar:g?.malamarRondoAudit??o.malamarRondoAudit??[],candidateAttacks:g?.attackTrace?.filter(a=>a.seat===seat)??[],candidateCards:g?.cardsPlayedBySeat?.[seat]??null,researchSha:result.researchSha,twinleafGitlink:result.twinleafGitlink});}
 }
 fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'comparison.json'),JSON.stringify(rows,null,2)+'\n');console.log(JSON.stringify(rows.map(({malamar,candidateAttacks,candidateCards,initialBoard,...r})=>({...r,initial:initialBoard?.players?.[r.seat]?.active,compressions:malamar.filter(x=>x.why==='malamar-compressor-result').map(x=>[x.turn,x.count]),recharges:malamar.filter(x=>x.why==='malamar-recharge-result').length,copies:malamar.filter(x=>x.why==='malamar-copy-selected').map(x=>[x.turn,x.attack]),candidateAttacks:candidateAttacks.map(x=>[x.turn,x.attack])}))));
}
if(require.main===module)main();module.exports={BLOCKS};
