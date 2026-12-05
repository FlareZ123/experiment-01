'use strict';
const fs=require('node:fs'),path=require('node:path');
const [root,out]=process.argv.slice(2);
const seeds={"diagnostic":{"21":[80036308],"22":[3637844700]},"fresh":{"21":[3153847119,1910664007],"22":[2586630914,1230021775]},"control":{"10":[2038256473],"32":[3578551914]}};
const expected=new Set(),key=r=>[r.cohort,r.rank,r.seed,r.seat,r.arm,r.mode].join(':');
for(const [cohort,ranks] of Object.entries(seeds))for(const [r,ss] of Object.entries(ranks))for(const seed of ss)for(const seat of [0,1])for(const arm of ['labLean','leanGlasses'])for(const mode of ['off',...(Number(r)===21?['engine']:Number(r)===22?['pressure']:['engine','pressure']),'combined'])expected.add(key({cohort,rank:Number(r),seed,seat,arm,mode}));
const files=[];
function walk(d){for(const x of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,x.name);if(x.isDirectory())walk(p);else if(x.name==='summary.json')files.push(p);}}
walk(root);const map=new Map();
for(const f of files){const data=JSON.parse(fs.readFileSync(f,'utf8'));if(!Array.isArray(data))continue;for(const row of data){const k=key(row);if(!expected.has(k)||map.has(k))throw Error('unexpected/duplicate '+k);map.set(k,row);}}
const groups={};const revisions=new Set(),pins=new Set(),mismatches=[];
for(const [k,r] of map){
 revisions.add(r.researchSha);pins.add(r.twinleafGitlink);
 if(r.mode==='off')continue;
 const b=map.get(key({...r,mode:'off'}));
 if(b&&b.deckHashes&&r.deckHashes&&(JSON.stringify(b.deckHashes)!==JSON.stringify(r.deckHashes)||b.firstTurnSlot!==r.firstTurnSlot))mismatches.push(k);
 const g=groups[[r.cohort,r.rank,r.arm,r.mode].join(':')]??={paired:{},activationCells:0,events:0};
 const sig=(b?.status??'missing')+'>'+r.status;
 g.paired[sig]=(g.paired[sig]??0)+1;g.activationCells+=Number(r.audit.length>0);g.events+=r.audit.length;
}
if(revisions.size!==1||pins.size!==1||mismatches.length)throw Error('mixed revisions or mismatched pairs: '+mismatches.join(','));
const result={expected:expected.size,observed:map.size,missing:[...expected].filter(k=>!map.has(k)),researchSha:[...revisions][0],twinleafGitlink:[...pins][0],groups,rows:[...map.values()]};
fs.writeFileSync(out,JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({...result,rows:undefined},null,2));
if(result.missing.length)process.exitCode=1;
