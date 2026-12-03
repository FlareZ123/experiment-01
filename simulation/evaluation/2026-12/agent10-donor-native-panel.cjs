'use strict';
// A thin paired orchestration of the existing Agent10/Agent17 native route.
// Both policies are immutable Git blobs, both roles run the same engine and
// opponent policy, and full synthetic traces never enter a live worker.
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {createHash}=require('node:crypto');
const readline=require('node:readline');
const runner=require('../2026-11/agent36-v3-runner.cjs');
const {play}=require('../2026-11/agent10-development-game.cjs');
const {OPPONENTS}=require('../2026-11/agent17-copycat-live-game.cjs');
const {resolveManifest}=require('../../twinleaf/resolve-field.cjs');
const ROOT=path.resolve(__dirname,'../../..');
const PLAN='results/methodology/2026-12/agent10-donor-native-panel-plan.json';
const OUT=path.join(ROOT,'artifacts/agent10-donor-native-panel');
const git=(...args)=>execFileSync('git',args,{cwd:ROOT,encoding:'utf8'}).trim();
const read=relative=>JSON.parse(fs.readFileSync(path.join(ROOT,relative),'utf8'));
const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
function write(file,value){fs.writeFileSync(file,JSON.stringify(value,null,2)+'\n');}
function preRootDeal(snapshot){
  if(!snapshot?.players)return null;
  return digest({turn:snapshot.turn,activePlayerSeat:snapshot.activePlayerSeat,
    players:snapshot.players.map(p=>({seat:p.seat,zones:p.zones,board:p.board}))});
}
async function inspect(dir,seat){
  const filename=path.join(dir,'moves.jsonl');
  if(!fs.existsSync(filename))return {preFirstRootDeal:null,compressorRoots:0,donorPayments:0,copycatRoots:0,selectedDonors:[],copycatChoices:[]};
  const out={preFirstRootDeal:null,compressorRoots:0,donorPayments:0,copycatRoots:0,selectedDonors:[],copycatChoices:[]};
  for await(const line of readline.createInterface({input:fs.createReadStream(filename),crlfDelay:Infinity})){
    if(!line)continue;
    const {record}=JSON.parse(line);
    if(out.preFirstRootDeal===null&&record.isRootDecision)
      out.preFirstRootDeal=preRootDeal(record.fullStateBefore);
    if(record.actingSeat!==seat)continue;
    const t=record.workerDecisionTrace;
    if(!t||t.role!=='candidate')continue;
    const selected=t.actionFrontier?.items?.find(x=>x.token===t.decision?.token);
    if(selected?.kind==='play-card'&&selected.actorPrinting?.includes('Battle Compressor'))out.compressorRoots++;
    if(selected?.kind==='attack'&&selected.attackName==='Copycat')out.copycatRoots++;
    const p=t.promptProjection,source=p?.source;
    if(!p||!source)continue;
    const tokens=new Set(t.decision?.tokens??[t.decision?.token]);
    const choices=p.choices?.filter(x=>tokens.has(x.token)).map(x=>({printing:x.printing??null,label:x.label??null,attackName:x.attackName??null}))??[];
    if(source.sourcePrinting?.includes('Battle Compressor')||source.effectName?.includes('Battle Compressor')){
      const selectedDonor=choices.some(x=>x.printing?.includes('Dialga-GX'));
      out.donorPayments+=Number(selectedDonor);
      out.selectedDonors.push({ordinal:record.actionOrdinal,turn:record.turnBefore,selectedDonor,choices});
    }
    if(source.sourcePrinting?.includes('Mimikyu')||source.effectName?.includes('Copycat')||source.effectName?.includes('Apex Dragon'))
      out.copycatChoices.push({ordinal:record.actionOrdinal,turn:record.turnBefore,source,choices});
  }
  return out;
}
async function main(){
  const plan=read(PLAN),seed=process.argv[2];
  assert.ok(plan.seeds.includes(seed),'unregistered seed');
  const rank=plan.rank,revision=git('rev-parse','HEAD'),enginePin=git('-C','vendor/twinleaf','rev-parse','HEAD');
  assert.equal(enginePin,runner.V3_FIXTURE.engineCommit);
  process.env.AGENT36_TWINLEAF_COMMIT_SHA=enginePin;
  const native=runner.loadNativeRoleDependencies({enginePin});
  const candidate=read(runner.V3_FIXTURE.candidatePath),field=read(runner.V3_FIXTURE.fieldPath);
  const opponent=field.decks.find(d=>d.rank===rank);assert.ok(opponent);
  assert.equal(runner.printed60Fingerprint(candidate),runner.V3_FIXTURE.candidateDeckSha256);
  const candidateDeck=runner.resolvePrintedDeck(candidate,native.CardManager.getInstance().getAllCards(),{label:'Hood Shield'});
  const mapped=resolveManifest({...field,decks:[opponent]},{allowEquivalentBasicEnergies:true,allowJapanesePromoHooks:true}).decks[0];
  assert.equal(mapped.deckSize,60);assert.deepEqual(mapped.unresolved,[]);assert.equal(mapped.playableUnderEngine,true);
  const opponentDeck={fullNames:mapped.cardIds,total:mapped.deckSize,sourceCards:opponent.cards,modifications:mapped.modifications};
  const dir=path.join(OUT,seed);fs.mkdirSync(dir,{recursive:true});
  write(path.join(dir,'resolved-decks.json'),{candidateDeck,opponentDeck});
  const modules={baseline:'simulation/evaluation/2026-12/.agent10-donor-baseline.cjs',donor:'simulation/evaluation/2026-12/.agent10-donor-treatment.cjs'};
  assert.equal(git('hash-object',modules.baseline),plan.baselineBlob);
  assert.equal(git('hash-object',modules.donor),plan.treatmentBlob);
  const rows=[];
  for(const candidateSeat of plan.candidateSeats)for(const arm of plan.arms){
    const armDir=path.join(dir,arm);
    const game=await play({candidateSeat,seed,native,candidateDeck,opponentDeck,revision,enginePin,
      experiment:{outDir:armDir,trialPrefix:'agent10-donor-rank-'+rank,
        copycatLiveHistory:true,candidateDeckSha256:runner.printed60Fingerprint(candidate),
        opponentDeckSha256:runner.printed60Fingerprint(opponent),
        roles:{candidate:modules[arm],opponent:OPPONENTS[rank].path},
        roleOptions:{candidate:runner.V3_FIXTURE_CANDIDATE_POLICY_OPTIONS,opponent:OPPONENTS[rank].options}}});
    const diagnostic=await inspect(path.join(armDir,'candidate-seat-'+candidateSeat),candidateSeat);
    rows.push({arm,rank,...game,...diagnostic});
    write(path.join(dir,'rows.json'),rows);
  }
  const pairs=plan.candidateSeats.map(candidateSeat=>{
    const a=rows.find(x=>x.arm==='baseline'&&x.candidateSeat===candidateSeat),b=rows.find(x=>x.arm==='donor'&&x.candidateSeat===candidateSeat);
    const outcome=x=>!x.finished||x.failureCode?'U':x.winnerSeat===candidateSeat?'W':'L';
    return {seed,rank,candidateSeat,matchedFirstRootDeal:a.preFirstRootDeal!==null&&a.preFirstRootDeal===b.preFirstRootDeal,
      baseline:outcome(a),donor:outcome(b),baselineCompressor:a.compressorRoots,donorCompressor:b.compressorRoots,
      baselineDonor:a.donorPayments,donorDonor:b.donorPayments,baselineCopycat:a.copycatRoots,donorCopycat:b.copycatRoots};
  });
  const result={schema:plan.schema,revision,enginePin,plan,rows,pairs,competitiveGameQualified:false};
  write(path.join(dir,'summary.json'),result);
  console.log('AGENT10_DONOR_PANEL '+JSON.stringify(pairs));
  if(rows.some(x=>!x.finished||x.failureCode)||pairs.some(x=>!x.matchedFirstRootDeal))process.exitCode=1;
}
if(require.main===module)main().catch(e=>{console.error(e.stack??e);process.exitCode=1;});
module.exports={inspect,preRootDeal,main};
