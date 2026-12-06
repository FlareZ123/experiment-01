'use strict';
// A damage counter is 10 HP. Protect an already affordable Cursed Blast
// recipient instead of redistributing its damage to prime another recipient.
// No hidden opponent cards, no seed-dependent choice.
function convergentMovementPlan(targets,{limit=2,blastBudget=0,ownPrizes=6,opponentPrizes=6,excludeProtectedReady=false}={}){
 const canBlast=opponentPrizes>1&&blastBudget>0;
 const favorable=t=>t.prizes>=2||t.prizes>=ownPrizes;
 const ready=new Set(canBlast?targets.filter(t=>(!excludeProtectedReady||!t.protected)&&t.hp>0&&t.hp<=blastBudget&&favorable(t)).map(t=>t.key):[]);
 const plans=[];
 for(const t of targets){
  if(t.hp<=0||t.protected)continue;
  const donors=targets.filter(d=>d.key!==t.key&&d.damage>=10&&!d.protected&&!ready.has(d.key));
  const total=donors.reduce((sum,d)=>sum+d.damage,0);
  const ko=total>=t.hp;
  const deficit=t.hp-blastBudget;
  // Do not open a second setup project until the current legal public
  // threshold is consumed. The caller falls through to the native blast
  // policy. Direct no-sacrifice KOs can still outrank a blast.
  const setup=!ko&&canBlast&&ready.size===0&&favorable(t)&&deficit>0&&total>=deficit;
  if(!ko&&!setup)continue;
  const required=ko?t.hp:deficit;
  for(const d of donors){
   const n=Math.min(limit,Math.floor(d.damage/10),Math.ceil(required/10));
   if(n<=0||limit>1&&n*10<required)continue;
   plans.push({from:d.key,to:t.key,n,ko,setup,prizes:t.prizes,remaining:t.hp,donorDamage:d.damage});
  }
 }
 return plans.sort((a,b)=>Number(b.ko)-Number(a.ko)||b.prizes-a.prizes||a.remaining-b.remaining||b.donorDamage-a.donorDamage||a.to-b.to||a.from-b.from)[0]??null;
}
module.exports={convergentMovementPlan};
