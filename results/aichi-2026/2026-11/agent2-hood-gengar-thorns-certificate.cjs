'use strict';
// Exact sufficient paper opening certificates for Hood's Gengar replacement
// against the three published Iron Thorns 60s. Not a simulated win rate.
const C=(n,k)=>{if(k<0||k>n)return 0n;k=Math.min(k,n-k);let x=1n;for(let i=1;i<=k;i++)x=x*BigInt(n-k+i)/BigInt(i);return x;};
function gcd(a,b){while(b){const t=a%b;a=b;b=t;}return a;}
function Q(n,d){if(!d)throw Error('zero denominator');const g=gcd(n,d);return {n:n/g,d:d/g};}
function mul(a,b){return Q(a.n*b.n,a.d*b.d);}
function add(a,b){return Q(a.n*b.d+b.n*a.d,a.d*b.d);}
function sub(a,b){return Q(a.n*b.d-b.n*a.d,a.d*b.d);}
function out(a){return {fraction:String(a.n)+'/'+String(a.d),probability:Number(a.n)/Number(a.d)};}
function countHands(counts,k,cb){
 function rec(i,left,h,w){if(i===counts.length){if(left===0)cb(h,w);return;}
  for(let x=0;x<=Math.min(counts[i],left);x++)rec(i+1,left-x,[...h,x],w*C(counts[i],x));}
 rec(0,k,[],1n);
}
const D=C(60,7);
const valid=b=>D-C(60-b,7);
function candidate(b){
 // Gengar, basic Psychic, Fog Crystal, two Stadiums, Marshadow,
 // other Basics, rest. The direct Gengar opener is always legal.
 const counts=[1,11,4,2,1,b-2,43-b], den=valid(b)*53n;
 let energy=0n,clear=0n,stadium=0n,weighted=0n;
 countHands(counts,7,(h,w)=>{
  if(!h[0])return;
  for(let i=0;i<counts.length;i++){
   const left=counts[i]-h[i];if(!left)continue;
   const z=h.slice();z[i]++;const weight=w*BigInt(left);weighted+=weight;
   if(z[1]+z[2]<2)continue;
   energy+=weight;if(z[3]+z[4]>=1)clear+=weight;if(z[3]>=1)stadium+=weight;
  }
 });
 if(weighted!==C(59,6)*53n||stadium>clear||clear>energy)throw Error('candidate mass');
 return {energy:Q(energy,den),clear:Q(clear,den),stadium:Q(stadium,den)};
}
const SUPPORTERS=new Set(['Plumeria','Guzma','Guzma & Hala','Team Flare Grunt','Lusamine',"Cynthia & Caitlin","Team Skull Grunt","Faba","Eri","Sidney","Gladion","Lillie's Determination","Team Rocket's Handiwork","Bellelba & Brycen-Man","N","Xerosic's Machinations","Peonia"]);
function fromDeck(deck){
 const count=name=>deck.cards.filter(x=>x.name===name).reduce((s,x)=>s+x.count,0);
 const total=deck.cards.reduce((s,x)=>s+x.count,0), basics=count('Iron Thorns ex'), supporters=deck.cards.filter(x=>SUPPORTERS.has(x.name)).reduce((s,x)=>s+x.count,0);
 const speed=count('Speed Lightning Energy'),capture=count('Capture Energy'),mail=count("Trainers' Mail"),search=count('Nest Ball')+count('Heavy Ball'),lab=count('Wondrous Labyrinth ♢');
 if(total!==60||basics!==4||lab!==1||speed!==4||supporters!==(deck.rank===24?24:21))throw Error('source composition '+deck.rank);
 return {rank:deck.rank,basics,supporters,speed,capture,mail,search,lab};
}
function classify(seen,bpr,lpr,hasBasicSearch=false){
 const [b,s,sp,ca,mail,search,lab]=seen;
 const floor=s>=5;
 // Direct backup enablers: Speed draw, Capture, deck Basic search; Mail
 // counts only when it can fetch Nest/Heavy. End-turn draw/search cannot
 // make a backup before Horror House's following-turn hand lock.
 const noEnabler=sp+ca+search+(hasBasicSearch?mail:0)===0;
 const terminal=floor&&b===1&&(noEnabler||bpr===3);
 // No way to place Labyrinth on first turn: either prized, or absent
 // from seen cards with neither pre-end draw nor Trainer's Mail access.
 const noLab=lpr===1||(lab===0&&sp===0&&mail===0);
 return {floor,terminal,noLab};
}
function source(c){
 const counts=[c.basics,c.supporters,c.speed,c.capture,c.mail,c.search,c.lab,60-c.basics-c.supporters-c.speed-c.capture-c.mail-c.search-c.lab];
 const den=valid(4)*53n*C(52,6);
 let mass=0n,floor=0n,floorNoLab=0n,terminal=0n,terminalNoLab=0n,terminalAllPrized=0n,terminalNoEnabler=0n;
 countHands(counts,7,(h,w)=>{
  if(h[0]===0)return;
  for(let i=0;i<counts.length;i++){
   const left=counts[i]-h[i];if(!left)continue;
   const z=h.slice();z[i]++;
   const rb=counts[0]-z[0],rl=counts[6]-z[6],others=52-rb-rl;
   for(let bp=0;bp<=rb;bp++)for(let lp=0;lp<=rl;lp++){
    const weight=w*BigInt(left)*C(rb,bp)*C(rl,lp)*C(others,6-bp-lp);
    if(!weight)continue;mass+=weight;
    const a=classify(z,bp,lp,c.search>0);
    if(a.floor){floor+=weight;if(a.noLab)floorNoLab+=weight;}
    if(a.terminal){terminal+=weight;if(a.noLab)terminalNoLab+=weight;if(bp===3)terminalAllPrized+=weight;else terminalNoEnabler+=weight;}
   }
  }
 });
 if(mass!==den||terminal>floor||terminalNoLab>terminal||terminalNoLab>floorNoLab||floorNoLab>floor||terminalAllPrized+terminalNoEnabler!==terminal)throw Error('source mass '+c.rank);
 return Object.fromEntries(Object.entries({floor,floorNoLab,terminal,terminalNoLab,terminalAllPrized,terminalNoEnabler}).map(([k,n])=>[k,Q(n,den)]));
}
function noSourceBonus(b){const v=valid(b),s=valid(4);return Q(v*D,D*D-(D-v)*(D-s));}
function run(full){
 const src=full.decks.filter(x=>[6,24,29].includes(x.rank)).map(fromDeck);
 if(src.length!==3)throw Error('missing exact source');
 const rows=[];
 for(const b of [14,15]){
  const a=candidate(b),bonus=noSourceBonus(b);
  for(const counts of src){
   const x=source(counts);
   const combine=(total,noLab)=>mul(bonus,add(mul(a.clear,total),mul(sub(a.energy,a.clear),noLab)));
   rows.push({basics:b,rank:counts.rank,counts,candidate:Object.fromEntries(Object.entries(a).map(([k,v])=>[k,out(v)])),
    noSourceBonus:out(bonus),source:Object.fromEntries(Object.entries(x).map(([k,v])=>[k,out(v)])),
    guaranteedKOEvent:out(combine(x.floor,x.floorNoLab)),guaranteedTerminalEvent:out(combine(x.terminal,x.terminalNoLab))});
  }
 }
 return rows;
}
function selfTest(){
 if(!classify([1,5,0,0,0,0,0,2],0,0).terminal)throw Error('direct singleton');
 if(classify([1,5,1,0,0,0,0,1],0,0).terminal)throw Error('speed');
 if(!classify([1,5,1,0,0,0,0,1],3,1).terminal)throw Error('all other Basics prized');
 if(classify([1,5,0,0,1,0,0,1],0,0).noLab)throw Error('Mail finds Labyrinth');
 if(!classify([1,5,0,0,1,0,0,1],0,0).terminal)throw Error('Mail no Basic tutor');
 if(classify([1,5,0,0,1,1,0,0],0,0,true).terminal)throw Error('Mail/Basic tutor');
 if(classify([1,5,0,0,1,0,0,1],0,0,true).terminal)throw Error('Mail can find unseen Basic tutor');
 if(classify([2,5,0,0,0,0,0,1],2,0).terminal)throw Error('backup seen');
 if(classify([1,4,0,0,0,0,0,3],0,0).floor)throw Error('damage threshold');
 return true;
}
module.exports={C,Q,out,candidate,source,fromDeck,run,selfTest,noSourceBonus};
if(require.main===module){selfTest();const fs=require('node:fs'),path=require('node:path');console.log(JSON.stringify(run(JSON.parse(fs.readFileSync(path.join(__dirname,'../full-decklists.json'),'utf8'))),null,2));}
