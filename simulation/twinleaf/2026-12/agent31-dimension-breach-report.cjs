'use strict';
const fs=require('node:fs'),path=require('node:path');
const {report}=require('./agent31-dimension-breach-design.cjs');
const [dir,out]=process.argv.slice(2);if(!dir||!out)throw Error('usage: collected output');
function collect(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?collect(path.join(dir,e.name)):e.name==='summary.json'?[path.join(dir,e.name)]:[]);}
const rows=collect(dir).flatMap(f=>JSON.parse(fs.readFileSync(f,'utf8')));
const data=report(rows);fs.writeFileSync(out,JSON.stringify(data,null,2)+'\n');console.log(JSON.stringify(data));if(data.missing.length)process.exitCode=1;
