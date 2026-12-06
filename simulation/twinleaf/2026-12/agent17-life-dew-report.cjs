'use strict';
const fs=require('node:fs'),path=require('node:path');
const {MATRIX,ARMS}=require('./agent17-life-dew-panel.cjs');
function collect(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(x=>x.isDirectory()?collect(path.join(dir,x.name)):x.name==='summary.json'?[JSON.parse(fs.readFileSync(path.join(dir,x.name),'utf8'))]:[]);}
function report(blocks){
 const expected=new Map(MATRIX.flatMap(b=>b.seeds.flatMap(seed=>[0,1].flatMap(seat=>ARMS.map(arm=>[`${b.rank}/${seed}/${seat}/${arm}`,{rank:b.rank,seed,seat,arm,sourcePolicy:b.sourcePolicy}])))));
 const actual=new Map(),errors=[];
 for(const block of blocks){
  if(block.schema!=='agent17-life-dew-native-v1')throw Error('wrong schema');
  for(const r of block.rows){
   const key=`${r.rank}/${r.seed}/${r.seat}/${r.arm}`;
   if(!expected.has(key)||actual.has(key)||r.fullStateTraceCapturedAtRuntime!==false)throw Error('unexpected, duplicate or unsafe cell '+key);
   if(!['win','loss','terminal-other','unresolved'].includes(r.status))throw Error('invalid status');
   actual.set(key,{...r,sourcePolicy:block.sourcePolicy,workflowRunId:block.workflowRunId,dispatchedCommit:block.dispatchedCommit});
  }
 }
 const rows=[...expected].map(([key,v])=>actual.get(key)||{...v,status:'missing',fullStateTraceCapturedAtRuntime:false});
 const complete=rows.every(r=>['win','loss'].includes(r.status));
 const pins=[...new Set(rows.map(r=>r.twinleafGitlink).filter(Boolean))],commits=[...new Set(rows.map(r=>r.researchSha).filter(Boolean))];
 if(pins.length!==1||commits.length!==1)errors.push('mixed or missing native pin / research commit');
 const paired=[];
 for(const b of MATRIX)for(const seed of b.seeds)for(const seat of [0,1]){
  const pair=ARMS.map(arm=>rows.find(r=>r.rank===b.rank&&r.seed===seed&&r.seat===seat&&r.arm===arm));
  const sources=new Set(pair.map(r=>r.deckHashes?.[1-seat]).filter(Boolean));
  if(sources.size!==1&&pair.every(r=>r.deckHashes))errors.push('source hash mismatch '+[b.rank,seed,seat].join('/'));
  if(pair[1].deckHashes&&pair[2].deckHashes&&pair[1].deckHashes[seat]!==pair[2].deckHashes[seat])errors.push('same-list hash mismatch '+[b.rank,seed,seat].join('/'));
  const arms=Object.fromEntries(pair.map(r=>[r.arm,r.status]));
  paired.push({rank:b.rank,seed,seat,arms});
 }
 const stats=(rs)=>Object.fromEntries(ARMS.map(arm=>{
  const xs=rs.filter(r=>r.arm===arm),counts=Object.fromEntries(['win','loss','terminal-other','unresolved','missing'].map(s=>[s,xs.filter(r=>r.status===s).length]));
  return [arm,{...counts,games:xs.length,dewActionGames:xs.filter(r=>r.dewAudit?.length).length,dewConfirmedGames:xs.filter(r=>r.dewAudit?.some(a=>a.why==='dew-attached-confirmed')).length}];
 }));
 function discordant(a,b){return {improved:paired.filter(p=>p.arms[a]==='loss'&&p.arms[b]==='win').length,worsened:paired.filter(p=>p.arms[a]==='win'&&p.arms[b]==='loss').length,bothWin:paired.filter(p=>p.arms[a]==='win'&&p.arms[b]==='win').length,bothLoss:paired.filter(p=>p.arms[a]==='loss'&&p.arms[b]==='loss').length,unresolvedPairs:paired.filter(p=>![p.arms[a],p.arms[b]].every(x=>['win','loss'].includes(x))).length};}
 return {schema:'agent17-life-dew-readout-v1',evidenceClass:'developmental paired stress screen, not confirmatory field rate',complete,errors,pins,commits,expected:expected.size,recorded:actual.size,overall:stats(rows),byRank:Object.fromEntries(MATRIX.map(b=>[b.rank,stats(rows.filter(r=>r.rank===b.rank))])),paired,deckTradeoff:discordant('labLean','dewCoreGeneric'),policyIncrement:discordant('dewCoreGeneric','dewCore'),combined:discordant('labLean','dewCore'),rows};
}
function markdown(r){
 const names={labLean:'LabLean',dewCoreGeneric:'Dew generic',dewCore:'Dew dedicated'};
 const rows=(label,v)=>ARMS.map(a=>`| ${label} | ${names[a]} | ${v[a].win}/${v[a].games} | ${v[a].loss} | ${v[a].unresolved+v[a].missing+v[a]['terminal-other']} | ${v[a].dewConfirmedGames} | ${v[a].dewActionGames} |`).join('\n');
 return ['# Life Dew paired native screen','',`Recorded ${r.recorded}/${r.expected}; complete: ${r.complete}; integrity flags: ${r.errors.join('; ')||'none'}.`,'','Developmental fixed-list comparison only; not a qualified matchup, field-rate estimate, or nomination. Unresolved cells are not wins. Both physical seats, two seeds per authenticated rank, 3 arms.','', '| Rank | Arm | Wins / planned | Losses | Unresolved | Dew confirmed games | Dew-action games |','|---|---|---:|---:|---:|---:|---:|',rows('All',r.overall),...Object.entries(r.byRank).map(([k,v])=>rows(k,v)),'',`Deck trade-off (LabLean → same-list generic): ${JSON.stringify(r.deckTradeoff)}`,`Policy increment (generic → dedicated): ${JSON.stringify(r.policyIncrement)}`,`Combined (LabLean → dedicated): ${JSON.stringify(r.combined)}`,'','See JSON for every cell, attack names and sanitized Life Dew action audit and public prize counts. Attachment confirmation is not proof that a prize was denied.',''].join('\n');
}
if(require.main===module){
 const r=report(collect(process.argv[2]||'collected')),base=process.argv[3]||'results/aichi-2026/2026-12/agent17-life-dew-readout';
 fs.writeFileSync(base+'.json',JSON.stringify(r,null,2)+'\n');fs.writeFileSync(base+'.md',markdown(r));
 console.log(JSON.stringify({complete:r.complete,errors:r.errors,recorded:r.recorded,overall:r.overall,policyIncrement:r.policyIncrement,combined:r.combined}));
 if(r.errors.length||!r.complete)process.exitCode=1;
}
module.exports={report,markdown};
