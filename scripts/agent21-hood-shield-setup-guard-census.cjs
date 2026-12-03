'use strict';
// Reproduce exact valid initial seven enumeration; no native simulator needed.
const assert=require('node:assert/strict');
const m=require('../simulation/evaluation/2026-12/agent21-hood-shield-opening-fuel-policy.cjs');
const deck=require('../results/aichi-2026/candidate-hood-shadow-rider.json');
const config={schema:m.PROFILE_SCHEMA,profileId:'hood-shield-shadow-rider-v1',deckSha256:m.PROFILE_DECKS['hood-shield-shadow-rider-v1']};
const basics=deck.cards.filter(x=>x.category==='Pokémon'&&!x.name.endsWith('VMAX')).flatMap(x=>Array(x.count).fill(x.name+' '+x.printing.set));
assert.equal(basics.length,14);
assert.equal(deck.cards.reduce((s,x)=>s+x.count,0),60);
const comb=(n,k)=>{if(k<0||k>n)return 0;let a=1;for(let i=1;i<=k;i++)a=a*(n-i+1)/i;return Math.round(a)};
const blank={active:null,bench:Array(5).fill(null),stadium:[],discard:[],lostZone:[],deckCount:53,handCount:7,prizeCount:6};
function choose(worker,hand,turnSeat){const choices=hand.map((printing,i)=>({kind:"card",token:"t"+i,printing,label:printing,publicMetadata:{selectionIndex:i,sourceZone:"hand",ownerSeat:"actor",isOwnerVisible:true,selectedCount:1}}));const req={role:"candidate",seat:0,observation:{actorSeat:0,turnSeat,phase:1,decisionKind:"owner-prompt",globalTurn:0,ownHand:[...hand,...Array(7-hand.length).fill("Psychic Energy SVE")],ownPublic:blank,opponentPublic:blank,ownTurnResources:{}},prompt:{actingSeat:0,promptType:"ChooseCardsPrompt",description:"CHOOSE_STARTING_POKEMONS",source:{classification:"actor-choice",sourceKind:"engine",sourcePrinting:null,effectName:"CHOOSE_STARTING_POKEMONS"},publicMetadata:{selectionType:"card-combination",sourceZone:"hand",ownerSeat:"actor",isOwnerVisible:true,isSecret:false,allowCancel:false,minimumCount:1,maximumCount:6},choices}};const d=worker.decide(req);if(d.kind!=="select-choices")throw Error(JSON.stringify({hand,d}));return d.tokens.map(t=>hand[Number(t.slice(1))])}
const arms=[null,'non-trigger','all-backups'];
const workers=arms.map(setupGuard=>m.createPolicy({role:'candidate',seat:0,policyVersion:m.POLICY_VERSION,config:setupGuard?{...config,setupGuard}:config}));
const out=workers.map(()=>({lone:0,extraTriggers:0,changed:0,firstChanged:0}));
let den=0;
for(let mask=1;mask<(1<<basics.length);mask++){
 const h=basics.filter((_,i)=>mask>>i&1);if(h.length>7)continue;
 const w=comb(60-basics.length,7-h.length);den+=w;
 const opts=workers.map(x=>choose(x,h,1)),first=workers.map(x=>choose(x,h,0));
 for(let i=0;i<workers.length;i++){
   const o=out[i],v=opts[i];
   if(v.length===1)o.lone+=w;
   if(JSON.stringify(v)!==JSON.stringify(opts[0]))o.changed+=w;
   if(v.slice(1).some(x=>(x.startsWith('Tapu Lele')||x.startsWith('Radiant'))&&!opts[0].includes(x)))o.extraTriggers+=w;
   if(JSON.stringify(first[i])!==JSON.stringify(first[0]))o.firstChanged+=w;
 }
}
assert.equal(den,comb(60,7)-comb(46,7));
assert.equal(out[2].lone,14*comb(46,6));
console.log(JSON.stringify({den,results:out.map((x,i)=>({mode:arms[i]??'baseline',...x,loneRate:x.lone/den,changeRate:x.changed/den,extraTriggerRate:x.extraTriggers/den}))},null,2));
