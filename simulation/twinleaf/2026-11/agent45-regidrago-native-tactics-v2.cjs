'use strict';
// Research-owned public-board evaluator for the source Regidrago pilot.
// No opponent hand identities, deck order, candidate list or rank inputs.
// Exact packet enumeration for the named attacks; other effects remain heuristic.
const BASE = Object.freeze({
  'Shred':80,'Timeless-GX':150,'Overclock':0,'Jet Headbutt':70,
  'Phantom Dive':200,'Rolling Iron':200,'Covert Flight':70,
  'Dominating Echo':140,'Kaiser Tackle':280,'Retribution Strike':20,
  'Ryuno Glide':330,'Dragon Impact':300,'Wide Blast':0,'Trifrost':0,
  'Dragon Laser':130,'Celestial Roar':0
});
const zeroPrize = /^(?:Lillie.s Pok[eé] Doll|Robo Substitute|Snorlax Doll)$/i;
function prizes(name,tags=[]){
  if(zeroPrize.test(name))return 0;
  if(tags.includes('Mega ex')||tags.includes('Tag Team')||tags.includes('VMAX')||
    tags.includes('V-UNION')||/^Mega .* ex$/.test(name)||/ VMAX$| V-UNION$| & .*?-GX$/.test(name))return 3;
  if(tags.some(t=>['V','VSTAR','GX','EX','ex','Mega EX'].includes(t))||
    / V$| VSTAR$|-GX$|-EX$| ex$/.test(name))return 2;
  return 1;
}
function directDamage(row,base,ctx,shred=false){
  if(base<=0)return 0;
  if(!shred&&(row.wall||row.preventDamage))return 0;
  let d=base;
  if(row.active){
    d=Math.max(0,d+(ctx.muscle||0)+(ctx.outgoingBonus||0)-(ctx.outgoingReduction||0));
    if(!d)return 0;
    d=Math.max(0,d*(row.weaknessMultiplier||1)-(row.resistance||0));
  }
  if(!shred)d=Math.max(0,d-(row.damageReduction||0));
  return d;
}
function combinations(rows,n){
  const out=[];
  function rec(i,chosen){
    if(chosen.length===n){out.push(chosen);return;}
    if(rows.length-i<n-chosen.length)return;
    for(let j=i;j<rows.length;j++)rec(j+1,[...chosen,rows[j]]);
  }
  rec(0,[]);return out;
}
// Exact placement of six 10-damage counters across distinct targets.
// A blocked recipient can legally be selected but gets no counters.
function counterAllocations(rows,total=60,valid=()=>true){
  if(!rows.length)return [];
  const out=[];
  function rec(i,left,alloc){
    if(i===rows.length){
      if(left===0&&valid(alloc))out.push(alloc);
      return;
    }
    const row=rows[i],cap=Number.isFinite(row.cap)?Math.min(left,row.cap):left;
    for(let n=0;n<=cap;n+=10)rec(i+1,left-n,n?[...alloc,{key:row.key,amount:n}]:alloc);
  }
  rec(0,total,[]);return out;
}
function terminal(ko,claim,ctx,selfKO){
  const ours=Number(claim>=ctx.prizes)+Number(ko.length===ctx.targets.length);
  const theirs=selfKO?(Number(ctx.oppPrizes<=ctx.ownPrize)+Number(ctx.ownBench===0)):0;
  return ours||theirs?(ours>theirs?'win':ours<theirs?'loss':'tie'):null;
}
function scorePackets(ctx,packets,{selfDamage=0,attack='',extraTurn=false,energyDiscard=0}={}){
  const damage=new Map(ctx.targets.map(r=>[r.key,0]));
  const damageKOs=new Set();
  for(const p of packets){
    const row=ctx.targets.find(r=>r.key===p.key);
    if(!row)continue;
    const d=p.counter?(row.preventEffects?0:p.amount):directDamage(row,p.amount,ctx,p.shred);
    const prev=damage.get(row.key);damage.set(row.key,prev+d);
    if(!p.counter&&prev+d>=row.hp&&prev<row.hp)damageKOs.add(row.key);
  }
  const ko=ctx.targets.filter(r=>damage.get(r.key)>=r.hp);
  const claim=ko.reduce((n,r)=>n+Math.max(0,r.prizes-Number(Boolean(r.legacy&&damageKOs.has(r.key)))),0);
  const selfKO=selfDamage>=ctx.ownHP&&selfDamage>0;
  const outcome=terminal(ko,claim,ctx,selfKO);
  const survivors=ctx.targets.filter(r=>!ko.includes(r));
  const progress=ctx.targets.reduce((n,r)=>{
    const d=Math.min(r.hp,damage.get(r.key)||0);
    return n+d*(r.copycat?1.6:r.clefairy?1.4:r.girafarig?1.3:0.65);
  },0);
  let score=claim*350+progress+ko.reduce((n,r)=>n+(r.copycat?130:r.clefairy?100:r.girafarig?60:0),0);
  // All copied payloads have the same declared Apex history. A surviving
  // public Copycat + discarded Dialga is a risk, not an observed future move.
  const risk=ctx.copycatGXLive?Math.max(0,...survivors.filter(r=>r.copycat).map(r=>r.ready?230:r.near?110:35)):0;
  if(!extraTurn)score-=risk;
  if(attack==='Rolling Iron'&&ctx.visibleCounterDamage>=ctx.ownHP&&ctx.visibleCounterDamage-80<ctx.ownHP)score+=160;
  if(attack==='Covert Flight'&&ctx.visibleBasicCounterDamage>=ctx.ownHP&&ctx.visibleEvolvedCounterDamage<ctx.ownHP)score+=150;
  if(attack==='Dominating Echo'&&ctx.stadium==='Temple of Sinnoh')score-=30;
  if(attack==='Dominating Echo'&&ctx.stadium!=='Temple of Sinnoh'&&ctx.opponentSpecialEnergyVisible)score+=45;
  if(attack==='Overclock')score+=Math.max(0,6-ctx.ownHand)*20;
  if(attack==='Celestial Roar')score-=60; // funded Apex does not need speculative milling
  if(energyDiscard)score-=energyDiscard===99?130:85;
  if(selfDamage)score-=selfKO?350*ctx.ownPrize:Math.min(selfDamage,ctx.ownHP)*0.6;
  if(outcome==='win')score=100000+claim*100+ko.length;
  else if(outcome==='loss')score=-100000;
  else if(outcome==='tie')score=-50000;
  return {attack,packets,score,claim,ko:ko.map(r=>r.key),damage:Object.fromEntries(damage),outcome,risk,selfKO,energyDiscard};
}
function plansFor(attack,ctx){
  if(!Object.prototype.hasOwnProperty.call(BASE,attack)||!ctx.targets.length)return [];
  if(attack==='Timeless-GX'&&ctx.ownGX)return [];
  const active=ctx.targets.find(r=>r.active);
  if(!active)return [];
  const bench=ctx.targets.filter(r=>!r.active);
  const direct=(amount,shred=false)=>amount>0?[{key:active.key,amount,shred}]:[];
  let packets=[direct(BASE[attack],attack==='Shred')];
  let selfDamage=0,energyDiscard=0;
  if(attack==='Retribution Strike')packets=[direct(20+ctx.ownDamage)];
  if(attack==='Kaiser Tackle')selfDamage=60;
  if(attack==='Dragon Impact'||attack==='Ryuno Glide')energyDiscard=2;
  if(attack==='Phantom Dive'&&bench.length){
    packets=counterAllocations(bench).map(a=>[...direct(200),...a.map(p=>({...p,counter:true}))]);
  }
  if(attack==='Trifrost'){
    energyDiscard=99;
    packets=combinations(ctx.targets,Math.min(3,ctx.targets.length)).map(rows=>rows.map(r=>({key:r.key,amount:110})));
  }
  if(attack==='Wide Blast')packets=[bench.map(r=>({key:r.key,amount:50}))];
  if(attack==='Dragon Laser'&&bench.length)packets=bench.map(r=>[...direct(130),{key:r.key,amount:30}]);
  return packets.map(p=>scorePackets(ctx,p,{attack,selfDamage,energyDiscard,extraTurn:attack==='Timeless-GX'}));
}
function best(rows){return rows.reduce((a,b)=>!a||b.score>a.score?b:a,null);}
function chooseApex(available,ctx){
  const names=[...new Set(available)].filter(n=>Object.prototype.hasOwnProperty.call(BASE,n));
  const all=names.flatMap(n=>plansFor(n,ctx));
  for(const p of all.filter(p=>p.attack==='Timeless-GX'&&p.outcome===null)){
    // Use the known extra turn, not an invented new search/draw. If the
    // defending Active is KO'd, its controller chooses the promotion.
    if(ctx.ownDeck<=0){p.score=-100000;continue;}
    const living=ctx.targets.filter(r=>!p.ko.includes(r.key)).map(r=>({...r,hp:r.hp-(p.damage[r.key]||0)}));
    const promoted=living.some(r=>r.active)?living.filter(r=>r.active):living;
    const second=promoted.map(r=>best(names.filter(n=>n!=='Timeless-GX').flatMap(n=>plansFor(n,{
      ...ctx,ownGX:true,prizes:ctx.prizes-p.claim,targets:living.map(t=>({...t,active:t.key===r.key}))
    }))));
    if(second.length&&second.every(Boolean)){
      const worst=Math.min(...second.map(x=>x.score));
      p.secondTurnWorst=worst;
      // Preserve priority of an immediate win over a two-turn projection.
      p.score+=worst>=100000?30000:Math.max(-200,worst*0.85)+80;
    }else p.score+=80;
  }
  return best(all);
}
function chooseDamageTargets(attack,ctx,allowed,min,max,validate=()=>true){
  const rows=ctx.targets.filter(r=>allowed.includes(r.key));
  let opts=[];
  const amount=attack==='Trifrost'?110:attack==='Dragon Laser'?30:null;
  if(amount===null)return null;
  for(let n=min;n<=Math.min(max,rows.length);n++){
    for(const rs of combinations(rows,n)){
      const keys=rs.map(r=>r.key);
      if(!validate(keys))continue;
      opts.push({...scorePackets(ctx,keys.map(key=>({key,amount})),{attack}),keys});
    }
  }
  return best(opts);
}
function chooseCounters(ctx,rows,total,validate=()=>true){
  return best(counterAllocations(rows,total,validate).map(p=>({...scorePackets(ctx,p.map(x=>({...x,counter:true})),{attack:'Phantom Dive'}),allocation:p})));
}
module.exports={BASE,prizes,directDamage,combinations,counterAllocations,scorePackets,plansFor,chooseApex,chooseDamageTargets,chooseCounters};
