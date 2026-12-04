'use strict';
const fs=require('node:fs'),path=require('node:path');
const old=require('./agent31-fusion-echo-panel.cjs');
const FRESH={1:[2169430221],3:[155976337],5:[3938114231],6:[1274902862],10:[3837124164],24:[318920799],29:[2510914437],32:[1807527231]};
const ARMS={replay:['fusionEchoV2'],fresh:['fusionEcho','fusionEchoV2','labLean']};
function options(cohort,rank,seed,seat,arm,outDir){
 if(!ARMS[cohort]?.includes(arm)||!(cohort==='replay'?old.BLOCKS:FRESH)[rank]?.includes(seed))throw Error('unregistered cell');
 const refSeed=old.BLOCKS[rank][0];
 const o=old.options(rank,refSeed,seat,arm==='fusionEchoV2'?'fusionEcho':arm,outDir);
 return {...o,seed,arms:[arm]};
}
function main(){
 const {runPanel}=require('./agent48-mew-relay-native-panel.cjs');
 const {classifyTerminal}=require('./agent48-crossed-native-panel.cjs');
 const [cohort,rs,ss,out='artifacts/fusion-echo-v2']=process.argv.slice(2),rank=Number(rs),seed=Number(ss);
 fs.mkdirSync(out,{recursive:true});const rows=[];
 for(const seat of [0,1])for(const arm of ARMS[cohort]){
  const dir=path.join(out,'seat-'+seat,arm),opts=options(cohort,rank,seed,seat,arm,dir);
  try{
   const r=runPanel(opts),o=r.outcomes[0],g=o.finished?JSON.parse(fs.readFileSync(path.join(dir,o.label+'.game.json'),'utf8')):null;
   rows.push({cohort,rank,seed,seat,arm,finished:o.finished,winner:o.winnerRaw,firstTurnSlot:o.firstTurnSlot,terminal:g?classifyTerminal(g):null,turns:o.turns,actions:o.actions,error:o.error??null,deckHashes:o.deckHashes,researchSha:r.researchSha,twinleafGitlink:r.twinleafGitlink,prizes:g?.prizesRemaining,initialBoard:g?.initialBoardAtFirstTurn,sourcePolicy:opts.regidragoPilot||opts.thornsPilot||opts.championPilot||opts.stallOpponent,candidatePolicy:opts,fusionAudit:o.fusionEchoAudit??[],candidateAttacks:o.candidateAttacks,opponentAttacks:o.opponentAttacks});
  }catch(e){rows.push({cohort,rank,seed,seat,arm,finished:false,error:String(e.stack??e)});}
  fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(rows,null,2)+'\n');
 }
 console.log(JSON.stringify(rows.map(r=>({cohort,rank:r.rank,seed:r.seed,seat:r.seat,arm:r.arm,finished:r.finished,winner:r.winner,turns:r.turns,error:r.error}))));
}
if(require.main===module)main();
module.exports={FRESH,ARMS,options};
