'use strict';
// Native developmental successor of rank26 v2, blob 1b5ef37153579ef0c9dd6a8360d671a208e5a362.
// Uses the same actor-visible planning helpers. No hidden zones, no native state.
// Protocol compatibility, source alias, promotion and blind-prize selection repairs.
// Agent16 exact helper blobs: terminal bb44d6e7ac35d69009277a348306e4c100cb223e; resource 7e66330aa58eaded4fde5680a5b453c639286338.
const __terminal=(()=>{const module={exports:{}};
'use strict';
/* A sufficient terminal certificate for the exact rank26 attackers after
 * opponent's remaining Prizes are reduced to exactly one. Caller supplies
 * verified effective damage and Prize value, including actual public effects.
 * This deliberately rejects unknown attack/KO/promotion triggers. It never
 * predicts the opponent's promotion from private information. */
function certifyCrisisPunchTerminal(x){
  const no=reason=>({terminal:false,reason});
  if(!x||x.attackReady!==true||x.toolEffective!==true||x.stableAttackConditions!==true||
     !Number.isSafeInteger(x.energyUnits)||x.energyUnits<3||
     !Number.isSafeInteger(x.ownPrizes)||x.ownPrizes<1||x.ownPrizes>6||
     typeof x.firstTurnGoingFirst!=='boolean'||!Array.isArray(x.opponentBench)||x.opponentBench.length>5)
    return no('UNPROVEN_PRECONDITIONS');
  let attacks;
  if(x.attacker==='Meloetta ex BLK 44'){
    if(x.firstTurnGoingFirst&&x.debutEffective!==true)return no('DEBUT_UNAVAILABLE');
    attacks=1;
  }else if(x.attacker==='Bunnelby PRC 121'){
    if(x.firstTurnGoingFirst)return no('FIRST_TURN_ATTACK_PROHIBITED');
    // If Barrage's second attack is not verified, consider only one attack.
    attacks=x.barrageEffective===true?2:1;
  }else return no('UNSUPPORTED_ATTACKER');
  const targets=[x.opponentActive,...x.opponentBench];
  if(targets.some(t=>!t||typeof t.id!=='string'||!t.id||!Number.isSafeInteger(t.hpRemaining)||t.hpRemaining<1||
      !Number.isSafeInteger(t.damagePerPunch)||t.damagePerPunch<0||!Number.isSafeInteger(t.prizes)||t.prizes<1||t.prizes>3)||
      new Set(targets.map(t=>t.id)).size!==targets.length)return no('UNPROVEN_TARGET_EFFECTS');
  const first=targets[0],bench=targets.slice(1),p=x.ownPrizes;
  if(first.damagePerPunch>=first.hpRemaining){
    if(first.prizes>=p||!bench.length)return {terminal:true,maxAttacks:1,branches:[{first:first.id,win:'first-ko'}]};
    if(attacks<2)return no('NO_SECOND_ATTACK');
    const branches=bench.map(t=>({first:first.id,promotion:t.id,second:t.id,
      terminal:t.damagePerPunch>=t.hpRemaining&&(bench.length===1||first.prizes+t.prizes>=p)}));
    if(branches.every(b=>b.terminal))return {terminal:true,maxAttacks:2,branches};
    return no('AT_LEAST_ONE_PROMOTION_SURVIVES');
  }
  if(attacks===2&&2*first.damagePerPunch>=first.hpRemaining&&(first.prizes>=p||!bench.length))
    return {terminal:true,maxAttacks:2,branches:[{first:first.id,second:first.id,win:'second-hit-ko'}]};
  return no('NO_FORCED_TERMINAL');
}
module.exports={certifyCrisisPunchTerminal};

return module.exports;})();
const __donation=(()=>{const module={exports:{}};
'use strict';
const {certifyCrisisPunchTerminal}=__terminal;

/* Bounded deterministic extension of donk_pump_plan.cjs. Models known Eggs,
 * reusable Unown AOR30, fixed on-board donors and hand-held non-Darkness donors.
 * No deck order, prize identity, RNG, engine objects or new draws are consumed
 * by the planner. Farewell Letter's actual draw is an ignored future benefit.
 * Call only after the non-Prize terminal attack has been established, and
 * replan after each actual legal root action and native effect receipt.
 * A source marked X is inaccessible. Fixed donors stay on board; optional
 * hand donors can be benched but not discarded except modeled Unown.
 */
function planDonationResources(input) {
  const invalid=reason=>({status:'invalid',reason});
  if (!input || input.finishReady !== true || input.itemsPlayable !== true ||
      input.riskyRuinsActive !== true || !Number.isSafeInteger(input.opponentBenchCount) ||
      input.opponentBenchCount<0 || input.opponentBenchCount>5 ||
      typeof input.propagationAvailable !== 'boolean' || typeof input.farewellAvailable !== 'boolean')
    return invalid('FINISH_OR_EFFECT_PRECONDITION');
  const certificate=input.terminalAttack===undefined?null:certifyCrisisPunchTerminal(input.terminalAttack);
  if((certificate&&(!certificate.terminal||input.terminalAttack.opponentBench.length!==input.opponentBenchCount))||
      (input.opponentBenchCount>0&&!certificate?.terminal))return invalid('NO_FORCED_TERMINAL');
  const integer=(v,lo,hi)=>Number.isSafeInteger(v)&&v>=lo&&v<=hi;
  const {opponentPrizes,pumps,carriers,drawCapacity}=input;
  const maxStates=input.maxStates??100000;
  if(!integer(opponentPrizes,1,6)||!integer(pumps,0,5)||!integer(carriers,0,2)||
      !integer(drawCapacity,0,60)||!integer(maxStates,1,1000000))return invalid('RESOURCE_RANGE');
  if(!Array.isArray(input.eggs)||input.eggs.length!==2||!Array.isArray(input.unown)||input.unown.length>4||
     !Array.isArray(input.fixed)||input.fixed.length>6||!Array.isArray(input.handDonors)||input.handDonors.length>7||
     (input.small!==undefined&&(!Array.isArray(input.small)||input.small.length>1)))
    return invalid('CARD_COUNTS');
  const eggs=input.eggs.map(x=>({...x})), unown=input.unown.map(x=>({...x})),
    fixed=input.fixed.map(x=>({...x})), handDonors=input.handDonors.map(x=>({...x})),small=(input.small??[]).map(x=>({...x}));
  const all=[...eggs,...unown,...fixed,...handDonors,...small];
  const ids=all.map(x=>x.id);
  const reusableOk=(x,max)=>['H','D','B','X','A'].includes(x.zone)&&integer(x.counters,0,max)&&
    (['A','B'].includes(x.zone)||x.counters===0);
  if(all.length>12||ids.some(x=>typeof x!=='string'||!x)||new Set(ids).size!==ids.length||
     eggs.some(x=>!reusableOk(x,2))||unown.some(x=>!reusableOk(x,5))||small.some(x=>!reusableOk(x,5))||
     fixed.some(x=>!['A','B'].includes(x.zone)||!integer(x.counters,0,40))||
     handDonors.some(x=>!['H','B','X'].includes(x.zone)||!integer(x.counters,0,40)||
       (x.zone!=='B'&&x.counters!==0)||typeof x.darkness!=='boolean')||all.filter(x=>x.zone==='A').length!==1)
    return invalid('CARD_STATE');
  // If the current Active is sacrificial, caller certifies the intended Benched
  // attacker is fully powered and can legally attack once promoted. Its only
  // missing precondition is promotion after the modeled own Active KO.
  const attackerId=input.promoteAttackerId??fixed.find(x=>x.zone==='A')?.id;
  const attacker=fixed.find(x=>x.id===attackerId);
  if(!attacker||!['A','B'].includes(attacker.zone)||
     (attacker.zone==='B'&&(!input.promoteAttackerId||fixed.some(x=>x.zone==='A'))))return invalid('PROMOTION_PRECONDITION');
  if(certificate&&input.terminalAttack.attackerId!==attackerId)return invalid('ATTACKER_ID_MISMATCH');
  const boardCount=s=>[...s.eggs,...s.unown,...s.fixed,...s.handDonors,...s.small].filter(x=>x.zone==='B').length;
  const start={eggs,unown,fixed,handDonors,small,prizes:opponentPrizes,pumps,carriers,drawCapacity};
  if(boardCount(start)>5)return invalid('BENCH_OVERFLOW');
  const key=s=>JSON.stringify([s.prizes,s.pumps,s.carriers,s.drawCapacity,
      s.eggs.map(x=>[x.zone,x.counters]).sort(),s.unown.map(x=>[x.zone,x.counters]).sort(),
      s.fixed.map(x=>[x.zone,x.counters]),s.handDonors.map(x=>[x.zone,x.counters,x.darkness]).sort(),s.small.map(x=>[x.zone,x.counters])]);
  const copy=s=>({...s,eggs:s.eggs.map(x=>({...x})),unown:s.unown.map(x=>({...x})),
      fixed:s.fixed.map(x=>({...x})),handDonors:s.handDonors.map(x=>({...x})),small:s.small.map(x=>({...x}))});
  // BFS shortest number of known actions. Prune paths that cannot supply the
  // remaining Prize donation even if every Pump achieves two KOs.
  const queue=[{s:start,parent:-1,action:null}];const seen=new Set([key(start)]);
  let capped=false;
  for(let pos=0;pos<queue.length;pos++){
    const {s}=queue[pos];
    if(s.prizes===1&&s.fixed.some(x=>x.id===attackerId&&x.zone==='A')){const actions=[];for(let j=pos;j>0;j=queue[j].parent)actions.push(queue[j].action);actions.reverse();
      return {status:'solved',actions,pumpsUsed:pumps-s.pumps,carriersUsed:carriers-s.carriers,
        drawsIgnored:drawCapacity-s.drawCapacity,donated:opponentPrizes-1,explored:pos+1,certificate};}
    if(s.prizes-1>2*s.pumps)continue;
    const enqueue=(n,action)=>{
      if(n.prizes<1||n.prizes-1>2*n.pumps)return;
      const k=key(n);if(seen.has(k))return;
      if(queue.length>=maxStates){capped=true;return;}
      seen.add(k);queue.push({s:n,parent:pos,action});
    };
    const bench=boardCount(s);
    for(const field of ['eggs','unown','small','handDonors'])for(let j=0;j<s[field].length;j++){
      const card=s[field][j];
      if(card.zone==='H'&&bench<5){const n=copy(s);n[field][j].zone='B';
        n[field][j].counters=field==='handDonors'&&card.darkness?0:2;
        enqueue(n,{kind:'bench',id:card.id});}
      if(field==='eggs'&&card.zone==='D'&&input.propagationAvailable){const n=copy(s);n.eggs[j].zone='H';
        enqueue(n,{kind:'propagate',id:card.id});}
      if(field==='unown'&&card.zone==='B'&&input.farewellAvailable&&s.drawCapacity>0){const n=copy(s);
        n.unown[j].zone='D';n.unown[j].counters=0;n.drawCapacity--;
        enqueue(n,{kind:'farewell-letter',id:card.id});}
    }
    if(s.carriers){
      const targets=['eggs','unown','small'].flatMap(field=>s[field].map((x,j)=>({field,j,x})).filter(y=>y.x.zone==='D'));
      for(let i=0;i<targets.length;i++)for(let j=i;j<targets.length;j++){
        const selected=j===i?[targets[i]]:[targets[i],targets[j]];
        const n=copy(s);n.carriers--;for(const t of selected)n[t.field][t.j].zone='H';
        enqueue(n,{kind:'rescue-carrier',ids:selected.map(t=>t.x.id)});
      }
    }
    if(!s.pumps)continue;
    const sources=['eggs','unown','small','fixed','handDonors'].flatMap(field=>s[field].map((x,j)=>({field,j,x})))
      .filter(t=>['A','B'].includes(t.x.zone)&&t.x.counters>0);
    for(const from of sources){
      const targetFields=input.allowUnownKO===true||input.promoteAttackerId?['eggs','unown','small']:['eggs'];
      const targets=targetFields.flatMap(field=>s[field].map((x,j)=>({field,x,j})))
        .filter(t=>['A','B'].includes(t.x.zone)&&!(from.field===t.field&&from.j===t.j));
      const distributions=[];
      for(let i=0;i<targets.length;i++){
        distributions.push([[i,1]]);
        if(from.x.counters>=2){
          distributions.push([[i,2]]);
          for(let j=i+1;j<targets.length;j++)distributions.push([[i,1],[j,1]]);
        }
      }
      for(const distribution of distributions){
        const cost=distribution.reduce((a,[,count])=>a+count,0);
        const n=copy(s);n.pumps--;n[from.field][from.j].counters-=cost;
        const moves=[],knocked=[];let promoted=null;
        for(const [i,count] of distribution){
          const t=targets[i], card=n[t.field][t.j];
          card.counters+=count;moves.push({id:card.id,counters:count});
          if(card.counters>=(t.field==='eggs'?3:6)){knocked.push(card.id);if(card.zone==='A'){promoted=attackerId;n.fixed.find(x=>x.id===attackerId).zone='A';}card.zone='D';card.counters=0;}
        }
        n.prizes-=knocked.length;
        enqueue(n,{kind:'damage-pump',from:from.x.id,moves,knocked,...(promoted?{promoted}:{})});
      }
    }
  }
  return {status:capped?'limit':'unreachable-under-model',explored:queue.length};
}
module.exports={planDonationResources};

return module.exports;})();
// Agent16 power/mobility helper blob d158e854b7e8d79b0b029c00f29aca69d2ef4535.
const __power=(()=>{const module={exports:{}};
'use strict';
/* Exact known-resource power/mobility search for rank 26. No deck/prize identities,
 * no inferred draws; caller supplies publicly/legal-known resources. Not a native
 * game policy. `fodder` denotes separately reserved legally discardable cards.
 * `ropeSafe` certifies opponent's switch cannot defeat the intended terminal.
 * Damage donation is not modeled here; use the resource planner on returned board.
 */
const TYPES={M:{r:1,hp:20},K:{r:1,hp:13},U:{r:1,hp:6},E:{r:1,hp:3},B:{r:2,hp:6},S:{r:1,hp:16},C:{r:1,hp:18},D:{r:1,hp:16}};
const CARDS=['rope','float','tm','col'];
const energyUnits=p=>p.energy.reduce((a,e)=>a+(e==='DCE'?2:1),0);
const copy=x=>JSON.parse(JSON.stringify(x));
function planPowerMobility(input){
 const bad=reason=>({status:'invalid',reason});
 const int=(x,min,max)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
 if(!input||typeof input.firstTurnGoingFirst!=='boolean'||typeof input.ropeSafe!=='boolean'||typeof input.wobLocked!=='boolean'||typeof input.itemsPlayable!=='boolean'||typeof input.toolsPlayable!=='boolean'||typeof input.ruins!=='boolean'||typeof input.manualAvailable!=='boolean'||typeof input.retreatAvailable!=='boolean'||typeof input.dowsingAvailable!=='boolean'||typeof input.debutEffective!=='boolean'||!Array.isArray(input.board)||!Array.isArray(input.handBasics)||!int(input.fodder,0,60)||!int(input.lightningHand,0,2)||!int(input.lightningDiscard,0,2)||!int(input.dceHand,0,1))return bad('SHAPE');
 if(input.board.some(p=>!p||!Array.isArray(p.energy))||input.handBasics.some(p=>!p||typeof p!=='object'))return bad('BOARD');
 const board=input.board.map(p=>({...p,energy:[...p.energy]})),handBasics=copy(input.handBasics);
 const all=[...board,...handBasics];const ids=all.map(p=>p.id);
 if(all.length>12||ids.some(id=>typeof id!=='string'||!id)||new Set(ids).size!==ids.length||all.some(p=>!Object.hasOwn(TYPES,p.kind))||board.length<1||board.length>6||board.filter(p=>p.active===true).length!==1||board.some(p=>typeof p.active!=='boolean'||!Array.isArray(p.energy)||p.energy.some(e=>e!=='L'&&e!=='DCE')||!['','float','tm','fss'].includes(p.tool)||!int(p.counters,0,TYPES[p.kind].hp-1)))return bad('BOARD');
 for(const [kind,max] of Object.entries({M:1,K:1,U:4,E:2,B:1,S:1,C:1,D:1}))if(all.filter(p=>p.kind===kind).length>max)return bad('PRINT_COUNT');
 const mode=input.finishMode??'active';if(!['active','sacrificial-bench'].includes(mode))return bad('FINISH_MODE');
 const target=all.find(p=>p.id===input.attackerId);
 if(!target||!['M','B'].includes(target.kind))return bad('ATTACKER');
 if(input.firstTurnGoingFirst&&(target.kind!=='M'||!input.debutEffective))return {status:'unreachable-under-model',reason:'FIRST_TURN_ATTACK_PROHIBITED'};
 if(board.flatMap(p=>p.energy).filter(e=>e==='DCE').length+input.dceHand>1||board.flatMap(p=>p.energy).filter(e=>e==='L').length+input.lightningHand+input.lightningDiscard>2)return bad('ENERGY_COUNT');
 const h={},d={};for(const c of CARDS){h[c]=input.trainersHand?.[c]??0;d[c]=input.trainersDiscard?.[c]??0;
  const attached=board.filter(p=>p.tool===c).length;
  if(!int(h[c],0,c==='tm'?2:1)||!int(d[c],0,c==='tm'?2:1)||h[c]+d[c]+attached>(c==='tm'?2:1))return bad('TRAINER_COUNT');}
 const initial={board,handBasics,h,d,lightningHand:input.lightningHand,lightningDiscard:input.lightningDiscard,dceHand:input.dceHand,fodder:input.fodder,manual:input.manualAvailable,retreat:input.retreatAvailable,dowsing:input.dowsingAvailable,locked:input.wobLocked,kokoUsed:false};
 const maxStates=input.maxStates??100000;if(!int(maxStates,1,1000000))return bad('LIMIT');
 const key=s=>JSON.stringify({...s,board:s.board.map(p=>({...p,energy:[...p.energy].sort()})).sort((a,b)=>a.id.localeCompare(b.id)),handBasics:[...s.handBasics].sort((a,b)=>a.id.localeCompare(b.id))});
 const q=[{s:initial,parent:-1,action:null}],seen=new Set([key(initial)]);let capped=false;
 const finish=s=>{const a=s.board.find(p=>p.id===input.attackerId);const active=s.board.find(p=>p.active);return !!a&&a.tool==='tm'&&energyUnits(a)>=3&&(!input.requiresUnlockedAtFinish||!s.locked)&&(mode==='active'?a.active:!a.active&&['E','U','B'].includes(active.kind));};
 for(let pos=0;pos<q.length;pos++){
  const s=q[pos].s;
  if(finish(s)){const actions=[];for(let j=pos;j>0;j=q[j].parent)actions.push(q[j].action);actions.reverse();return {status:'solved',actions,explored:pos+1,dowsingUsed:initial.dowsing&&!s.dowsing,requiresPromotion:mode==='sacrificial-bench',final:s};}
  const add=(n,action)=>{const k=key(n);if(seen.has(k))return;if(q.length>=maxStates){capped=true;return;}seen.add(k);q.push({s:n,parent:pos,action});};
  const edit=(action,fn)=>{const n=copy(s);fn(n);add(n,action);};
  const a=s.board.find(p=>p.active),t=s.board.find(p=>p.id===input.attackerId),k=s.board.find(p=>p.kind==='K');
  if(s.board.length<6)for(const p of s.handBasics)edit({kind:'bench',id:p.id},n=>{n.handBasics=n.handBasics.filter(b=>b.id!==p.id);n.board.push({id:p.id,kind:p.kind,active:false,energy:[],tool:'',counters:input.ruins&&p.kind!=='C'?2:0});});
  if(input.toolsPlayable){
   if(s.h.tm&&t&&!t.tool)edit({kind:'attach-tm',id:t.id},n=>{n.h.tm--;n.board.find(p=>p.id===t.id).tool='tm';});
   if(s.h.float)for(const p of s.board)if(p.id!==input.attackerId&&!p.tool)edit({kind:'attach-float',id:p.id},n=>{n.h.float--;n.board.find(b=>b.id===p.id).tool='float';});
  }
  if(s.manual)for(const p of s.board){
   // DCE is indispensable at finish: do not attach it to an irrelevant host.
   if(s.dceHand&&p.id===input.attackerId)edit({kind:'attach-energy',id:p.id,energy:'DCE'},n=>{n.dceHand--;n.manual=false;n.board.find(b=>b.id===p.id).energy.push('DCE');});
   if(s.lightningHand)edit({kind:'attach-energy',id:p.id,energy:'L'},n=>{n.lightningHand--;n.manual=false;n.board.find(b=>b.id===p.id).energy.push('L');});
  }
  if(input.itemsPlayable&&s.locked&&s.h.col)edit({kind:'cologne'},n=>{n.h.col--;n.d.col++;n.locked=false;});
  if(input.itemsPlayable&&s.h.rope&&input.ropeSafe)for(const p of s.board)if(!p.active)edit({kind:'escape-rope',to:p.id},n=>{n.h.rope--;n.d.rope++;n.board.forEach(b=>b.active=b.id===p.id);});
  if(input.itemsPlayable&&s.dowsing&&s.fodder>=2)for(const c of CARDS)if(s.d[c])edit({kind:'dowsing',trainer:c},n=>{n.dowsing=false;n.fodder-=2;n.d[c]--;n.h[c]++;});
  if(s.retreat){const cost=a.tool==='float'?0:TYPES[a.kind].r;
   const payment=[];for(let mask=0;mask<(1<<a.energy.length);mask++){const idx=a.energy.map((_,i)=>i).filter(i=>mask>>i&1),units=idx.reduce((u,i)=>u+(a.energy[i]==='DCE'?2:1),0);if(units>=cost&&idx.every(i=>units-(a.energy[i]==='DCE'?2:1)<cost)&&!idx.some(i=>a.energy[i]==='DCE'))payment.push(idx);}
   for(const idx of payment)for(const p of s.board)if(!p.active)edit({kind:'retreat',to:p.id,discard:idx.map(i=>a.energy[i])},n=>{n.retreat=false;n.board.forEach(b=>b.active=b.id===p.id);const x=n.board.find(b=>b.id===a.id);x.energy=x.energy.filter((_,i)=>!idx.includes(i));n.lightningDiscard+=idx.length;});
  }
  if(k&&!k.active&&!s.locked&&!s.kokoUsed&&s.lightningDiscard>=1&&t&&!t.active){
   // Choose attacker and any other Benched Pokemon, including Koko itself.
   // With one Lightning, choose its recipient as attacker. With two, both get one.
   for(const p of s.board)if(!p.active&&p.id!==t.id)edit({kind:'dance',targets:[t.id,p.id],lightning:s.lightningDiscard>=2?2:1},n=>{
    n.board.find(b=>b.id===t.id).energy.push('L');n.lightningDiscard--;
    if(n.lightningDiscard>0){n.board.find(b=>b.id===p.id).energy.push('L');n.lightningDiscard--;}
    const gone=n.board.find(b=>b.id===k.id);n.lightningDiscard+=gone.energy.filter(e=>e==='L').length;if(CARDS.includes(gone.tool))n.d[gone.tool]++;
    n.board=n.board.filter(b=>b.id!==k.id);n.kokoUsed=true;
   });
  }
 }
 return {status:capped?'limit':'unreachable-under-model',explored:q.length};
}
module.exports={planPowerMobility};

return module.exports;})();

// Agent16 shared physical-cost ledger blob 611be143635b04c9c001a86aa1871f243aad9e4d.
const __resource=(()=>{const module={exports:{}};
'use strict';
/**
 * Reconcile known rank-26 power/mobility and Prize-donation traces against ONE
 * physical Trainer inventory. This is a sufficient resource gate, not an
 * engine, policy, card search, or proof of a terminal attack. The source
 * planners certify positioning/KO geometry separately. No future draws,
 * hidden deck/Prize contents, or implicit card access is granted here.
 *
 * Ordering contract: every power action is executed before every donation
 * action. If a turn needs a donation-before-power interleave, the result is
 * 'unsupported-order' rather than an impossible-game conclusion.
 */
const CAPS=Object.freeze({tm:2,float:1,col:1,rope:1,pump:4,carrier:2});
const ITEM_BY_ACTION=Object.freeze({
  'attach-tm':'tm', 'attach-float':'float', cologne:'col',
  'escape-rope':'rope', 'damage-pump':'pump', 'rescue-carrier':'carrier'
});
const RECOGNIZED=new Set([
  'bench','attach-energy','retreat','dance','attach-tm','attach-float',
  'cologne','escape-rope','dowsing','propagate','farewell-letter',
  'rescue-carrier','damage-pump'
]);
function reconciledTurnCosts(input){
  const fail=(status,reason,at,extra={})=>({status,reason,at,...extra});
  if(!input||!Array.isArray(input.powerActions)||!Array.isArray(input.donationActions)||
      !input.hand||!input.discard||typeof input.dowsingAvailable!=='boolean'||
      !Number.isSafeInteger(input.fodder)||input.fodder<0||input.fodder>60)
    return fail('invalid','SHAPE',-1);
  const hand={},discard={};
  for(const [card,cap] of Object.entries(CAPS)){
    const h=input.hand[card]??0,d=input.discard[card]??0;
    if(!Number.isSafeInteger(h)||!Number.isSafeInteger(d)||h<0||d<0||h+d>cap)
      return fail('invalid','TRAINER_INVENTORY',-1,{card});
    hand[card]=h;discard[card]=d;
  }
  const physicalTools=input.equippedTools??{};
  if(!physicalTools||typeof physicalTools!=='object'||Array.isArray(physicalTools))
    return fail('invalid','EQUIPPED_TOOLS',-1);
  const tools={};
  for(const [id,tool] of Object.entries(physicalTools)){
    if(!id||!['tm','float','fss',''].includes(tool))
      return fail('invalid','EQUIPPED_TOOLS',-1);
    if(tool)tools[id]=tool;
  }
  for(const card of ['tm','float']){
    const equipped=Object.values(tools).filter(x=>x===card).length;
    if(hand[card]+discard[card]+equipped>CAPS[card])
      return fail('invalid','TRAINER_OVERCOMMITTED',-1,{card});
  }
  const actions=[...input.powerActions,...input.donationActions];
  const boundary=input.powerActions.length;
  const tape=[];
  let fodder=input.fodder,dowsing=input.dowsingAvailable;
  const spent={};
  const spendDowsing=(card,at,implicit=false)=>{
    if(!Object.hasOwn(CAPS,card))return fail('unsupported','UNSUPPORTED_DOWSING_TARGET',at,{card});
    if(!dowsing)return fail('infeasible','DOWSING_ALREADY_SPENT',at,{card});
    if(fodder<2)return fail('infeasible','INSUFFICIENT_DOWSING_FODDER',at,{card});
    if(discard[card]<1)return fail('infeasible','DOWSING_TARGET_NOT_DISCARDED',at,{card});
    dowsing=false;fodder-=2;discard[card]--;hand[card]++;
    tape.push({kind:'dowsing',trainer:card,implicit,at});
    return null;
  };
  for(let i=0;i<actions.length;i++){
    const a=actions[i];
    if(!a||typeof a.kind!=='string'||!RECOGNIZED.has(a.kind))
      return fail('unsupported','UNSUPPORTED_ACTION',i,{kind:a?.kind});
    if(i<boundary&&['damage-pump','rescue-carrier'].includes(a.kind))
      return fail('invalid','DONATION_ACTION_IN_POWER_PHASE',i);
    if(i>=boundary&&['attach-tm','attach-float','attach-energy','retreat','dance','cologne','escape-rope','dowsing'].includes(a.kind))
      return fail('unsupported','POWER_ACTION_AFTER_DONATION_BOUNDARY',i);
    if(a.kind==='dowsing'){
      const error=spendDowsing(a.trainer,i);
      if(error)return error;
      continue;
    }
    if(a.kind==='dance'){
      const koko=input.kokoId;
      if(typeof koko!=='string'||!koko)
        return fail('unsupported','KOKO_ID_NOT_SUPPLIED',i);
      const tool=tools[koko];
      if(tool){
        if(tool==='fss')return fail('unsupported','FSS_DISCARD_NOT_MODELED',i);
        discard[tool]++;delete tools[koko];
        tape.push({kind:'discard-koko-tool',trainer:tool,at:i});
      }
    }
    const card=ITEM_BY_ACTION[a.kind];
    if(card){
      if(hand[card]===0){
        // The donation planner takes a number of payable Pump uses but does
        // not model Dowsing. Insert the one *physically legal* recovery only
        // when a used Pump is already in the discard and Dowsing remains.
        if(a.kind!=='damage-pump')
          return fail('infeasible','ITEM_NOT_IN_HAND',i,{card});
        const error=spendDowsing('pump',i,true);
        if(error)return error;
      }
      hand[card]--;spent[card]=(spent[card]??0)+1;
      // Tools become attached, not discarded. Other Items do discard.
      if(a.kind==='attach-tm'||a.kind==='attach-float'){
        if(typeof a.id!=='string'||!a.id||tools[a.id])
          return fail('unsupported','TOOL_RECIPIENT_NOT_UNEQUIPPED',i);
        tools[a.id]=card;
      } else discard[card]++;
    }
    tape.push({kind:a.kind,at:i,...(card?{trainer:card}:{})});
  }
  return {
    status:'feasible-resource-trace',
    powerActions:boundary,donationActions:actions.length-boundary,
    dowsingUsed:input.dowsingAvailable&&!dowsing,
    hand,discard,fodderRemaining:fodder,equippedTools:tools,spent,tape
  };
}
module.exports={reconciledTurnCosts,CAPS};

return module.exports;})();

// Agent16 bounded joint search blob 5d581611863dcc62e62af2f81c797fef45b9034b.
const __joint=(()=>{const module={exports:{}};
'use strict';
/* Bounded rank-26 source-turn coupling. Drives existing two tactical
 * searchers through one physical inventory before admitting a combined line.
 * Not a native worker: actor-known input and a caller-supplied derived
 * post-power donation state are preconditions. No draws, hidden Prize IDs,
 * search order, target promotion, or terminal combat are inferred here.
 */
const {planPowerMobility}=__power;
const {planDonationResources}=__donation;
const {reconciledTurnCosts}=__resource;


/* Require the donor phase to preserve every real post-power Active/Bench
 * occupant. Otherwise omitted Pokémon fabricate Bench room and invented
 * Pokémon fabricate damage donors. Unmodeled known basics must be explicitly
 * certified by their physical identity, kind and starting zone.
 */
function verifyPostPowerProjection(powerInput,powerFinal,donation,certifiedDonors=[]){
 const fail=reason=>({valid:false,reason});
 if(!powerFinal||!Array.isArray(powerFinal.board)||!donation||
    !['eggs','unown','fixed','handDonors'].every(k=>Array.isArray(donation[k]))||
    (donation.small!==undefined&&!Array.isArray(donation.small)))
   return fail('POST_POWER_PROJECTION_SHAPE');
 // The power solver has no Stadium or Item-lock-changing action.
 // An opponent Wobbuffet still locking Grass Propagation cannot be ignored
 // merely by beginning a separate donation search.
 if(donation.riskyRuinsActive!==powerInput.ruins)
   return fail('POST_POWER_STADIUM_MISMATCH');
 if(donation.itemsPlayable!==powerInput.itemsPlayable)
   return fail('POST_POWER_ITEM_LOCK_MISMATCH');
 if(powerFinal.locked===true&&donation.propagationAvailable===true)
   return fail('WOBBUFFET_STILL_BLOCKS_PROPAGATION');
 const taggedEntries=['eggs','unown','fixed','handDonors','small']
   .flatMap(section=>(donation[section]??[]).map(entry=>({section,entry})));
 const entries=taggedEntries.map(t=>t.entry);
 const knownCardKind=new Map([...powerInput.board,...powerInput.handBasics].map(p=>[p.id,p.kind]));
 const certified=new Map();
 if(!Array.isArray(certifiedDonors))return fail('UNTRUSTED_KNOWN_DONOR_INVENTORY');
 for(const c of certifiedDonors){
   if(!c||typeof c.id!=='string'||!c.id||
       !['E','U','B','S','C','D','K'].includes(c.kind)||
       !['H','D','X'].includes(c.zone)||knownCardKind.has(c.id)||certified.has(c.id))
     return fail('UNTRUSTED_KNOWN_DONOR_INVENTORY');
   certified.set(c.id,c);
 }
 for(const {section,entry} of taggedEntries){
   const expectedKind=knownCardKind.get(entry?.id)??certified.get(entry?.id)?.kind;
   if(!expectedKind)return fail('UNCERTIFIED_DONOR_CARD');
   if((section==='eggs'&&expectedKind!=='E')||
       (section==='unown'&&expectedKind!=='U')||
       (section==='small'&&expectedKind!=='B')||
       (section==='fixed'&&!['M','K','S','C','D'].includes(expectedKind))||
       (section==='handDonors'&&!['S','C','D','K'].includes(expectedKind)))
     return fail('DONOR_CARD_KIND_MISMATCH');
   const declared=certified.get(entry.id);
   if(declared&&(entry.zone!==declared.zone||entry.counters!==0))
     return fail('UNCERTIFIED_DONOR_ZONE_CHANGE');
 }
 const ids=entries.map(p=>p?.id);
 if(ids.some(x=>typeof x!=='string'||!x)||new Set(ids).size!==ids.length)
   return fail('DUPLICATED_DONOR_IDENTITY');
 const expected=new Map(powerFinal.board.map(p=>[p.id,p]));
 if(expected.size!==powerFinal.board.length)return fail('POWER_BOARD_IDENTITY');
 const accounted=new Set();
 const beforeIds=new Set([...powerInput.board,...powerInput.handBasics].map(p=>p.id));
 const handIds=new Set(powerFinal.handBasics.map(p=>p.id));
 const presentIds=new Set([...expected.keys(),...handIds]);
 for(const entry of entries){
   if(beforeIds.has(entry.id)&&!presentIds.has(entry.id)&&entry.zone!=='X')
     return fail('POST_POWER_LOST_ZONE_RESURRECTION');
   if(handIds.has(entry.id)&&entry.zone!=='H')
     return fail('POST_POWER_HAND_ZONE_MISMATCH');
   if(!['A','B'].includes(entry.zone))continue;
   const card=expected.get(entry.id);
   if(!card)return fail('INVENTED_POST_POWER_BOARD_CARD');
   if((entry.zone==='A')!==card.active || entry.counters!==card.counters)
     return fail('POST_POWER_ZONE_OR_DAMAGE_MISMATCH');
   accounted.add(entry.id);
 }
 if(accounted.size!==expected.size)return fail('MISSING_POST_POWER_BOARD_CARD');
 return {valid:true};
}

function planJointKnownTurn({powerInput,makeDonationInput,physical}={}){
 const fail=(status,reason,checks=[])=>({status,reason,checks});
 if(!powerInput||typeof makeDonationInput!=='function'||!physical||
    typeof physical.dowsingAvailable!=='boolean'||!physical.hand||!physical.discard||
    !Number.isSafeInteger(physical.fodder)||physical.fodder<0||
    powerInput.dowsingAvailable!==physical.dowsingAvailable) {
   return fail('invalid','INCONSISTENT_PHYSICAL_INPUT');
 }
 const variants=[{dowsing:physical.dowsingAvailable}];
 if(physical.dowsingAvailable)variants.push({dowsing:false});
 let best=null,anyLimit=false;
 const checks=[];
 for(const variant of variants){
   const power=planPowerMobility({...powerInput,dowsingAvailable:variant.dowsing});
   if(power.status!=='solved'){
     anyLimit ||= power.status==='limit';
     checks.push({variant,phase:'power',status:power.status,reason:power.reason??null});
     continue;
   }
   // The post-power donor state must come from actual known physical cards,
   // not optimistic unmodeled search/draw. The caller owns that projection.
   const base=makeDonationInput(power.final, power.actions);
   if(!base||typeof base!=='object'){
     checks.push({variant,phase:'donation-input',status:'unsupported'});
     continue;
   }
   const projected=verifyPostPowerProjection(powerInput,power.final,base,physical.certifiedDonors??[]);
   if(!projected.valid){
     checks.push({variant,phase:'post-power-projection',status:'unsupported',
       reason:projected.reason});
     continue;
   }
   // The source has four distinct Damage Pump cards, plus at most one
   // recovered copy when Dowsing remains unspent. Rather than presume that
   // fifth use, try all three/four/five-action ceilings and verify each
   // concrete trace with the shared physical spending gate.
   for(const pumpBudget of [0,1,2,3,4,5]){
     const donation=planDonationResources({...base,pumps:pumpBudget});
     if(donation.status!=='solved'){
       anyLimit ||= donation.status==='limit';
       checks.push({variant,pumpBudget,phase:'donation',status:donation.status,reason:donation.reason??null});
       continue;
     }
     const bill=reconciledTurnCosts({
       powerActions:power.actions,donationActions:donation.actions,
       hand:physical.hand,discard:physical.discard,
       equippedTools:physical.equippedTools,kokoId:physical.kokoId,
       dowsingAvailable:physical.dowsingAvailable,fodder:physical.fodder
     });
     checks.push({variant,pumpBudget,phase:'joint-physical',status:bill.status,
       reason:bill.reason??null,powerDowsing:power.dowsingUsed,
       donationPumps:donation.pumpsUsed});
     if(bill.status!=='feasible-resource-trace')continue;
     const score={actions:power.actions.length+donation.actions.length,
       dowsing:bill.dowsingUsed?1:0,pumps:donation.pumpsUsed};
     if(best===null||score.actions<best.score.actions||
       (score.actions===best.score.actions&&score.dowsing<best.score.dowsing)||
       (score.actions===best.score.actions&&score.dowsing===best.score.dowsing&&score.pumps<best.score.pumps)){
        best={score,power,donation,bill,variant,pumpBudget};
     }
   }
 }
 if(best)return {status:'feasible-joint-resource-trace',
   score:best.score,variant:best.variant,pumpBudget:best.pumpBudget,
   power:best.power,donation:best.donation,physical:best.bill,checks};
 return fail(anyLimit?'limit':'no-verified-joint-resource-trace',
   anyLimit?'SOURCE_SEARCH_LIMIT':'NO_COMPOSED_PATH_IN_BOUNDED_SEARCH',checks);
}
module.exports={planJointKnownTurn,verifyPostPowerProjection};

return module.exports;})();
(function rank26(module){
  const POLICY_VERSION='agent21-rank26-native-development-v21';
  const VERSION=POLICY_VERSION;
  const SOURCE_RANK=26, SOURCE_LIST_BLOB_SHA1='ae773f6201d7aa69d31914dbfee66f3fba692200';
  const ENGINE_PIN='a9905a76a6c4103ba4b6cb9a49e86bad795c5c05';
  const PROTOCOL_BLOB='1f618412a952392f36d9079a662d5e10a9e3d2ad';
  // Name matching is limited to the exact rank26 roster, including native Koko name aliases.
  const P={M:/^Meloetta ex\b/i,K:/^Tapu Koko (?:[◇♢♦]|Prism Star)(?:\s|$)/i,U:/^Unown\b/i,E:/^Exeggcute\b/i,B:/^Bunnelby\b/i,S:/^Squawkabilly ex\b/i,C:/^Crobat V\b/i,D:/^Dedenne[- ]GX\b/i,L:/^(?:Basic )?Lightning Energy\b/i,DCE:/^Double Colorless Energy\b/i,TM:/^Technical Machine: Crisis Punch\b/i,R:/^Risky Ruins\b/i, QB:/^Quick Ball\b/i,VIP:/^Battle VIP Pass\b/i,BC:/^Battle Compressor\b/i,DP:/^Damage Pump\b/i,MAIL:/^Trainers' Mail\b/i,PAD:/^Order Pad\b/i,HB:/^Hisuian Heavy Ball\b/i,BI:/^Bicycle\b/i,RC:/^Rescue Carrier\b/i,TK:/^Redeemable Ticket\b/i,COL:/^Canceling Cologne\b/i,NAV:/^Stadium Nav\b/i,ROPE:/^Escape Rope\b/i,DM:/^Dowsing Machine\b/i,CC:/^Counter Catcher\b/i,RED:/^Special Red Card\b/i,FSS:/^Forest Seal Stone\b/i,FLOAT:/^Float Stone\b/i,CAR:/^Carmine\b/i,IONO:/^Iono\b/i};
  const BASIC=new Set(['M','K','U','E','B','S','C','D']);
  const ITEM=new Set(['QB','VIP','BC','DP','MAIL','PAD','HB','BI','RC','TK','COL','NAV','ROPE','DM','CC','RED']);
  const EXEC=new Set(['play-card','attack','retreat','use-ability','use-stadium','pass']);
  const arr=x=>Array.isArray(x)?x:[];
  const printing=x=>typeof x==='string'?x:typeof x?.printing==='string'?x.printing:typeof x?.actorPrinting==='string'?x.actorPrinting:'';
  const kind=x=>Object.keys(P).find(k=>P[k].test(printing(x)))||'';
  const meta=x=>x?.publicMetadata??{};
  const has=(a,k)=>arr(a).some(x=>kind(x)===k);
  const n=(a,k)=>arr(a).filter(x=>kind(x)===k).length;
  const slots=p=>[{zone:'active',index:0,p:p?.active},...arr(p?.bench).map((p,index)=>({zone:'bench',index,p}))].filter(x=>x.p&&!x.p.concealed);
  const slot=(p,z,i)=>z==='active'&&i===0?p?.active:z==='bench'&&Number.isSafeInteger(i)?p?.bench?.[i]:null;
  const own=o=>o.ownPublic??{};
  const opp=o=>o.opponentPublic??{};
  const hand=o=>arr(o.ownHand);
  const board=o=>slots(own(o));
  const find=(o,k)=>board(o).find(x=>kind(x.p)===k);
  const countBoard=(o,k)=>board(o).filter(x=>kind(x.p)===k).length;
  const discard=o=>arr(own(o).discard);
  const benchRoom=o=>Math.max(0,5-arr(own(o).bench).filter(Boolean).length);
  const target=(a,o)=>meta(a).targetSeat==='actor'&&meta(a).isOwnerVisible===true?slot(own(o),meta(a).targetZone,meta(a).targetIndex):null;
  const source=(a,o)=>meta(a).sourceSeat==='actor'?slot(own(o),meta(a).sourceZone,meta(a).sourceIndex):null;
  const on=x=>x===true;
  const itemOpen=o=>!on(o.ownTurnResources?.itemPlayLocked)&&!on(own(o).publicTurnRestrictions?.itemPlayLocked);
  const toolLive=o=>Number(own(o).publicTurnRestrictions?.stadiumAndToolHaveNoEffectTurnsRemaining??0)===0&&!([...arr(own(o).stadium),...arr(opp(o).stadium)].some(x=>/^Jamming Tower\b/i.test(printing(x))));
  const stadium=o=>[...arr(own(o).stadium),...arr(opp(o).stadium)];
  const ruins=o=>has(stadium(o),'R')&&Number(own(o).publicTurnRestrictions?.stadiumAndToolHaveNoEffectTurnsRemaining??0)===0;
  const energy=p=>arr(p?.energies).reduce((s,e)=>s+(kind(e)==='DCE'?2:kind(e)==='L'?1:0),0);
  const suppression=(p,name)=>arr(p?.abilitySuppressions).find(x=>x.abilityName===name)?.suppressed;
  const activeOpponentLock=o=>/^(?:Wobbuffet|Galarian Weezing|Iron Thorns ex|Klefki|Flutter Mane)\b/i.test(printing(opp(o).active));
  // This 60 has no Psychic energy for Meloetta's printed attack. After turn one,
  // reserve Bunnelby for a reachable deck-out or the double Crisis Punch gate.
  const late=o=>Number(o.globalTurn)>1;
  const templeLive=o=>Number(own(o).publicTurnRestrictions?.stadiumAndToolHaveNoEffectTurnsRemaining??0)===0&&stadium(o).some(x=>/^Temple of Sinnoh(?: |$)/i.test(printing(x)));
  const effectiveEnergy=(o,p)=>arr(p?.energies).reduce((s,e)=>s+(kind(e)==='DCE'?(templeLive(o)?1:2):kind(e)==='L'?1:0),0);
  const lateB=o=>late(o)?find(o,'B'):null;
  const goal=o=>lateB(o)??find(o,'M')??find(o,'B');
  function millPressure(o){
    // Public heuristic: avoid donating Bunnelby early to a powered opponent
    // with a thick deck. No guarantee that the opponent cannot power an attack.
    return Number(opp(o).deckCount)<=8||
      (arr(opp(o).active?.energies).length===0&&!slots(opp(o)).some(x=>arr(x.p?.energies).length>=2));
  }
  function lateBReady(o,b){
    if(!b||b.zone!=='bench'||arr(b.p.specialConditions).length)return false;
    return opp(o).prizeCount===1?
      effectiveEnergy(o,b.p)>=3&&toolLive(o)&&(has(b.p.tools,'TM')||(!arr(b.p.tools).length&&has(hand(o),'TM'))):
      effectiveEnergy(o,b.p)>=1&&millPressure(o);
  }
  function freeRetreat(o,p){
    return (has(p?.tools,'FLOAT')&&toolLive(o))||
      (Array.isArray(p?.printed?.retreatCost)&&p.printed.retreatCost.length===0);
  }
  // A stranded Koko cannot use Dance from the Active. A temporary
  // disposable pivot makes Bunnelby and Koko simultaneous Bench occupants.
  // Never switch into Bunnelby itself before the acceleration resolves.
  function kokoPivot(o){
    const a=own(o).active,b=lateB(o),k=find(o,'K');
    if(!late(o)||!k||k.zone!=='active'||!b||b.zone!=='bench'||lockLive(o)||
       effectiveEnergy(o,b.p)>=(opp(o).prizeCount<=2?3:1)||!has(discard(o),'L')||
       arr(a?.specialConditions).length)return null;
    const c=board(o).filter(x=>x.zone==='bench'&&x.index!==b.index&&['E','U','M','S','D','C'].includes(kind(x.p)))
      .sort((x,y)=>Number(['E','U'].includes(kind(y.p)))-Number(['E','U'].includes(kind(x.p)))||
       Number(freeRetreat(o,y.p))-Number(freeRetreat(o,x.p))||x.index-y.index);
    return c[0]??null;
  }
  function lateEnergyNeed(o){
    const b=lateB(o),need=opp(o).prizeCount<=2?3:1;
    return Math.max(0,need-(b?effectiveEnergy(o,b.p):0));
  }
  function lateRecoveryNeeds(o,h){
    const b=lateB(o),k=find(o,'K'),room=benchRoom(o),active=own(o).active,need=lateEnergyNeed(o);
    const lost=has(own(o).lostZone,'K'),canDance=!lost&&!lockLive(o),ready=need===0;
    const out=[],add=(keys,weight,count=1)=>{if(count>0)out.push({keys,weight,count});};
    const ball=room>0?['QB',...(Number(o.globalTurn)<=2?['VIP']:[]),'HB']:[];
    if(!b&&!has(h,'B')&&!has(own(o).lostZone,'B'))add(['B',...ball,'RC'],380);
    if(!ready&&!has(h,'L')&&!has(h,'DCE'))add(['L','DCE'],400);
    if(!ready&&canDance&&!k&&!has(h,'K')&&room>0)add(['K',...ball],260);
    if(!ready&&canDance&&!has(discard(o),'L')&&!has(h,'L')&&(!k||k.zone==='bench'||kokoPivot(o)))add(['BC'],200);
    if((b?.zone==='bench'||k?.zone==='active')&&!freeRetreat(o,active)&&!has(h,'FLOAT')&&!has(h,'ROPE'))add(['FLOAT','ROPE'],210);
    if(opp(o).prizeCount<=2&&!has(h,'TM')&&!board(o).some(x=>has(x.p.tools,'TM')))add(['TM','MAIL','PAD'],280);
    if(room>0&&(!find(o,'C')&&!has(h,'C')||!find(o,'D')&&!has(h,'D')))add(['C','D','QB'],130);
    if(!has(h,'IONO')&&own(o).prizeCount>=3)add(['IONO','MAIL','PAD'],160);
    if(!has(h,'BI')&&h.length<4)add(['BI','MAIL','PAD'],100);
    return out;
  }
  function lateDiscardReset(o,h,draws){
    const b=lateB(o),need=lateEnergyNeed(o),active=own(o).active;
    if((!b&&has(h,'B'))||(need>0&&has(h,'DCE'))||
       (need>0&&has(h,'L')&&(has(own(o).lostZone,'K')||!find(o,'K')||find(o,'K').zone==='active'))||
       (need>0&&has(h,'K')&&!find(o,'K')&&has(discard(o),'L'))||
       (!b&&has(discard(o),'B')&&has(h,'RC'))||
       (b?.zone==='bench'&&!freeRetreat(o,active)&&(has(h,'FLOAT')||has(h,'ROPE'))))return -Infinity;
    if(opp(o).prizeCount<=2&&has(h,'TM')&&!board(o).some(x=>has(x.p.tools,'TM')))return -Infinity;
    const value=expectedDrawValue(o,draws,[]);
    const penalty=h.reduce((v,x)=>v+({FSS:100,RC:80,IONO:70,C:65,D:65,QB:55,BI:40,MAIL:35,PAD:35,
      L:need>0?25:5,DCE:need>0?150:30,TM:opp(o).prizeCount<=2?150:25,
      DP:8,VIP:Number(o.globalTurn)>2?0:30,E:5,R:10,BC:15,M:20,K:20}[kind(x)]??20),0);
    // A conservative small-hand fallback when inventory is inconsistent;
    // no assumption about the unseen deck contents.
    return Math.max(0,230+Math.min(330,Math.round((value??(h.length<=3?300:0))/3))-penalty);
  }
  function lateTrainerScore(o,k){
    const b=lateB(o),need=lateEnergyNeed(o),ko=find(o,'K');
    if(k==='TM')return opp(o).prizeCount<=2&&!has(hand(o),'TM')?300:0;
    if(k==='DP')return 0;
    if(k==='R'||k==='NAV')return !ruins(o)&&!has(hand(o),'R')&&slots(opp(o)).length===1&&opp(o).prizeCount===1?150:0;
    if(k==='BC')return need>0&&!has(discard(o),'L')&&!has(own(o).lostZone,'K')&&(!ko||ko.zone==='bench'||kokoPivot(o))&&available(o,'L')!==false?280:0;
    if(k==='RC'&&!b&&has(discard(o),'B'))return 380;
    if(k==='QB'&&!b&&!has(hand(o),'B')&&available(o,'B')!==false)return 370;
    if(k==='HB'&&!b&&!has(hand(o),'B')&&!has(discard(o),'B')&&!has(own(o).lostZone,'B')&&available(o,'B')!==true)return 330;
    if(k==='FLOAT'||k==='ROPE')return (b?.zone==='bench'||ko?.zone==='active')&&!freeRetreat(o,own(o).active)&&!has(hand(o),k)?310:0;
    if(k==='IONO'&&own(o).prizeCount>=3)return 285;
    if(k==='BI'&&hand(o).length<=4)return 200;
    if(k==='COL')return opp(o).prizeCount===1&&safeguardLive(o)?290:0;
    return null;
  }
  function lateGustTarget(o){
    const b=lateB(o);
    if(!b||b.zone!=='active'||effectiveEnergy(o,b.p)<1||opp(o).prizeCount<=1||
       opp(o).prizeCount>=own(o).prizeCount||Number(opp(o).deckCount)>12||
       arr(opp(o).active?.energies).length===0||
       slots(opp(o)).some(x=>/^Latias ex(?: |$)/.test(printing(x.p))))return null;
    return slots(opp(o)).filter(x=>x.zone==='bench'&&arr(x.p.energies).length===0&&
      arr(x.p.printed?.retreatCost).length>=2&&!has(x.p.tools,'FLOAT'))
      .sort((a,b)=>arr(b.p.printed?.retreatCost).length-arr(a.p.printed?.retreatCost).length||a.index-b.index)[0]??null;
  }
  const readyTarget=o=>board(o).find(x=>['M','B'].includes(kind(x.p))&&has(x.p.tools,'TM')&&energy(x.p)>=3&&toolLive(o));
  const publicRemaining=p=>Number.isFinite(p?.hp)&&Number.isFinite(p?.damage)?p.hp-p.damage:null;
  const chooseAction=token=>({kind:'select-action',token});
  const chooseChoice=token=>({kind:'select-choice',token});
  const chooseChoices=tokens=>({kind:'select-choices',tokens});
  const abstain=reasonCode=>({kind:'abstain',reasonCode});
  const empty=p=>arr(p.choices).find(x=>x.kind==='empty-selection');
  const cancel=p=>arr(p.choices).find(x=>x.kind==='cancel');
  let auditContext=null;
  function auditRule(rule,tie='NATIVE_ORDER'){if(auditContext){auditContext.selectionRuleCode=rule;auditContext.tieBreakCode=tie;}}
  function auditScore(token,score){
    const row=auditContext?.byToken.get(token);
    if(row&&Number.isFinite(score)){row.status='scored';row.score=score;row.reasonCode=null;}
  }
  function auditStart(req){
    const evaluations=arr(req.prompt?.choices??req.actionFrontier?.items).map(x=>({
      token:x.token,status:'not-evaluated',score:null,reasonCode:'NOT_EVALUATED_BY_SELECTED_BRANCH'
    }));
    return {evaluations,byToken:new Map(evaluations.map(x=>[x.token,x])),selectionRuleCode:'RANK26_POLICY_RULE',tieBreakCode:'NATIVE_ORDER'};
  }
  function auditEnd(req,decision){
    const selectedTokens=decision.kind==='select-choices'?decision.tokens.slice():
      ['select-action','select-choice'].includes(decision.kind)?[decision.token]:[];
    for(const token of selectedTokens){
      const row=auditContext.byToken.get(token);
      if(row&&row.status!=='scored'){row.status='rule-selected';row.reasonCode='SELECTED_BY_POLICY_RULE';}
    }
    return {schema:'agent6-policy-audit-v1',policyVersion:VERSION,decisionKind:req.observation.decisionKind,
      decisionType:decision.kind,selectionRuleCode:decision.kind==='abstain'?'ABSTAIN_POLICY_DECISION':auditContext.selectionRuleCode,
      tieBreakCode:decision.kind==='abstain'?'NONE':auditContext.tieBreakCode,selectedTokens,evaluations:auditContext.evaluations};
  }
  function pick(p,scorer,{want=null,allowEmpty=false}={}){
    const m=meta(p), list=arr(p.choices).filter(x=>!['cancel','empty-selection'].includes(x.kind));
    const min=m.minimumCount??(m.selectionType==='prize-slots'?m.requiredCount:1);
    const max=Math.min(list.length,m.maximumCount??(m.selectionType==='prize-slots'?m.requiredCount:1));
    if(!Number.isSafeInteger(min)||!Number.isSafeInteger(max)||min<0||max<min)return abstain('BAD_CARD_SELECTION_BOUNDS');
    const rows=list.map((c,i)=>{const s=scorer(c);auditScore(c.token,s);return {c,i,s};}).filter(x=>Number.isFinite(x.s)&&x.s>0).sort((a,b)=>b.s-a.s||a.i-b.i);
    const take=Math.min(max,want??rows.length);
    const selected=rows.slice(0,take);
    if(selected.length<min)return abstain('NO_LEGAL_CARD_SET');
    if(!selected.length)return allowEmpty&&empty(p)?chooseChoice(empty(p).token):abstain('NO_USEFUL_CARD_CHOICE');
    return chooseChoices(selected.map(x=>x.c.token));
  }
  const visible=(c,z)=>meta(c).ownerSeat==='actor'&&meta(c).isOwnerVisible===true&&meta(c).sourceZone===z&&typeof c.printing==='string';

  const COPIES=Object.freeze({M:1,K:1,U:4,E:2,B:1,S:1,C:1,D:1,
    QB:4,VIP:3,BC:4,DP:4,MAIL:4,PAD:3,HB:2,BI:2,RC:2,TK:1,COL:1,NAV:1,
    ROPE:1,DM:1,CC:1,RED:1,FSS:1,FLOAT:1,CAR:1,IONO:1,TM:2,R:4,L:2,DCE:1});
  // Exact K1 is used only when every known printing is from this exact source
  // roster and total membership agrees with the public count. K0 uses the
  // exchangeable unseen pool (deck + unrevealed Prizes), not guessed slots.
  function acquisitionInventory(o){
    const pool={...COPIES};
    // Native evolutionPrintings includes the current Basic itself. Count
    // the physical slot exactly once, not its duplicate display identity.
    // Rank 26 is Basic-only; an unexpected evolution stack fails closed.
    if(board(o).some(x=>arr(x.p.evolutionPrintings).length>1||
       (arr(x.p.evolutionPrintings).length===1&&printing(x.p.evolutionPrintings[0])!==printing(x.p))))return null;
    const visibleCards=[...hand(o),...discard(o),...arr(own(o).lostZone),...arr(own(o).stadium),
      ...arr(own(o).resolvingSupporter),...arr(own(o).prizeSlots).filter(x=>typeof x?.printing==='string'),
      ...board(o).flatMap(x=>[x.p,...arr(x.p.energies),...arr(x.p.tools)])];
    for(const x of visibleCards){
      const k=kind(x);if(!k||--pool[k]<0)return null;
    }
    const size=Object.values(pool).reduce((a,b)=>a+b,0);
    const prizes=own(o).prizeCount,knownPrize=arr(own(o).prizeSlots).filter(x=>typeof x?.printing==='string').length;
    if(!Number.isSafeInteger(prizes)||!Number.isSafeInteger(own(o).deckCount)||
      size!==own(o).deckCount+prizes-knownPrize)return null;
    // Internal worker-derived counts are reconstructed only after a complete
    // actor-visible unrestricted search and a settled native root.
    const local=o.rank26K1Counts;
    if(local&&Object.keys(COPIES).every(k=>Number.isSafeInteger(local[k])&&local[k]>=0&&local[k]<=pool[k])&&Object.values(local).reduce((a,b)=>a+b,0)===own(o).deckCount)return {status:'K1',pool:{...local},size:own(o).deckCount};
    const k1=o.ownerK1;
    if(k1?.exactMembershipKnown===true&&Array.isArray(k1.knownPrintings)){
      const deck=Object.fromEntries(Object.keys(COPIES).map(k=>[k,0]));
      let valid=true,sum=0;
      for(const row of k1.knownPrintings){
        const k=kind(row.printing);
        if(!k||!Number.isSafeInteger(row.copies)||row.copies<0){valid=false;break;}
        deck[k]+=row.copies;sum+=row.copies;
        if(deck[k]>pool[k]){valid=false;break;}
      }
      if(valid&&sum===own(o).deckCount)return {status:'K1',pool:deck,size:sum};
    }
    return {status:'K0',pool,size};
  }
  function binom(n,k){if(k<0||k>n)return 0;k=Math.min(k,n-k);let a=1;for(let i=1;i<=k;i++)a=a*(n-k+i)/i;return a;}
  // Expected number of useful copies, capped at the current resource deficit.
  function expectedUseful(N,K,draws,need=1){
    if(!Number.isSafeInteger(N)||!Number.isSafeInteger(K)||!Number.isSafeInteger(draws)||!Number.isSafeInteger(need)||
      N<0||K<0||K>N||draws<0||draws>N||need<1)return 0;
    if(!draws||!K)return 0;
    const den=binom(N,draws);let s=0;
    for(let i=Math.max(0,draws-(N-K));i<=Math.min(K,draws);i++)s+=Math.min(i,need)*binom(K,i)*binom(N-K,draws-i)/den;
    return s;
  }
  function available(o,k){
    const inv=acquisitionInventory(o);
    // null means unknown; do not confuse an inconsistent K0 view with absence.
    return inv===null?null:inv.pool[k]>0;
  }
  function needsPrizeBasic(o){
    if(own(o).prizeCount<=0||benchRoom(o)<=0)return false;
    const h=hand(o),inv=acquisitionInventory(o);
    return ['M','K'].some(k=>!find(o,k)&&!has(h,k)&&!has(discard(o),k)&&!has(own(o).lostZone,k)&&
      (inv===null||inv.status==='K1'?true:inv.pool[k]>0));
  }
  function resourceNeeds(o,h=hand(o)){
    if(late(o)&&recoveryMode(o))return lateRecoveryNeeds(o,h);
    const b=board(o), m=find(o,'M'), k=find(o,'K'), a=own(o).active;
    const powered=m&&energy(m.p)>=3;
    const hasM=!!m||has(h,'M'),hasK=!!k||has(h,'K');
    const lightOnM=!!m&&has(m.p.energies,'L');
    const dceOnM=!!m&&has(m.p.energies,'DCE');
    const toolOnM=!!m&&has(m.p.tools,'TM');
    const pumps=Math.max(0,Math.ceil((opp(o).prizeCount-1)/2)-n(h,'DP'));
    const eggs=Math.max(0,2-countBoard(o,'E')-n(h,'E')-n(discard(o),'E'));
    const sealLive=(!!find(o,'C')||has(h,'C'))&&!own(o).publicTurnRestrictions?.vstarUsed;
    const fss=sealLive?['FSS']:[];
    const ball=benchRoom(o)>0?['QB','VIP',...(needsPrizeBasic(o)?['HB']:[])]:[];
    const needs=[];
    const add=(keys,weight,count=1)=>{if(count>0)needs.push({keys,weight,count});};
    if(late(o)&&!find(o,'B')&&!has(h,'B'))add(['B',...ball,'RC'],380);
    if(lateB(o)&&effectiveEnergy(o,lateB(o).p)<(opp(o).prizeCount<=2?3:1)){
      add(['L','DCE',...fss],330);
      if(!hasK&&!has(own(o).lostZone,'K')&&lateB(o).zone==='bench')add(['K',...ball],230);
    }
    if(!hasM)add(['M',...ball],late(o)?100:340);
    if(!powered&&!lightOnM&&!hasK&&!has(own(o).lostZone,'K'))add(['K',...ball],300);
    if(!powered&&!dceOnM&&!has(h,'DCE'))add(['DCE',...fss],360);
    if(!toolOnM&&!has(h,'TM'))add(['TM',...fss,'MAIL'],230);
    if(!ruins(o)&&!has(h,'R'))add(['R','NAV','MAIL'],220);
    if(!powered&&!lightOnM&&!has(discard(o),'L')&&!has(h,'L'))add(['L','BC'],230);
    if(!powered&&!lightOnM&&!has(discard(o),'L')&&!has(h,'BC')&&has(h,'L'))add(['QB','BC'],170);
    if(pumps>0)add(['DP','DM','MAIL','PAD'],150,pumps);
    if(eggs>0)add(['E','BC',...ball],105,eggs);
    if(m?.zone==='bench'&&arr(a?.printed?.retreatCost).length>0&&!has(a?.tools,'FLOAT')&&!has(h,'FLOAT')&&!has(h,'ROPE'))add(['FLOAT','ROPE',...fss,'MAIL'],150);
    if((lockLive(o)||safeguardLive(o))&&!has(h,'COL'))add(['COL',...fss,'MAIL','PAD'],190);
    return needs;
  }
  function expectedDrawValue(o,draws,postHand=hand(o)){
    const inv=acquisitionInventory(o);
    if(!inv||draws<=0||own(o).deckCount<=0)return null;
    const nDraw=Math.min(draws,own(o).deckCount,inv.size);
    // Marginal weighted opportunity score: connector overlap is intentional and
    // must NOT be interpreted as joint success probability or a win forecast.
    return resourceNeeds(o,postHand).reduce((s,row)=>{
      const K=row.keys.reduce((x,k)=>x+inv.pool[k],0);
      return s+row.weight*expectedUseful(inv.size,K,nDraw,row.count);
    },0);
  }
  function resetValue(o,remainingHand,draws){
    if(late(o)&&recoveryMode(o))return lateDiscardReset(o,arr(remainingHand),draws);
    const h=arr(remainingHand),m=find(o,'M'),k=find(o,'K');
    // Permanent loss of a sole physical key is not compensated by a speculative draw.
    if((has(h,'M')&&!m)||(has(h,'DCE')&&!board(o).some(x=>has(x.p.energies,'DCE')))||
      (has(h,'K')&&!k&&!(m&&has(m.p.energies,'L'))))return -Infinity;
    if(recoveryMode(o)&&h.length<=5&&!has(h,'DCE')&&!has(h,'M')&&!has(h,'K')&&own(o).deckCount>=6)return 360+20*Math.max(0,6-h.length);
    const inv=acquisitionInventory(o);
    if(!inv)return h.length<=3&&!h.some(x=>['TM','DP','RC'].includes(kind(x)))?350:-Infinity;
    const needPumps=Math.max(0,Math.ceil((opp(o).prizeCount-1)/2));
    if(has(h,'DP')&&inv.pool.DP+(has(h,'DM')?0:Math.min(1,inv.pool.DM+n(hand(o),'DM')))<needPumps)return -Infinity;
    if(has(h,'TM')&&!board(o).some(x=>has(x.p.tools,'TM'))&&inv.pool.TM===0)return -Infinity;
    if(has(h,'R')&&!ruins(o)&&inv.pool.R===0)return -Infinity;
    if(has(h,'ROPE')&&m?.zone==='active'&&energy(m.p)<3&&inv.pool.FLOAT===0&&!has(h,'FLOAT'))return -Infinity;
    const value=expectedDrawValue(o,draws,[]);
    if(value===null)return -Infinity;
    let penalty=0;
    for(const x of h){
      const k=kind(x);
      if(k==='E'||(k==='L'&&needLightning(o)))continue;
      penalty+=({TM:160,DP:120,RC:70,ROPE:125,FLOAT:100,FSS:180,COL:lockLive(o)?200:40,
        R:ruins(o)?10:130,BC:needLightning(o)?130:35,VIP:120,QB:100,HB:80,TK:60,DM:140,
        U:45,C:130,D:120,S:110,MAIL:65,PAD:50,NAV:45,BI:65,CAR:50,IONO:50})[k]??25;
    }
    return 220+Math.min(360,Math.round(value/3))-penalty;
  }
  const setupPriority={U:100,B:90,E:80,M:70,C:60,D:50,S:40,K:30};
  // Squawk's first-turn ability works without bench entry. Starting it
  // preserves Unown's bench draw and Ruins placement, and costs only one
  // retreat rather than Bunnelby's two. Never infer the opponent's hidden setup.
  const sourceStarterScore=(k,o)=>o.turnSeat===o.actorSeat&&k==='S'?120:setupPriority[k];
  function setup(p,o){
    const m=meta(p),desc=p.description;
    if(desc==='GO_FIRST'&&m.selectionType==='confirm'){
      const yes=arr(p.choices).filter(c=>c.kind==='confirm'&&c.label==='Yes');
      return yes.length===1?chooseChoice(yes[0].token):abstain('BAD_GO_FIRST_CONFIRM_CHOICES');
    }
    if(desc==='WANT_TO_DRAW_CARDS'&&m.selectionType==='option'){
      const choices=arr(p.choices).map(c=>({c,v:/^Draw (\d+) card\(s\)$/.exec(c.label??'')})).filter(x=>x.c.kind==='option'&&x.v&&Number(x.v[1])===m.count-1-meta(x.c).choiceIndex);
      choices.sort((a,b)=>Number(b.v[1])-Number(a.v[1]));
      return choices.length?chooseChoice(choices[0].c.token):abstain('NO_MULLIGAN_DRAW_OPTION');
    }
    if(desc!=='CHOOSE_STARTING_POKEMONS'||m.selectionType!=='card-combination'||![0,1].includes(m.minimumCount))return abstain('UNSUPPORTED_ENGINE_SETUP_PROMPT');
    const choices=arr(p.choices).filter(c=>c.kind==='card'&&visible(c,'hand')&&BASIC.has(kind(c))).sort((a,b)=>sourceStarterScore(kind(b),o)-sourceStarterScore(kind(a),o)||meta(a).selectionIndex-meta(b).selectionIndex);
    if(m.minimumCount===1){
      if(!choices.length)return abstain('NO_STARTING_POKEMON_CHOICE');
      const selected=[choices[0]];
      // No entry-trigger support during setup. Only put down a single low-opportunity-cost backup;
      // spare Eggs and Unown are better placed under Ruins during the turn.
      const spare=choices.slice(1).find(c=>['U','B','E','M'].includes(kind(c)));
      if(spare&&m.maximumCount>=2&&o.turnSeat!==o.actorSeat)selected.push(spare);
      return chooseChoices(selected.map(c=>c.token));
    }
    if(!own(o).active)return abstain('MISSING_ACTIVE_FOR_EXTRA_BENCH');
    if(o.turnSeat===o.actorSeat||arr(own(o).bench).some(Boolean)||!choices.length||m.maximumCount===0)return empty(p)?chooseChoice(empty(p).token):abstain('NO_EMPTY_BENCH_SELECTION');
    // Avoid a forced singleton when possible; retain Crobat/Dedenne/Squawk triggers if another backup exists.
    return chooseChoices([choices[0].token]);
  }
  function needLightning(o){return !has(discard(o),'L')&&!board(o).some(x=>kind(x.p)==='M'&&has(x.p.energies,'L'));}
  function needEgg(o){return countBoard(o,'E')+n(hand(o),'E')<2;}
  function compressorUseful(o){
    const light=needLightning(o)&&!has(own(o).lostZone,'K')&&available(o,'L')!==false;
    const eggs=!lockLive(o)&&countBoard(o,'E')+n(hand(o),'E')+n(discard(o),'E')<2&&available(o,'E')!==false;
    return light||eggs;
  }
  // Once an opponent has established another Pokemon, the certified first-turn
  // singleton KO is unavailable. Convert stranded setup pieces into actual draws.
  const recoveryMode=o=>slots(opp(o)).length>1&&opp(o).prizeCount>1;
  const drawRoom=o=>benchRoom(o)>=(recoveryMode(o)?1:2);
  function discardValue(o,k){
    if(recoveryMode(o)){
      if(k==='VIP'&&find(o,'M')&&find(o,'K'))return 125;
      if(k==='BC'&&has(discard(o),'L')&&countBoard(o,'E')>=2)return 95;
      if(k==='DP'&&n(hand(o),'DP')>1)return 70;
    }
    if(k==='E')return 120;
    if(k==='L'&&needLightning(o))return 115;
    if(k==='VIP'&&Number(o.globalTurn)>2)return 105;
    if(k==='R'&&(has(stadium(o),'R')||n(hand(o),'R')>1))return 95;
    if(k==='BC'&&has(discard(o),'L')&&n(hand(o),'BC')>1)return 85;
    if(['CAR','IONO'].includes(k)&&Number(o.ownTurnResources?.supporterPlayedTurn)>0)return 80;
    if(['PAD','MAIL','BI','QB','NAV','RED','CC'].includes(k)&&n(hand(o),k)>1)return 65;
    if(k==='U'&&has(hand(o),'RC')&&n(hand(o),'U')>1)return 55;
    if(k==='TM'&&n(hand(o),'TM')>1)return 45;
    if(k==='L'&&n(hand(o),'L')>1)return 40;
    // Protect singular power/mobility and donation resources. Abstain rather than silently burn them.
    return 0;
  }
  // Evaluate the physical cost after the source Item leaves hand; a
  // duplicate can otherwise seem disposable only because the paid Item
  // itself is still counted. Persist the exact selected cost in the worker.
  function genericItemCost(a,o){
    const k=kind(a.actorPrinting),index=meta(a).handIndex,h=hand(o);
    if(!['QB','DM'].includes(k)||!Number.isSafeInteger(index)||index<0||index>=h.length||kind(h[index])!==k)return null;
    const after=h.filter((_,i)=>i!==index),needed=k==='QB'?1:2,cost=[];
    // Recompute marginal value after each reserved physical payment.
    // Two copies do not make BOTH expendable under a keep-one rule.
    while(cost.length<needed){
      const view={...o,ownHand:after};
      const ranked=after.map((x,i)=>({x,i,score:discardValue(view,kind(x))})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||a.i-b.i);
      if(!ranked.length)return null;
      const [x]=after.splice(ranked[0].i,1);cost.push(printing(x));
    }
    return cost;
  }
  function basicScore(o,k,fromDeckDirect=false){
    if(late(o)&&k==='B'&&!find(o,'B')&&!has(hand(o),'B'))return 350;
    if(k==='M'&&!find(o,'M')&&!has(hand(o),'M'))return late(o)?120:300;
    if(k==='K'&&!find(o,'K')&&!has(hand(o),'K')&&!has(own(o).lostZone,'K'))return 260;
    // A deck-direct Egg placed before Risky Ruins loses its two-counter
    // entry trigger. Prefer Compressor -> Propagation -> Ruins instead.
    if(k==='E'&&needEgg(o)&&(!fromDeckDirect||ruins(o)))return 180;
    if(k==='B'&&!find(o,'B')&&!has(hand(o),'B')&&!find(o,'M'))return 140;
    if(k==='U'&&countBoard(o,'U')+n(hand(o),'U')<2)return 100;
    if(!fromDeckDirect&&k==='C'&&!find(o,'C')&&!has(hand(o),'C')&&hand(o).length<=(recoveryMode(o)?5:4))return 165;
    if(!fromDeckDirect&&k==='D'&&!find(o,'D')&&!has(hand(o),'D')&&hand(o).length<=(recoveryMode(o)?5:3))return 145;
    if(!fromDeckDirect&&k==='S'&&!find(o,'S')&&!has(hand(o),'S')&&Number(o.globalTurn)<=2&&hand(o).length<=3)return 140;
    return 0;
  }
  function trainerScore(o,k){
    if(late(o)&&recoveryMode(o)){const score=lateTrainerScore(o,k);if(score!==null)return score;}
    if(k==='R'&&!ruins(o))return 260;
    if(k==='TM'&&!board(o).some(x=>has(x.p.tools,'TM'))&&!has(hand(o),'TM'))return 255;
    if(k==='COL'&&(lockLive(o)||safeguardLive(o))&&!has(hand(o),'COL'))return 250;
    if(k==='BC'&&compressorUseful(o))return 240;
    if(k==='QB'&&late(o)&&!find(o,'B')&&!has(hand(o),'B')&&available(o,'B')!==false)return 280;
    if(k==='QB'&&(!find(o,'M')&&!has(hand(o),'M')||!find(o,'K')&&!has(hand(o),'K')))return 225;
    if(k==='VIP'&&Number(o.globalTurn)<=2&&benchRoom(o)>=1)return 215;
    if(k==='HB'&&needsPrizeBasic(o))return 205;
    if(k==='RC'&&late(o)&&has(discard(o),'B')&&!find(o,'B')&&!has(hand(o),'B'))return 290;
    if(k==='RC'&&(has(discard(o),'E')||has(discard(o),'U')))return 190;
    if(k==='DP'&&n(hand(o),'DP')<3&&opp(o).prizeCount>1)return 180;
    if(k==='ROPE'&&!has(hand(o),'ROPE')&&kind(own(o).active)!=='M')return 175;
    if(k==='FLOAT'&&!has(hand(o),'FLOAT')&&kind(own(o).active)!=='M')return 170;
    if(k==='BI'&&hand(o).length<=4)return 155;
    if(k==='MAIL'||k==='PAD')return 115;
    if(k==='NAV'&&!ruins(o)&&!has(hand(o),'R'))return 110;
    if(k==='CAR'&&hand(o).length<=3)return 100;
    if(k==='IONO'&&hand(o).length<=3&&Number(o.globalTurn)>1)return 95;
    return 0;
  }
  function rototillerValue(o,k){
    if(k==='TM'&&opp(o).prizeCount===1&&!has(hand(o),'TM')&&!board(o).some(x=>has(x.p.tools,'TM')))return 300;
    if(k==='L'&&!board(o).some(x=>kind(x.p)==='B'&&energy(x.p)>0)&&!has(hand(o),'L'))return 240;
    if(k==='RC'&&has(discard(o),'B')&&!has(hand(o),'RC')&&!find(o,'B'))return 200;
    if(k==='B'&&!find(o,'B')&&!has(hand(o),'B'))return 180;
    if(k==='DM'&&!has(hand(o),'DM'))return 130;
    if(k==='IONO'&&!has(hand(o),'IONO')&&hand(o).length<=3)return 110;
    if(k==='DCE'&&opp(o).prizeCount===1&&!has(hand(o),'DCE')&&!board(o).some(x=>has(x.p.energies,'DCE')))return 100;
    return 0;
  }
  function scoreAttack(a,o){
    const name=a.attackName, m=meta(a), active=own(o).active, rem=publicRemaining(opp(o).active);
    if(m.attackCostPayable!==true)return 0;
    if(kind(active)==='M'&&safeguardLive(o))return 0;
    if(name==='Crisis Punch'&&m.attackSource?.sourceKind==='active-tool'&&kind(m.attackSource.sourceCardFullName)==='TM'&&opp(o).prizeCount===1&&has(active?.tools,'TM')&&toolLive(o)){
      // Native legal root establishes attack availability, not effect correctness. Prioritize proven
      // terminal damage where supplied; otherwise the attack is a high-value heuristic, not a proof.
      const dmg=m.damageAfterResistance??m.damageAfterWeakness;
      if(Number.isFinite(dmg)&&Number.isFinite(rem)&&dmg>=rem&&m.hasUnmodeledModifier===false&&m.hasPrevention===false&&slots(opp(o)).length===1)return 100000;
      return 3000;
    }
    if(name==='Echoed Voice'&&kind(active)==='M')return 400;
    if(name==='Hidden Power'&&kind(active)==='U')return rem!==null&&rem<=10?600:45;
    if(name==='Rototiller'&&kind(active)==='B')return own(o).deckCount<=2&&discard(o).length?550:discard(o).some(c=>rototillerValue(o,kind(c))>=200)&&opp(o).deckCount>3?55:0;
    if(name==='Burrow'&&kind(active)==='B')return opp(o).deckCount<=3?500:40;
    return 0;
  }
  // Return null to preserve the generic score, zero to reject a harmful action.
  function lateScore(a,o){
    if(!late(o))return null;
    const k=kind(a.actorPrinting),m=meta(a),b=lateB(o),active=own(o).active,h=hand(o),t=target(a,o),room=benchRoom(o);
    const prize=opp(o).prizeCount,needed=prize<=2?3:1;
    const wantsB=(!b&&!has(h,'B')&&!has(own(o).lostZone,'B'));
    const bFuel=b&&effectiveEnergy(o,b.p)<needed,pivot=kokoPivot(o);
    if(a.kind==='retreat'&&pivot&&t===pivot.p&&freeRetreat(o,active))return 1900;
    if(a.kind==='play-card'&&pivot&&k==='FLOAT'&&t===active&&!arr(active?.tools).length&&toolLive(o)&&!freeRetreat(o,active))return 1190;
    if(a.kind==='play-card'&&pivot&&k==='ROPE'&&itemOpen(o)&&!freeRetreat(o,active))return 1690;
    if(a.kind==='play-card'&&recoveryMode(o)&&k==='IONO'&&own(o).deckCount>=6&&own(o).prizeCount>=3){
      const after=h.filter((_,i)=>i!==m.handIndex);
      if(!after.some(x=>['L','DCE','B'].includes(kind(x)))&&
         (after.length<=3||opp(o).prizeCount<=3||after.every(x=>['DP','VIP','TM','R','BC','M','E'].includes(kind(x)))))return 570;
    }
    if(a.kind==='retreat'&&b&&b.zone==='bench'&&t===b.p&&lateBReady(o,b)&&freeRetreat(o,active))return 1800;
    if(a.kind==='use-ability'&&m.abilityName==='Dance of the Ancients'&&b&&b.zone==='bench'&&bFuel&&has(discard(o),'L')&&!lockLive(o)){
      const s=source(a,o);
      return s&&kind(s)==='K'&&m.sourceZone==='bench'&&b.index!==m.sourceIndex?1550:0;
    }
    if(a.kind!=='play-card')return null;
    if(k==='B'&&!b&&room>0)return 630;
    if(k==='M'&&!find(o,'M')&&prize>1&&(b||has(h,'B')))return 120;
    if(k==='K'&&b?.zone==='bench'&&bFuel&&has(discard(o),'L')&&!lockLive(o)&&room>0&&!find(o,'K')&&!has(own(o).lostZone,'K'))return 520;
    if(['L','DCE'].includes(k)&&b&&t===b.p){
      if(!bFuel)return 0;
      if(k==='DCE'&&has(h,'L')&&effectiveEnergy(o,t)===0&&needed===1)return 100;
      return k==='L'?780:750;
    }
    if(['L','DCE'].includes(k)&&b&&t&&t!==b.p&&prize>1)return 0;
    if(k==='FLOAT'&&b&&t===active&&lateBReady(o,b)&&!arr(active?.tools).length&&toolLive(o)&&!freeRetreat(o,active))return 1100;
    if(k==='TM'&&b&&t===b.p&&b.zone==='active'&&prize===1&&effectiveEnergy(o,t)>=3&&toolLive(o)&&!arr(t.tools).length)return 900;
    if(k==='TM'&&t&&effectiveEnergy(o,t)<3)return 0;
    if(!itemOpen(o))return null;
    if(k==='QB'&&room>0&&wantsB&&available(o,'B')!==false&&genericItemCost(a,o))return 610;
    if(k==='VIP'&&room>0&&wantsB&&available(o,'B')!==false&&Number(o.globalTurn)<=2)return 610;
    if(k==='HB'&&room>0&&wantsB&&!has(discard(o),'B')&&available(o,'B')!==true)return 570;
    if(k==='RC'&&room>0&&wantsB&&has(discard(o),'B'))return 620;
    if(k==='ROPE'&&lateBReady(o,b)&&!freeRetreat(o,active))return 1650;
    if(k==='CC'&&lateGustTarget(o))return 1400;
    return null;
  }
  function scoreRoot(a,o){
    const fallback=lateScore(a,o);if(fallback!==null)return fallback;
    const k=kind(a.actorPrinting), m=meta(a), h=hand(o), active=own(o).active, g=goal(o), room=benchRoom(o);
    if(a.kind==='attack')return scoreAttack(a,o);
    if(a.kind==='use-ability'){
      const ab=m.abilityName, s=source(a,o);
      if(ab==='Dance of the Ancients')return s&&kind(s)==='K'&&m.sourceZone==='bench'&&g?.zone==='bench'&&g.index!==m.sourceIndex&&!has(g.p.energies,'L')&&has(discard(o),'L')&&(has(g.p.energies,'DCE')||has(h,'DCE'))&&!lockLive(o)?1500:0;
      if(ab==='Propagation'&&k==='E'&&needEgg(o)&&room>0&&!lockLive(o))return 560;
      if(ab==='Farewell Letter'&&s&&kind(s)==='U'&&m.sourceZone==='bench'&&energy(s)===0&&!arr(s.tools).length&&own(o).deckCount>0&&(s.damage===0||recoveryMode(o))&&(h.length<=5||room===0||recoveryMode(o)))return 350;
      if(ab==='Squawk and Seize'&&s&&kind(s)==='S'&&Number(o.globalTurn)<=2)return Math.max(0,resetValue(o,h,6));
      if(ab==='Star Alchemy'&&h.length<=5&&!own(o).publicTurnRestrictions?.vstarUsed&&!o.ownTurnResources?.vstarUsed)return 470;
      return 0;
    }
    if(a.kind==='retreat'){
      const t=target(a,o);
      // With printed Float Stone or zero retreat, move to a truly funded attacker.
      if(t&&kind(t)==='M'&&energy(t)>=3&&toolLive(o)&&opp(o).prizeCount===1&&
          (has(t.tools,'TM')||(!arr(t.tools).length&&has(h,'TM')))&&
          (Number(o.globalTurn)>1||debutEffectiveOnFirst(o,t))&&
          ((has(active?.tools,'FLOAT')&&toolLive(o))||(Array.isArray(active?.printed?.retreatCost)&&active.printed.retreatCost.length===0)))return 1800;
      return 0;
    }
    if(a.kind!=='play-card')return 0;
    if(BASIC.has(k)){
      if(room<=0)return 0;
      if(k==='M'&&!find(o,'M'))return 620;
      if(k==='K'&&!find(o,'K')&&!has(own(o).lostZone,'K')&&find(o,'M')&&find(o,'M').zone==='bench'&&has(discard(o),'L'))return 250;
      if(k==='C'&&!find(o,'C')&&h.length<=6&&drawRoom(o))return 530;
      if(k==='D'&&!find(o,'D')&&drawRoom(o))return Math.max(0,resetValue(o,h.filter((x,i)=>i!==m.handIndex),6));
      if(k==='S'&&!find(o,'S')&&Number(o.globalTurn)<=2&&drawRoom(o))return Math.max(0,resetValue(o,h.filter((x,i)=>i!==m.handIndex),6)-25);
      if(k==='E'&&ruins(o)&&countBoard(o,'E')<2&&room>=2)return 190;
      if(k==='U'&&room>=2&&h.length<=5&&(!ruins(o)||countBoard(o,'U')<1))return 220;
      if(k==='B'&&!find(o,'B')&&!find(o,'M')&&room>=2)return 160;
      return 0;
    }
    if(k==='L'||k==='DCE'){
      const t=target(a,o);
      if(!t||!['M','B'].includes(kind(t))||energy(t)>=3)return 0;
      // Keep the sole DCE for Meloetta while that route is still possible.
      // An active Bunnelby needs only one Colorless for Burrow/Rototiller:
      // on later turns use Lightning if a separate Lightning is already
      // visible for Meloetta, or Meloetta has already been lost.
      const melo=find(o,'M'),meloLost=has(discard(o),'M')||has(own(o).lostZone,'M');
      if(k==='DCE'&&kind(t)==='B'&&t===active&&energy(t)===0&&Number(o.globalTurn)>2&&recoveryMode(o))return 700;
      if(k==='DCE'&&!has(t.energies,'DCE')){
        if(kind(t)==='B'&&(melo||has(h,'M')||!meloLost))return 0;
        return 690;
      }
      if(k==='L'&&has(t.energies,'DCE'))return 710;
      if(k==='L'&&kind(t)==='B'&&t===active&&energy(t)===0&&Number(o.globalTurn)>1&&
        (meloLost||has(melo?.p?.energies,'L')||has(discard(o),'L')||n(h,'L')>=2))return 240;
      return 0;
    }
    if(k==='TM'){
      const t=target(a,o);
      // A TM expires at the end of this turn. Only the joint certificate
      // authorizes pre-donation use; otherwise require an immediate gate
      // and the powered Active, not a speculative next-turn attacker.
      return t&&t===active&&['M','B'].includes(kind(t))&&!arr(t.tools).length&&
        energy(t)>=3&&opp(o).prizeCount===1&&toolLive(o)&&
        (Number(o.globalTurn)>1||(kind(t)==='M'&&debutEffectiveOnFirst(o,t)))&&
        !(kind(t)==='M'&&safeguardLive(o))?640:0;
    }
    if(k==='FLOAT'){
      const t=target(a,o);
      return t===active&&kind(t)!=='M'&&g?.zone==='bench'&&!arr(t.tools).length&&toolLive(o)?440:0;
    }
    if(k==='FSS'){
      const t=target(a,o);
      return t&&kind(t)==='C'&&!arr(t.tools).length&&toolLive(o)&&!own(o).publicTurnRestrictions?.vstarUsed?400:0;
    }
    if(k==='R')return !ruins(o)&&!has(stadium(o),'R')?650:0;
    if(ITEM.has(k)&&!itemOpen(o))return 0;
    if(k==='DP'||k==='TK')return 0; // Damage Pump only via certified donation path; Ticket unsupported.
    if(k==='HB')return needsPrizeBasic(o)?555:0;
    if(k==='COL')return (lockLive(o)||safeguardLive(o))&&g&&targetSpec(opp(o).active)&&(
      (safeguardLive(o)&&g.zone==='active'&&energy(g.p)>=3&&opp(o).prizeCount===1)||
      (g.zone==='bench'&&has(discard(o),'L')&&find(o,'K'))||suppression(g.p,'Debut Performance')===true||
      (terminalReady(o)&&opp(o).prizeCount>1))?1850:0;
    if(k==='BC')return compressorUseful(o)?590:0;
    if(k==='QB'&&room>0&&genericItemCost(a,o)&&(
      (!find(o,'M')&&!has(h,'M')&&available(o,'M')!==false)||
      (!find(o,'K')&&!has(h,'K')&&available(o,'K')!==false)||
      (h.length<=3&&['C','D','S','E','U'].some(k=>available(o,k)!==false&&basicScore(o,k)>0))||
      (drawRoom(o)&&h.length<=(recoveryMode(o)?6:5)&&!find(o,'C')&&!has(h,'C')&&available(o,'C')!==false&&(!has(h,'DCE')||!has(h,'TM')))))return 570;
    if(k==='VIP'&&Number(o.globalTurn)<=2&&room>0&&(
      (!find(o,'M')&&!has(h,'M')&&available(o,'M')!==false)||
      (!find(o,'K')&&!has(h,'K')&&available(o,'K')!==false)))return 600;
    if(k==='BI')return h.length<=4?400+Math.min(120,Math.round((expectedDrawValue(o,5-h.length)??0)/5)):0;
    if(k==='MAIL'||k==='PAD')return h.length<=6||recoveryMode(o)?390:0;
    if(k==='NAV')return !ruins(o)&&!has(h,'R')?480:0;
    if(k==='RC')return room>0&&has(discard(o),'E')&&needEgg(o)||room>=2&&has(discard(o),'U')&&h.length<=4?310:0;
    if(k==='DM')return genericItemCost(a,o)&&discard(o).some(x=>trainerScore(o,kind(x))>=175)?300:0;
    if(k==='ROPE')return slots(opp(o)).length===1&&g?.zone==='bench'&&readyTarget(o)?.zone==='bench'&&(opp(o).prizeCount===1||Number(o.globalTurn)===1)?1750:0;
    if(k==='CC')return opp(o).prizeCount<own(o).prizeCount&&slots(opp(o)).length>1&&readyTarget(o)?.zone==='active'&&opp(o).prizeCount===1?1400:0;
    if(k==='RED')return opp(o).prizeCount<=3&&opp(o).handCount>3?120:0;
    if(k==='CAR')return own(o).deckCount>=5?Math.max(0,resetValue(o,h.filter((x,i)=>i!==m.handIndex),5)-30):0;
    if(k==='IONO')return ((h.length<=3&&!h.some(x=>['DCE','K','M','TM','DP','RC'].includes(kind(x))))||(recoveryMode(o)&&h.length>=5&&!has(h,'DCE')&&own(o).prizeCount>=3))&&own(o).deckCount>=6?380:0;
    return 0;
  }

  const coord=x=>x.zone+':'+x.index;
  const lockLive=o=>activeOpponentLock(o)&&!arr(opp(o).active?.abilitySuppressions).some(x=>x.suppressed===true&&['Bide Barricade','Neutralizing Gas','Initialization','Mischievous Lock','Midnight Fluttering'].includes(x.abilityName));
  // Exact candidate basic starters, plus the previously staged Iron Thorns case.
  // The attached card pool confirms none resists Psychic or has a damage/KO-prevention Ability.
  // Never extend by name alone: each key is the pinned native printing.
  const targetSpecs={
    'Shadow Rider Calyrex V CRE':[210,2,[]],
    'Wobbuffet PHF':[110,1,['Bide Barricade']],
    'Girafarig LOT':[90,1,[]],
    'Tapu Lele-GX GRI':[170,2,['Wonder Tag']],
    'Radiant Eternatus CRZ':[170,1,['Climactic Gate']],
    'Marshadow UNB':[80,1,['Resetting Hole']],
    "Lillie's Clefairy ex JTG":[190,2,['Fairy Zone']],
    'Trevenant & Dusknoir-GX SMP':[270,3,[]],
    'Latias ex SSP':[210,2,['Skyliner']],
    'Dialga-GX UPR':[180,2,[]],
    'Mimikyu GRI':[70,1,[]],
    'Mimikyu PAL':[70,1,['Safeguard']],
    'Iron Thorns ex TWM':[230,2,['Initialization']]
  };
  function targetSpec(p){
    const name=printing(p).replace(/\s+\d+$/,'');
    const spec=targetSpecs[name];
    if(!spec||p.hp!==spec[0]||arr(p.tools).length||
      arr(p.abilities).some(x=>!spec[2].includes(typeof x==='string'?x:x?.name))||
      arr(p.abilityDetails).some(x=>!spec[2].includes(x.name)))return null;
    return spec;
  }
  const safeguardLive=o=>/^Mimikyu PAL(?:\s|$)/.test(printing(opp(o).active))&&suppression(opp(o).active,'Safeguard')!==true;
  function debutEffectiveOnFirst(o,p,assumeOpponentUnlock=false){
    if(Number(o.globalTurn)!==1||slots(opp(o)).length!==1||!targetSpec(opp(o).active)||
       stadium(o).some(x=>kind(x)!=='R'))return false;
    const names=['Debut Performance','Live Debut'];
    if(p&&(!names.some(name=>arr(p.abilities).some(x=>(typeof x==='string'?x:x?.name)===name)||
        arr(p.abilityDetails).some(x=>x.name===name))||
        names.some(name=>suppression(p,name)===true)))return false;
    // The pinned native printing calls the printed Debut Performance
    // "Live Debut". Its suppression field is null on the observed rank26
    // trace. On turn 1, the exact supported sole opponent Basic and the
    // known own roster prove the absence of other ability locks.
    // Wobbuffet exempts Psychic Pokémon; other active locks fail closed.
    return assumeOpponentUnlock||!lockLive(o)||/^Wobbuffet PHF/.test(printing(opp(o).active));
  }
  function terminalReady(o){
    const a=find(o,'M'), t=opp(o).active, rem=publicRemaining(t);
    if(Number(o.globalTurn)!==1||!a||!t||slots(opp(o)).length!==1||!itemOpen(o)||!ruins(o)||!toolLive(o)||
      !has(a.p.tools,'TM')||energy(a.p)<3||arr(a.p.specialConditions).length||arr(t.tools).length||
      !debutEffectiveOnFirst(o,a.p)||safeguardLive(o)||!Number.isSafeInteger(rem)||rem<=0)return null;
    const spec=targetSpec(t);
    if(!spec||rem>280)return null;
    const damage=280;
    // The host does not yet project mandatory engine promotion after a self-KO.
    if(a.zone!=='active')return null;
    const input={attacker:'Meloetta ex BLK 44',attackerId:coord(a),attackReady:true,
      toolEffective:true,stableAttackConditions:true,energyUnits:energy(a.p),ownPrizes:own(o).prizeCount,
      firstTurnGoingFirst:true,debutEffective:true,opponentBench:[],
      opponentActive:{id:'opponent-active',hpRemaining:rem,damagePerPunch:damage,prizes:spec[1]}};
    const certificate=__terminal.certifyCrisisPunchTerminal(input);
    return certificate.terminal?{a,damage,input,certificate}:null;
  }
  function donationPlan(o,extraPump=0){
    const terminal=terminalReady(o);
    if(![0,1].includes(extraPump))return null;
    if(!terminal||!Number.isSafeInteger(opp(o).prizeCount)||opp(o).prizeCount<=1)return null;
    const map=new Map(), eggs=[],unown=[],fixed=[],handDonors=[],small=[];
    function add(k,id,zone,counters,detail){
      const x={id,zone,counters};map.set(id,detail);
      if(k==='E')eggs.push(x);else if(k==='U')unown.push(x);
      else if(k==='B')small.push(x);
      else if(zone==='A'||zone==='B')fixed.push(x);
      else if(zone==='H'&&['S','C','D','K'].includes(k))handDonors.push({...x,darkness:k==='C'});
    }
    for(const x of board(o)){
      const k=kind(x.p);
      if(!BASIC.has(k)||!Number.isSafeInteger(x.p.damage)||x.p.damage%10!==0)return null;
      // Don't assume Farewell Letter can discard an attached resource.
      if(['U','E','B'].includes(k)&&(arr(x.p.energies).length||arr(x.p.tools).length))return null;
      add(k,coord(x),x.zone==='active'?'A':'B',x.p.damage/10,{...x,k});
    }
    hand(o).forEach((x,i)=>{const k=kind(x);if(['E','U','B','S','C','D','K'].includes(k))add(k,'hand:'+i,'H',0,{zone:'hand',index:i,k});});
    discard(o).forEach((x,i)=>{const k=kind(x);if(['E','U','B'].includes(k))add(k,'discard:'+i,'D',0,{zone:'discard',index:i,k});});
    while(eggs.length<2)eggs.push({id:'unavailable-egg-'+eggs.length,zone:'X',counters:0});
    const aid=coord(terminal.a);
    const plan=__donation.planDonationResources({finishReady:true,itemsPlayable:true,riskyRuinsActive:true,opponentBenchCount:0,
      propagationAvailable:!lockLive(o),farewellAvailable:!lockLive(o)||/^Wobbuffet PHF/.test(printing(opp(o).active)),
      opponentPrizes:opp(o).prizeCount,pumps:n(hand(o),'DP')+extraPump,carriers:n(hand(o),'RC'),drawCapacity:own(o).deckCount,
      eggs,unown,fixed,handDonors,small,allowUnownKO:true,maxStates:30000,terminalAttack:terminal.input,
      ...(terminal.a.zone==='bench'?{promoteAttackerId:aid}:{})});
    return plan.status==='solved'?{plan,map}:null;
  }
  // A fully funded terminal line has no use for spare non-donation Trainers.
  // Reserve two distinct physical cards without counting the ACE SPEC itself,
  // a pump, a carrier, lock removal, Energy, or any potential Pokemon donor.
  function dowsingFodder(o){
    if(!has(hand(o),'DM'))return null;
    const safe=hand(o).filter(x=>{const k=kind(x);return (ITEM.has(k)&&!['DM','DP','RC','COL','TM','FLOAT','ROPE'].includes(k))||['R','FSS','CAR','IONO'].includes(k);});
    return safe.length>=2?safe.slice(0,2).map(printing):null;
  }
  function donationAction(o,rows,joint){
    if(!joint||joint.power.actions.length)return null;const line={plan:joint.donation,map:donationMap(o)};if(!line.plan.actions.length)return null;
    const pumpDowsing=joint.physical.tape.some(x=>x.kind==='dowsing'&&x.trainer==='pump'&&x.at>=joint.physical.powerActions&&x.implicit===true);
    if(pumpDowsing&&has(hand(o),'DM')&&has(discard(o),'DP')){const cost=dowsingFodder(o),a=rows.find(x=>x.kind==='play-card'&&kind(x.actorPrinting)==='DM');return cost&&a?{action:a,intent:{type:'dowsing-pump',cost,phase:'pay'}}:null;}
    const step=line.plan.actions[0],loc=line.map.get(step.id),play=k=>rows.find(x=>x.kind==='play-card'&&kind(x.actorPrinting)===k);let a=null,intent=null;
    if(step.kind==='bench'){a=rows.find(x=>x.kind==='play-card'&&kind(x.actorPrinting)===loc?.k&&meta(x).handIndex===loc.index);if(['D','C'].includes(loc?.k))intent={type:'donor-entry',role:loc.k};}
    if(step.kind==='propagate'||step.kind==='farewell-letter'){const name=step.kind==='propagate'?'Propagation':'Farewell Letter';a=rows.find(x=>x.kind==='use-ability'&&meta(x).abilityName===name&&meta(x).sourceZone===loc?.zone&&meta(x).sourceIndex===loc.index);}
    if(step.kind==='rescue-carrier'){a=play('RC');intent={type:'carrier',roles:step.ids.map(id=>line.map.get(id)?.k)};}
    if(step.kind==='damage-pump'){a=play('DP');const from=line.map.get(step.from),dest=step.moves.flatMap(x=>Array(x.counters).fill(line.map.get(x.id)));if(!from||dest.some(x=>!x))return null;intent={type:'pump',from:coord(from),dest:dest.map(coord).sort(),damage:board(o).map(x=>[coord(x),printing(x.p),x.p.damage]),prizes:opp(o).prizeCount};}
    return a?{action:a,intent}:null;
  }
  function pumpChoice(p,o,intent){
    if(intent?.type!=='pump'||opp(o).prizeCount!==intent.prizes||
       JSON.stringify(board(o).map(x=>[coord(x),printing(x.p),x.p.damage]))!==JSON.stringify(intent.damage))return abstain('UNSUPPORTED_PROMPT_TYPE');
    const match=arr(p.choices).find(x=>{
      const m=meta(x),from=m.sourceZone+':'+m.sourceIndex,dest=[m.targetZone+':'+m.targetIndex];
      if(m.amount===2)dest.push(m.secondTargetZone+':'+m.secondTargetIndex);
      return from===intent.from&&JSON.stringify(dest.sort())===JSON.stringify(intent.dest);
    });
    return match?chooseChoice(match.token):abstain('NO_LEGAL_CARD_SET');
  }
  function kokoChoice(p,o,intent){
    const a=goal(o), k=find(o,'K');
    if(!a||a.zone!=='bench'||!k||k.zone!=='bench'||(!late(o)&&has(a.p.energies,'L')))return abstain('NO_LEGAL_CARD_SET');
    const rows=arr(p.choices).map(x=>{
      const m=meta(x),indices=[m.benchIndex,m.secondTargetIndex];
      const actual=indices.filter(Number.isSafeInteger).sort((a,b)=>a-b);
      const matches=intent?.type!=='koko'||JSON.stringify(actual)===JSON.stringify(intent.indices);
      return {x,s:matches&&m.sourceZone==='discard'&&m.ownerSeat==='actor'&&indices.includes(a.index)?100+(indices.includes(k.index)?10:0):0};
    }).filter(x=>x.s>0).sort((a,b)=>b.s-a.s);
    return rows.length?chooseChoice(rows[0].x.token):abstain('NO_LEGAL_CARD_SET');
  }

  function powerInputFor(o,allowDowsing=false){
    if(Number(o.globalTurn)!==1||slots(opp(o)).length!==1||!itemOpen(o))return null;
    const t=opp(o).active;if(!targetSpec(t))return null;
    const h=hand(o),tr=o.ownTurnResources??{},map=new Map(),bs=[],hs=[],toolCode={TM:'tm',FLOAT:'float',FSS:'fss'};
    for(const x of board(o)){const k=kind(x.p),id=coord(x),tools=arr(x.p.tools),en=arr(x.p.energies).map(kind);
      if(!BASIC.has(k)||tools.length>1||(tools.length&&!toolCode[kind(tools[0])])||en.some(e=>!['L','DCE'].includes(e))||!Number.isSafeInteger(x.p.damage)||x.p.damage%10!==0)return null;
      map.set(id,{...x,k,p:x.p});bs.push({id,kind:k,active:x.zone==='active',energy:en,tool:tools.length?toolCode[kind(tools[0])]:'',counters:x.p.damage/10});}
    h.forEach((x,i)=>{const k=kind(x);if(BASIC.has(k)){const id='hand:'+i;hs.push({id,kind:k});map.set(id,{zone:'hand',index:i,k,p:x});}});
    const target=bs.find(x=>x.kind==='M')??hs.find(x=>x.kind==='M');if(!target||!Number.isSafeInteger(tr.energyPlayedTurn)||!Number.isSafeInteger(tr.retreatedTurn))return null;
    const requiresUnlockedAtFinish=safeguardLive(o)||(lockLive(o)&&!/^Wobbuffet PHF/.test(printing(t)));
    const observed=find(o,'M'),debut=debutEffectiveOnFirst(o,observed?.p,requiresUnlockedAtFinish);
    const fodder=allowDowsing?dowsingFodder(o):null,dowsingAvailable=!!fodder;
    const ct=list=>({rope:n(list,'ROPE'),float:n(list,'FLOAT'),tm:n(list,'TM'),col:n(list,'COL')});
    const input={firstTurnGoingFirst:true,debutEffective:debut,ropeSafe:true,wobLocked:lockLive(o)||safeguardLive(o),requiresUnlockedAtFinish,itemsPlayable:itemOpen(o),
      toolsPlayable:toolLive(o)&&!tr.toolPlayLocked,ruins:ruins(o),manualAvailable:tr.energyPlayedTurn!==o.globalTurn&&!tr.energyPlayLocked&&!tr.specialEnergyPlayLocked,
      retreatAvailable:tr.retreatedTurn!==o.globalTurn&&!own(o).active?.publicRestrictions?.cannotRetreat&&!own(o).active?.publicRestrictions?.cannotRetreatWhileActive,
      dowsingAvailable,fodder:fodder?.length??0,board:bs,handBasics:hs,attackerId:target.id,lightningHand:n(h,'L'),
      lightningDiscard:n(discard(o),'L'),dceHand:n(h,'DCE'),trainersHand:ct(h),trainersDiscard:ct(discard(o)),maxStates:15000};
    return {input,map};
  }
  function powerPlan(o,allowDowsing=false){const built=powerInputFor(o,allowDowsing);if(!built)return null;const result=__power.planPowerMobility(built.input);return result.status==='solved'?{result,map:built.map,input:built.input}:null;}
  function jointPlan(o){
    const built=powerInputFor(o,true);if(!built)return null;const input=built.input,map=built.map,h=hand(o),d=discard(o),fodder=dowsingFodder(o);
    const trainerCounts=list=>({tm:n(list,'TM'),float:n(list,'FLOAT'),col:n(list,'COL'),rope:n(list,'ROPE'),pump:n(list,'DP'),carrier:n(list,'RC')});
    const equippedTools={};for(const x of board(o)){const tool=arr(x.p.tools)[0];if(tool){const k=kind(tool),code={TM:'tm',FLOAT:'float',FSS:'fss'}[k];if(!code)return null;equippedTools[coord(x)]=code;}}
    const kokoId=input.board.find(x=>x.kind==='K')?.id??input.handBasics.find(x=>x.kind==='K')?.id??null;
    const certifiedDonors=d.flatMap((c,i)=>{const k=kind(c);return ['E','U','B'].includes(k)?[{id:'discard:'+i,kind:k,zone:'D'}]:[];});
    const physical={hand:trainerCounts(h),discard:trainerCounts(d),equippedTools,kokoId,dowsingAvailable:input.dowsingAvailable,fodder:fodder?.length??0,certifiedDonors};
    const makeDonationInput=(final,sacrificial=false)=>{
      const attacker=final.board.find(x=>x.kind==='M'&&x.active!==sacrificial),target=opp(o).active,rem=publicRemaining(target),spec=targetSpec(target);
      if(sacrificial&&!final.board.some(x=>x.active&&x.kind==='E'&&x.energy.length===0&&!x.tool))return null;
      const observed=attacker?map.get(attacker.id)?.p:null,energyUnits=attacker?.energy?.reduce((sum,e)=>sum+(e==='DCE'?2:1),0)??0;
      if(!attacker||attacker.tool!=='tm'||energyUnits<3||!input.debutEffective||(input.requiresUnlockedAtFinish&&final.locked)||(observed&&arr(observed.specialConditions).length)||!target||!spec||
         !Number.isSafeInteger(rem)||rem<=0||rem>280||arr(target.tools).length||slots(opp(o)).length!==1||!itemOpen(o)||!ruins(o)||!toolLive(o))return null;
      const terminalAttack={attacker:'Meloetta ex BLK 44',attackerId:attacker.id,attackReady:true,toolEffective:true,stableAttackConditions:true,
        energyUnits,ownPrizes:own(o).prizeCount,firstTurnGoingFirst:true,debutEffective:true,opponentBench:[],
        opponentActive:{id:'opponent-active',hpRemaining:rem,damagePerPunch:280,prizes:spec[1]}};
      const eggs=[],unown=[],fixed=[],handDonors=[],small=[];
      const add=(k,id,zone,counters)=>{const x={id,zone,counters};if(k==='E')eggs.push(x);else if(k==='U')unown.push(x);else if(k==='B')small.push(x);else if(zone==='A'||zone==='B')fixed.push(x);else if(zone==='H'&&['S','C','D','K'].includes(k))handDonors.push({...x,darkness:k==='C'});};
      for(const x of final.board){if(['E','U','B'].includes(x.kind)&&(x.energy.length||x.tool))return null;add(x.kind,x.id,x.active?'A':'B',x.counters);}
      for(const x of final.handBasics)add(x.kind,x.id,'H',0);
      d.forEach((c,i)=>{const k=kind(c);if(['E','U','B'].includes(k))add(k,'discard:'+i,'D',0);});
      while(eggs.length<2){const id='unavailable-egg-'+eggs.length;eggs.push({id,zone:'X',counters:0});if(!certifiedDonors.some(c=>c.id===id))certifiedDonors.push({id,kind:'E',zone:'X'});}
      return {finishReady:true,itemsPlayable:itemOpen(o),riskyRuinsActive:ruins(o),opponentBenchCount:0,propagationAvailable:!final.locked,
        farewellAvailable:!final.locked||/^Wobbuffet PHF/.test(printing(target)),opponentPrizes:opp(o).prizeCount,pumps:0,carriers:n(h,'RC'),
        drawCapacity:own(o).deckCount,eggs,unown,fixed,handDonors,small,allowUnownKO:true,maxStates:30000,terminalAttack,
        ...(sacrificial?{promoteAttackerId:attacker.id}:{})};
    };
    // Keep the established active-attacker route first. If it is unavailable,
    // allow the native-witnessed starting Egg to donate itself and promote Meloetta.
    let result=__joint.planJointKnownTurn({powerInput:input,makeDonationInput:final=>makeDonationInput(final),physical});
    const egg=input.board.find(x=>x.active&&x.kind==='E'&&!x.energy.length&&!x.tool);
    if(result.status!=='feasible-joint-resource-trace'&&egg&&opp(o).prizeCount>1){
      result=__joint.planJointKnownTurn({powerInput:{...input,finishMode:'sacrificial-bench'},
        makeDonationInput:final=>makeDonationInput(final,true),physical});
    }
    if(result.status!=='feasible-joint-resource-trace')return null;return {...result,powerMap:map};
  }
  function donationMap(o){const map=new Map();for(const x of board(o))map.set(coord(x),{...x,k:kind(x.p)});
    hand(o).forEach((x,i)=>{const k=kind(x);if(['E','U','B','S','C','D','K'].includes(k))map.set('hand:'+i,{zone:'hand',index:i,k,p:x});});
    discard(o).forEach((x,i)=>{const k=kind(x);if(['E','U','B'].includes(k))map.set('discard:'+i,{zone:'discard',index:i,k,p:x});});return map;}
  function powerAction(o,rows,joint){
    const line=joint&&joint.power.actions.length?{result:joint.power,map:joint.powerMap}:powerPlan(o,false);
    if(!line||!line.result.actions.length)return null;
    const step=line.result.actions[0],loc=line.map.get(step.id),to=line.map.get(step.to);
    // Without a completed donation certificate, progress only durable
    // resources. Keep TM, Rope and Cologne for a certified terminal line
    // (or a separately justified generic action). No speculative retreat.
    if(!joint&&!['bench','attach-energy','attach-float','dance'].includes(step.kind))return null;
    const play=(k,t)=>rows.find(a=>a.kind==='play-card'&&kind(a.actorPrinting)===k&&(!t||(meta(a).targetSeat==='actor'&&meta(a).targetZone===t.zone&&meta(a).targetIndex===t.index)));
    let a=null,intent=null;
    if(step.kind==='bench'){
      a=rows.find(a=>a.kind==='play-card'&&kind(a.actorPrinting)===loc?.k&&meta(a).handIndex===loc.index);
      if(['D','C'].includes(loc?.k))intent={type:'donor-entry',role:loc.k};
    }
    if(step.kind==='attach-tm'||step.kind==='attach-float')a=play(step.kind==='attach-tm'?'TM':'FLOAT',loc);
    if(step.kind==='attach-energy')a=play(step.energy,loc);
    if(step.kind==='cologne')a=play('COL');
    if(step.kind==='dowsing'){const cost=dowsingFodder(o),trainer=String(step.trainer??'').toUpperCase();a=cost&&has(discard(o),trainer)?play('DM'):null;if(a)intent={type:'dowsing-power',trainer,cost,phase:'pay'};}
    if(step.kind==='dance'){
      const k=find(o,'K');a=rows.find(a=>a.kind==='use-ability'&&meta(a).abilityName==='Dance of the Ancients'&&meta(a).sourceZone==='bench'&&meta(a).sourceIndex===k?.index);
      const indices=step.targets.map(id=>line.map.get(id)).map(x=>x?.index);
      if(indices.some(x=>!Number.isSafeInteger(x)))return null;
      intent={type:'koko',indices:step.lightning===1?[indices[0]]:indices.slice().sort((a,b)=>a-b)};
    }
    if(step.kind==='escape-rope'){
      a=play('ROPE');if(to?.zone!=='bench')return null;intent={type:'rope',index:to.index};
    }
    if(step.kind==='retreat'){
      if(to?.zone!=='bench')return null;
      a=rows.find(a=>a.kind==='retreat'&&meta(a).targetSeat==='actor'&&meta(a).targetZone==='bench'&&meta(a).targetIndex===to.index);
      if(step.discard.length){intent={type:'retreat',energy:step.discard};}
    }
    return a?{action:a,intent}:null;
  }
  function root(req,context={}){
    const o=req.observation;
    const rows=arr(req.actionFrontier?.items).filter(a=>EXEC.has(a.kind)&&!(a.kind==='use-ability'&&meta(a).abilityName==='Squawk and Seize'&&(context.squawkUsed||context.squawkAttemptedTurn===Number(o.globalTurn))));
    context.intent=null;
    const direct=rows.find(a=>{const s=scoreAttack(a,o);if(a.kind==='attack')auditScore(a.token,s);return a.kind==='attack'&&s>=3000;});
    if(direct){auditRule('RANK26_CRISIS_PUNCH');return chooseAction(direct.token);}
    const joint=jointPlan(o);
    if(joint&&joint.power.actions.length){auditRule('RANK26_JOINT_POWER');const power=powerAction(o,rows,joint);if(power){context.intent=power.intent;return chooseAction(power.action.token);}return abstain('NO_SUPPORTED_ROOT_ACTION');}
    if(joint&&joint.donation.actions.length){auditRule('RANK26_JOINT_DONATION');const donation=donationAction(o,rows,joint);if(donation){context.intent=donation.intent;return chooseAction(donation.action.token);}return abstain('NO_SUPPORTED_ROOT_ACTION');}
    const power=powerAction(o,rows,null);if(power){auditRule('RANK26_KNOWN_POWER');context.intent=power.intent;return chooseAction(power.action.token);}
    auditRule('RANK26_ROOT_SCORE','SCORE_DESC_NATIVE_ORDER');
    const ranked=rows.map((a,i)=>{const s=scoreRoot(a,o);auditScore(a.token,s);return {a,i,s};}).filter(x=>x.s>0).sort((a,b)=>b.s-a.s||a.i-b.i);
    if(ranked.length){
      const a=ranked[0].a;
      // The pinned Squawk reducer executes immediately (no card-owned confirmation).
      // A selected root is committed once in this per-game worker; failed dispatch
      // is a game abort, not an opportunity to attempt the same Ability again.
      if(a.kind==='use-ability'&&meta(a).abilityName==='Squawk and Seize')context.squawkUsed=true;
      if(a.kind==='play-card'&&['QB','DM'].includes(kind(a.actorPrinting))){const cost=genericItemCost(a,o);if(cost)context.intent={type:'generic-item-cost',source:kind(a.actorPrinting),cost};}
      if(a.kind==='play-card'&&kind(a.actorPrinting)==='ROPE'){
        const pivot=kokoPivot(o);
        if(pivot&&!freeRetreat(o,own(o).active))context.intent={type:'rope',index:pivot.index};
        else if(lateBReady(o,lateB(o)))context.intent={type:'rope',index:lateB(o).index};
      }
      if(a.kind==='play-card'&&kind(a.actorPrinting)==='CC'&&lateGustTarget(o))context.intent={type:'mill-gust',index:lateGustTarget(o).index};
      return chooseAction(a.token);
    }
    // Only a failed certified joint action is an abstention (above). Legal availability of
    // a resource is not a reason to burn it without an advancing line.
    auditRule('RANK26_NO_POSITIVE_LEGAL_ACTION_PASS');
    const pass=rows.find(a=>a.kind==='pass');
    return pass?chooseAction(pass.token):abstain('NO_SUPPORTED_ROOT_ACTION');
  }
  // Barrage is a second attack, not a second turn. Only public geometry and
  // the exact visible native attack choices can be used after the first attack.
  function barrageAttackScore(c,o){
    const active=own(o).active, m=meta(c);
    if(printing(active)!=='Bunnelby PRC'||c.kind!=='attack'||m.ownerSeat!=='actor'||m.isOwnerVisible!==true)return 0;
    const name=m.sourceAttack, remaining=opp(o).deckCount;
    if(c.printing==='Technical Machine: Crisis Punch PAF'&&name==='Crisis Punch'&&opp(o).prizeCount===1&&effectiveEnergy(o,active)>=3&&has(active.tools,'TM')&&toolLive(o))return 3000;
    if(c.printing!=='Bunnelby PRC'||effectiveEnergy(o,active)<1)return 0;
    if(name==='Burrow')return remaining===1?1000:remaining===0?1:40;
    if(name==='Rototiller'&&discard(o).length){
      if(own(o).deckCount<=2||remaining===0)return 800;
      if(discard(o).some(x=>rototillerValue(o,kind(x))>=200)&&remaining>3)return 55;
      return 5;
    }
    return 0;
  }
  function prompt(req,context={}){
    const p=req.prompt,o=req.observation,m=meta(p),sk=kind(p.source?.sourcePrinting),effect=p.source?.effectName??'';
    if(p.source?.sourceKind==='engine'){
      if(p.promptType==='ChoosePokemonPrompt'&&m.selectionType==='pokemon'&&own(o).active===null){
        auditRule('RANK26_PROMOTE','SCORE_DESC_NATIVE_ORDER');
        return pick(p,c=>{
          const cm=meta(c);
          if(c.kind!=='pokemon'||cm.ownerSeat!=='actor'||cm.targetZone!=='bench'||cm.isOwnerVisible!==true)return 0;
          const i=Number.isSafeInteger(cm.benchIndex)?cm.benchIndex:cm.targetIndex;
          const t=slot(own(o),'bench',i);
          if(!t||printing(t)!==c.printing)return 0;
          const k=kind(t),units=energy(t);
          if(!BASIC.has(k))return 0;
          if(['M','B'].includes(k)&&has(t.tools,'TM')&&units>=3&&opp(o).prizeCount===1&&toolLive(o))return 2000;
          if(late(o)&&k==='B'&&effectiveEnergy(o,t)>0&&(opp(o).prizeCount===1?effectiveEnergy(o,t)>=3:millPressure(o)))return 1700;
          if(k==='M'&&units>=2&&(!late(o)||opp(o).prizeCount===1))return 1500;
          return 100+units*40+Math.max(0,publicRemaining(t)??0)+(k==='M'?200:k==='B'?50:0);
        },{want:1});
      }
      if(p.promptType==='ChoosePrizePrompt'&&m.selectionType==='prize-slots'&&m.ownerSeat==='actor'){
        auditRule('RANK26_BLIND_PRIZES');
        const cs=arr(p.choices).filter(c=>c.kind==='prize'&&meta(c).ownerSeat==='actor');
        const required=m.requiredCount??m.minimumCount;
        return Number.isSafeInteger(required)&&required>0&&cs.length>=required?chooseChoices(cs.slice(0,required).map(c=>c.token)):abstain('NO_LEGAL_PRIZE_SELECTION');
      }
      auditRule('RANK26_ENGINE_SETUP');
      return setup(p,o);
    }
    auditRule('RANK26_CARD_EFFECT');
    if(p.source?.sourceKind!=='card-effect')return abstain('UNTRUSTED_PROMPT_SOURCE');
    if(sk==='B'&&effect==='Barrage'&&p.source.sourcePrinting==='Bunnelby PRC'){
      auditRule('RANK26_BARRAGE_SECOND_ATTACK','SCORE_DESC_NATIVE_ORDER');
      if(p.promptType==='ConfirmPrompt'&&p.description==='WANT_TO_USE_ABILITY'){
        const active=own(o).active, yes=arr(p.choices).find(c=>c.kind==='confirm'&&c.label==='Yes'),no=arr(p.choices).find(c=>c.kind==='confirm'&&c.label==='No');
        if(!yes||!no)return abstain('AMBIGUOUS_SIMPLE_PROMPT');
        // A paid first attack has not supplied a new attachment or a turn.
        // If that same physical attacker is no longer in position, decline.
        return chooseChoice(printing(active)==='Bunnelby PRC'&&effectiveEnergy(o,active)>=1&&slots(opp(o)).length>0?yes.token:no.token);
      }
      if(p.promptType==='ChooseAttackPrompt'&&p.description==='CHOOSE_ATTACK_TO_COPY'){
        const rows=arr(p.choices).map((c,i)=>{const s=barrageAttackScore(c,o);auditScore(c.token,s);return {c,s,i};})
          .filter(x=>x.s>0).sort((a,b)=>b.s-a.s||a.i-b.i);
        return rows.length?chooseChoice(rows[0].c.token):abstain('NO_LEGAL_BARRAGE_ATTACK');
      }
      return abstain('UNSUPPORTED_BARRAGE_PROMPT');
    }

    if(p.promptType==='MoveDamagePrompt'&&sk==='DP')return pumpChoice(p,o,context.intent);
    if(p.promptType==='AttachEnergyPrompt'&&sk==='K'&&effect==='Dance of the Ancients')return kokoChoice(p,o,context.intent);
    if(p.promptType==='ChooseCardsPrompt'){
      const z=m.sourceZone;
      if(m.ownerSeat!=='actor'||m.isOwnerVisible!==true)return abstain('UNTRUSTED_CARD_SELECTION');
      if(sk==='DM'&&['dowsing-pump','dowsing-power'].includes(context.intent?.type)){
        const intent=context.intent;
        if(z==='hand'&&intent.phase==='pay'){
          const wanted=intent.cost.slice(),selected=[];
          for(const c of arr(p.choices)){const i=wanted.indexOf(printing(c));if(i>=0&&visible(c,'hand')){wanted.splice(i,1);selected.push(c.token);}}
          if(wanted.length||selected.length!==2||m.minimumCount!==2||m.maximumCount!==2)return abstain('NO_LEGAL_CARD_SET');
          intent.phase='recover';return chooseChoices(selected);
        }
        if(z==='discard'&&intent.phase==='recover'){
          const targetKind=intent.type==='dowsing-pump'?'DP':intent.trainer;
          const choice=arr(p.choices).find(c=>visible(c,'discard')&&kind(c)===targetKind);
          return choice&&m.minimumCount===1&&m.maximumCount===1?chooseChoices([choice.token]):abstain('NO_LEGAL_CARD_SET');
        }
        return abstain('UNSUPPORTED_PROMPT_TYPE');
      }
      if((sk==='QB'||sk==='DM')&&z==='hand'&&context.intent?.type==='generic-item-cost'&&context.intent.source===sk){
        const wanted=context.intent.cost.slice();
        const selected=arr(p.choices).filter(c=>{const i=wanted.indexOf(c.printing);if(i<0||!visible(c,'hand'))return false;wanted.splice(i,1);return true;});
        return wanted.length===0&&selected.length>=m.minimumCount&&selected.length<=m.maximumCount?chooseChoices(selected.map(c=>c.token)):abstain('NO_LEGAL_CARD_SET');
      }
      if((sk==='QB'||sk==='DM')&&z==='hand')return pick(p,c=>visible(c,'hand')?discardValue(o,kind(c)):0,{want:sk==='QB'?1:2});
      if(sk==='B'&&effect==='Rototiller'&&z==='discard')return pick(p,c=>visible(c,'discard')?Math.max(1,rototillerValue(o,kind(c))):0,{want:1});
      if(sk==='HB'&&z==='prizes')return pick(p,c=>visible(c,'prizes')?basicScore(o,kind(c)):0,{want:1,allowEmpty:true});
      if(sk==='QB'&&z==='deck')return pick(p,c=>visible(c,'deck')?basicScore(o,kind(c)):0,{want:1,allowEmpty:true});
      if(sk==='VIP'&&z==='deck')return pick(p,c=>visible(c,'deck')?basicScore(o,kind(c),true):0,{want:Math.min(2,benchRoom(o)),allowEmpty:true});
      if(sk==='BC'&&z==='deck'){
        // Select physical rows, not duplicate identities by name. One Lightning is sufficient.
        let light=needLightning(o)&&!has(own(o).lostZone,'K')?1:0,eggs=!lockLive(o)?Math.max(0,2-n(hand(o),'E')-n(discard(o),'E')-countBoard(o,'E')):0;
        const useful=pick(p,c=>{if(!visible(c,'deck'))return 0;const k=kind(c);if(k==='L'&&light>0){light--;return 300;}if(k==='E'&&eggs>0){eggs--;return 200;}return 0;},{want:3,allowEmpty:true});
        if(useful.kind!=='abstain')return useful;
        // Exact paper correction requires >=1. K0 can be unlucky with both
        // missing resources Prized. Thin just one genuinely redundant card,
        // never force three or consume a protected singleton on this miss.
        const late=Number(o.globalTurn)>2;
        return pick(p,c=>{
          if(!visible(c,'deck'))return 0;
          const k=kind(c),copies=arr(p.choices).filter(x=>visible(x,'deck')&&kind(x)===k).length;
          if(k==='VIP'&&late)return 100;
          if(k==='BC'&&late&&!has(hand(o),'L')&&has(own(o).lostZone,'K'))return 85;
          if(k==='R'&&copies>=2&&(ruins(o)||has(hand(o),'R')))return 65;
          if(k==='QB'&&copies>=3&&find(o,'M')&&has(own(o).lostZone,'K'))return 55;
          return 0;
        },{want:1,allowEmpty:true});
      }
      if(sk==='RC'&&z==='discard'&&context.intent?.type==='carrier'){
        const wanted=context.intent.roles.slice();
        const selected=arr(p.choices).filter(c=>{const i=wanted.indexOf(kind(c));if(i<0||!visible(c,'discard'))return false;wanted.splice(i,1);return true;});
        return wanted.length===0&&selected.length>=m.minimumCount&&selected.length<=m.maximumCount?chooseChoices(selected.map(c=>c.token)):abstain('NO_LEGAL_CARD_SET');
      }
      if(sk==='RC'&&z==='discard')return pick(p,c=>visible(c,'discard')?(kind(c)==='E'&&needEgg(o)?300:kind(c)==='U'&&benchRoom(o)>=1?180:kind(c)==='B'&&!find(o,'B')?(late(o)?350:80):0):0,{want:2,allowEmpty:true});
      if(sk==='DM'&&z==='discard')return pick(p,c=>visible(c,'discard')?trainerScore(o,kind(c)):0,{want:1});
      if(sk==='MAIL'||sk==='PAD'||sk==='NAV'||effect==='Star Alchemy'){
        if(z!=='deck')return abstain('UNTRUSTED_CARD_SELECTION');
        return pick(p,c=>{
          if(!visible(c,'deck'))return 0;
          const k=kind(c);
          if(sk==='NAV')return k==='R'&&!ruins(o)?300:0;
          if(sk==='PAD'&&!ITEM.has(k))return 0;
          if(effect==='Star Alchemy'&&late(o)&&recoveryMode(o)&&lateEnergyNeed(o)>0&&['L','DCE'].includes(k)&&!has(hand(o),'L')&&!has(hand(o),'DCE'))return 500+(k==='DCE'&&lateEnergyNeed(o)>1?50:0);
          if(effect==='Star Alchemy'&&k==='DCE'&&!has(hand(o),'DCE')&&!board(o).some(x=>has(x.p.energies,'DCE')))return 400;
          return Math.max(trainerScore(o,k),effect==='Star Alchemy'?basicScore(o,k):0);
        },{want:sk==='NAV'?Math.min(2,m.maximumCount):1,allowEmpty:true});
      }
      if(effect==='Rototiller'&&z==='discard')return pick(p,c=>visible(c,'discard')?(['DCE','L','DP','TM','RC','R'].includes(kind(c))?200:0):0,{want:1});
      return abstain('UNSUPPORTED_CARD_COMBINATION_SOURCE');
    }
    if(p.promptType==='ChooseEnergyPrompt'&&context.intent?.type==='retreat'){
      const wanted=context.intent.energy.slice();
      const selected=arr(p.choices).filter(c=>{const i=wanted.indexOf(kind(c));if(i<0||meta(c).ownerSeat!=='actor'||meta(c).isOwnerVisible!==true)return false;wanted.splice(i,1);return true;});
      return !wanted.length&&selected.length>=m.minimumCount&&selected.length<=m.maximumCount?chooseChoices(selected.map(c=>c.token)):abstain('NO_LEGAL_CARD_SET');
    }
    if(p.promptType==='ChoosePokemonPrompt'){
      if(sk!=='ROPE'&&sk!=='CC')return abstain('UNSUPPORTED_POKEMON_PROMPT');
      const oppChoice=arr(p.choices).some(c=>meta(c).ownerSeat==='opponent');
      return pick(p,c=>{
        const cm=meta(c); if(cm.isOwnerVisible!==true||cm.targetZone!=='bench')return 0;
        const i=Number.isSafeInteger(cm.benchIndex)?cm.benchIndex:Number((/bench (\d+)/i.exec(c.label??'')??[])[1])-1;
        const t=slot(oppChoice?opp(o):own(o),'bench',i);
        if(!t||printing(t)!==c.printing||cm.ownerSeat!==(oppChoice?'opponent':'actor'))return 0;
        if(!oppChoice&&sk==='ROPE'&&context.intent?.type==='rope')return i===context.intent.index?500:0;
        if(oppChoice&&sk==='CC'&&context.intent?.type==='mill-gust')return i===context.intent.index?500:0;
        if(!oppChoice)return kind(t)==='M'&&has(t.tools,'TM')&&energy(t)>=3?300:0;
        return publicRemaining(t)!==null&&publicRemaining(t)<=280?400-publicRemaining(t):0;
      },{want:1});
    }
    if(p.promptType==='ConfirmPrompt'){
      const yes=arr(p.choices).find(c=>c.kind==='confirm'&&c.label==='Yes');
      const no=arr(p.choices).find(c=>c.kind==='confirm'&&c.label==='No');
      if(!yes||!no)return abstain('AMBIGUOUS_SIMPLE_PROMPT');
      if(sk==='C'&&p.description==='WANT_TO_USE_ABILITY'&&['Dark Asset','Crobat V'].includes(effect))return chooseChoice(hand(o).length<6?yes.token:no.token);
      if(sk==='D'&&p.description==='WANT_TO_USE_ABILITY'&&['Dedechange','Dedenne-GX','Dedenne GX'].includes(effect))return chooseChoice(context.intent?.type!=='donor-entry'&&resetValue(o,hand(o),6)>0?yes.token:no.token);
      if(effect==='Squawk and Seize'&&sk==='S'){
        const accept=!context.squawkUsed&&resetValue(o,hand(o),6)>0;
        context.squawkAttemptedTurn=Number(o.globalTurn);
        if(accept)context.squawkUsed=true;
        return chooseChoice(accept?yes.token:no.token);
      }
      return abstain('UNSUPPORTED_CONFIRMATION_SOURCE');
    }
    if(p.promptType==='ChoosePrizePrompt'&&m.ownerSeat==='actor'&&sk!=='HB'&&sk!=='TK'){
      const cs=arr(p.choices).filter(c=>c.kind==='prize'&&meta(c).ownerSeat==='actor');
      const required=m.requiredCount??m.minimumCount;
      return Number.isSafeInteger(required)&&required>0&&cs.length>=required?chooseChoices(cs.slice(0,required).map(c=>c.token)):abstain('NO_LEGAL_PRIZE_SELECTION');
    }
    return abstain('UNSUPPORTED_PROMPT_TYPE');
  }
  function emptyCounts(){return Object.fromEntries(Object.keys(COPIES).map(k=>[k,0]));}
  function rememberCompressorSearch(context,req,d){
    const p=req.prompt,o=req.observation,m=meta(p);
    if(p?.source?.sourcePrinting!=='Battle Compressor PHF'||p.promptType!=='ChooseCardsPrompt'||m.sourceZone!=='deck'||m.ownerSeat!=='actor'||m.isOwnerVisible!==true||d.kind==='abstain')return;
    const cs=arr(p.choices).filter(c=>c.kind==='card'&&visible(c,'deck'));
    if(cs.length!==own(o).deckCount||new Set(cs.map(c=>meta(c).selectionIndex)).size!==cs.length)return;
    const deck=emptyCounts(),chosen=new Set(d.kind==='select-choices'?d.tokens:d.kind==='select-choice'?[d.token]:[]);
    for(const c of cs){const k=kind(c);if(!k)return;if(!chosen.has(c.token))deck[k]++;}
    context.pendingDeck={deck,deckCount:Object.values(deck).reduce((a,b)=>a+b,0),prizeCount:own(o).prizeCount,knownPrize:arr(own(o).prizeSlots).filter(x=>typeof x?.printing==='string').length,turn:Number(o.globalTurn)};
  }
  function applyLocalKnowledge(context,req){
    const o={...req.observation,rank26K1Counts:undefined};
    const prizeCount=own(o).prizeCount,knownPrize=arr(own(o).prizeSlots).filter(x=>typeof x?.printing==='string').length;
    const k0=acquisitionInventory({...o,ownerK1:undefined});
    // A settled root following unrestricted Battle Compressor has no
    // intervening draws. Deduce remaining unknown Prize multiset by
    // subtraction, not by inspecting native Prize slots or deck order.
    if(!req.prompt&&context.pendingDeck){
      const p=context.pendingDeck;context.pendingDeck=null;
      if(p.prizeCount===prizeCount&&p.knownPrize===knownPrize&&p.turn===Number(o.globalTurn)&&p.deckCount===own(o).deckCount&&k0){
        const hidden=emptyCounts();
        for(const k of Object.keys(hidden))hidden[k]=k0.pool[k]-p.deck[k];
        if(Object.values(hidden).every(x=>x>=0)&&Object.values(hidden).reduce((a,b)=>a+b,0)===prizeCount-knownPrize)context.hiddenPrizes={hidden,prizeCount,knownPrize};
      }
    }
    const h=context.hiddenPrizes;
    if(h&&(h.prizeCount!==prizeCount||h.knownPrize!==knownPrize)){context.hiddenPrizes=null;}
    else if(h&&k0){
      const deck=emptyCounts();
      for(const k of Object.keys(deck))deck[k]=k0.pool[k]-h.hidden[k];
      if(Object.values(deck).every(x=>x>=0)&&Object.values(deck).reduce((a,b)=>a+b,0)===own(o).deckCount)o.rank26K1Counts=deck;
      else context.hiddenPrizes=null;
    }
    return {...req,observation:o};
  }
  function createPolicy({role,seat,policyVersion,config}){
    if(role!=='opponent'||![0,1].includes(seat)||policyVersion!==VERSION||!config||typeof config!=='object'||Array.isArray(config)||Object.keys(config).length)throw Error('RANK26_POLICY_INIT_MISMATCH');
    const context={intent:null};
    function decide(req){
      if(req?.role!=='opponent'||req.seat!==seat||req.observation?.actorSeat!==seat)return abstain('ROLE_SEAT_BINDING_MISMATCH');
      if(req.prompt&&req.prompt.actingSeat!==seat)return abstain('ROLE_SEAT_BINDING_MISMATCH');
      req=applyLocalKnowledge(context,req);
      const d=req.prompt?prompt(req,context):root(req,context);
      if(req.prompt)rememberCompressorSearch(context,req,d);
      else if(d.kind==='select-action'){
        const a=arr(req.actionFrontier?.items).find(x=>x.token===d.token);
        // Both effects can alter the hidden Prize multiset at equal count.
        if(a?.kind==='play-card'&&['HB','TK','DM'].includes(kind(a.actorPrinting))){context.hiddenPrizes=null;context.pendingDeck=null;}
      }
      if(req.prompt&&d.kind==='select-choice'&&['card-combination','pokemon','energy-payment','prize-slots','card-order'].includes(meta(req.prompt).selectionType)){
        const c=arr(req.prompt.choices).find(x=>x.token===d.token);
        if(c&&!['cancel','empty-selection'].includes(c.kind))return chooseChoices([d.token]);
      }
      return d;
    }
    return Object.freeze({decide,decideWithAudit(req){
      if(auditContext!==null)throw Error('RANK26_AUDIT_REENTRANT');
      auditContext=auditStart(req);
      try{const decision=decide(req);return {decision,policyAudit:auditEnd(req,decision)};}
      finally{auditContext=null;}
    }});
  }
  module.exports={kokoPivot,lateEnergyNeed,lateRecoveryNeeds,lateDiscardReset,lateTrainerScore,lateScore,lateBReady,lateGustTarget,effectiveEnergy,POLICY_VERSION:VERSION,SOURCE_RANK,SOURCE_LIST_BLOB_SHA1,ENGINE_PIN,WORKER_PROTOCOL_BLOB_SHA1:PROTOCOL_BLOB,createPolicy,scoreRoot,scoreAttack,kind,root,prompt,donationPlan,terminalReady,powerPlan,powerInputFor,jointPlan,powerAction,donationAction,dowsingFodder,genericItemCost,acquisitionInventory,rememberCompressorSearch,applyLocalKnowledge,resourceNeeds,expectedUseful,expectedDrawValue,resetValue};
})(module);
