'use strict';
// Preserve an injured VMAX and its attached energy only when a second
// independently funded attack survives the bounce. Explicit owner prompts.
const path=require('node:path');
const MAX='Shadow Rider Calyrex VMAX CRE',CLEF="Lillie's Clefairy ex JTG";
const pk=x=>x?.getPokemonCard?.(),full=x=>pk(x)?.fullName,cards=x=>x?.cards??[];
const rows=p=>[p.active,...p.bench].filter(pk);
const nP=x=>cards(x?.energies).filter(c=>c.name==='Psychic Energy').length;
function plan({turn,support,held,discard,items,own,fieldP,benchCount,oppThreat,oppRemaining,oppPrizes,oppDragon,fairy,stadium,terminal}){
 if(turn<=2||!support||!oppThreat||terminal||!['','Sky Field','Dimension Valley','Silent Lab','Path to the Peak','Temple of Sinnoh'].includes(stadium))return null;
 const access=held.includes('Acerola')?'Acerola':items&&held.includes('VS Seeker')&&discard.includes('Acerola')?'VS Seeker':null;
 if(!access)return null;
 const options=[];
 for(const a of own.filter(x=>x.name===MAX&&x.damage>=130&&x.energy>=2&&x.hp-x.damage>0&&x.hp-x.damage<=oppThreat)){
  const attackers=own.filter(x=>x.index!==a.index&&(a.active||x.active)&&!x.blocked&&[MAX,CLEF].includes(x.name));
  for(const b of attackers){
   const need=(b.name===MAX?3:2)-(stadium==='Dimension Valley'?1:0);
   if(b.energy<need)continue;
   const lower=(b.name===MAX?10+30*(fieldP-a.energy):20+20*Math.max(0,benchCount-1))*(fairy&&oppDragon?2:1)-30;
   // Do not exchange a powered attack for a dead turn. Require at least
   // half HP or a minimum 100 points of credible pressure post-bounce.
   if(lower<Math.min(oppRemaining,Math.max(100,Math.ceil(oppRemaining/2))))continue;
   options.push({access,a,b,lower,score:a.damage+Number(a.active)*80+Number(oppPrizes<=3)*100+Number(lower>=oppRemaining)*50});
  }
 }
 return options.sort((a,b)=>b.score-a.score)[0]??null;
}
function installAcerolaDenial(ai,seat){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
 const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
 const {ChoosePokemonPrompt}=native('game/store/prompts/choose-pokemon-prompt');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {GamePhase}=native('game/store/state/state');
 const {GameMessage}=native('game/game-message');
 const {StateUtils}=native('game/store/state-utils');
 const {CardType}=native('game/store/card/card-types');
 const {toolCards}=require('./agent48-control-mobility.cjs');
 const id=seat===0?101:202,old=ai.decodeNextAction.bind(ai),audit=[];
 const st=s=>StateUtils.getStadiumCard(s)?.name??'';
 const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0};
 const loc=p=>[{x:p.active,active:true,index:-1},...p.bench.map((x,index)=>({x,active:false,index}))].filter(r=>pk(r.x));
 const valid=(s,a)=>{try{return !!a&&ai.isValidAction(s,a)}catch{return false}};
 const play=(s,p,n)=>{const i=cards(p.hand).findIndex(c=>c.name===n);if(i<0)return;const a=new PlayCardAction(id,i,board);if(valid(s,a))return a;};
 let turn=-1,pending=null;
 function describe(s,p,o){
  const total=rows(p).reduce((a,r)=>a+nP(r),0),benchCount=p.bench.filter(pk).length+o.bench.filter(pk).length;
  const enemy=pk(o.active),oppDragon=enemy?.cardType?.includes(CardType.DRAGON),enemyEnergy=cards(o.active?.energies).length;
  const fairy=!['Silent Lab','Path to the Peak'].includes(st(s))&&!['Iron Thorns ex','Galarian Weezing','Klefki','Wobbuffet'].includes(enemy?.name)&&!rows(o).some(x=>pk(x)?.powers?.some(q=>['Power of Alchemy','Garbotoxin'].includes(q.name)))&&rows(p).some(x=>full(x)===CLEF)&&!toolCards(o.active).some(c=>c.name==='Stealthy Hood')&&!o.active?.noWeaknessNextTurn;
  // Only public funded, known high-damage opponents. This is a risk bound,
  // not a claim that the opponent will use that attack next turn.
  let oppThreat=0;
  if(enemyEnergy>=1&&/^Regidrago VSTAR$/.test(enemy?.name??''))oppThreat=280;
  if(enemyEnergy>=1&&enemy?.name==="Lillie's Clefairy ex")oppThreat=20+20*benchCount;
  if(enemyEnergy>=1&&enemy?.name==='Shadow Rider Calyrex VMAX')oppThreat=10+30*rows(o).reduce((a,r)=>a+nP(r),0);
  if(enemyEnergy>=1&&enemy?.name==='Mew VMAX')oppThreat=210;
  if(enemyEnergy>=1&&enemy?.name==='Tapu Lele-GX')oppThreat=20*(enemyEnergy+cards(p.active?.energies).length);
  const oppRemaining=(enemy?.hp??0)+Math.max(0,o.active?.hpBonus??0)-(o.active?.damage??0);
  const ourPrizes=p.getPrizeLeft?.()??99,oppPrizes=o.getPrizeLeft?.()??99;
  // Never preempt a possible terminal attack or terminal gust from the
  // ordinary prize policy, even if the rough damage bound is pessimistic.
  const terminal=ourPrizes<=3||!enemy||!!o.active?.preventDamageNextTurn||toolCards(o.active).some(c=>!['Float Stone','Forest Seal Stone','Stealthy Hood','Air Balloon'].includes(c.name));
  return {turn:s.turn,support:p.supporterTurn<s.turn&&!p.cannotPlaySupporterCards,held:cards(p.hand).map(c=>c.name),discard:cards(p.discard).map(c=>c.name),items:!p.cannotPlayItemCards,own:loc(p).map(r=>({name:full(r.x),active:r.active,index:r.index,damage:r.x.damage??0,hp:pk(r.x).hp+Math.max(0,r.x.hpBonus??0),energy:nP(r.x),blocked:!!(r.x.cannotAttackNextTurn||r.x.specialConditions?.length)})),fieldP:total,benchCount,oppThreat,oppRemaining,oppPrizes,oppDragon,fairy,stadium:st(s),terminal};
 }
 function resolve(s,p,q){
  if(!pending)return;
  if(pending.access==='VS Seeker'&&q instanceof ChooseCardsPrompt&&q.cards===p.discard&&q.message===GameMessage.CHOOSE_CARD_TO_HAND){
   const c=cards(q.cards).find(c=>c.name==='Acerola'&&q.validate([c],s));
   if(c){pending=null;return new ResolvePromptAction(q.id,[c]);}
  }
  if(pending.access==='Acerola'&&q instanceof ChoosePokemonPrompt&&q.playerType===PlayerType.BOTTOM_PLAYER){
   if(!pending.selected){const x=pending.a.active?p.active:p.bench[pending.a.index];
    if(full(x)===MAX&&x.damage>=130&&q.validate([x],s)){pending.selected=true;audit.push({turn:s.turn,why:'acerola-bounce-target',damage:x.damage,energy:nP(x)});return new ResolvePromptAction(q.id,[x]);}}
   else if(pending.a.active&&q.slots.includes(SlotType.BENCH)){
    const x=p.bench[pending.b.index];
    if(full(x)===pending.b.name&&q.validate([x],s)){audit.push({turn:s.turn,why:'acerola-replacement',name:full(x)});pending=null;return new ResolvePromptAction(q.id,[x]);}
   }
  }
 }
 ai.decodeNextAction=function(s){
  const p=s.players.find(x=>x.id===id),o=s.players.find(x=>x.id!==id);if(!p||!o)return old(s);
  if(turn!==s.turn){turn=s.turn;pending=null;}
  const q=s.prompts.find(x=>x.playerId===id&&x.result===undefined);if(q)return resolve(s,p,q)||old(s);
  if(s.prompts.some(x=>x.result===undefined)||s.phase!==GamePhase.PLAYER_TURN||s.players[s.activePlayer]?.id!==id)return old(s);
  pending=null;
  const r=plan(describe(s,p,o));if(r){const a=play(s,p,r.access);if(a){pending=r;audit.push({turn:s.turn,why:'acerola-denial-intent',access:r.access,damage:r.a.damage,energy:r.a.energy,remainingDamage:r.lower,replacement:r.b.name});return a;}}
  return old(s);
 };
 return audit;
}
module.exports={plan,installAcerolaDenial};
