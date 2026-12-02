'use strict';
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const {resolveManifest}=require('../resolve-field.cjs');
const {runMatch}=require('../headless.cjs');
const {installFangPilot}=require('./agent13-fang-native-pilot.cjs');
const {installRegidragoPilot}=require('../2026-11/agent48-regidrago-native-pilot.cjs');
const {installThornsPilot}=require('../2026-11/agent48-native-thorns-pilot-v4.cjs');
const {installEnginePilot}=require('../2026-11/agent48-shadow-rider-engine-pilot.cjs');
const {installAbsolWall}=require('../2026-11/agent48-absol-wall-pilot.cjs');
const opponentPolicy=(rank,ai,seat,deckIds)=>[6,24,29].includes(rank)?installThornsPilot(ai,seat):rank===1?installEnginePilot(ai,seat,deckIds,{tempo:true,stallResilience:true,protectControl:true}):[8,11,16,22].includes(rank)?installAbsolWall(ai,seat,deckIds):[10,12,13,14,18,20,21,27,32].includes(rank)?installRegidragoPilot(ai,seat,deckIds):[];
const root=path.resolve(__dirname,'../../..');
const read=f=>JSON.parse(fs.readFileSync(path.join(root,f),'utf8'));
const git=a=>cp.execFileSync('git',a,{cwd:root,encoding:'utf8'}).trim();
const field=read('results/aichi-2026/full-decklists.json');
const variant=process.argv[5]||'v8';
if(!['v8','v9'].includes(variant))throw Error('unknown candidate variant');
const phantom=variant==='v9';
const candidate=read('results/decks/2026-12/agent13/'+(phantom?'direct-mirage-wall-v9-phantom-fang-60.json':'direct-mirage-wall-v8-fang-60.json'));
const {installPhantomFangPaperHooks}=require('./agent13-phantom-fang-paper-hooks.cjs');
function resolve(deck,label){
  const nativeDeck={...deck,cards:deck.cards.map(c=>({...c,name:c.nativeName||c.name}))};
  const d=resolveManifest({source:label,decks:[nativeDeck]},{allowEquivalentBasicEnergies:true,allowJapanesePromoHooks:true}).decks[0];
  if(!d?.playableUnderEngine||d.cardIds.length!==60)throw Error('Unresolved '+label+': '+JSON.stringify(d));
  return d;
}
const rank=Number(process.argv[2]||10),seed=Number(process.argv[3]||580314927),cap=Number(process.argv[4]||450);
if(!field.decks.some(d=>d.rank===rank)||!Number.isSafeInteger(seed)||seed<0||seed>0xffffffff||!Number.isSafeInteger(cap)||cap<20||cap>900)throw Error('Invalid experiment parameters');
const pin=git(['rev-parse','HEAD:vendor/twinleaf']);
if(git(['-C','vendor/twinleaf','rev-parse','HEAD'])!==pin)throw Error('Wrong submodule checkout');
const outDir='artifacts/agent13-fang-native';
fs.mkdirSync(outDir,{recursive:true});
const result={researchSha:git(['rev-parse','HEAD']),twinleafGitlink:pin,rank,seed,cap,variant,evidenceClass:'developmental games, not qualified',outcomes:[]};
try{
 const a=resolve(candidate,'Fang '+variant),b=resolve(field.decks.find(d=>d.rank===rank),'Aichi rank '+rank);
 for(const seat of [0,1])for(const fang of [false,true]){
   let ownAudit=[],opponentAudit=[];
   const label='fang-'+fang+'-rank'+rank+'-seed'+seed+'-seat'+seat;
   let record={label,seat,fang};
   let restore=()=>{};
   try{
     if(phantom)restore=installPhantomFangPaperHooks();
     const game=runMatch({
       deckA:seat===0?a.cardIds:b.cardIds,deckB:seat===0?b.cardIds:a.cardIds,seed,maxActions:cap,label,
       strictPromptValidation:true,supporterDecisionCorrection:true,forestSealSearchCorrection:true,
       battleCompressorPositiveSelectionCorrection:true,grandTreeFirstTurnCorrection:true,doubleDragonRecovery:true,
       isolatePolicyRandomness:true,isolatePhysicalShuffleRandomness:true,leleEntryAbilityLockCorrection:true,
       radiantGateLockCorrection:true,entryDrawLockCorrection:true,mimikyuApexCopycatCompatibility:true,
       mimikyuDeclaredHistoryCorrection:true,regidragoDeclaredHistoryCorrection:true,passClearsLastAttackCorrection:true,
       snorlaxRetreatStartCorrection:true,hisuianHeavyBallPrizeShuffleCorrection:true,
       enforceVisiblePlayLockBothSeats:true,visiblePlayLockBasicBenchFallback:true,captureStartingBoard:true,
       captureDecisionTrace:true,capturePublicAttackTransitions:true,captureFinalPublicBoard:true,
       onRootAgentsCreated:agents=>{if(fang)ownAudit=installFangPilot(agents[seat],seat,{phantom});opponentAudit=opponentPolicy(rank,agents[1-seat],1-seat,b.cardIds);}
     });
     record={...record,finished:game.finished,endReason:game.endReason,winnerRaw:game.winner,turns:game.turns,actions:game.actions,firstTurnSlot:game.firstTurnSlot,prizesRemaining:game.prizesRemaining,attackTrace:game.attackTrace,finalPublicBoard:game.finalPublicBoard,ownAudit,opponentAudit};
     fs.writeFileSync(path.join(outDir,label+'.game.json'),JSON.stringify({...game,ownAudit,opponentAudit},null,2)+'\n');
   }catch(e){record={...record,finished:false,error:String(e?.stack||e),ownAudit,opponentAudit};}
   finally{restore();}
   result.outcomes.push(record);
   console.log(JSON.stringify({label,finished:record.finished,endReason:record.endReason,winnerRaw:record.winnerRaw,turns:record.turns,fangFinishes:ownAudit.filter(x=>x.why==='fang-poisoned-finisher').length,error:record.error}));
   fs.writeFileSync(path.join(outDir,'summary.json'),JSON.stringify(result,null,2)+'\n');
 }
}catch(e){result.error=String(e?.stack||e);fs.writeFileSync(path.join(outDir,'summary.json'),JSON.stringify(result,null,2)+'\n');throw e;}
