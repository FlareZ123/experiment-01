'use strict';
const fs=require('node:fs'),path=require('node:path');
const {report}=require('./agent31-breach-field-design.cjs');
const [dir,out]=process.argv.slice(2);if(!dir||!out)throw Error('usage: collected output');
function walk(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):e.name==='registration.json'?[path.join(dir,e.name)]:[]);}
const rows=walk(dir).flatMap(f=>JSON.parse(fs.readFileSync(f,'utf8')));
const data=report(rows);fs.writeFileSync(out,JSON.stringify(data,null,2)+'\n');
const {expected,observed,missing,missingRanks,researchSha,twinleafGitlink,cohorts,pairs,byRank}=data;
console.log(JSON.stringify({expected,observed,missing,missingRanks,researchSha,twinleafGitlink,cohorts,pairs,byRank}));
if(missing.length)process.exitCode=1;
