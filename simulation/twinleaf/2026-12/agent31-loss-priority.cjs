'use strict';
// Postprocess existing broad-field game outcomes. Descriptive observations,
// not inferred causes. No new simulation and no hidden-zone data.
const fs=require('node:fs'),path=require('node:path');
const [dir,out]=process.argv.slice(2),rows=[];
function walk(p){for(const e of fs.readdirSync(p,{withFileTypes:true})){const f=path.join(p,e.name);if(e.isDirectory())walk(f);else if(e.name==='summary.json'||e.name==='readout.json'){
 const v=JSON.parse(fs.readFileSync(f));const a=Array.isArray(v)?v:v.rows;if(Array.isArray(a)&&a.every(r=>Number.isInteger(r.rank)&&Number.isInteger(r.seed)&&Number.isInteger(r.seat)&&typeof r.arm==='string'))rows.push(...a);
}}}
walk(dir);
const selected=rows.filter(r=>r.arm==='labLean'),byRank={},losses=[],unique=new Set();
for(const r of selected){
 const key=[r.rank,r.seed,r.seat].join('/');if(unique.has(key))throw Error('duplicate '+key);unique.add(key);
 const rank=byRank[r.rank]??={games:0,wins:0,losses:0,unresolved:0,flags:{}};
 rank.games++;
 if(!r.finished){rank.unresolved++;continue;}if(r.winner===r.seat){rank.wins++;continue;}
 rank.losses++;
 const a=r.candidateAttacks??[],b=r.opponentAttacks??[],names=a.map(x=>x.attack),flags=[];
 if(!Array.isArray(r.candidateAttacks)||!Array.isArray(r.opponentAttacks))flags.push('attack_trace_missing');
 else{
  if(!a.length)flags.push('zero_attacks');
  if(a.length&&a[0].turn>=5)flags.push('first_attack_turn5_or_later');
  if(a.length&&b.length&&a[0].turn>b[0].turn+1)flags.push('first_attack_after_opponent');
  if(names.slice(0,2).length===2&&names.slice(0,2).every(x=>x==='Shadow Mist'))flags.push('double_opening_mist');
  if(!names.includes('Max Geist'))flags.push('no_max_geist');
  if(b.length>=a.length+2)flags.push('opponent_attack_count_ahead_2plus');
 }
 const prizeLeft=Array.isArray(r.prizes)?r.prizes[r.seat]:null;
 if(Number.isInteger(prizeLeft)&&prizeLeft<=2)flags.push('one_two_prizes_left');
 if(prizeLeft===6)flags.push('no_prizes_taken');
 for(const f of flags)rank.flags[f]=(rank.flags[f]??0)+1;
 losses.push({rank:r.rank,seed:r.seed,seat:r.seat,turns:r.turns,firstTurnSlot:r.firstTurnSlot,terminal:r.terminal,prizes:r.prizes,flags,ownAttacks:a.map(x=>[x.turn,x.attack]),opponentAttacks:b.map(x=>[x.turn,x.attack])});
}
const flags={};for(const l of losses)for(const f of l.flags)flags[f]=(flags[f]??0)+1;
const summary={expected:116,actual:selected.length,losses:losses.length,flags,byRank,lossCells:losses.sort((a,b)=>a.rank-b.rank||a.seed-b.seed||a.seat-b.seat)};
fs.writeFileSync(out,JSON.stringify(summary,null,2)+'\n');console.log(JSON.stringify(summary,null,2));if(selected.length!==116)process.exitCode=1;
