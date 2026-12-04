'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const old=require('./agent31-fusion-echo-panel.cjs');
const {withPaperMeloettaEcho}=require('../agent31-paper-meloetta-echo-hook.cjs');
const {withPaperFusionStrikeEnergy}=require('../agent31-paper-fse-hook.cjs');
const ARMS=['fusionEchoV2','labLean'];
const RANKS=[1,3,5,6,10,24,29,32];
const BLOCKS=Object.fromEntries(RANKS.map(r=>[r,Array.from({length:[10,32].includes(r)?3:2},(_,i)=>crypto.createHash('sha256').update('agent31-fusion-paper-v3:20261204:'+r+':'+i).digest().readUInt32BE(0))]));
function options(rank,seed,seat,arm,outDir){
 if(!BLOCKS[rank]?.includes(seed)||!ARMS.includes(arm)||![0,1].includes(seat))throw Error('unregistered cell');
 const o=old.options(rank,old.BLOCKS[rank][0],seat,arm==='fusionEchoV2'?'fusionEcho':arm,outDir);
 return {...o,seed,arms:[arm]};
}
function main(){
 const {runPanel}=require('./agent48-mew-relay-native-panel.cjs');
 const {classifyTerminal}=require('./agent48-crossed-native-panel.cjs');
 const [rs,ss,out='artifacts/fusion-paper-v3']=process.argv.slice(2),rank=Number(rs),seed=Number(ss);
 fs.mkdirSync(out,{recursive:true});const rows=[];
 for(const seat of [0,1])for(const arm of ARMS){
  const dir=path.join(out,'seat-'+seat,arm),opts=options(rank,seed,seat,arm,dir);
  try{
   // Symmetric engine semantics, even when the original opponent has Mew/FSE.
   const fix=withPaperMeloettaEcho(()=>withPaperFusionStrikeEnergy(()=>runPanel(opts)));
   const r=fix.result.result,o=r.outcomes[0],g=o.finished?JSON.parse(fs.readFileSync(path.join(dir,o.label+'.game.json'),'utf8')):null;
   rows.push({cohort:'fresh-corrected',rank,seed,seat,arm,finished:o.finished,winner:o.winnerRaw,firstTurnSlot:o.firstTurnSlot,terminal:g?classifyTerminal(g):null,turns:o.turns,actions:o.actions,error:o.error??null,deckHashes:o.deckHashes,researchSha:r.researchSha,twinleafGitlink:r.twinleafGitlink,prizes:g?.prizesRemaining,initialBoard:g?.initialBoardAtFirstTurn,sourcePolicy:opts.regidragoPilot||opts.thornsPilot||opts.championPilot||opts.stallOpponent,candidatePolicy:opts,fusionAudit:o.fusionEchoAudit??[],candidateAttacks:o.candidateAttacks,opponentAttacks:o.opponentAttacks,paperEchoAudit:fix.audit,paperFseAudit:fix.result.audit});
  }catch(e){rows.push({cohort:'fresh-corrected',rank,seed,seat,arm,finished:false,error:String(e.stack??e)});}
  fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(rows,null,2)+'\n');
 }
 console.log(JSON.stringify(rows.map(r=>({rank:r.rank,seed:r.seed,seat:r.seat,arm:r.arm,finished:r.finished,winner:r.winner,turns:r.turns,error:r.error,echo:r.paperEchoAudit?.correctedEffects}))));
}
if(require.main===module)main();
module.exports={ARMS,RANKS,BLOCKS,options};
