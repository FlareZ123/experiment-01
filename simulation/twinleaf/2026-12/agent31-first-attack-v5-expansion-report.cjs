'use strict';
const fs=require('node:fs'),path=require('node:path');
const {summarize}=require('./agent31-first-attack-v5-expansion-design.cjs');
function collect(dir){
  return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>{
    const p=path.join(dir,e.name);
    if(e.isDirectory())return collect(p);
    if(e.name!=='summary.json')return [];
    const value=JSON.parse(fs.readFileSync(p,'utf8'));
    return Array.isArray(value)?value:[];
  });
}
const [dir,out]=process.argv.slice(2);
if(!dir||!out)throw Error('usage: input-root output-json');
const summary=summarize(collect(dir));
fs.writeFileSync(out,JSON.stringify(summary,null,2)+'\n');
console.log(JSON.stringify(summary,null,2));
if(summary.missing.length)process.exitCode=1;
