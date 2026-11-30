'use strict';
// Bounded, local analytical extension of Agent16's existing rank26 opening model.
// Does not modify the source, run Twinleaf, play a game, or start CI.
// Exact source blob: 90e222dade86b8d119065a5673703b97e075c59f; fail closed if source changes.
const fs=require('node:fs');
const crypto=require('node:crypto');
const assert=require('node:assert/strict');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'agent16-rank26-donk/first_turn_defense.cjs'));
const hash=crypto.createHash('sha1').update('blob '+source.length+'\0').update(source).digest('hex');
assert.equal(hash,'90e222dade86b8d119065a5673703b97e075c59f','retrieve the pinned source blob before running');
const patches=[
  [
    "W:{hp:110,p:1,type:'P'}};",
    "W:{hp:110,p:1,type:'P'},K:{hp:300,p:3,type:'C'},U:{hp:270,p:3,type:'Dark',psychicRes:20}};"
  ],
  [
    "const deckFor=profile=>Object.entries(counts(profile)).flatMap(([k,n])=>Array.from({length:n},(_,i)=>k+'#'+i));",
    "const deckFor=profile=>{const [base,...mods]=profile.split('+');const cards=Object.entries(counts(base)).flatMap(([k,n])=>Array.from({length:n},(_,i)=>k+'#'+i));for(let i=0;i<mods.length;i++){if(kind(cards[cards.length-1-i])!=='other')throw Error('replacement not other');cards[cards.length-1-i]=mods[i]+'#extra'+i;}return cards;};"
  ],
  [
    "function safe(board){if(board.length>=3)return true;return board.length===2&&board.some(id=>kind(id)==='X');}",
    "function safe(board){return !sourceDanger(board,false);}"
  ],
  [
    "if(firstTurn)return bodies.length===1&&bodies[0].hp<=280;",
    "if(firstTurn)return bodies.length===1&&bodies[0].hp+(bodies[0].psychicRes??0)<=280;"
  ],
  [
    "const initial= ['V','L','C','G','M','T','H','W','E','D','R'].flatMap(k=>hand.filter(id=>kind(id)===k));",
    "const initial= (placement==='armor-priority'?['K','V','L','C','G','M','T','H','W','U','E','D','R']:['V','L','C','G','M','T','H','W','K','U','E','D','R']).flatMap(k=>hand.filter(id=>kind(id)===k));"
  ],
  [
    "hand.push(...deck.splice(0,Math.min(bonus,deck.length)));hand.push(...deck.splice(0,1));",
    "hand.push(...deck.splice(0,Math.min(bonus,deck.length)));hand.push(...deck.splice(0,1));if(kind(active)==='K'&&placement==='armor-priority'){hand.push(...deck.splice(0,2));actions.push('run-errand');}"
  ],
  [
    "const pool=arr.filter(filter);if(!pool.length)return null;",
    "const pool=arr.filter(filter);if(!pool.length)return null;if(board.length===1&&kind(active)!=='K'&&pool.some(id=>kind(id)==='K'))return pool.find(id=>kind(id)==='K');"
  ],
  [
    "normal.sort((a,b)=>Number(kind(b)==='V')-Number(kind(a)==='V')",
    "normal.sort((a,b)=>Number(kind(b)==='K')-Number(kind(a)==='K')||Number(kind(b)==='V')-Number(kind(a)==='V')"
  ],
  [
    "search('mt',cb)",
    "search('mt',id=>cb(id)&&['P','D'].includes(BASICS[kind(id)].type))"
  ],
  [
    "(action!=='fog'||BASICS[k].type==='P')",
    "(action!=='fog'||BASICS[k].type==='P')&&(action!=='mt'||['P','D'].includes(BASICS[k].type))"
  ],
  [
    "cards.filter(cb).length!==14",
    "cards.filter(cb).length!==14+profile.split('+').length-1"
  ]
];
let src=source.toString('utf8');
for(const [a,b] of patches){assert.equal(src.split(a).length,2,'patch preimage mismatch: '+a);src=src.replace(a,b);}
const m={exports:{}};
// Execute only the checked, pinned repository source after the explicit local transformations.
new Function('module','require',src)(m,{main:undefined});
const {run,sourceDanger}=m.exports;
const cases=[
  [
    [
      "K#0"
    ],
    true,
    false
  ],
  [
    [
      "U#0"
    ],
    true,
    false
  ],
  [
    [
      "V#0"
    ],
    true,
    true
  ],
  [
    [
      "K#0"
    ],
    false,
    true
  ],
  [
    [
      "U#0",
      "V#0"
    ],
    false,
    true
  ],
  [
    [
      "K#0",
      "V#0"
    ],
    false,
    false
  ],
  [
    [
      "T#0",
      "U#0"
    ],
    false,
    true
  ],
  [
    [
      "K#0",
      "U#0",
      "T#0"
    ],
    false,
    false
  ],
  [
    [
      "T#0",
      "U#0",
      "U#1"
    ],
    false,
    true
  ],
  [
    [
      "X#0",
      "V#0"
    ],
    false,
    false
  ]
];
for(const [board,first,expected] of cases)assert.equal(sourceDanger(board,first),expected,JSON.stringify([board,first]));
const scenarios=[
  [
    "hood",
    "retain"
  ],
  [
    "hood+W",
    "retain"
  ],
  [
    "hood+U",
    "retain"
  ],
  [
    "hood+K",
    "retain"
  ],
  [
    "hood+K",
    "armor-priority"
  ],
  [
    "hood+W+W",
    "retain"
  ],
  [
    "hood+K+W",
    "armor-priority"
  ],
  [
    "lockbridge",
    "retain"
  ],
  [
    "lockbridge+W",
    "retain"
  ],
  [
    "lockbridge+K",
    "armor-priority"
  ]
];
const start=Number(process.argv[2]??900000),trials=Number(process.argv[3]??50000);
assert(Number.isSafeInteger(start)&&Number.isSafeInteger(trials)&&trials>0);
const rows=scenarios.map(([profile,placement])=>{const a=run({profile,placement,start,trials,oracle:false});return {profile,placement,start,trials,safe:a.stats.safe,gate:a.stats.gate,bodyCounts:a.stats.bodyCounts,unsafeActive:a.stats.unsafeActive};});
console.log(JSON.stringify({sourceBlob:hash,terminalTests:cases.length,rows},null,2));
