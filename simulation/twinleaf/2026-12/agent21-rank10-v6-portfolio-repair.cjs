'use strict';
const fs=require('node:fs'),path=require('node:path');
const {options,ARMS}=require('../2026-11/agent31-source-portfolio-design.cjs');
const {runPanel}=require('../2026-11/agent48-mew-relay-native-panel.cjs');
const seed=170315882,seat=1,rank=10,out='artifacts/agent21-rank10-v6-portfolio-repair';
const rows=[];
for(const arm of ARMS){
 const dir=path.join(out,arm);
 const opts={...options('development',rank,seed,seat,arm,'v5',dir),regidragoPilot:'v6'};
 const panel=runPanel(opts),o=panel.outcomes[0],file=path.join(dir,o.label+'.game.json');
 const g=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):null;
 rows.push({cohort:'diagnostic',rank,seed,seat,arm,source:'v6',finished:o.finished===true,winner:o.winnerRaw??null,turns:o.turns,actions:o.actions,error:o.error??null,firstTurnSlot:o.firstTurnSlot??null,deckHashes:o.deckHashes??null,sourceSquawk:g?.abilityTrace?.filter(a=>a.seat===0&&/Squawk and Seize/i.test(a.ability??a.power??a.name??''))??[],researchSha:panel.researchSha,twinleafGitlink:panel.twinleafGitlink});
 fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'comparison.json'),JSON.stringify(rows,null,2)+'\n');
}
console.log(JSON.stringify(rows));
