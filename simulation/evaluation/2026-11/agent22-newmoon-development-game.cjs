'use strict';
// Bounded developmental New Moon v3 games, using the existing native worker
// driver rather than a second simulator. No game/competitive claim at setup.
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {execFileSync}=require('node:child_process');
const ROOT=path.resolve(__dirname,'../../..');
const OUT=path.join(ROOT,'artifacts/agent22-newmoon-development-game');
const CANDIDATE='results/als/new-moon-dusknoir-shadow-bind-v3-60.json';
const POLICY='simulation/evaluation/2026-11/agent22-newmoon-v3-countercatcher-worker-standalone.cjs';
const read=p=>JSON.parse(fs.readFileSync(path.join(ROOT,p),'utf8'));
const hash=s=>createHash('sha256').update(s).digest('hex');
const fingerprint=entries=>hash(entries.map(r=>r.id+':'+r.count+'\n').sort((a,b)=>a.localeCompare(b,'en')).join(''));
function resolveNewMoon(candidate,original,lockbreak,manager,expectedSha){
  assert.equal(fingerprint(candidate.entries),expectedSha,'fixed 60 changed');
  const originals=new Map(original.entries.map(r=>[r.id,r]));
  const additions=new Map(lockbreak.entries.map(r=>[r.english_proxy_card_id,r]));
  const fullNames=[],resolvedRows=[],categoryCounts={};
  for(const row of candidate.entries){
    assert.ok(Number.isInteger(row.count)&&row.count>0);
    const src=originals.get(row.id);
    // One new Stage 2 in v3; confirm exact number and relevant mechanics.
    const dusk=row.id==='sv6pt5-20';
    const alias=dusk?'Dusknoir SFA':src?.twinleaf_full_name??additions.get(row.id)?.twinleaf_full_name;
    assert.ok(alias,'no explicit mapping for '+row.id);
    const card=manager.getCardByName(alias);
    assert.ok(card,'engine missing '+alias);
    assert.equal(card.fullName,alias);
    if(dusk){
      assert.equal(String(card.setNumber),'20');
      assert.ok(card.powers?.some(p=>p.name==='Cursed Blast'));
      assert.ok(card.attacks?.some(a=>a.name==='Shadow Bind'));
    }
    if(src?.signature)assert.ok([...(card.powers??[]),...(card.attacks??[])].some(x=>x.name===src.signature),'wrong mechanic '+alias);
    const enginePrinting={set:card.set,number:String(card.setNumber),language:'en'};
    for(let i=0;i<row.count;i++)fullNames.push(alias);
    resolvedRows.push({sourceCardId:row.id,name:row.name,category:row.type,count:row.count,enginePrinting,engineFullName:alias});
    categoryCounts[row.type]=(categoryCounts[row.type]??0)+row.count;
  }
  assert.equal(fullNames.length,60);
  assert.deepEqual(categoryCounts,{'Pokémon':20,Trainer:34,Energy:6});
  return {fullNames,resolvedRows,categoryCounts,total:60};
}
async function main(){
  const runner=require('./agent36-v3-runner.cjs');
  const {play}=require('./agent10-development-game.cjs');
  const policy=require('./agent22-newmoon-v3-countercatcher-worker-standalone.cjs');
  const git=(...args)=>execFileSync('git',args,{cwd:ROOT,encoding:'utf8'}).trim();
  const revision=git('rev-parse','HEAD');
  const enginePin=git('-C','vendor/twinleaf','rev-parse','HEAD');
  assert.equal(enginePin,runner.V3_FIXTURE.engineCommit);
  process.env.AGENT36_TWINLEAF_COMMIT_SHA=enginePin;
  const seed=process.argv[2]??'agent22-newmoon-20261130-01';
  assert.match(seed,/^[a-zA-Z0-9._-]{1,100}$/);
  const native=runner.loadNativeRoleDependencies({enginePin});
  const manager=native.CardManager.getInstance();
  const candidate=read(CANDIDATE),field=read(runner.V3_FIXTURE.fieldPath);
  const rank=Number(process.argv[3]??1);
  const opponents={
    1:{path:runner.V3_FIXTURE.opponentWorkerPolicyPath,sha:runner.V3_FIXTURE.opponentDeckSha256,options:runner.V3_FIXTURE_OPPONENT_POLICY_OPTIONS},
    2:{path:'simulation/evaluation/2026-11/agent45-rank2-vileplume-control-opponent-policy-v2.cjs',sha:'4845baf0e66c61139095b904a6929c0680bd69784dbf85b01a1a8f872a1a3996',options:{}},
    6:{path:'simulation/evaluation/2026-11/agent39-rank6-iron-thorns-opponent-policy.cjs',sha:'12d135e3b5a2e119670d6dd2a2d996c18bedc6be3c044ebe9d472f43283b0642',options:{}}
  };
  const entry=opponents[rank];
  assert.ok(entry,'supported developmental ranks are 1, 2, 6');
  const opponent=field.decks.find(d=>d.rank===rank);
  assert.equal(runner.printed60Fingerprint(opponent),entry.sha);
  const candidateDeck=resolveNewMoon(candidate,read('results/als/new-moon-perfection-english-map.json'),
    read('results/als/new-moon-lockbreak-english-proxy-60.json'),manager,policy.DECK_SHA);
  const opponentDeck=runner.resolvePrintedDeck(opponent,manager.getAllCards(),{label:'Aichi rank '+rank});
  const {DeckAnalyser}=require('../../../vendor/twinleaf/ptcg-server/output/game/cards/deck-analyser');
  const {Format}=require('../../../vendor/twinleaf/ptcg-server/output/game/store/card/card-types');
  for(const deck of [candidateDeck,opponentDeck])assert.equal(new DeckAnalyser(deck.fullNames).isValid(Format.EXPANDED),true);
  fs.mkdirSync(OUT,{recursive:true});
  const experiment={outDir:OUT,trialPrefix:'agent22-newmoon-development-rank'+rank,
    roles:{candidate:POLICY,opponent:entry.path},
    roleOptions:{candidate:{},opponent:entry.options},
    candidateDeckSha256:policy.DECK_SHA,opponentDeckSha256:entry.sha};
  const json=(name,o)=>fs.writeFileSync(path.join(OUT,name),JSON.stringify(o,null,2)+'\n');
  json('resolved-decks.json',{rank,candidateDeck,opponentDeck,candidateIdentityType:'source-id-count-sha256',opponentIdentityType:'printed60-fingerprint',fixtureOnly:true});
  const outcomes=[];
  for(const candidateSeat of [0,1])outcomes.push(await play({candidateSeat,seed,native,candidateDeck,opponentDeck,revision,enginePin,experiment}));
  json('summary.json',outcomes);
  if(outcomes.some(row=>!row.finished||row.failureCode))process.exitCode=1;
}
if(require.main===module)main().catch(e=>{console.error(e.stack??e);process.exitCode=1});
module.exports={resolveNewMoon,fingerprint,main};
