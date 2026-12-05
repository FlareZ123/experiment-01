'use strict';
const fs=require('node:fs'),path=require('node:path'),[dir,out]=process.argv.slice(2),rows=[];
function walk(p){for(const e of fs.readdirSync(p,{withFileTypes:true})){const f=path.join(p,e.name);if(e.isDirectory())walk(f);else if(e.name==='summary.json'){const v=JSON.parse(fs.readFileSync(f));if(Array.isArray(v)&&v.every(r=>Number.isInteger(r.rank)&&Number.isInteger(r.seed)&&Number.isInteger(r.seat)&&typeof r.arm==='string'))rows.push(...v);}}}
walk(dir);const status=r=>!r.finished?'unresolved':r.winner===r.seat?'win':r.winner===1-r.seat?'loss':'other';
const ix=new Map(),totals={},pairs={},byRank={},audit={};
for(const r of rows){const key=[r.rank,r.seed,r.seat,r.arm].join('/');if(ix.has(key))throw Error('duplicate '+key);ix.set(key,r);const stat=status(r);for(const g of [(totals[r.cohort]??={})[r.arm]??={},(byRank[r.rank]??={})[r.arm]??={}])g[stat]=(g[stat]??0)+1;for(const a of r.terminalBundleAudit??[])audit[a.why]=(audit[a.why]??0)+1;}
for(const r of rows.filter(r=>r.arm==='leanTerminalBundle')){const b=ix.get([r.rank,r.seed,r.seat,'labLean'].join('/'));if(!b)continue;const p=pairs[r.cohort]??={},k=status(b)+'->'+status(r);p[k]=(p[k]??0)+1;}
const summary={expected:64,actual:rows.length,totals,pairs,byRank,audit};console.log(JSON.stringify(summary,null,2));fs.writeFileSync(out,JSON.stringify({...summary,rows},null,2)+'\n');if(rows.length!==64)process.exitCode=1;
