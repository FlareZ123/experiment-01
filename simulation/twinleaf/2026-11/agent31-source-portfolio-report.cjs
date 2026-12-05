'use strict';
const fs=require('node:fs'),path=require('node:path');
const {summarize}=require('./agent31-source-portfolio-design.cjs');
function collect(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?collect(path.join(dir,e.name)):e.name==='portfolio-summary.json'?JSON.parse(fs.readFileSync(path.join(dir,e.name),'utf8')):[]);}
const [dir,out]=process.argv.slice(2);if(!dir||!out)throw Error('usage: input-root output-json');
const summary=summarize(collect(dir));fs.writeFileSync(out,JSON.stringify(summary,null,2)+'\n');console.log(JSON.stringify(summary,null,2));
if(summary.missing.length)process.exitCode=1;
