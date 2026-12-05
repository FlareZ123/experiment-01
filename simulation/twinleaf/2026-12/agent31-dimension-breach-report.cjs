'use strict';
const fs=require('node:fs'),path=require('node:path');
const {report,blocks}=require('./agent31-dimension-breach-design.cjs');
const [dir,out]=process.argv.slice(2);if(!dir||!out)throw Error('usage: collected output');
// Only registration-level rows. runPanel also emits its own per-seat summary.json.
const rows=Object.keys(blocks).flatMap(block=>{
 const candidates=[path.join(dir,`dimension-breach-${block}`,block,'summary.json'),path.join(dir,`dimension-breach-${block}`,'summary.json'),path.join(dir,block,'summary.json')].filter(fs.existsSync);
 if(candidates.length!==1)throw Error(`expected exactly one registered summary for ${block}, got ${candidates.join(',')}`);
 const rs=JSON.parse(fs.readFileSync(candidates[0],'utf8'));
 if(!Array.isArray(rs)||rs.some(r=>r.block!==block))throw Error(`wrong registration summary ${block}`);
 return rs;
});
const data=report(rows);fs.writeFileSync(out,JSON.stringify(data,null,2)+'\n');console.log(JSON.stringify(data));if(data.missing.length)process.exitCode=1;
