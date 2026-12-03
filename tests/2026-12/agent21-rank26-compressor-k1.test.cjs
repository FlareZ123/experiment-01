'use strict';
const assert=require('node:assert/strict'),{test}=require('node:test');
const p=require('../../simulation/evaluation/2026-12/agent21-rank26-native-development-policy.cjs');
const counts={M:1,K:1,U:4,E:2,B:1,S:1,C:1,D:1,QB:4,VIP:3,BC:4,DP:4,MAIL:4,PAD:3,HB:2,BI:2,RC:2,TK:1,COL:1,NAV:1,ROPE:1,DM:1,CC:1,RED:1,FSS:1,FLOAT:1,CAR:1,IONO:1,TM:2,R:4,L:2,DCE:1};
const names={M:'Meloetta ex SV11B',K:'Tapu Koko Prism Star TEU',U:'Unown AOR',E:'Exeggcute PLF',B:'Bunnelby PRC',S:'Squawkabilly ex PAL',C:'Crobat V DAA',D:'Dedenne GX UNB',QB:'Quick Ball FST',VIP:'Battle VIP Pass FST',BC:'Battle Compressor PHF',DP:'Damage Pump LOR',MAIL:"Trainers' Mail ROS",PAD:'Order Pad UPR',HB:'Hisuian Heavy Ball ASR',BI:'Bicycle PLS',RC:'Rescue Carrier EVS',TK:'Redeemable Ticket JTG',COL:'Canceling Cologne ASR',NAV:'Stadium Nav UNM',ROPE:'Escape Rope BST',DM:'Dowsing Machine PLS',CC:'Counter Catcher PAR',RED:'Special Red Card M4',FSS:'Forest Seal Stone SIT',FLOAT:'Float Stone BKT',CAR:'Carmine TWM',IONO:'Iono PAL',TM:'Technical Machine: Crisis Punch PAF',R:'Risky Ruins MEG',L:'Lightning Energy MEE',DCE:'Double Colorless Energy SUM'};
const remove=(a,n)=>a.splice(a.indexOf(names[n]),1)[0];
test('learn unknown Prize composition only from complete actor-visible search and settled root',()=>{
 const deck=Object.entries(counts).flatMap(([k,n])=>Array(n).fill(names[k]));
 assert.equal(deck.length,60);
 const active=remove(deck,'M'),held=[remove(deck,'QB')],bc=remove(deck,'BC');
 const prizes=['L','L','E','E','TM','VIP'].map(k=>remove(deck,k));
 const o={actorSeat:0,globalTurn:3,ownHand:held,ownPublic:{deckCount:deck.length,prizeCount:6,active:{printing:active,hp:200,damage:0,energies:[],tools:[]},bench:[],discard:[bc]},opponentPublic:{active:null,bench:[],prizeCount:6}};
 const choices=deck.map((printing,i)=>({kind:'card',token:String(i),printing,publicMetadata:{sourceZone:'deck',ownerSeat:'actor',isOwnerVisible:true,selectionIndex:i}}));
 const req={observation:o,prompt:{promptType:'ChooseCardsPrompt',source:{sourcePrinting:'Battle Compressor PHF'},publicMetadata:{sourceZone:'deck',ownerSeat:'actor',isOwnerVisible:true,minimumCount:1,maximumCount:3},choices}};
 const c={};const ix=deck.indexOf(names.VIP);assert.ok(ix>=0);
 p.rememberCompressorSearch(c,req,{kind:'select-choices',tokens:[String(ix)]});
 const next={...o,ownPublic:{...o.ownPublic,deckCount:deck.length-1,discard:[bc,names.VIP]}};
 const k=p.applyLocalKnowledge(c,{observation:next}).observation;
 const inv=p.acquisitionInventory(k);
 assert.equal(inv.status,'K1');assert.equal(inv.pool.L,0);assert.equal(inv.pool.E,0);
 assert.equal(c.hiddenPrizes.hidden.L,2);
 const changed={...next,ownHand:[...held,prizes[0]],ownPublic:{...next.ownPublic,prizeCount:5}};
 assert.equal(p.acquisitionInventory(p.applyLocalKnowledge(c,{observation:changed}).observation).status,'K0');
});
test('partial search never creates exact membership',()=>{
 const c={};p.rememberCompressorSearch(c,{observation:{ownPublic:{deckCount:3}},prompt:{promptType:'ChooseCardsPrompt',source:{sourcePrinting:'Battle Compressor PHF'},publicMetadata:{sourceZone:'deck',ownerSeat:'actor',isOwnerVisible:true},choices:[]}},{kind:'select-choices',tokens:[]});assert.equal(c.pendingDeck,undefined);
});
