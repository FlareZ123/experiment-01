'use strict';
// A single native smoke block: resolve public manifests before gameplay.
// No concealed state is emitted; exception stack sites are code locations only.
const fs=require('node:fs'),path=require('node:path');
const {resolveManifest}=require('../resolve-field.cjs');
const {buildOptions,MATRIX}=require('./agent31-source-shock-cross-architecture.cjs');
const {runPanel}=require('../2026-11/agent48-mew-relay-native-panel.cjs');
const root=path.resolve(__dirname,'../../..');
const names={labLean:'agent31-lab-lean-v1',espathraCompact:'agent45-espathra-compact-v1',forestBridge:'agent8-forest-bridge-v1'};
function classify(s){
 s=String(s||'');
 if(s.startsWith('Unresolved ')){const i=s.indexOf(': ');if(i>=0){try{const x=JSON.parse(s.slice(i+2));return {kind:'public-deck-resolution',deckSize:x.deckSize,valid:x.playableUnderEngine,unresolved:(x.unresolved||[]).map(u=>({name:u.name,status:u.status,requested:u.requested}))}}catch{}}}
 const m=s.match(/\b([\w.$]+) is (not defined|not a function)\b/);if(m)return {kind:'symbol',name:m[1],reason:m[2]};
 if(s.includes('ENOENT'))return {kind:'missing-file'};
 if(s.includes('Cannot find module'))return {kind:'missing-module'};
 if(s.includes('Cannot read properties'))return {kind:'missing-property'};
 if(s.includes('Invalid')||s.includes('invalid'))return {kind:'invalid'};
 return {kind:s?'redacted':'none'};
}
for(const [arm,name] of Object.entries(names)){
 const deck=JSON.parse(fs.readFileSync(path.join(root,'results/aichi-2026/2026-12',name+'.json'),'utf8'));
 const x=resolveManifest({source:arm,decks:[deck]},{allowEquivalentBasicEnergies:true,allowJapanesePromoHooks:true}).decks[0];
 console.log(JSON.stringify({kind:'preflight',arm,deckSize:x.deckSize,valid:x.playableUnderEngine,unresolved:x.unresolved,modifications:x.modifications}));
 if(!x.playableUnderEngine)continue;
 const dir=path.join(root,'artifacts/agent8-preflight',arm);fs.mkdirSync(dir,{recursive:true});
 try{
  const o=buildOptions({rank:30,seed:MATRIX.find(x=>x.rank===30).seeds[0],seat:0,arm:'labLean',outDir:dir});
  const y=runPanel({...o,arms:[arm],captureTrace:false,quiet:true,seed:1551316479}).outcomes[0];
  const files=fs.readdirSync(dir).filter(n=>n.endsWith('.error.txt'));
  const sites=files.flatMap(n=>fs.readFileSync(path.join(dir,n),'utf8').split('\n').slice(1).map(l=>l.match(/(?:simulation\/twinleaf\/|vendor\/twinleaf\/ptcg-server\/output\/)[\w/.-]+:\d+:\d+/)?.[0]).filter(Boolean)).slice(0,8);
  console.log(JSON.stringify({kind:'smoke',arm,finished:!!y.finished,endReason:y.endReason,diagnostic:classify(y.error),sites}));
 }catch(e){console.log(JSON.stringify({kind:'smoke',arm,diagnostic:classify(e.message)}))}
 finally{fs.rmSync(dir,{recursive:true,force:true})}
}
